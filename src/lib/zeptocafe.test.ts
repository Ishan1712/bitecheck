import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { loadChains } from "../seed/chains";

test("Zepto Cafe protein items keep Zepto's per-serving figures", () => {
  const z = loadChains(join(__dirname, "../seed/chains")).filter(c => c.chain === "Zepto Cafe");
  const by = Object.fromEntries(z.map(c => [c.label, c]));
  assert.equal(z.length, 3);
  const hot = by["Zepto Cafe · Protein Hot Chocolate (250 ml)"];
  assert.equal(hot.grams, 250);
  assert.equal(hot.totals.kcal, 246.1);
  assert.equal(hot.totals.protein, 11.5);
  const shake = by["Zepto Cafe · Whey Protein Chocolate Shake (350 ml)"];
  assert.equal(shake.totals.kcal, 97.3);
  assert.equal(shake.totals.protein, 13);
  const muesli = by["Zepto Cafe · Dark Chocolate Muesli - Pintola (230 g)"];
  assert.equal(muesli.totals.kcal, 400.6);
  assert.equal(muesli.totals.protein, 24.2);
  assert.deepEqual(muesli.meals, ["breakfast"]);
  // Macros add up to the printed calories (4/4/9) within 5%.
  for (const c of z) {
    const atw = 4 * c.totals.protein + 4 * c.totals.carbs + 9 * c.totals.fat;
    assert.ok(Math.abs(atw - c.totals.kcal) / c.totals.kcal < 0.05, `${c.label}: ${atw} vs ${c.totals.kcal}`);
  }
});
