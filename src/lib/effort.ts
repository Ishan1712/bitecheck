/* Making session calories respond to what was actually lifted.
 *
 * The tempting move is kcal = weight × reps × sets. It is wrong by ~6×:
 * mechanical work on the bar is only ~16% of the metabolic cost of lifting,
 * and no validated formula bridges the gap. So this module does three
 * separate, honest things instead of one dishonest one:
 *
 *   1. mechanicalWork  — real physics, reported as work (kJ), never as kcal
 *   2. inferSessionMet — picks a MET from how much you lifted, bounded to the
 *                        2024 Compendium's published range for resistance
 *                        training (3.5 light … 6.0 vigorous)
 *   3. attributeKcal   — splits the session's MET-derived total across
 *                        exercises by effort share
 *
 * Only (2) changes the calorie total, and it can only move within values
 * somebody actually measured. (3) is an allocation of a correct total, not a
 * new calorie model — the parts always sum to the whole.                    */

export type SetV = { reps: number; loadKg: number };
export type LoggedExercise = {
  exerciseId: string;
  name?: string;
  mechanic?: "compound" | "isolation" | null;
  /** Pull-ups, push-ups, dips: the body is the load, and any weight entered
   *  is ADDED to it. For everything else the load is what's on the bar or
   *  machine. Undefined (old callers) keeps the old "0 kg means bodyweight". */
  bodyweight?: boolean;
  sets: SetV[];
};

/** Library equipment → is the body itself the load? */
export const isBodyweight = (equipment: string | null | undefined) =>
  equipment == null || equipment === "body only";

/** Load actually moved in one set. Continuous in the weight entered, so
 *  adding weight can never look like less load (0 → 10 kg used to drop a
 *  bodyweight move from ~35 kg to 10 kg). */
export function effectiveLoadKg(ex: LoggedExercise, set: SetV, bodyKg = 70): number {
  if (ex.bodyweight === true) return bodyKg * 0.5 + set.loadKg;
  if (ex.bodyweight === false) return set.loadKg;
  return set.loadKg > 0 ? set.loadKg : bodyKg * 0.5;
}

const G = 9.81;
/** Bar travel per rep. Compounds move further than isolation work. */
const ROM_M = { compound: 0.50, isolation: 0.40 } as const;
/** Eccentric lowering costs roughly a third of the concentric lift. */
const ECCENTRIC = 1.33;
/** Gross mechanical efficiency of human muscle, ~20–25%. */
const EFFICIENCY = 0.22;

const rom = (m?: string | null) => (m === "isolation" ? ROM_M.isolation : ROM_M.compound);

/** Actual work done against gravity, in joules. Physically real — this is
 *  what you moved. It is NOT the calorie cost and is never displayed as one. */
export function mechanicalWorkJ(ex: LoggedExercise, bodyKg = 70): number {
  const d = rom(ex.mechanic);
  return ex.sets.reduce((j, s) => {
    // Bodyweight movements still do work: assume ~50% of bodyweight moves.
    const load = effectiveLoadKg(ex, s, bodyKg);
    return j + load * G * d * s.reps * ECCENTRIC;
  }, 0);
}

/** What that work would be in kcal if muscle were the whole story. Exposed
 *  only so the UI can show the reader why tonnage isn't used for calories. */
export const workKcal = (joules: number) => joules / EFFICIENCY / 4184;

export const totalVolumeKg = (ex: LoggedExercise) =>
  ex.sets.reduce((v, s) => v + s.reps * s.loadKg, 0);

/** Relative metabolic demand. Compounds recruit far more muscle mass per rep,
 *  so they carry more of the session's cost than tonnage alone suggests. */
export function effortScore(ex: LoggedExercise, bodyKg = 70): number {
  const compound = ex.mechanic !== "isolation";
  const massFactor = compound ? 1 : 0.65;
  return ex.sets.reduce((e, s) => {
    const load = effectiveLoadKg(ex, s, bodyKg);
    // Relative to bodyweight, so a 100 kg squat and a 10 kg raise don't sit
    // on wildly different scales.
    return e + s.reps * (load / bodyKg) * massFactor;
  }, 0);
}

