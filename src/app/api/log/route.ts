import { NextResponse } from "next/server";
import { db } from "@/db";
import { foodLog, bodyLog } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { resolveFood, amountFor, type Meal } from "@/lib/food";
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
  confidenceOverride?: "measured" | "estimated" | "guess";
};
type EditBody   = { op: "edit"; id: string; grams: number };
type DeleteBody = { op: "delete"; id: string };
type WaterBody  = { op: "water"; date: string; deltaMl: number };
type Body = AddBody | EditBody | DeleteBody | WaterBody;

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
      default:       return NextResponse.json({ error: "Unknown op." }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  } finally {
    revalidatePath("/");
  }
}

async function add(b: AddBody) {
  if (!(b.grams > 0)) throw new Error("Enter an amount greater than 0 g.");

  // Replayed from the offline queue? Don't write it twice.
  const id = b.clientId ?? crypto.randomUUID();
  if ((await db.select({ id: foodLog.id }).from(foodLog).where(eq(foodLog.id, id))).length)
    return { ok: true, id, duplicate: true };

  const food = await resolveFood({ targetType: b.targetType, targetId: b.targetId });
  if (!food) throw new Error("That food is no longer in the database.");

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
  if (!(b.grams > 0)) throw new Error("Enter an amount greater than 0 g.");
  const [row] = await db.select().from(foodLog).where(eq(foodLog.id, b.id));
  if (!row) throw new Error("That entry has already been removed.");

  // Re-resolve against the CURRENT recipe: an edit is a fresh statement of intent.
  const food = await resolveFood({ targetType: row.targetType, targetId: row.targetId });
  const m = food
    ? amountFor(food, b.grams)
    : scaleSnapshot(row, b.grams);           // recipe gone? scale what was recorded.

  await db.update(foodLog).set({ grams: b.grams, ...m }).where(eq(foodLog.id, b.id));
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
