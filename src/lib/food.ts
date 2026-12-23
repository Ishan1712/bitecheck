import "server-only";
import { db } from "@/db";
import { ingredients, recipes, recipeItems, portions, foodLog, containers } from "@/db/schema";
import { eq, and, sql, gte } from "drizzle-orm";
import { recipePer100, round, forGrams, add, ZERO, macrosOf, type Macros } from "@/lib/nutrition";
import { score } from "@/lib/rank";
import { measurableFor, type Measurable, type Container } from "@/lib/measures";
import { isChain, isOutsideIngredient, matchesQuery } from "@/lib/picker";
import { buildFor, describeParts, type BuildPart, type PartAmount } from "@/lib/builds";
import { variantsFor, type VariantOption } from "@/lib/variants";

export type Meal = "breakfast" | "lunch" | "dinner" | "snack";
export const MEALS: Meal[] = ["breakfast", "lunch", "dinner", "snack"];

export type FoodRef = { targetType: "ingredient" | "recipe"; targetId: string };
export type ResolvedFood = FoodRef & {
  label: string; nameMr: string | null;
  per100: Macros;
  confidence: "measured" | "estimated" | "guess";
  logAs: "weight" | "unit";
  portions: { id: string; label: string; grams: number; isDefault: boolean; errorBand: number }[];
  /** Can be measured by cup / glass / spoon, and at what density. */
  measure: Measurable | null;
  /** Can be logged by its parts (rice + chicken…): each part resolved. */
  build?: { note: string; parts: ResolvedPart[] } | null;
  /** Versions to switch between on the sheet: boneless / with bone. */
  variants?: VariantOption[] | null;
};
export type ResolvedPart = BuildPart & {
  name: string; per100: Macros; confidence: ResolvedFood["confidence"];
  /** grams in one counted piece, or in one ml; 1 for parts measured in grams */
  unitG: number;
};

const RANK = { measured: 0, estimated: 1, guess: 2 } as const;

/** Your own weighed cups and glasses, oldest first. */
export async function myContainers(): Promise<Container[]> {
  return (await db.select().from(containers).orderBy(containers.createdAt))
    .map(c => ({ id: c.id, label: c.label, ml: c.ml, shape: c.shape, hint: "yours — weighed" }));
}


/** Anything loggable → a per-100 g profile. This is the single place that
 *  knows how a recipe differs from a raw ingredient. */
export async function resolveFood(ref: FoodRef): Promise<ResolvedFood | null> {
  const one = await resolveOne(ref);
  if (!one) return null;
  const f = { ...one, variants: variantsFor(ref.targetType, ref.targetId) };
  const b = buildFor(ref.targetType, ref.targetId);
  if (!b) return f;
  const parts: ResolvedPart[] = [];
  for (const p of b.parts) {
    const r = await resolveOne({ targetType: p.targetType, targetId: p.targetId });
    if (!r) return f;                        // a part is missing: log the dish whole
    const unit = p.counted ? (r.portions.find(x => x.isDefault) ?? r.portions[0]) : null;
    parts.push({ ...p, name: r.label, per100: r.per100, confidence: r.confidence, unitG: unit?.grams ?? p.ml ?? 1 });
  }
  return { ...f, build: { note: b.note, parts } };
}

/** A dish logged by its parts → the entry to save: summed snapshot, a label
 *  that says what was on the plate, and the parts to reopen it with. */
