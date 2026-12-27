/* The fish and seafood fish fry and fish curry can be made with — each is
 * an IFCT 2017 ingredient. Pomfret is the original recipe (ids "fish-fry",
 * "fish-curry"), so old log entries and plans keep pointing at it.
 * Shared by the seed and the variant switch. No server-only imports. */

export type FishKey = "surmai" | "ravas" | "pomfret" | "halwa" | "rohu" | "bangda" | "katla"
  | "mandeli" | "prawns" | "bombil" | "crab";

export const FISH: { key: FishKey; ing: string; label: string; fryYield: number }[] = [
  { key: "surmai",  ing: "surmai",     label: "Surmai",  fryYield: 0.82 },
  { key: "pomfret", ing: "pomfret",    label: "Pomfret", fryYield: 0.82 },
  { key: "ravas",   ing: "ravas",      label: "Ravas",   fryYield: 0.82 },
  { key: "halwa",   ing: "halwa-fish", label: "Halwa",   fryYield: 0.82 },
  { key: "bangda",  ing: "bangda",     label: "Bangda",  fryYield: 0.82 },
  { key: "rohu",    ing: "rohu",       label: "Rohu",    fryYield: 0.82 },
  { key: "katla",   ing: "katla",      label: "Katla",   fryYield: 0.82 },
  // Small and watery: they lose more weight in the pan.
  { key: "mandeli", ing: "mandeli",    label: "Mandeli", fryYield: 0.75 },
  { key: "prawns",  ing: "prawns",     label: "Prawns",  fryYield: 0.75 },
  { key: "bombil",  ing: "bombil",     label: "Bombil",  fryYield: 0.65 },
  { key: "crab",    ing: "crab",       label: "Crab",    fryYield: 0.80 },
];

export type FryMethod = "tawa" | "air";
export const FRY_METHODS: { key: FryMethod; label: string }[] = [
  { key: "tawa", label: "Tawa" }, { key: "air", label: "Air-fried" },
];

export const fishFryId = (f: FishKey, m: FryMethod) =>
  f === "pomfret" && m === "tawa" ? "fish-fry" : `fish-fry-${f}${m === "air" ? "-air" : ""}`;
export const fishCurryId = (f: FishKey) => f === "pomfret" ? "fish-curry" : `fish-curry-${f}`;

/* Chicken fry: which cut × tawa or air fryer. The original "fried-chicken"
 * recipe (boneless, air-fried) keeps its id. */
export type ChickenCut = "boneless" | "breast" | "bone";
export const CHICKEN_CUTS: { key: ChickenCut; ing: string; label: string; fryYield: number }[] = [
  { key: "boneless", ing: "chicken-curry-cut",      label: "Boneless",  fryYield: 0.78 },
  { key: "breast",   ing: "chicken-breast",         label: "Breast",    fryYield: 0.78 },
  // The bone (~28% of the raw weight) doesn't lose water: 0.28 + 0.72 × 0.78.
  { key: "bone",     ing: "chicken-curry-cut-bone", label: "With bone", fryYield: 0.84 },
];
export const chickenFryId = (c: ChickenCut, m: FryMethod) =>
  c === "boneless" && m === "air" ? "fried-chicken" : `chicken-fry-${c}-${m}`;
