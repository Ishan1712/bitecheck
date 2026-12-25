/* What your latest weigh-in says about your body, worked out live from it.
 * Pure — no I/O — so bodynow.test.ts can pin it.
 *
 *   lean mass   = weight × (1 − body fat)              (US Navy body fat)
 *   FFMI        = lean kg ÷ height m²; "normalised" adds 6.1 × (1.8 − height m)
 *                 so short and tall people compare (Kouri 1995)
 *   waist÷height = waist ÷ height; under 0.5 is the healthy line (Ashwell 2012)
 *   goal weight = the weight at which body fat reaches the goal with lean mass
 *                 kept — lifting and 2 g/kg protein are what keep it. */

import { weightAtBodyFat } from "./trend";

export type BodyNowInput = {
  weightKg: number; bodyfatPct: number | null; heightCm: number; waistIn: number | null;
  targetBfPct: number;
};

export function bodyNow(i: BodyNowInput) {
  const m = i.heightCm / 100;
  const leanKg = i.bodyfatPct != null ? i.weightKg * (1 - i.bodyfatPct / 100) : null;
  const fatKg = leanKg != null ? i.weightKg - leanKg : null;
  const ffmi = leanKg != null ? leanKg / (m * m) : null;
  const ffmiNorm = ffmi != null ? ffmi + 6.1 * (1.8 - m) : null;
  const whtr = i.waistIn != null ? i.waistIn * 2.54 / i.heightCm : null;
  const bmi = i.weightKg / (m * m);
  const goals = i.bodyfatPct == null ? [] :
    [...new Set([i.targetBfPct, 15, 12])].filter(p => p < i.bodyfatPct!).sort((a, b) => b - a)
      .map(pct => {
        const kg = weightAtBodyFat(i.weightKg, i.bodyfatPct!, pct);
        return { pct, kg, toLose: i.weightKg - kg, fatKg: kg * pct / 100 };
      });
  return { leanKg, fatKg, ffmi, ffmiNorm, whtr, bmi, goals,
    /** waist (in) at which waist÷height is 0.5 */
    waistLineIn: i.heightCm * 0.5 / 2.54 };
}