export function amountForParts(f: ResolvedFood, amounts: PartAmount[]) {
  if (!f.build) throw new Error("This dish can't be logged by parts.");
  const known = new Map(f.build.parts.map(p => [p.key, p]));
  const clean: PartAmount[] = [];
  for (const a of amounts) {
    const p = known.get(a.key);
    if (!p) throw new Error(`Unknown part "${a.key}".`);
    if (!(a.grams >= 0) || a.grams > 5000) throw new Error(`Check the amount for ${p.label}.`);
    if (a.grams > 0) clean.push({ key: a.key, grams: +a.grams.toFixed(1) });
  }
  if (!clean.length) throw new Error("Enter an amount for at least one part.");
  let total = ZERO, grams = 0, conf: ResolvedFood["confidence"] = "measured";
  for (const a of clean) {
    const p = known.get(a.key)!;
    total = add(total, forGrams(p.per100, a.grams));
    grams += a.grams;
    if (RANK[p.confidence] > RANK[conf]) conf = p.confidence;
  }
  const unitG = Object.fromEntries(f.build.parts.map(p => [p.key, p.unitG]));
  return {
    m: round(total), grams: +grams.toFixed(1), confidence: conf, parts: JSON.stringify(clean),
    label: `${f.label} (${describeParts(buildFor(f.targetType, f.targetId)!, clean, unitG)})`,
  };
}

async function resolveOne(ref: FoodRef): Promise<ResolvedFood | null> {
  // Smallest first, so sizes read small → medium → large.
  const ps = (await db.select().from(portions)
    .where(and(eq(portions.targetType, ref.targetType), eq(portions.targetId, ref.targetId))))
    .map(p => ({ id:p.id, label:p.label, grams:p.grams, isDefault:p.isDefault, errorBand:p.errorBand }))
    .sort((a, b) => a.grams - b.grams);

  if (ref.targetType === "ingredient") {
    const [i] = await db.select().from(ingredients).where(eq(ingredients.id, ref.targetId));
    if (!i) return null;
    return { ...ref, label:i.name, nameMr:i.nameMr, per100:macrosOf(i),
             confidence: i.source === "estimate" ? "estimated" : "measured",
             logAs: ps.some(p => p.isDefault) ? "unit" : "weight", portions: ps,
             measure: measurableFor("ingredient", i.id) ?? (i.isLiquid ? { kind: "liquid", density: i.density, source: "density from the ingredient table" } : null) };
  }

  const [r] = await db.select().from(recipes).where(eq(recipes.id, ref.targetId));
  if (!r) return null;
  const its = await db.select({ it: recipeItems, ing: ingredients })
    .from(recipeItems)
    .innerJoin(ingredients, eq(ingredients.id, recipeItems.ingredientId))
    .where(eq(recipeItems.recipeId, r.id));

  const { per100 } = recipePer100(
    its.map(({ it, ing }) => ({ per100: macrosOf(ing), rawG: it.rawG, scalesWithBatch: it.scalesWithBatch })),
    { cookedWeightG: r.cookedWeightG },
  );
  return { ...ref, label:r.name, nameMr:r.nameMr, per100, confidence:r.confidence, logAs:r.logAs, portions:ps,
           measure: measurableFor("recipe", r.id) };
}

/** What a serving is worth, ready to snapshot into food_log. */
export function amountFor(f: ResolvedFood, grams: number) {
  return round(forGrams(f.per100, grams));
}

/* ── today ─────────────────────────────────────────────────────── */

export type FoodLogRow = typeof foodLog.$inferSelect;

export function entriesFor(date: string): Promise<FoodLogRow[]> {
  return db.select().from(foodLog).where(eq(foodLog.date, date)).orderBy(foodLog.createdAt);
}

export function sumEntries(rows: FoodLogRow[]) {
  return rows.reduce((t, r) => add(t, macrosOf(r)), ZERO);
}

export async function totalsFor(date: string) {
  return sumEntries(await entriesFor(date));
}

/** Quick-add ranking: what you actually eat, for this meal, recently.
 *  Breakfast at 10am should already be showing eggs and pohe.
 *
 *  Postgres won't let a GROUP BY pick an arbitrary row's label/grams the way
 *  SQLite does, so the counts come from one grouped query and "what you had
 *  last time" from DISTINCT ON — the genuinely latest entry, not whichever
 *  row the engine happened to return. */
