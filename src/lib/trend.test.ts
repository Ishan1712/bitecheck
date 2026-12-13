import { test } from "node:test";
import assert from "node:assert/strict";
import {
  movingAverage, linearFit, weightTrend, weightAtBodyFat, projectDate, plannedKgPerWeek,
  estimateTdee, suggestTarget, carbsFor, type DayIntake, type WeighIn,
} from "./trend";
import { bodyFatNavy } from "./nutrition";
import { shiftDate, weekStart, today, daysBetween } from "./date";

const near = (a: number, b: number, tol: number, what = "") =>
  assert.ok(Math.abs(a - b) <= tol, `${what}: expected ~${b}, got ${a.toFixed(3)}`);

/* Deterministic pseudo-random scatter in [−amp, amp], so tests never flake.
 * (The fractional-part hash, not a bare sine — a sine is a smooth wave, and a
 * wave over a 28-day window looks like a trend.) */
const jitter = (i: number, amp: number) => {
  const x = Math.sin((i + 1) * 12.9898) * 43758.5453;
  return amp * (2 * (x - Math.floor(x)) - 1);
};

/* ── Phase 4 ──────────────────────────────────────────────────── */

test("body fat for an example person: 38 in waist, 15 in neck, 175 cm → 25.1%", () => {
  near(bodyFatNavy(38, 15, 175 / 2.54), 25.1, 0.1, "US Navy");
});

test("the 14% goal weight is 69.7 kg when lean mass is held", () => {
  // 80 kg at 25.1% → 59.9 kg lean → 69.7 kg at 14%.
  near(weightAtBodyFat(80, 25.1, 14), 69.67, 0.05, "goal weight");
});

test("450 kcal/day is 0.41 kg/week, and 10 kg takes ~24–26 weeks", () => {
  near(plannedKgPerWeek(450), -0.409, 0.001, "rate");
  const p = projectDate("2026-12-14", 80, 70, plannedKgPerWeek(450))!;
  near(p.weeks, 24.4, 0.1, "weeks");
});

test("projection refuses to promise a date when the trend is flat or rising", () => {
  assert.equal(projectDate("2026-12-14", 80, 70, 0), null);
  assert.equal(projectDate("2026-12-14", 80, 70, 0.2), null);
  assert.deepEqual(projectDate("2026-12-14", 69, 70, -0.4), { date: "2026-12-14", weeks: 0 });
});

test("7-day average uses only the trailing week", () => {
  const pts: WeighIn[] = [
    { date: "2026-12-01", kg: 72 }, { date: "2026-12-04", kg: 71 },
    { date: "2026-12-07", kg: 70 }, { date: "2026-12-10", kg: 69 },
  ];
  const ma = movingAverage(pts);
  assert.equal(ma[0].avg, 72);
  assert.equal(ma[2].avg, (72 + 71 + 70) / 3);     // 1st..7th inclusive
  assert.equal(ma[3].avg, (71 + 70 + 69) / 3);     // 4th..10th — the 1st has dropped out
  assert.equal(ma[3].n, 3);
});

test("linear fit recovers an exact slope with zero error", () => {
  const f = linearFit([0, 1, 2, 3], [10, 8, 6, 4])!;
  assert.equal(f.slope, -2);
  near(f.se, 0, 1e-9, "se");
});

test("weight trend is in kg/week and its error shrinks with more readings", () => {
  const mk = (every: number, days: number): WeighIn[] => {
    const out: WeighIn[] = [];
    for (let d = 0; d <= days; d += every)
      out.push({ date: shiftDate("2026-10-01", d), kg: 80 - 0.41 / 7 * d + jitter(d, 0.6) });
    return out;
  };
  const daily = weightTrend(mk(1, 28))!, weekly = weightTrend(mk(7, 28))!;
  near(daily.kgPerWeek, -0.41, 0.12, "daily slope");
  assert.ok(daily.seKgPerWeek < weekly.seKgPerWeek, "daily readings give a tighter trend");
});

/* ── Phase 5 ──────────────────────────────────────────────────── */

