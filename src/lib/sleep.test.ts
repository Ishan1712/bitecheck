import { test } from "node:test";
import assert from "node:assert/strict";
import { sleepMinutes, guessKind, hm, clockMin } from "./sleep";

test("a night across midnight", () => {
  assert.equal(sleepMinutes("23:30", "06:45"), 435);
  assert.equal(hm(435), "7 h 15 min");
});
test("a night that starts after midnight", () => assert.equal(sleepMinutes("01:10", "07:40"), 390));
test("an afternoon nap", () => {
  assert.equal(sleepMinutes("14:20", "15:05"), 45);
  assert.equal(guessKind("14:20"), "nap");
  assert.equal(hm(45), "45 min");
});
test("evening and small hours are the night's sleep", () => {
  assert.equal(guessKind("22:45"), "night");
  assert.equal(guessKind("02:00"), "night");
  assert.equal(guessKind("06:30"), "nap");
});
test("bad input", () => {
  assert.equal(sleepMinutes("7:00", "08:00"), null);
  assert.equal(sleepMinutes("24:00", "08:00"), null);
  assert.equal(sleepMinutes("08:00", "08:00"), null);
  assert.equal(clockMin("12:5"), null);
});