export async function quickAdd(meal: Meal, limit = 20) {
  const since = new Date(Date.now() - 60 * 86400_000);
  const counts = await db.select({
      targetType: foodLog.targetType, targetId: foodLog.targetId,
      n: sql<number>`count(*)::int`,
      inMeal: sql<number>`sum(case when ${foodLog.meal} = ${meal} then 1 else 0 end)::int`,
      last: sql<number>`extract(epoch from max(${foodLog.createdAt}))::float8`,
    })
    .from(foodLog).where(gte(foodLog.createdAt, since))
    .groupBy(foodLog.targetType, foodLog.targetId);
  if (!counts.length) return [];

  const latest = await db.selectDistinctOn([foodLog.targetType, foodLog.targetId], {
      targetType: foodLog.targetType, targetId: foodLog.targetId, label: foodLog.label,
      portionId: foodLog.portionId, grams: foodLog.grams, qty: foodLog.qty,
    })
    .from(foodLog).where(gte(foodLog.createdAt, since))
    .orderBy(foodLog.targetType, foodLog.targetId, sql`${foodLog.createdAt} desc`);
  const byKey = new Map(latest.map(l => [`${l.targetType}:${l.targetId}`, l]));

  const now = Date.now() / 1000;
  return counts
    .map(r => ({
      ...byKey.get(`${r.targetType}:${r.targetId}`)!,
      n: Number(r.n), inMeal: Number(r.inMeal), last: Number(r.last),
      score: score({ n:Number(r.n), inMeal:Number(r.inMeal), lastEpochSec:Number(r.last) }, now),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Everything loggable. Meal is used to ORDER, never to hide: a dish tagged
 *  "dinner" must still be findable at lunch. */
export async function searchFoods(q: string, meal?: Meal, limit = 40) {
  const needle = q.trim().toLowerCase();
  const rs = (await db.select().from(recipes)).filter(r => !isChain(r.id)).map(r => ({
    targetType: "recipe" as const, targetId: r.id, label: r.name, nameMr: r.nameMr,
    meals: JSON.parse(r.mealTypes) as Meal[], confidence: r.confidence, logAs: r.logAs,
  }));
  const is = (await db.select().from(ingredients))
    .filter(i => ["fruit","packaged","protein","dairy","staple"].includes(i.group) && !isOutsideIngredient(i.id))
    .map(i => ({
      targetType: "ingredient" as const, targetId: i.id, label: i.name, nameMr: i.nameMr,
      meals: MEALS, confidence: (i.source === "estimate" ? "estimated" : "measured") as ResolvedFood["confidence"],
      logAs: "weight" as const,
    }));

  let all = [...rs, ...is];
  if (needle) all = all.filter(f => f.label.toLowerCase().includes(needle) || (f.nameMr ?? "").includes(needle));
  return all
    .map(f => ({ ...f, forThisMeal: meal ? f.meals.includes(meal) : true }))
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(0, limit);
}

/** Chain-restaurant items matching a search — fetched on demand by the
 *  picker, so hundreds of menu items never weigh down the Today page. */
export async function searchChains(q: string, meal?: Meal, limit = 40) {
  if (q.trim().length < 2) return [];
  const rows = await db.select({ id: recipes.id, name: recipes.name, meals: recipes.mealTypes, confidence: recipes.confidence })
    .from(recipes).where(sql`${recipes.id} like 'ch-%'`);
  // Best first: items whose own name (after "Chain · ") starts with a word
  // you typed, then the plainest (shortest) name — so "margherita" puts
  // the Margherita above Double Cheese Margherita.
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rank = (name: string) => {
    const own = (name.split(" · ")[1] ?? name).toLowerCase();
    return words.some(w => own.startsWith(w)) ? 0 : 1;
  };
  return rows
    .filter(r => matchesQuery(r.name, q))
    .sort((a, b) => rank(a.name) - rank(b.name) || a.name.length - b.name.length || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(r => ({
      targetType: "recipe" as const, targetId: r.id, label: r.name, nameMr: null,
      confidence: r.confidence as ResolvedFood["confidence"],
      forThisMeal: meal ? (JSON.parse(r.meals) as Meal[]).includes(meal) : true,
    }));
}
