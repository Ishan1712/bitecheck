import { test } from "node:test";
import assert from "node:assert/strict";
import { INGREDIENTS } from "../seed/ingredients";
import { PORTIONS } from "../seed/portions";
import { RECIPES } from "../seed/recipes";
import { FRUITS } from "../seed/fruits";
import { variantsFor } from "./variants";

test("ingredient and portion ids are unique, and every portion points at a food", () => {
  const ids = INGREDIENTS.map(i => i.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate ingredient id");
  const pids = PORTIONS.map(p => p.id);
  assert.equal(new Set(pids).size, pids.length, "duplicate portion id");
  const foods = new Set([...ids, ...RECIPES.map(r => r.id)]);
  for (const p of PORTIONS) if (p.targetId !== "__generic") assert.ok(foods.has(p.targetId), p.id);
});

test("every fruit (and carrot) has a small, medium and large size, medium the default", () => {
  const all = INGREDIENTS.filter(i => i.group === "fruit").map(i => i.id).concat("carrot");
  assert.ok(all.length >= 37, `only ${all.length} fruits`);
  for (const id of all) {
    const ps = PORTIONS.filter(p => p.targetId === id);
    const g = (re: RegExp) => ps.find(p => re.test(p.label))?.grams;
    const s = g(/small/i), m = g(/medium|^1 fruit/i), l = g(/large/i);
    assert.ok(s && m && l, `${id} sizes: ${ps.map(p => p.label).join(", ")}`);
    assert.ok(s < m && m < l, `${id}: ${s} < ${m} < ${l}`);
    assert.equal(ps.filter(p => p.isDefault).length, 1, `${id} default`);
  }
});

test("fruit macros add up to their calories within 20% (USDA counts 2 kcal per g fibre, IFCT none)", () => {
  for (const f of FRUITS) {
    const atw = 4 * f.protein + 4 * f.carbs + 9 * f.fat + (f.source === "usda" ? 2 * (f.fiber ?? 0) : 0);
    assert.ok(Math.abs(atw - f.kcal) / f.kcal < 0.2, `${f.id}: ${atw.toFixed(0)} vs ${f.kcal}`);
  }
});

test("guava and amla carry their source values", () => {
  const by = Object.fromEntries(FRUITS.map(f => [f.id, f]));
  assert.equal(by.guava.kcal, 68); assert.equal(by.guava.fiber, 5.4);
  assert.equal(by.amla.kcal, 24); assert.equal(by.amla.source, "ifct");
});

test("boiled eggs switch between whole and whites; every oats bowl switches brand", () => {
  assert.deepEqual(variantsFor("recipe", "eggs-boiled")?.map(v => v.label), ["Whole egg", "Egg white"]);
  const oats = variantsFor("recipe", "oats-yogabar-filter-kaapi-milk")!;
  assert.equal(oats.length, 6);
  const rec = new Set(RECIPES.map(r => r.id));
  for (const o of [...oats, ...variantsFor("recipe", "eggs-boiled")!]) assert.ok(rec.has(o.targetId), o.targetId);
  // every oats product in the app has a with-milk bowl
  const inBowls = new Set(RECIPES.filter(r => /milk/.test(r.id)).flatMap(r => r.items.map(i => i.ing)));
  for (const i of INGREDIENTS.filter(i => /oats/.test(i.id) && !/drink/.test(i.id))) assert.ok(inBowls.has(i.id), i.id);
});
