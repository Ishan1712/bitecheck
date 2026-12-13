/* The starting plan, from the "You" screen. Pure — no I/O — so the screen
 * can preview it live as you type, and plan.test.ts can pin it.
 *
 *   burn/day  = BMR (Mifflin-St Jeor: weight, height, age, sex)
 *             + steps × kcal/step (stride from height and sex)
 *             + usual training, averaged over the week (Compendium METs)
 *             + digestion (10% of what you eat)
 *   eat/day   = burn − deficit. Digestion depends on what you eat, so:
 *               eat = (BMR + steps + training − deficit) ÷ 0.9
 *
 * This is the STARTING target. Once a few weeks of weigh-ins and food logs
 * exist, adaptive TDEE (Trends) measures your real burn and moves it. */

import { bmrMifflin, kcalPerStep, metKcalNet, acsmWalkKcalMin } from "./nutrition";
import { weightAtBodyFat, KCAL_PER_KG } from "./trend";

export type PlanInput = {
  sex: "male" | "female"; age: number; heightCm: number; weightKg: number;
  bodyfatPct: number | null; targetBfPct: number;
  stepsPerDay: number; trainDaysWeek: number; sessionMin: number; cricketMinWeek: number;
  treadmillMinWeek: number; treadmillKmh: number; treadmillGrade: number;
  deficit: number; proteinPerKg: number; fatPct: number;
};

/** Weights at Compendium 02054 (3.5 MET, a normal session) — the logged sets
 *  refine each real session; cricket is 15150 (4.8 MET). */
export const WEIGHTS_MET = 3.5, CRICKET_MET = 4.8;
/** Below this the target isn't offered without a warning (matches the
 *  adaptive engine's floor). */
export const FLOOR_KCAL = 1500;

/** Pace as a share of body weight per week (Helms 2014: 0.5–1 %/week keeps
 *  the most muscle) → daily deficit. */
export const deficitForPace = (pctPerWeek: number, kg: number) =>
  Math.round(pctPerWeek / 100 * kg * KCAL_PER_KG / 7);

export function planFor(i: PlanInput) {
  const male = i.sex === "male";
  const bmr = bmrMifflin(i.weightKg, i.heightCm, i.age, male);
  const steps = i.stepsPerDay * kcalPerStep(i.heightCm, i.weightKg, male);
  const training = (i.trainDaysWeek * metKcalNet(WEIGHTS_MET, i.weightKg, i.sessionMin)
                  + metKcalNet(CRICKET_MET, i.weightKg, i.cricketMinWeek)
                  // ACSM walking, net of the resting 1 MET — same as a logged session
                  + Math.max(0, acsmWalkKcalMin(i.treadmillKmh, i.treadmillGrade, i.weightKg) - i.weightKg * 3.5 / 200)
                    * i.treadmillMinWeek) / 7;
  const eatExact = (bmr + steps + training - i.deficit) / 0.9;
  const eat = Math.round(eatExact / 10) * 10;
  const digestion = 0.1 * eat;
  const burn = bmr + steps + training + digestion;

  const protein = Math.round(i.proteinPerKg * i.weightKg);
  const fat = Math.round(i.fatPct / 100 * eat / 9);
  const carbs = Math.max(0, Math.round((eat - protein * 4 - fat * 9) / 4));

  const kgPerWeek = i.deficit * 7 / KCAL_PER_KG;
  const pctPerWeek = kgPerWeek / i.weightKg * 100;
  const leanKg = i.bodyfatPct != null ? i.weightKg * (1 - i.bodyfatPct / 100) : null;
  const goalKg = i.bodyfatPct != null && i.bodyfatPct > i.targetBfPct
    ? weightAtBodyFat(i.weightKg, i.bodyfatPct, i.targetBfPct) : null;
  const weeks = goalKg != null && kgPerWeek > 0 ? (i.weightKg - goalKg) / kgPerWeek : null;

  const warnings: string[] = [];
  if (eat < FLOOR_KCAL) warnings.push(`That's below ${FLOOR_KCAL.toLocaleString("en-IN")} kcal — pick a slower pace.`);
  if (pctPerWeek > 1) warnings.push("Faster than 1% of body weight a week — more of the loss comes from muscle (Helms 2014).");
  if (carbs * 4 < 0.1 * eat) warnings.push("Protein and fat leave almost no room for carbs — lower one of them.");

  return {
    bmr, steps, training, digestion, burn, eat, protein, fat, carbs,
    kgPerWeek, pctPerWeek, leanKg, goalKg, weeks,
    /** protein per kg of lean mass — Helms 2014 suggests 2.3–3.1 in a deficit */
    proteinPerLeanKg: leanKg ? protein / leanKg : null,
    warnings,
  };
}
export type Plan = ReturnType<typeof planFor>;
