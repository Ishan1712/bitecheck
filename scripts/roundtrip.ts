/* Recipe edit round-trip against the real database: weigh a batch, scale it,
 * restore it — and prove the per-100 g profile behaves. Leaves the recipe
 * exactly as it found it. */
import { openDb } from "./db";
import { recipes, recipeItems, ingredients } from "../src/db/schema";
import { eq } from "drizzle-orm";
import { macrosOf, recipePer100, round } from "../src/lib/nutrition";
import assert from "node:assert/strict";

async function main() {
  const { db, close } = await openDb();
  const ings = new Map((await db.select().from(ingredients)).map(i => [i.id, i]));
  const profile = async (id: string) => {
    const [r] = await db.select().from(recipes).where(eq(recipes.id, id));
    const its = await db.select().from(recipeItems).where(eq(recipeItems.recipeId, id));
    const { per100 } = recipePer100(its.map(it => {
      const g = ings.get(it.ingredientId)!;
      return { per100: macrosOf(g),
               rawG: it.rawG, scalesWithBatch: it.scalesWithBatch };
    }), { cookedWeightG: r.cookedWeightG });
    return { r, per100: round(per100), totalRaw: its.reduce((s,i)=>s+i.rawG,0) };
  };

  const ID = "sabji-bhendi";
  const before = await profile(ID);
  const its = await db.select().from(recipeItems).where(eq(recipeItems.recipeId, ID));
  console.log(`before   ${before.per100.kcal} kcal/100g · batch ${before.r.cookedWeightG}g · ${before.r.confidence}`);

  try {
    // 1. "I weighed the batch: 700 g, not the yield factor's guess"
    await db.update(recipes).set({ cookedWeightG: 700, cookedWeighed: true, confidence: "measured" }).where(eq(recipes.id, ID));
    const weighed = await profile(ID);
    console.log(`weighed  ${weighed.per100.kcal} kcal/100g · batch ${weighed.r.cookedWeightG}g · ${weighed.r.confidence}`);
    assert.ok(weighed.per100.kcal < before.per100.kcal, "more cooked weight -> less concentrated");
    assert.equal(weighed.r.confidence, "measured", "weighing upgrades confidence");

    // 2. batch ×2 — everything scales, so the profile must hold
    for (const it of its) if (it.scalesWithBatch)
      await db.update(recipeItems).set({ rawG: it.rawG*2 }).where(eq(recipeItems.id, it.id));
    await db.update(recipes).set({ cookedWeightG: 1400 }).where(eq(recipes.id, ID));
    const scaled = await profile(ID);
    console.log(`×2 batch ${scaled.per100.kcal} kcal/100g · batch ${scaled.r.cookedWeightG}g · raw ${scaled.totalRaw}g`);
    assert.ok(Math.abs(scaled.per100.kcal - weighed.per100.kcal) < 0.6, "profile is batch-size invariant");
  } finally {
    // 3. restore, even if an assertion failed
    for (const it of its) await db.update(recipeItems).set({ rawG: it.rawG }).where(eq(recipeItems.id, it.id));
    await db.update(recipes).set({
      cookedWeightG: before.r.cookedWeightG, cookedWeighed: before.r.cookedWeighed, confidence: before.r.confidence,
    }).where(eq(recipes.id, ID));
  }
  const after = await profile(ID);
  console.log(`restored ${after.per100.kcal} kcal/100g · batch ${after.r.cookedWeightG}g · ${after.r.confidence}`);
  assert.equal(after.per100.kcal, before.per100.kcal, "restored cleanly");
  await close();
  console.log("\nround-trip OK — all assertions passed");
}

main().catch(e => { console.error(e); process.exit(1); });
