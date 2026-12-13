import { test } from "node:test";
import assert from "node:assert/strict";
import {
  recipePer100, batchTotals, forGrams, bodyFatNavy, bmrMifflin, bmrKatch,
  acsmWalkKcalMin, metKcalNet, metKcalGross, tdee, adaptiveTdee, kcalPerStep, ZERO, round, scale, add, macrosOf, type Macros,
} from "./nutrition";

const m = (kcal:number, protein=0, carbs=0, fat=0): Macros =>
  ({ ...ZERO, kcal, protein, carbs, fat });
const near = (a:number, b:number, tol=0.5, what="") =>
  assert.ok(Math.abs(a-b) <= tol, `${what}: expected ~${b}, got ${a.toFixed(2)}`);

/* ── the resolver ───────────────────────────────────────────── */

test("per-100g divides by COOKED weight, not raw", () => {
  // 1000 g of a 100 kcal/100g ingredient = 1000 kcal, cooking down to 500 g
  const r = recipePer100([{ per100:m(100), rawG:1000, scalesWithBatch:true }], { yieldFactor:0.5 });
  assert.equal(r.rawG, 1000);
  assert.equal(r.cookedG, 500);
  near(r.per100.kcal, 200, 0.01, "concentration doubles as water leaves");
});

test("the same weighed serving is worth different amounts at different yields", () => {
  // This is the whole argument for measuring cooked batch weight.
  const items = [{ per100:m(150, 20), rawG:700, scalesWithBatch:true }];
  const dry   = recipePer100(items, { cookedWeightG:600 });
  const saucy = recipePer100(items, { cookedWeightG:800 });
  const a = forGrams(dry.per100, 180).kcal;
  const b = forGrams(saucy.per100, 180).kcal;
  near(a, 315, 1, "cooked down hard");
  near(b, 236, 1, "left saucy");
  assert.ok(a / b > 1.3, "±30%+ spread on an identically weighed plate");
});

test("batch scaling holds per-100g stable when everything scales", () => {
  const items = [
    { per100:m(30),  rawG:500, scalesWithBatch:true },  // veg
    { per100:m(884), rawG:15,  scalesWithBatch:true },  // oil — scales, per the answered question
  ];
  const one = recipePer100(items, { yieldFactor:0.9, batchScale:1 });
  const two = recipePer100(items, { yieldFactor:0.9, batchScale:2 });
  near(one.per100.kcal, two.per100.kcal, 0.01, "profile is batch-size invariant");
});

test("a pinned ingredient makes small batches richer — the reason the flag exists", () => {
  const items = [
    { per100:m(30),  rawG:500, scalesWithBatch:true  },
    { per100:m(884), rawG:15,  scalesWithBatch:false }, // oil by the spoonful regardless
  ];
  const half = recipePer100(items, { yieldFactor:0.9, batchScale:0.5 });
  const full = recipePer100(items, { yieldFactor:0.9, batchScale:1 });
  assert.ok(half.per100.kcal > full.per100.kcal * 1.15,
    "half batch, same spoon of oil → meaningfully denser");
});

test("batchTotals sums raw grams and macros", () => {
  const { macros, rawG } = batchTotals([
    { per100:m(100, 10), rawG:200, scalesWithBatch:true },
    { per100:m(884),     rawG:15,  scalesWithBatch:true },
  ]);
  assert.equal(rawG, 215);
  near(macros.kcal, 200 + 132.6, 0.1);
  near(macros.protein, 20, 0.01);
});

test("cooked weight of zero is rejected rather than producing Infinity", () => {
  assert.throws(() => recipePer100([{ per100:m(100), rawG:100, scalesWithBatch:true }],
    { cookedWeightG:0 }), /cooked weight/);
});

/* ── the energy engine, on an example person ─────────────────────
 * Male, 30, 175 cm, 80 kg, waist 38 in, neck 15 in. Not anyone's real numbers. */

test("US Navy body fat: waist 38, neck 15, 175 cm → 25.1%", () => {
  near(bodyFatNavy(38, 15, 175 / 2.54), 25.1, 0.1);
});

