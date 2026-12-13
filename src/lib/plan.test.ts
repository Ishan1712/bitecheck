import { test } from "node:test";
import assert from "node:assert/strict";
import { planFor, deficitForPace, type PlanInput } from "./plan";
import { bodyFatFor, bodyFatNavyFemale, bmrMifflin, strideM } from "./nutrition";

const near = (a: number, b: number, tol: number, what: string) =>
  assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} not within ${tol} of ${b}`);

/* An example person — not anyone's real numbers. */
const ME: PlanInput = {
  sex: "male", age: 30, heightCm: 175, weightKg: 80, bodyfatPct: 25.1, targetBfPct: 14,
  stepsPerDay: 6000, trainDaysWeek: 5, sessionMin: 60, cricketMinWeek: 120,
  treadmillMinWeek: 75, treadmillKmh: 5.5, treadmillGrade: 8,
  deficit: 450, proteinPerKg: 2.0, fatPct: 25,
};

test("BMR is Mifflin-St Jeor: 80 kg, 175 cm, 30, male ≈ 1,749", () => {
  near(planFor(ME).bmr, 1748.75, 0.1, "bmr");
  near(bmrMifflin(80, 175, 30, false), 1748.75 - 166, 0.1, "female is 166 lower");
});

test("eat = burn − deficit, with digestion at 10% of what's eaten", () => {
  const p = planFor(ME);
  near(p.burn - p.eat, 450, 6, "deficit holds after rounding to 10");
  near(p.digestion, 0.1 * p.eat, 1e-9, "TEF");
  assert.equal(p.eat % 10, 0);
});

test("macros: protein by body weight, fat by share, carbs fill the rest", () => {
  const p = planFor(ME);
  assert.equal(p.protein, 160);                         // 2.0 × 80
  near(p.fat * 9 / p.eat, 0.25, 0.01, "fat share");
  near(p.protein * 4 + p.carbs * 4 + p.fat * 9, p.eat, 6, "macros add up to the target");
});

test("goal weight holds lean mass: 25.1% → 14% at 80 kg is ~69.7 kg", () => {
  near(planFor(ME).goalKg!, 69.67, 0.05, "goal kg");
});

test("pace: 0.5% a week of 80 kg is 440 kcal/day; a 450 deficit is ~0.51%", () => {
  assert.equal(deficitForPace(0.5, 80), 440);
  near(planFor(ME).pctPerWeek, 0.511, 0.005, "%/week");
});

test("warnings: too fast, or under the floor", () => {
  const fast = planFor({ ...ME, deficit: 1100 });
  assert.ok(fast.warnings.some(w => w.includes("1%")));
  assert.ok(fast.warnings.some(w => w.includes("1,500")));
  assert.equal(planFor(ME).warnings.length, 0);
});

test("more training or steps never lowers the target", () => {
  const base = planFor(ME).eat;
  assert.ok(planFor({ ...ME, cricketMinWeek: 240 }).eat > base);
  assert.ok(planFor({ ...ME, stepsPerDay: 9000 }).eat > base);
  assert.ok(planFor({ ...ME, cricketMinWeek: 0, treadmillMinWeek: 0 }).eat < base);
});

test("US Navy female needs hip; male ignores it", () => {
  // 165 cm woman, waist 30, hip 38, neck 13 in → ~28.6%
  near(bodyFatNavyFemale(30, 38, 13, 165 / 2.54), 28.6, 0.2, "female");
  assert.equal(bodyFatFor("female", 165, { waistIn: 30, neckIn: 13, hipIn: null }), null);
  near(bodyFatFor("male", 175, { waistIn: 38, neckIn: 15 })!, 25.1, 0.2, "male 25.1%");
});

test("stride: 0.415 × height for men, 0.413 for women", () => {
  near(strideM(175), 0.726, 0.001, "male");
  near(strideM(175, false), 0.723, 0.001, "female");
});
