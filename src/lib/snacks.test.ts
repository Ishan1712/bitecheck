import { test } from "node:test";
import assert from "node:assert/strict";
import { INGREDIENTS } from "../seed/ingredients";
import { PORTIONS } from "../seed/portions";
import { RECIPES } from "../seed/recipes";
import { SNACK_SECTIONS, snackRefs, rankExplore, sortParam, groupParam, proteinPer100kcal, fatShare } from "./snacks";

const ing = (id: string) => INGREDIENTS.find(i => i.id === id)!;
const dflt = (id: string) => PORTIONS.find(p => p.targetId === id && p.isDefault);
/** What the default portion (× qty) is worth, as the app would log it. */
const serving = (id: string, qty = 1) => {
  const i = ing(id), g = dflt(id)!.grams * qty;
  return { kcal: i.kcal * g / 100, protein: i.protein * g / 100, carbs: i.carbs * g / 100, fat: i.fat * g / 100 };
};

test("every snack on the Snacks tab is a seeded food, and packaged ones have a default portion", () => {
  const ingIds = new Set(INGREDIENTS.map(i => i.id)), recIds = new Set(RECIPES.map(r => r.id));
  for (const r of snackRefs()) {
    if (r.targetType === "recipe") { assert.ok(recIds.has(r.targetId), `recipe ${r.targetId}`); continue; }
    assert.ok(ingIds.has(r.targetId), `ingredient ${r.targetId}`);
    assert.ok(dflt(r.targetId), `${r.targetId} needs a default portion, or the card would count 100 g`);
  }
  const keys = SNACK_SECTIONS.flatMap(s => s.snacks.map(x => x.key));
  assert.equal(new Set(keys).size, keys.length, "duplicate snack key");
});

test("new snack foods keep their pack-label figures per serving", () => {
  const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
  for (const [id, kcal, p, c, f] of [
    ["epigamia-turbo-shake-chocolate", 137, 25, 9, 0.2],
    ["epigamia-turbo-shake-vanilla-caramel", 134, 25, 8, 0.5],
    ["epigamia-turbo-shake-cookies-cream", 137, 25, 9, 0.2],
    ["epigamia-turbo-shake-coffee", 138, 25, 9, 0.2],
    ["amul-high-protein-milk", 225, 35, 20, 0.5],
  ] as const) {
    const s = serving(id);
    near(s.kcal, kcal, 1, `${id} kcal`); near(s.protein, p, 0.2, `${id} protein`);
    near(s.carbs, c, 0.2, `${id} carbs`); near(s.fat, f, 0.1, `${id} fat`);
  }
  // Rice cakes: Pintola says ~30 kcal a cake; carbs are net of the fibre the label counts.
  near(serving("pintola-rice-cake-salted").kcal, 30, 1, "rice cake kcal");
  assert.equal(ing("pintola-rice-cake-salted").carbs, 73.9);
  // Plain makhana: almost no fat — the whole point versus the flavoured packs.
  assert.ok(ing("makhana-plain").fat <= 0.1);
  assert.equal(ing("makhana-plain").carbs, 69.4);
});

test("5 PM snacks are protein-dense and low-fat; pre-gym snacks are carbs with little fat", () => {
  const sec = (k: string) => SNACK_SECTIONS.find(s => s.key === k)!;
  for (const x of sec("protein").snacks.filter(x => x.items[0].targetType === "ingredient" && x.items.length === 1)) {
    const s = serving(x.items[0].targetId);
    assert.ok(s.protein >= 10, `${x.key}: ${s.protein} g protein`);
    assert.ok(fatShare(s) < 0.3, `${x.key}: ${Math.round(fatShare(s) * 100)}% fat`);
  }
  for (const x of sec("pregym").snacks) {
    const tot = x.items.filter(i => i.targetType === "ingredient")
      .map(i => serving(i.targetId, i.qty)).reduce((a, b) => ({ kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat }));
    assert.ok(tot.carbs >= 14, `${x.key}: ${tot.carbs} g carbs`);
    assert.ok(fatShare(tot) < 0.2, `${x.key}: ${Math.round(fatShare(tot) * 100)}% fat`);
  }
  // And the "go easy" ones really are fat-heavy.
  for (const x of sec("easy").snacks) assert.ok(fatShare(serving(x.items[0].targetId)) > 0.3, x.key);
});

test("explore ranks by protein per kcal, pre-gym carbs (low-fat only) and lowest fat", () => {
  const rows = [
    { id: "shake", per100: { kcal: 53, protein: 9.6, carbs: 3.5, fat: 0.1 } },
    { id: "banana", per100: { kcal: 89, protein: 1.1, carbs: 20.2, fat: 0.3 } },
    { id: "cookie", per100: { kcal: 480, protein: 18, carbs: 50, fat: 22 } },
  ];
  assert.deepEqual(rankExplore(rows, "protein").map(r => r.id), ["shake", "cookie", "banana"]);
  assert.deepEqual(rankExplore(rows, "carbs").map(r => r.id), ["banana", "shake"]);   // cookie is 41 % fat
  assert.deepEqual(rankExplore(rows, "lowfat").map(r => r.id), ["shake", "banana", "cookie"]);
  assert.equal(proteinPer100kcal({ kcal: 0, protein: 0, carbs: 0, fat: 0 }), 0);
  assert.equal(sortParam("nope"), "protein");
  assert.equal(sortParam("carbs"), "carbs");
  assert.equal(groupParam("fruit"), "fruit");
  assert.equal(groupParam(undefined), "all");
});
