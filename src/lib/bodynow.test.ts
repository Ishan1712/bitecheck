import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyNow } from "./bodynow";

const near = (a: number | null, b: number, tol: number, what: string) =>
  assert.ok(a != null && Math.abs(a - b) <= tol, `${what}: ${a} not within ${tol} of ${b}`);

/* An example person — not anyone's real numbers. */
const X = { weightKg: 80, bodyfatPct: 25, heightCm: 175, waistIn: 36, targetBfPct: 14 };

test("lean and fat mass split the weight", () => {
  const b = bodyNow(X);
  near(b.leanKg, 60, 1e-9, "lean");
  near(b.fatKg, 20, 1e-9, "fat");
});
test("FFMI and its height-normalised form", () => {
  const b = bodyNow(X);
  near(b.ffmi, 60 / 1.75 ** 2, 1e-9, "ffmi");
  near(b.ffmiNorm, 60 / 1.75 ** 2 + 6.1 * 0.05, 1e-9, "normalised");
});
test("waist to height", () => near(bodyNow(X).whtr, 36 * 2.54 / 175, 1e-9, "whtr"));
test("goal weights keep lean mass", () => {
  const g = bodyNow(X).goals;
  assert.deepEqual(g.map(x => x.pct), [15, 14, 12]);
  for (const x of g) near(x.kg * (1 - x.pct / 100), 60, 1e-9, `lean at ${x.pct}%`);
});
test("no body fat → no lean mass or goals", () => {
  const b = bodyNow({ ...X, bodyfatPct: null });
  assert.equal(b.leanKg, null);
  assert.deepEqual(b.goals, []);
});