test("Mifflin-St Jeor: ~1,749 kcal", () => {
  near(bmrMifflin(80, 175, 30), 1749, 1);
});

test("Katch-McArdle sits ~85 kcal below Mifflin at this body fat", () => {
  const lean = 80 * (1 - 0.251);
  near(bmrKatch(lean), 1664, 1);
  assert.ok(bmrMifflin(80,175,30) - bmrKatch(lean) > 50, "they disagree, as documented");
});

test("ACSM reproduces both treadmill presets", () => {
  near(acsmWalkKcalMin(5.5, 8,  80), 10.3, 0.1, "preset 1");
  near(acsmWalkKcalMin(5.0, 15, 80), 13.7, 0.1, "preset 2");
});

test("net MET subtracts the resting portion BMR already counts", () => {
  const net   = metKcalNet(5.0, 80, 60);
  const gross = metKcalGross(5.0, 80, 60);
  near(net, 336, 1);
  near(gross, 420, 1);
  near(gross - net, 84, 1, "the overcount most trackers ship — 19% of a 450 deficit");
});

test("training and rest day TDEE from published sources", () => {
  // Lifting uses the 2024 Compendium (02054 = 3.5 MET for a normal
  // multi-exercise session); steps use ACSM's net walking cost. A 450 kcal
  // deficit "on paper" from older step/MET figures is really ~280 here —
  // which is why adaptive TDEE measures the real one.
  const bmr = bmrMifflin(80, 175, 30);
  near(bmr, 1749, 1, "Mifflin–St Jeor");
  const ex  = metKcalNet(3.5, 80, 60) + metKcalNet(7.4, 80, 15);
  near(ex, 344, 1, "lifting (Compendium 02054) + cardio");
  const perStep = kcalPerStep(175, 80);
  near(perStep, 0.0290, 0.0002, "ACSM net kcal per step");
  const train = tdee({ bmr, intakeKcal:2100, steps:6000, kcalPerStep:perStep, exerciseKcal:ex });
  const rest  = tdee({ bmr, intakeKcal:2100, steps:6000, kcalPerStep:perStep, exerciseKcal:0 });
  near(train, 2477, 1); near(rest, 2133, 1);

  const weekly = (days:number) => (days*(train-2100) + (7-days)*(rest-2100)) / 7;
  near(weekly(5), 279, 1, "5 training days at 2,100 kcal");
  assert.ok(weekly(5) < 450, "a 450 deficit needs a lower intake or more activity");
});

test("adaptive TDEE recovers true expenditure from intake + weight trend", () => {
  near(adaptiveTdee(1915, 0.85, 14), 2382, 1);
});

/* ── the nutrient list ──────────────────────────────────────── */

test("every nutrient flows through a recipe: per-100 g of the cooked dish", () => {
  const dal = { ...ZERO, kcal: 340, protein: 22, fiber: 15, potassium: 1100, calcium: 70, iron: 3.9, sodium: 17 };
  const { per100 } = recipePer100([{ per100: dal, rawG: 100, scalesWithBatch: true }], { cookedWeightG: 400 });
  assert.equal(per100.potassium, 275);
  assert.equal(per100.iron, 0.975);
  assert.equal(per100.fiber, 3.75);
});

test("rounding: mg nutrients whole, iron and grams to 0.1", () => {
  const r = round({ ...ZERO, kcal: 99.6, sodium: 12.4, potassium: 300.5, calcium: 10.2, iron: 1.26, satFat: 0.04 });
  assert.deepEqual([r.kcal, r.sodium, r.potassium, r.calcium, r.iron, r.satFat], [100, 12, 301, 10, 1.3, 0]);
});

test("macrosOf reads any row and treats missing values as 0; add and scale keep every key", () => {
  const x = macrosOf({ kcal: 50, iron: null });
  assert.equal(x.iron, 0); assert.equal(x.calcium, 0);
  const y = add(scale(x, 2), x);
  assert.equal(y.kcal, 150);
  assert.deepEqual(Object.keys(y).sort(), Object.keys(ZERO).sort());
});