/* 2024 Adult Compendium of Physical Activities, resistance training:
 *   02054  3.5  multiple exercises, 8–15 reps at varied resistance  ← a normal session
 *   02052  5.0  squats, deadlift, slow or explosive effort
 *   02050  6.0  free weight / machine, power lifting or body building, vigorous
 * Sessions read from your sets live in 3.5–6.0: a normal gym hour sits near
 * 3.5–4, and only heavy, dense work approaches 6. */
export const MET_LIGHT = 3.5;      // Compendium 02054 — normal multi-exercise session
export const MET_VIGOROUS = 6.0;   // Compendium 02050 — vigorous
/** Sets per minute at which a session counts as fully dense. 20 sets in 60
 *  minutes ≈ 0.33; half an hour of continuous work is about 0.5. */
const DENSE = 0.5;
/** Effort per minute (effortScore units) at which a session reads as fully
 *  vigorous. ~20 heavy compound sets of 8 at bodyweight in an hour is ≈2.7;
 *  a typical mixed hour of ~18 sets is ≈1.2. */
const HARD_EFFORT_PER_MIN = 3.0;

/** Session MET inferred from the exercises logged. Bounded to the published
 *  range — this cannot invent a value nobody measured.
 *
 *  Both inputs are TOTALS, so more work can only raise the MET:
 *   · intensity — total effort per minute. Compounds still count for more
 *     (effortScore weights isolation work at 0.65), but as extra effort, not
 *     as a share. The earlier version used the compound SHARE of the work,
 *     which meant heavier calf raises diluted it and LOWERED the calories.
 *   · density — sets per minute.                                          */
export function inferSessionMet(
  exercises: LoggedExercise[], minutes: number, bodyKg = 70,
): number {
  const sets = exercises.reduce((n, e) => n + e.sets.length, 0);
  if (!sets || minutes <= 0) return MET_LIGHT;

  const effort = exercises.reduce((t, e) => t + effortScore(e, bodyKg), 0);
  const intensity = Math.min(effort / minutes / HARD_EFFORT_PER_MIN, 1);
  const density = Math.min(sets / minutes / DENSE, 1);

  // Squared, so ordinary sessions stay near the Compendium's 3.5 for "normal"
  // and only genuinely heavy, dense work climbs toward 6.0. Still strictly
  // non-decreasing: more work can never lower it.
  //   typical hour (≈1.2 effort/min, 18 sets) → ≈4.1 · light hour → ≈3.7
  //   heavy hour (≈2.7 effort/min, 25 sets)   → ≈5.4
  const score = 0.6 * intensity + 0.4 * density;
  const span = MET_VIGOROUS - MET_LIGHT;              // 2.5
  const met = MET_LIGHT + span * score * score;
  return +Math.min(MET_VIGOROUS, Math.max(MET_LIGHT, met)).toFixed(2);
}

/** Split a session's already-correct net kcal across its exercises.
 *  The shares always sum to the total — this reallocates, it never inflates. */
export function attributeKcal(
  exercises: LoggedExercise[], sessionKcalNet: number, bodyKg = 70,
): { exerciseId: string; kcal: number; share: number }[] {
  const scores = exercises.map(e => ({ id: e.exerciseId, s: effortScore(e, bodyKg) }));
  const total = scores.reduce((t, x) => t + x.s, 0);
  if (total <= 0) {
    const even = exercises.length ? sessionKcalNet / exercises.length : 0;
    return exercises.map(e => ({ exerciseId: e.exerciseId, kcal: even, share: 1 / Math.max(exercises.length, 1) }));
  }
  return scores.map(x => ({
    exerciseId: x.id, kcal: sessionKcalNet * (x.s / total), share: x.s / total,
  }));
}
