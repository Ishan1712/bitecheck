/* Phase 4 + 5 math. No I/O, fully tested in trend.test.ts.
 *
 * The plan's problem in one line: at a 450 kcal deficit you lose ~0.41 kg of
 * fat a week, and day-to-day scale noise is ~0.6 kg. Any single reading is
 * mostly noise. Everything here is about extracting the trend honestly. */

import { daysBetween, shiftDate, weekStart } from "./date";

export const KCAL_PER_KG = 7700;

export type WeighIn = { date: string; kg: number };

/* ── Phase 4: trend ─────────────────────────────────────────────── */

/** Trailing 7-day mean at each weigh-in: the mean of every reading in
 *  [date−6, date]. Daily weighers get a ~√7 noise cut; weekly weighers get
 *  their single reading back with n=1, which the UI says out loud. */
export function movingAverage(points: WeighIn[], windowDays = 7) {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map(p => {
    const from = shiftDate(p.date, -(windowDays - 1));
    const inWin = sorted.filter(q => q.date >= from && q.date <= p.date);
    return { date: p.date, kg: p.kg, avg: inWin.reduce((s, q) => s + q.kg, 0) / inWin.length, n: inWin.length };
  });
}

/** Ordinary least squares of y on x. `se` is the standard error of the slope —
 *  the honest "how sure are we" number, undefined below 3 points. */
export function linearFit(xs: number[], ys: number[]) {
  const n = xs.length;
  if (n < 2) return null;
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let sse = 0;
  for (let i = 0; i < n; i++) sse += (ys[i] - (intercept + slope * xs[i])) ** 2;
  const se = n > 2 ? Math.sqrt(sse / (n - 2) / sxx) : Infinity;
  return { slope, intercept, se, n };
}

/** Weight trend in kg/week over the given weigh-ins. Regression on the raw
 *  readings uses every reading equally whether you weigh daily or weekly;
 *  smoothing first and then regressing would count daily readings ~7 times. */
export function weightTrend(points: WeighIn[]) {
  if (points.length < 2) return null;
  const origin = points[0].date;
  const fit = linearFit(points.map(p => daysBetween(origin, p.date)), points.map(p => p.kg));
  if (!fit) return null;
  return { kgPerWeek: fit.slope * 7, seKgPerWeek: fit.se * 7, n: fit.n,
           spanDays: daysBetween(points[0].date, points[points.length - 1].date) };
}

/** US Navy body fat is the body-composition signal; this turns it into a
 *  weight. Holding lean mass constant (protein at 2 g/kg plus lifting is the
 *  plan's defence of it), the weight at which body fat reaches the target. */
export const weightAtBodyFat = (kg: number, bfPct: number, targetPct: number) =>
  kg * (1 - bfPct / 100) / (1 - targetPct / 100);

/** When you reach `targetKg` at `kgPerWeek` (negative = losing). null when
 *  the trend isn't heading there. */
export function projectDate(fromDate: string, currentKg: number, targetKg: number, kgPerWeek: number) {
  const toGo = currentKg - targetKg;
  if (toGo <= 0) return { date: fromDate, weeks: 0 };
  if (!(kgPerWeek < 0)) return null;
  const weeks = toGo / -kgPerWeek;
  if (weeks > 520) return null;                       // ten years out is "not heading there"
  return { date: shiftDate(fromDate, Math.round(weeks * 7)), weeks };
}

/** The plan's rate: a daily deficit as pure fat, in kg/week (negative). */
export const plannedKgPerWeek = (deficitKcal: number) => -deficitKcal * 7 / KCAL_PER_KG;

/* ── Phase 5: adaptive TDEE ────────────────────────────────────────
 *
 * Energy balance, read backwards: if you ate I kcal/day and the scale trend
 * fell S kg/day, you must have burned I + S·7700 kcal/day. That number
 * includes every error the recipes carry — oil, batch weights, restaurant
 * guesses — because it's measured against your body, not computed from them.
 *
 * Rules:
 *  · discard the first 14 days (glycogen and water, not fat)
 *  · 28-day window for daily weighers; weekly weighers chose a noisier signal,
 *    so they get 56 days and wider bands, shown honestly
 *  · a day with no food logged is a GAP, never a zero-calorie day          */

export type DayIntake = { date: string; kcal: number | null; modelledTdee: number };

export type Estimate = {
  windowStart: string; windowEnd: string; windowDays: number;
  loggedDays: number; weighIns: number;
  meanIntake: number; slopeKgWeek: number;
  adaptiveTdee: number; bandKcal: number; modelledTdee: number;
  status: "ok" | "wide" | "insufficient";
  note: string;
};

export const ESTIMATE_RULES = {
  discardDays: 14,
  dailyWindow: 28,
  weeklyWindow: 56,
  minWindowDays: 21,
  minWeighIns: 3,
  minSpanDays: 14,
  minCoverage: 0.7,      // share of window days with food logged
  okBandKcal: 150,       // ± kcal/day at which a reading may move the target
};

/** One adaptive-TDEE reading for the weeks before `weekOf` (Monday). The
 *  current week is never included — a half-logged week would drag the mean. */
