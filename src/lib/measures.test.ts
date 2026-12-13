import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTAINERS, measurableFor, containersFor, gramsFor, fraction } from "./measures";

const near = (a: number, b: number, tol: number, what: string) =>
  assert.ok(Math.abs(a - b) <= tol, `${what}: expected ~${b}, got ${a}`);
const ml = (id: string) => CONTAINERS.find(c => c.id === id)!.ml;

test("spoons are the metric standard: 5 ml and 15 ml", () => {
  assert.equal(ml("tsp"), 5);
  assert.equal(ml("tbsp"), 15);
});

test("spoon weights match published references", () => {
  near(gramsFor(5, measurableFor("ingredient", "sugar")!.density), 4.2, 0.05, "sugar per tsp");
  near(gramsFor(14.8, measurableFor("ingredient", "groundnut-oil")!.density), 13.6, 0.1, "oil per US tbsp");
  near(gramsFor(14.8, measurableFor("ingredient", "pintola-pb")!.density), 16, 0.1, "peanut butter per US tbsp");
});

test("a 200 ml glass of milk is 206 g, not 200", () => {
  near(gramsFor(200, measurableFor("ingredient", "toned-milk")!.density), 206, 0.01, "milk");
});

test("drinks get cups and glasses; oil and sugar only get spoons", () => {
  const milk = containersFor(measurableFor("ingredient", "toned-milk")!).map(c => c.id);
  assert.ok(milk.includes("tumbler") && milk.includes("mug") && milk.includes("tsp"));
  const oil = containersFor(measurableFor("ingredient", "groundnut-oil")!).map(c => c.id);
  assert.deepEqual(oil, ["tsp", "tbsp"]);
  assert.equal(measurableFor("recipe", "dal-toor")?.kind, "bowl");
  assert.equal(measurableFor("recipe", "chicken-sukka"), null, "solid dishes are weighed, not measured");
});

test("your own cups come first, and never appear as spoons", () => {
  const mine = [{ id: "m1", label: "Blue mug", ml: 280, shape: "mug" as const, hint: "" }];
  assert.equal(containersFor(measurableFor("recipe", "coffee")!, mine)[0].label, "Blue mug");
  assert.ok(!containersFor(measurableFor("ingredient", "sugar")!, mine).some(c => c.id === "m1"));
});

test("quarter-step amounts read as fractions", () => {
  assert.equal(fraction(0.25), "¼");
  assert.equal(fraction(1), "1");
  assert.equal(fraction(1.5), "1½");
  assert.equal(fraction(2.75), "2¾");
});
