import { test } from "node:test";
import assert from "node:assert/strict";
import { variantsFor, areVariants, pickVariant } from "./variants";
import { RECIPES } from "../seed/recipes";

test("each sukka switches between its boneless and with-bone versions", () => {
  assert.deepEqual(variantsFor("recipe", "chicken-sukka")?.map(v => v.label),
    ["Boneless, Whole dish", "Boneless, Pieces, half masala", "With bone, Whole dish", "With bone, Pieces, half masala"]);
  const g = variantsFor("recipe", "mutton-sukka")!;
  assert.equal(pickVariant(g, "mutton-sukka", 1, "Pieces, half masala")!.targetId, "mutton-sukka-pieces");
  assert.equal(pickVariant(g, "mutton-sukka-pieces", 0, "Boneless")!.targetId, "mutton-sukka-boneless-pieces");
  assert.ok(areVariants("recipe", "mutton-sukka", "mutton-sukka-boneless"));
  assert.ok(!areVariants("recipe", "chicken-sukka", "mutton-sukka"), "never chicken into mutton");
  assert.equal(variantsFor("recipe", "chicken-bhaji"), null);
});

test("every version is a recipe in the seed", () => {
  const ids = new Set(RECIPES.map(r => r.id));
  for (const id of ["chicken-sukka", "chicken-sukka-bone", "mutton-sukka", "mutton-sukka-boneless",
                    "chicken-sukka-pieces", "chicken-sukka-bone-pieces", "mutton-sukka-pieces", "mutton-sukka-boneless-pieces"])
    assert.ok(ids.has(id), id);
});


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

test("chicken fry switches cut and method independently", () => {
  const g = variantsFor("recipe", "fried-chicken")!;
  assert.equal(g.length, 6);
  assert.equal(pickVariant(g, "fried-chicken", 1, "Tawa")!.targetId, "chicken-fry-boneless-tawa");
  assert.equal(pickVariant(g, "chicken-fry-boneless-tawa", 0, "Breast")!.targetId, "chicken-fry-breast-tawa");
  assert.equal(pickVariant(g, "chicken-fry-breast-tawa", 0, "With bone")!.targetId, "chicken-fry-bone-tawa");
  assert.equal(pickVariant(g, "chicken-fry-bone-tawa", 1, "Air-fried")!.targetId, "chicken-fry-bone-air");
  assert.ok(!areVariants("recipe", "fried-chicken", "fish-fry"));
});

import { CHICKEN_FRY_RECIPES } from "../seed/chicken";
import { FISH_RECIPES } from "../seed/fish";

test("every fish and chicken fry version is a seeded recipe", () => {
  const ids = new Set([...RECIPES, ...FISH_RECIPES, ...CHICKEN_FRY_RECIPES].map(r => r.id));
  for (const id of ["fish-fry", "fish-curry", "fried-chicken"])
    for (const v of variantsFor("recipe", id)!) assert.ok(ids.has(v.targetId), v.targetId);
});