export function estimateTdee(
  days: DayIntake[], weighIns: WeighIn[], weekOf: string, firstDay: string | null,
): Estimate {
  const R = ESTIMATE_RULES;
  const end = shiftDate(weekStart(weekOf), -1);         // the Sunday just gone
  const blank = (note: string, start = end): Estimate => ({
    windowStart: start, windowEnd: end, windowDays: Math.max(0, daysBetween(start, end) + 1),
    loggedDays: 0, weighIns: 0, meanIntake: 0, slopeKgWeek: 0,
    adaptiveTdee: 0, bandKcal: 0, modelledTdee: 0, status: "insufficient", note,
  });
  if (!firstDay) return blank("Nothing logged yet.");

  const usable = shiftDate(firstDay, R.discardDays);
  if (usable > end) {
    return blank(`The first ${R.discardDays} days are discarded — early loss is glycogen and water. ` +
                 `Readings start the week after ${usable}.`);
  }

  // Weigh-in density over the last 28 days decides the window length.
  const recent = weighIns.filter(w => w.date > shiftDate(end, -R.dailyWindow) && w.date <= end);
  const daily = recent.length >= 4 * (R.dailyWindow / 7);
  const length = daily ? R.dailyWindow : R.weeklyWindow;
  const start = [shiftDate(end, -(length - 1)), usable].sort().at(-1)!;
  const windowDays = daysBetween(start, end) + 1;
  if (windowDays < R.minWindowDays) {
    return blank(`Only ${windowDays} usable days so far; a reading needs ${R.minWindowDays}.`, start);
  }

  const inWin = days.filter(d => d.date >= start && d.date <= end);
  const logged = inWin.filter(d => d.kcal != null && d.kcal > 0);
  const w = weighIns.filter(x => x.date >= start && x.date <= end).sort((a, b) => a.date.localeCompare(b.date));
  const base = { windowStart: start, windowEnd: end, windowDays, loggedDays: logged.length, weighIns: w.length };

  const coverage = logged.length / windowDays;
  const trend = weightTrend(w);
  const meanIntake = logged.length ? logged.reduce((s, d) => s + d.kcal!, 0) / logged.length : 0;
  const modelled = logged.length ? logged.reduce((s, d) => s + d.modelledTdee, 0) / logged.length : 0;

  if (coverage < R.minCoverage) {
    return { ...base, meanIntake, modelledTdee: modelled, slopeKgWeek: trend?.kgPerWeek ?? 0,
             adaptiveTdee: 0, bandKcal: 0, status: "insufficient",
             note: `Food logged on ${logged.length} of ${windowDays} days. Below ${Math.round(R.minCoverage*100)}%, ` +
                   `the missing meals would be read as a faster metabolism.` };
  }
  if (!trend || w.length < R.minWeighIns || trend.spanDays < R.minSpanDays) {
    return { ...base, meanIntake, modelledTdee: modelled, slopeKgWeek: 0, adaptiveTdee: 0, bandKcal: 0,
             status: "insufficient",
             note: `${w.length} weigh-in${w.length === 1 ? "" : "s"} in the window; a trend needs ` +
                   `${R.minWeighIns} spread over ${R.minSpanDays}+ days.` };
  }

  const slopePerDay = trend.kgPerWeek / 7;
  const adaptive = meanIntake - slopePerDay * KCAL_PER_KG;
  const band = Number.isFinite(trend.seKgPerWeek) ? trend.seKgPerWeek / 7 * KCAL_PER_KG : Infinity;
  const ok = band <= R.okBandKcal;
  return {
    ...base, meanIntake, slopeKgWeek: trend.kgPerWeek, adaptiveTdee: adaptive,
    bandKcal: Number.isFinite(band) ? band : 9999, modelledTdee: modelled,
    status: ok ? "ok" : "wide",
    note: ok
      ? `${daily ? "Daily" : "Weekly"} weigh-ins over ${windowDays} days.`
      : `Trend still noisy (±${Math.round(band)} kcal/day). ${daily
          ? "Another week or two of daily weigh-ins narrows it."
          : "Weekly weigh-ins converge in 8–10 weeks; daily ones in 3–4."}`,
  };
}

/** The new daily intake target from an estimate: adaptive TDEE minus the
 *  planned deficit, moved at most `maxStep` kcal per week and never below the
 *  floor — one noisy reading should nudge the target, not yank it. */
export function suggestTarget(adaptiveTdee: number, deficit: number, currentKcal: number,
                              opts = { maxStep: 150, floor: 1500 }) {
  const ideal = adaptiveTdee - deficit;
  const stepped = Math.max(currentKcal - opts.maxStep, Math.min(currentKcal + opts.maxStep, ideal));
  return Math.max(opts.floor, Math.round(stepped / 10) * 10);
}

/** Protein and fat targets stay fixed (they protect lean mass and hormones);
 *  carbohydrate absorbs every change in the calorie target. */
export const carbsFor = (kcal: number, proteinG: number, fatG: number) =>
  Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
