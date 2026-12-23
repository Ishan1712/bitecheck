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
