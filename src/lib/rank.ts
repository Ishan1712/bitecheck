/** Quick-add ranking. Pure, so it can be tested without a database.
 *
 * Goal: breakfast at 10am already shows eggs and pohe, without you searching.
 * Frequency, decayed by recency, and tripled when the food belongs to the meal
 * you're logging — a food you eat every breakfast should outrank one you ate
 * more often overall but always at dinner. */
export type RankInput = { n: number; inMeal: number; lastEpochSec: number };

export const HALF_LIFE_DAYS = 14;

export function score(r: RankInput, nowEpochSec: number): number {
  const days = Math.max(0, (nowEpochSec - r.lastEpochSec) / 86400);
  return r.n * Math.exp(-days / HALF_LIFE_DAYS) * (r.inMeal > 0 ? 3 : 1);
}