/** A synthetic history: eat `intake`, burn `trueTdee`, weigh every `every` days. */
function history(o: { days: number; intake: number; trueTdee: number; every: number; noise: number;
                      start?: string; skip?: (i: number) => boolean }) {
  const start = o.start ?? "2026-09-07";        // a Monday
  const days: DayIntake[] = [], w: WeighIn[] = [];
  let kg = 80;
  for (let i = 0; i < o.days; i++) {
    const date = shiftDate(start, i);
    days.push({ date, kcal: o.skip?.(i) ? null : o.intake, modelledTdee: 2400 });
    kg -= (o.trueTdee - o.intake) / 7700;
    if (i % o.every === 0) w.push({ date, kg: kg + jitter(i, o.noise) });
  }
  return { days, w, start, weekOf: shiftDate(start, o.days) };
}

test("adaptive TDEE recovers the true burn from intake and the scale", () => {
  // You log 1,950 but actually burn 2,550 — the recipes undercount, say.
  const clean = history({ days: 63, intake: 1950, trueTdee: 2550, every: 1, noise: 0 });
  const c = estimateTdee(clean.days, clean.w, clean.weekOf, clean.start);
  assert.equal(c.status, "ok", c.note);
  assert.equal(c.windowDays, 28, "daily weigher → 28-day window");
  near(c.adaptiveTdee, 2550, 0.5, "exact on noise-free data");
  near(c.slopeKgWeek, -600 * 7 / 7700, 1e-6, "slope");

  // With ±0.3 kg scatter the reading moves — but by no more than the band it
  // reports, which is the promise the UI makes when it shows "± N kcal".
  const noisy = history({ days: 63, intake: 1950, trueTdee: 2550, every: 1, noise: 0.3 });
  const e = estimateTdee(noisy.days, noisy.w, noisy.weekOf, noisy.start);
  assert.equal(e.status, "ok", e.note);
  assert.ok(e.bandKcal < 60, `band ${e.bandKcal}`);
  assert.ok(Math.abs(e.adaptiveTdee - 2550) <= 3.5 * e.bandKcal,
    `error ${Math.round(e.adaptiveTdee - 2550)} outside 3.5 × ±${Math.round(e.bandKcal)}`);
});

test("the first 14 days are discarded", () => {
  const h = history({ days: 20, intake: 1950, trueTdee: 2400, every: 1, noise: 0.3 });
  const e = estimateTdee(h.days, h.w, h.weekOf, h.start);
  assert.equal(e.status, "insufficient");
  assert.match(e.note, /discarded|usable/);
});

test("weekly weigh-ins get the 56-day window and a wider band", () => {
  const h = history({ days: 84, intake: 1950, trueTdee: 2400, every: 7, noise: 0.6 });
  const d = history({ days: 84, intake: 1950, trueTdee: 2400, every: 1, noise: 0.6 });
  const ew = estimateTdee(h.days, h.w, h.weekOf, h.start);
  const ed = estimateTdee(d.days, d.w, d.weekOf, d.start);
  assert.equal(ew.windowDays, 56);
  assert.equal(ed.windowDays, 28);
  assert.ok(ew.weighIns <= 9);
  assert.ok(ew.bandKcal > ed.bandKcal * 0.9, "fewer readings can't be more certain");
});

test("unlogged days are gaps, not zero-calorie days", () => {
  // Every 4th day unlogged: the mean must still be 1,950, not 1,462.
  const h = history({ days: 63, intake: 1950, trueTdee: 2400, every: 1, noise: 0.2, skip: i => i % 4 === 0 });
  const e = estimateTdee(h.days, h.w, h.weekOf, h.start);
  near(e.meanIntake, 1950, 0.01, "mean intake");
  assert.equal(e.loggedDays, 21);
});

test("too many unlogged days blocks the reading instead of inventing a metabolism", () => {
  const h = history({ days: 63, intake: 1950, trueTdee: 2400, every: 1, noise: 0.2, skip: i => i % 2 === 0 });
  const e = estimateTdee(h.days, h.w, h.weekOf, h.start);
  assert.equal(e.status, "insufficient");
  assert.match(e.note, /logged on/);
});

test("the current week never enters the window", () => {
  const h = history({ days: 66, intake: 1950, trueTdee: 2400, every: 1, noise: 0.2 });
  const weekOf = shiftDate(h.start, 65);                      // a Wednesday
  const e = estimateTdee(h.days, h.w, weekOf, h.start);
  assert.equal(e.windowEnd, shiftDate(weekStart(weekOf), -1));
  assert.ok(e.windowEnd < weekOf);
});

