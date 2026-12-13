/* Fill the nutrient columns of food you've ALREADY logged from the current
 * ingredient data — fibre, sugar, saturated fat, sodium, potassium, calcium,
 * iron. kcal, protein, carbs and fat are left exactly as recorded: those are
 * the snapshot your history and adaptive TDEE were built on.
 *
 *   npm run db:backfill-nutrients               (./.pglite or DATABASE_URL)
 *   PGLITE_DIR=./.pglite-demo npm run db:backfill-nutrients
 *
 * Safe to run again: it only ever recomputes the same columns. */
import { openDb } from "./db";
import { foodLog, ingredients, recipes, recipeItems } from "../src/db/schema";
import { eq } from "drizzle-orm";
import { recipePer100, macrosOf, round, scale, type Macros } from "../src/lib/nutrition";

const EXTRA = ["fiber", "sugar", "satFat", "sodium", "potassium", "calcium", "iron"] as const;

async function main() {
  const { db, close, where } = await openDb();
  const ings = new Map((await db.select().from(ingredients)).map(i => [i.id, i]));
  const items = await db.select().from(recipeItems);
  const per100 = new Map<string, Macros>();
  for (const i of ings.values()) per100.set(`ingredient:${i.id}`, macrosOf(i));
  for (const r of await db.select().from(recipes)) {
    const mine = items.filter(it => it.recipeId === r.id && ings.has(it.ingredientId));
    if (!mine.length) continue;
    per100.set(`recipe:${r.id}`, recipePer100(
      mine.map(it => ({ per100: macrosOf(ings.get(it.ingredientId)!), rawG: it.rawG, scalesWithBatch: it.scalesWithBatch })),
      { cookedWeightG: r.cookedWeightG }).per100);
  }

  let done = 0, missing = 0;
  for (const row of await db.select().from(foodLog)) {
    const p = per100.get(`${row.targetType}:${row.targetId}`);
    if (!p) { missing++; continue; }
    const m = round(scale(p, row.grams / 100));
    await db.update(foodLog).set(Object.fromEntries(EXTRA.map(k => [k, m[k]]))).where(eq(foodLog.id, row.id));
    done++;
  }
  console.log(`${where}: nutrients filled on ${done} logged entries${missing ? `, ${missing} skipped (food no longer exists)` : ""}.`);
  await close();
}
main().catch(e => { console.error(e); process.exit(1); });
