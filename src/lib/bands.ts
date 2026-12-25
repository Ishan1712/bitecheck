/* Resistance tube bands. A set is logged by the bands held together for it
 * — clip two on and their pulls add up. The rating printed on each tube is
 * its pull at full stretch, so it's the load at the hardest point of the rep.
 * Shared by the set logger, the API and the pages. No server-only imports. */

export type BandKey = "yellow" | "green" | "red" | "blue" | "black";

/** Lightest to heaviest — the order the chips are shown in. */
export const BANDS: { key: BandKey; label: string; lb: number; swatch: string }[] = [
  { key: "yellow", label: "Yellow", lb: 10, swatch: "#e8c21a" },
  { key: "green",  label: "Green",  lb: 15, swatch: "#2f9e57" },
  { key: "red",    label: "Red",    lb: 20, swatch: "#d23a32" },
  { key: "blue",   label: "Blue",   lb: 25, swatch: "#2f6fd1" },
  { key: "black",  label: "Black",  lb: 30, swatch: "#1d1d1d" },
];

const BY = new Map(BANDS.map(b => [b.key, b]));
export const LB_TO_KG = 0.45359237;

export const isBand = (s: string): s is BandKey => BY.has(s as BandKey);

/** Unknown names dropped, each band at most once, lightest first. */
export function cleanBands(xs: readonly string[] | null | undefined): BandKey[] {
  const set = new Set((xs ?? []).filter(isBand));
  return BANDS.filter(b => set.has(b.key)).map(b => b.key);
}

export const bandsLb = (xs: readonly BandKey[]) => xs.reduce((s, k) => s + (BY.get(k)?.lb ?? 0), 0);
/** Stored as kg so volume, progress and session effort work as for weights. */
export const bandsKg = (xs: readonly BandKey[]) => Math.round(bandsLb(xs) * LB_TO_KG * 10) / 10;

/** "Red + Black · 50 lb" */
export function bandsLabel(xs: readonly BandKey[]): string {
  if (!xs.length) return "no band";
  return `${xs.map(k => BY.get(k)!.label).join(" + ")} · ${bandsLb(xs)} lb`;
}

/** exercise_log.bands is "red,black"; null for weights. */
export const parseBands = (s: string | null | undefined): BandKey[] | null =>
  s ? cleanBands(s.split(",")) : null;
export const joinBands = (xs: readonly BandKey[]) => xs.join(",");
