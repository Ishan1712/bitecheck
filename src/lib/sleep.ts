/* Sleep from two clock times. You type when you fell asleep and when you
 * woke; the length is the time between them, across midnight when the wake
 * time is "earlier" (23:30 → 06:45 is 7 h 15 min). Pure, so the form can
 * preview it as you type and sleep.test.ts can pin it. */

export type SleepKind = "night" | "nap";

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** "23:40" → minutes after midnight; null when it isn't a 24-hour time. */
export function clockMin(s: string): number | null {
  const m = HHMM.exec(s.trim());
  return m ? +m[1] * 60 + +m[2] : null;
}

/** Minutes asleep. Equal times would mean 0 or 24 hours — neither is a sleep. */
export function sleepMinutes(start: string, end: string): number | null {
  const a = clockMin(start), b = clockMin(end);
  if (a == null || b == null || a === b) return null;
  return (b - a + 1440) % 1440;
}

/** Fell asleep in the evening or the small hours → the night's sleep;
 *  otherwise a daytime nap. You can switch it if your hours are unusual. */
export function guessKind(start: string): SleepKind {
  const a = clockMin(start) ?? 0;
  return a >= 19 * 60 || a < 6 * 60 ? "night" : "nap";
}

/** 435 → "7 h 15 min" */
export function hm(min: number): string {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

/** Longer than this is a typo (am/pm mixed up), not a sleep. */
export const MAX_SLEEP_MIN = 16 * 60;

/** Adults: 7–9 h a night (AASM/SRS consensus, Watson 2015). */
export const NIGHT_GOAL = { lo: 7 * 60, hi: 9 * 60 };

/** Water for the day. The plan's 3 litres; more on cricket days. */
export const WATER_TARGET_ML = 3000;
