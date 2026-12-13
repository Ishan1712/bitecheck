/* The recipe engine.
 *
 * Ingredients are stored per 100 g. A recipe sums its items, divides by the
 * COOKED batch weight, and yields a per-100 g profile for the cooked dish.
 * Logging multiplies that by whatever the scale says.
 *
 * The cooked weight is the number that cannot be derived — water leaves the
 * pot. Weighing your serving fixes HOW MUCH, never HOW CONCENTRATED.  */

/** Every nutrient the app tracks — per 100 g on ingredients, per serving on
 *  food_log. ONE list: add a nutrient here (plus its two columns) and the
 *  recipe engine, logging and totals all carry it. Grams, except sodium,
 *  potassium and calcium (mg) and iron (mg). */
export const NUTRIENTS = [
  "kcal", "protein", "carbs", "fat",
  "fiber", "sugar", "satFat", "sodium", "potassium", "calcium", "iron",
] as const;
export type NutrientKey = typeof NUTRIENTS[number];
export type Macros = Record<NutrientKey, number>;

const build = (f: (k: NutrientKey) => number) =>
  Object.fromEntries(NUTRIENTS.map(k => [k, f(k)])) as Macros;

export const ZERO: Macros = build(() => 0);

/** Pull the nutrient fields out of any row (ingredient, food_log, …). */
export const macrosOf = (row: Partial<Record<NutrientKey, number | null>>): Macros =>
  build(k => Number(row[k] ?? 0));

export const scale = (m: Macros, f: number): Macros => build(k => m[k] * f);
export const add = (a: Macros, b: Macros): Macros => build(k => a[k] + b[k]);

const DP: Record<NutrientKey, number> = {
  kcal: 0, protein: 1, carbs: 1, fat: 1, fiber: 1, sugar: 1, satFat: 1,
  sodium: 0, potassium: 0, calcium: 0, iron: 1,
};
export const round = (m: Macros): Macros => build(k => +m[k].toFixed(DP[k]));

type Per100 = Macros;
type Item = { per100: Per100; rawG: number; scalesWithBatch: boolean };

/** Total macros in one batch, at a given batch scale.
 *  batchScale=1 is the seeded batch. Ingredients with scalesWithBatch=false
 *  stay fixed — the spoon of oil that goes in regardless of pot size. */
export function batchTotals(items: Item[], batchScale = 1): { macros: Macros; rawG: number } {
  let macros = { ...ZERO }, rawG = 0;
  for (const it of items) {
    const g = it.scalesWithBatch ? it.rawG * batchScale : it.rawG;
    rawG += g;
    macros = add(macros, scale(it.per100, g / 100));
  }
  return { macros, rawG };
}

/** Per-100 g profile of the COOKED dish. */
export function recipePer100(
  items: Item[],
  opts: { cookedWeightG?: number; yieldFactor?: number; batchScale?: number },
): { per100: Macros; cookedG: number; rawG: number } {
  const { macros, rawG } = batchTotals(items, opts.batchScale ?? 1);
  const cookedG = opts.cookedWeightG != null
    ? opts.cookedWeightG * (opts.batchScale ?? 1)
    : rawG * (opts.yieldFactor ?? 1);
  if (cookedG <= 0) throw new Error("cooked weight must be > 0");
  return { per100: scale(macros, 100 / cookedG), cookedG, rawG };
}

/** What a weighed serving is worth. */
export const forGrams = (per100: Macros, grams: number): Macros => scale(per100, grams / 100);

/* ── energy engine ─────────────────────────────────────────────── */

/** US Navy circumference method, male, inches (Hodgdon & Beckett 1984;
 *  SEE ≈ 3.5%). Waist at the navel, neck just below the larynx. */
export const bodyFatNavy = (waistIn: number, neckIn: number, heightIn: number): number =>
  86.010 * Math.log10(waistIn - neckIn) - 70.041 * Math.log10(heightIn) + 36.76;

/** US Navy, female, inches — needs the hip too (widest point of the buttocks). */
export const bodyFatNavyFemale = (waistIn: number, hipIn: number, neckIn: number, heightIn: number): number =>
  163.205 * Math.log10(waistIn + hipIn - neckIn) - 97.684 * Math.log10(heightIn) - 78.387;

/** The right Navy equation for the sex on the profile, or null when a
 *  measurement it needs is missing. */
export function bodyFatFor(sex: "male" | "female", heightCm: number,
    m: { waistIn: number | null; neckIn: number | null; hipIn?: number | null }): number | null {
  const h = heightCm / 2.54;
  if (m.waistIn == null || m.neckIn == null) return null;
  if (sex === "male") return m.waistIn > m.neckIn ? bodyFatNavy(m.waistIn, m.neckIn, h) : null;
  if (m.hipIn == null || !(m.waistIn + m.hipIn > m.neckIn)) return null;
  return bodyFatNavyFemale(m.waistIn, m.hipIn, m.neckIn, h);
}

