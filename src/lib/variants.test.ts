import { test } from "node:test";
import assert from "node:assert/strict";
import { variantsFor, areVariants } from "./variants";
import { RECIPES } from "../seed/recipes";

test("each sukka switches between its boneless and with-bone versions", () => {
  assert.deepEqual(variantsFor("recipe", "chicken-sukka")?.map(v => v.label), ["Boneless", "With bone"]);
  assert.ok(areVariants("recipe", "mutton-sukka", "mutton-sukka-boneless"));
  assert.ok(!areVariants("recipe", "chicken-sukka", "mutton-sukka"), "never chicken into mutton");
  assert.equal(variantsFor("recipe", "chicken-bhaji"), null);
});

test("every version is a recipe in the seed", () => {
  const ids = new Set(RECIPES.map(r => r.id));
  for (const id of ["chicken-sukka", "chicken-sukka-bone", "mutton-sukka", "mutton-sukka-boneless"])
    assert.ok(ids.has(id), id);
});

import { pickVariant } from "./variants";

test("fish fry switches fish and method independently", () => {
  const g = variantsFor("recipe", "fish-fry")!;
  assert.equal(g.length, 22);
  assert.equal(pickVariant(g, "fish-fry", 0, "Surmai")!.targetId, "fish-fry-surmai");          // keeps tawa
  assert.equal(pickVariant(g, "fish-fry-surmai", 1, "Air-fried")!.targetId, "fish-fry-surmai-air");
  assert.equal(pickVariant(g, "fish-fry-surmai-air", 0, "Pomfret")!.targetId, "fish-fry-pomfret-air");
  assert.ok(areVariants("recipe", "fish-fry", "fish-fry-bangda-air"));
  assert.ok(!areVariants("recipe", "fish-fry", "fish-curry-surmai"));
});
test("fish curry switches fish", () => {
  assert.equal(variantsFor("recipe", "fish-curry-rohu")!.length, 11);
});
