import { NextResponse } from "next/server";
import { db } from "@/db";
import { foodLog, bodyLog, planMeals, sleepLog } from "@/db/schema";
import { eq, and, asc, sql } from "drizzle-orm";
import { sleepMinutes, guessKind, MAX_SLEEP_MIN, type SleepKind } from "@/lib/sleep";
import { resolveFood, amountFor, amountForParts, type Meal } from "@/lib/food";
import type { PartAmount } from "@/lib/builds";
import { areVariants } from "@/lib/variants";
import { revalidatePath } from "next/cache";
import { round, scale, macrosOf } from "@/lib/nutrition";

/* Writes go through JSON rather than a server action so the offline queue can
 * replay them verbatim from IndexedDB when the PC comes back. */

type AddBody = {
  op: "add";
  clientId?: string;                 // idempotency key — replayed entries must not double-count
  date: string; meal: Meal;
  targetType: "ingredient" | "recipe"; targetId: string;
  grams: number; qty?: number; portionId?: string | null;
  /** logged by its parts (lib/builds.ts) — grams is then ignored */
  parts?: PartAmount[] | null;
  confidenceOverride?: "measured" | "estimated" | "guess";
};
type EditBody   = {
  op: "edit"; id: string; grams: number; parts?: PartAmount[] | null;
  /** switch to the other version of the dish (boneless ↔ with bone; lib/variants.ts) */
  targetId?: string;
};
type DeleteBody = { op: "delete"; id: string };
type WaterBody  = { op: "water"; date: string; deltaMl: number };
/** Log one meal of your plan (Diet plan page) — every item, in one go. */
type PlanMealBody = { op: "plan-meal"; clientId?: string; date: string; day: number; meal: Meal };
type SleepBody  = { op: "sleep"; clientId?: string; date: string; startAt: string; endAt: string; kind?: SleepKind };
type SleepDeleteBody = { op: "sleep-delete"; id: string };
type Body = AddBody | EditBody | DeleteBody | WaterBody | PlanMealBody | SleepBody | SleepDeleteBody;