export const bmrMifflin = (kg: number, cm: number, age: number, male = true): number =>
  10*kg + 6.25*cm - 5*age + (male ? 5 : -161);

export const bmrKatch = (leanKg: number): number => 370 + 21.6 * leanKg;

/** ACSM walking equation. Valid 3–6.4 km/h. */
export function acsmWalkKcalMin(speedKmh: number, gradePct: number, kg: number): number {
  const mPerMin = speedKmh * 1000 / 60;
  const vo2 = 0.1*mPerMin + 1.8*mPerMin*(gradePct/100) + 3.5;
  return vo2 * kg / 1000 * 5;
}

/** NET of BMR. 1 MET *is* resting rate, and BMR already covers 24 h —
 *  using gross double-counts the resting portion. ~75 kcal on a lifting
 *  session, which is 17% of a 450 kcal deficit. */
export const metKcalNet = (met: number, kg: number, minutes: number): number =>
  (met - 1) * kg * 3.5 * minutes / 200;

export const metKcalGross = (met: number, kg: number, minutes: number): number =>
  met * kg * 3.5 * minutes / 200;

/** The 1 MET your body burns at rest, over `minutes`. This is the amount a
 *  treadmill console includes and bitecheck does not — BMR already covers it. */
export const restingKcal = (kg: number, minutes: number): number =>
  kg * 3.5 * minutes / 200;

export const tdee = (o: { bmr: number; intakeKcal: number; steps: number; kcalPerStep: number; exerciseKcal: number }) =>
  o.bmr + 0.10*o.intakeKcal + o.steps*o.kcalPerStep + o.exerciseKcal;

/** Adaptive TDEE. Discard the first 14 days; use a 28-day rolling window;
 *  feed it 7-day moving-average weights, never raw readings. */
export const adaptiveTdee = (meanIntake: number, weightLostKg: number, days: number): number =>
  meanIntake + (weightLostKg * 7700) / days;

/* ── steps ─────────────────────────────────────────────────────── */

/** Walking stride (one step) ≈ 0.415 × height — the standard pedometer
 *  estimate for men (0.413 for women). */
export const strideM = (heightCm: number, male = true) => (male ? 0.415 : 0.413) * heightCm / 100;

/** Net kcal per everyday step, from the same ACSM walking equation the
 *  treadmill uses: the horizontal cost is 0.1 mL O₂/kg per metre, so one
 *  step costs 0.1 × stride × kg mL O₂, at ~5 kcal per litre. Resting burn is
 *  already in BMR, so this is net.
 *    165 cm, 71 kg → ≈ 0.024 kcal/step (6,000 steps ≈ 147 kcal).
 *  Replaces a flat 0.045 kcal/step, which no source supports and which is
 *  ~1.8× this — it counted 6,000 steps as 270 kcal. */
export const kcalPerStep = (heightCm: number, kg: number, male = true) => 0.1 * strideM(heightCm, male) * kg * 5 / 1000;

/** Steps the phone counted during a treadmill walk: distance ÷ stride.
 *  60 min at 4.5 km/h for 165 cm ≈ 6,570 steps. */
export const treadmillSteps = (speedKmh: number, minutes: number, heightCm: number, male = true) =>
  Math.round(speedKmh * 1000 / 60 * minutes / strideM(heightCm, male));

/** The phone's step total already includes the treadmill walk (and any
 *  steps it counted while you played cricket), and each session is counted
 *  on its own — so those steps come out of the everyday-steps figure, or the
 *  same movement is paid for twice. */
export function everydaySteps(totalSteps: number,
    sessions: { kind: string; speedKmh: number | null; minutes: number; stepsInside?: number | null }[],
    heightCm: number, kg: number, male = true) {
  const onTreadmill = sessions
    .filter(s => s.kind === "treadmill" && s.speedKmh != null)
    .reduce((n, s) => n + treadmillSteps(s.speedKmh!, s.minutes, heightCm, male), 0);
  const inOtherSessions = sessions
    .filter(s => s.kind !== "treadmill")
    .reduce((n, s) => n + Math.max(0, s.stepsInside ?? 0), 0);
  const inSessions = onTreadmill + inOtherSessions;
  const counted = Math.max(0, totalSteps - inSessions);
  const perStep = kcalPerStep(heightCm, kg, male);
  return { total: totalSteps, onTreadmill, inSessions, counted, perStep, kcal: counted * perStep };
}
