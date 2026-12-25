import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanBands, bandsLb, bandsKg, bandsLabel, parseBands, joinBands } from "./bands";

test("bands held together add up", () => {
  assert.equal(bandsLb(["red", "black"]), 50);
  assert.equal(bandsKg(["red", "black"]), 22.7);
  assert.equal(bandsLb(["yellow", "green", "red", "blue", "black"]), 100);
});
test("one band", () => {
  assert.equal(bandsKg(["yellow"]), 4.5);
  assert.equal(bandsLabel(["green"]), "Green · 15 lb");
});
test("cleaned: unknown dropped, no repeats, lightest first", () => {
  assert.deepEqual(cleanBands(["black", "pink", "red", "black"]), ["red", "black"]);
  assert.equal(bandsLabel(cleanBands(["black", "red"])), "Red + Black · 50 lb");
});
test("stored as text", () => {
  assert.deepEqual(parseBands(joinBands(["red", "blue"])), ["red", "blue"]);
  assert.equal(parseBands(null), null);
});