test("target moves toward TDEE − deficit, at most 150 kcal a week, never below 1,500", () => {
  assert.equal(suggestTarget(2550, 450, 1950), 2100);          // ideal 2,100, within one step
  assert.equal(suggestTarget(2800, 450, 1950), 2100);          // ideal 2,350, capped at +150
  assert.equal(suggestTarget(2000, 450, 1950), 1800);          // ideal 1,550, capped at −150
  assert.equal(suggestTarget(1800, 450, 1600), 1500);          // floor
});

test("carbs absorb calorie changes; protein and fat hold", () => {
  assert.equal(carbsFor(1950, 145, 55), 219);
  assert.equal(carbsFor(2100, 145, 55), 256);
});

/* ── dates ─────────────────────────────────────────────────────── */

test("today() is the app's time zone, not the server's UTC clock", () => {
  // 23:30 UTC on 12 Dec is 05:00 on 13 Dec in India.
  assert.equal(today(new Date(Date.UTC(2026, 11, 12, 23, 30))), "2026-12-13");
  // 18:00 UTC is still 23:30 the same day in India.
  assert.equal(today(new Date(Date.UTC(2026, 11, 12, 18, 0))), "2026-12-12");
});

test("daysBetween is whole calendar days", () => {
  assert.equal(daysBetween("2026-02-27", "2026-03-01"), 2);
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
});

/* ── steps: the treadmill is not counted twice ─────────────────── */
import { treadmillSteps, everydaySteps, kcalPerStep, strideM, acsmWalkKcalMin, metKcalNet } from "./nutrition";

test("60 min at 4.5 km/h is ~6,200 steps for 175 cm", () => {
  near(treadmillSteps(4.5, 60, 175), 6196, 5, "steps");
});

test("treadmill steps come out of the phone's total before NEAT", () => {
  const s = everydaySteps(12000, [{ kind: "treadmill", speedKmh: 4.5, minutes: 60 }], 175, 80);
  const t = treadmillSteps(4.5, 60, 175);
  assert.equal(s.onTreadmill, t);
  assert.equal(s.counted, 12000 - t);
  near(s.kcal, (12000 - t) * s.perStep, 0.01, "NEAT kcal");
  near(t * s.perStep, 180, 1, "kcal that used to be counted twice");
});

test("lifting doesn't reduce steps, and the result never goes negative", () => {
  assert.equal(everydaySteps(5000, [{ kind: "lifting", speedKmh: null, minutes: 60 }], 175, 80).counted, 5000);
  assert.equal(everydaySteps(2000, [{ kind: "treadmill", speedKmh: 5.5, minutes: 60 }], 175, 80).counted, 0);
});

test("cricket: steps the phone counted during the game come out too; phone in the bag takes none", () => {
  const tread = treadmillSteps(5.5, 15, 175);
  const both = everydaySteps(14000, [
    { kind: "treadmill", speedKmh: 5.5, minutes: 15 },
    { kind: "cricket", speedKmh: null, minutes: 120, stepsInside: 4200 },
  ], 175, 80);
  assert.equal(both.onTreadmill, tread);
  assert.equal(both.inSessions, tread + 4200);
  assert.equal(both.counted, 14000 - tread - 4200);
  const bag = everydaySteps(6000, [{ kind: "cricket", speedKmh: null, minutes: 120, stepsInside: null }], 175, 80);
  assert.equal(bag.counted, 6000);
});

test("2 h of cricket at 80 kg is 4.8 MET net of rest: ~640 kcal", () => {
  near(metKcalNet(4.8, 80, 120), 3.8 * 3.5 * 80 / 200 * 120, 1e-9, "formula");
  near(metKcalNet(4.8, 80, 120), 638, 1, "kcal");
});

test("a step costs the same as a metre of treadmill walking would, per step", () => {
  // Everyday steps and the treadmill now share one equation: on the flat,
  // ACSM's net cost for one stride must equal kcalPerStep.
  const kg = 80, cm = 175, mPerMin = 80;
  const netPerMin = acsmWalkKcalMin(mPerMin * 60 / 1000, 0, kg) - kg * 3.5 / 200;
  near(netPerMin / (mPerMin / strideM(cm)), kcalPerStep(cm, kg), 1e-9, "per step");
});