export async function POST(req: Request) {
  let body: Body;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Body must be JSON." }, { status: 400 }); }

  try {
    switch (body.op) {
      case "add":    return NextResponse.json(await add(body));
      case "edit":   return NextResponse.json(await edit(body));
      case "delete": return NextResponse.json(await del(body));
      case "water":  return NextResponse.json(await water(body));
      case "plan-meal":    return NextResponse.json(await planMeal(body));
      case "sleep":        return NextResponse.json(await sleep(body));
      case "sleep-delete": return NextResponse.json(await sleepDelete(body));
      default:       return NextResponse.json({ error: "Unknown op." }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  } finally {
    revalidatePath("/");
    revalidatePath("/diet");
  }
}

async function add(b: AddBody) {
  if (!b.parts?.length && !(b.grams > 0)) throw new Error("Enter an amount greater than 0 g.");

  // Replayed from the offline queue? Don't write it twice.
  const id = b.clientId ?? crypto.randomUUID();
  if ((await db.select({ id: foodLog.id }).from(foodLog).where(eq(foodLog.id, id))).length)
    return { ok: true, id, duplicate: true };

  const food = await resolveFood({ targetType: b.targetType, targetId: b.targetId });
  if (!food) throw new Error("That food is no longer in the database.");

  if (b.parts?.length) {
    const p = amountForParts(food, b.parts);
    await db.insert(foodLog).values({
      id, date: b.date, meal: b.meal, targetType: b.targetType, targetId: b.targetId,
      label: p.label, portionId: null, qty: 1, grams: p.grams, ...p.m,
      confidence: p.confidence, parts: p.parts, createdAt: new Date(),
    }).onConflictDoNothing();
    return { ok: true, id, ...p.m };
  }

  const m = amountFor(food, b.grams);
  // onConflictDoNothing: two replays racing each other still write one row.
  await db.insert(foodLog).values({
    id, date: b.date, meal: b.meal,
    targetType: b.targetType, targetId: b.targetId,
    label: food.label,                       // frozen: renaming a recipe never rewrites history
    portionId: b.portionId ?? null, qty: b.qty ?? 1, grams: b.grams,
    ...m,                                    // ← THE SNAPSHOT. Not a join.
    confidence: b.confidenceOverride ?? food.confidence,
    createdAt: new Date(),
  }).onConflictDoNothing();
  return { ok: true, id, ...m };
}

async function edit(b: EditBody) {
  if (!b.parts?.length && !(b.grams > 0)) throw new Error("Enter an amount greater than 0 g.");
  const [row] = await db.select().from(foodLog).where(eq(foodLog.id, b.id));
  if (!row) throw new Error("That entry has already been removed.");

  // Switching boneless ↔ with bone moves the entry to the sibling recipe;
  // anything else would let an edit turn one food into an unrelated one.
  const switching = !!b.targetId && b.targetId !== row.targetId;
  if (switching && !areVariants(row.targetType, row.targetId, b.targetId!))
    throw new Error("That entry can't be switched to a different food.");
  const targetId = switching ? b.targetId! : row.targetId;

  // Re-resolve against the CURRENT recipe: an edit is a fresh statement of intent.
  const food = await resolveFood({ targetType: row.targetType, targetId });
  if (switching && !food) throw new Error("That version of the dish isn't in the database.");

  if (b.parts?.length) {
    if (!food) throw new Error("That dish is no longer in the database.");
    const p = amountForParts(food, b.parts);
    await db.update(foodLog).set({ label: p.label, grams: p.grams, qty: 1, portionId: null, ...p.m,
      confidence: p.confidence, parts: p.parts }).where(eq(foodLog.id, b.id));
    return { ok: true, ...p.m };
  }

  // Weighed as a whole dish now: the per-part split no longer applies.
  const m = food
    ? amountFor(food, b.grams)
    : scaleSnapshot(row, b.grams);           // recipe gone? scale what was recorded.

  await db.update(foodLog).set({ grams: b.grams, ...m,
    ...(row.parts && food ? { parts: null, label: food.label } : {}),
    ...(switching && food ? { targetId, label: food.label, confidence: food.confidence, portionId: null } : {}),
  }).where(eq(foodLog.id, b.id));
  return { ok: true, ...m };
}

const scaleSnapshot = (row: typeof foodLog.$inferSelect, grams: number) => {
  const f = grams / row.grams;
  return round(scale(macrosOf(row), f));
};

async function del(b: DeleteBody) {
  await db.delete(foodLog).where(eq(foodLog.id, b.id));
  return { ok: true };
}

async function water(b: WaterBody) {
  // One atomic upsert — read-then-write would lose a tap when two land together.
  const [row] = await db.insert(bodyLog).values({ date: b.date, waterMl: Math.max(0, b.deltaMl) })
    .onConflictDoUpdate({
      target: bodyLog.date,
      set: { waterMl: sql`greatest(0, ${bodyLog.waterMl} + ${b.deltaMl})` },
    })
    .returning({ waterMl: bodyLog.waterMl });
  return { ok: true, waterMl: row.waterMl };
}

async function planMeal(b: PlanMealBody) {
  const items = await db.select().from(planMeals)
    .where(and(eq(planMeals.day, b.day), eq(planMeals.meal, b.meal))).orderBy(asc(planMeals.pos));
  if (!items.length) throw new Error("That meal isn't in your plan.");
  const base = b.clientId ?? crypto.randomUUID();
  // Replayed from the offline queue? The ids are derived from the clientId,
  // so a second replay writes nothing.
  const out = [];
  for (const [i, it] of items.entries()) {
    out.push(await add({ op: "add", clientId: `${base}:${i}`, date: b.date, meal: b.meal,
      targetType: it.targetType, targetId: it.targetId, grams: it.grams }));
  }
  return { ok: true, n: out.length, kcal: Math.round(out.reduce((s, r) => s + ("kcal" in r ? r.kcal ?? 0 : 0), 0)) };
}

async function sleep(b: SleepBody) {
  const minutes = sleepMinutes(b.startAt, b.endAt);
  if (minutes == null) throw new Error("Enter both times as hh:mm, and not the same time.");
  if (minutes > MAX_SLEEP_MIN) throw new Error("That's more than 16 hours — check am/pm.");
  const kind: SleepKind = b.kind === "night" || b.kind === "nap" ? b.kind : guessKind(b.startAt);
  const id = b.clientId ?? crypto.randomUUID();
  await db.insert(sleepLog).values({ id, date: b.date, startAt: b.startAt.trim(), endAt: b.endAt.trim(),
    minutes, kind, createdAt: new Date() }).onConflictDoNothing();
  return { ok: true, id, minutes, kind };
}

async function sleepDelete(b: SleepDeleteBody) {
  await db.delete(sleepLog).where(eq(sleepLog.id, b.id));
  return { ok: true };
}
