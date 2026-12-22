/* Measuring by volume — cups, glasses, katoris, spoons — and turning it into
 * grams, which is what every calorie figure in bitecheck is built on.
 *
 *   grams = ml × density
 *
 * Standard sizes. Spoons are exact by definition (metric teaspoon 5 ml,
 * tablespoon 15 ml). Cups and glasses are NOT standard: retail listings put
 * chai cups at ~60–150 ml, steel glasses at ~150–400 ml, mugs at ~250–350 ml.
 * The sizes below are typical middles. For accuracy, weigh your own once
 * ("My cups") — then it's exact every time.
 *
 * Cutlery spoons vary even more: a study of 71 household teaspoons found
 * 2.5–7.3 ml. These pictures are MEASURING spoons. */

export type Shape = "spoon-tsp" | "spoon-tbsp" | "chai" | "cup" | "mug" | "tumbler" | "glass" | "katori" | "bottle";
export type Container = { id: string; label: string; ml: number; shape: Shape; hint: string; mine?: boolean };

export const CONTAINERS: Container[] = [
  { id: "tsp",     label: "Teaspoon",     ml: 5,   shape: "spoon-tsp",  hint: "measuring spoon" },
  { id: "tbsp",    label: "Tablespoon",   ml: 15,  shape: "spoon-tbsp", hint: "measuring spoon = 3 tsp" },
  { id: "chai",    label: "Chai cup",     ml: 100, shape: "chai",       hint: "small cup / cutting glass" },
  { id: "cup",     label: "Cup",          ml: 150, shape: "cup",        hint: "tea or coffee cup" },
  { id: "vati",    label: "Small vati",   ml: 100, shape: "katori",     hint: "small steel bowl" },
  { id: "katori",  label: "Katori / vati", ml: 150, shape: "katori",    hint: "regular steel bowl" },
  { id: "tumbler", label: "Steel glass",  ml: 250, shape: "tumbler",    hint: "everyday tumbler" },
  { id: "mug",     label: "Mug",          ml: 300, shape: "mug",        hint: "ceramic mug" },
  { id: "glass",   label: "Tall glass",   ml: 350, shape: "glass",      hint: "water / juice glass" },
];

/** How a food can be measured, and what one ml of it weighs. */
export type MeasureKind = "liquid" | "bowl" | "spoon";
export type Measurable = { kind: MeasureKind; density: number; source: string };

const BY_KIND: Record<MeasureKind, string[]> = {
  liquid: ["chai", "cup", "tumbler", "mug", "glass", "tbsp", "tsp"],
  bowl:   ["vati", "katori", "cup", "tbsp"],
  spoon:  ["tsp", "tbsp"],
};
/** Your own containers are drinkware and bowls, never spoons. */
const MINE_FOR: Record<MeasureKind, boolean> = { liquid: true, bowl: true, spoon: false };

/** Densities, g/ml. Sources noted; recipes that are mostly water are ~1. */
const INGREDIENTS: Record<string, Measurable> = {
  "toned-milk":    { kind: "liquid", density: 1.03,  source: "milk ≈ 1.03 g/ml" },
  "curd":          { kind: "bowl",   density: 1.04,  source: "USDA: 1 cup (237 ml) plain yogurt = 245 g" },
  "groundnut-oil": { kind: "spoon",  density: 0.916, source: "oil 13.6 g per 14.8 ml tbsp" },
  "sugar":         { kind: "spoon",  density: 0.845, source: "sugar 4.2 g per 5 ml tsp" },
  "pintola-pb":    { kind: "spoon",  density: 1.08,  source: "peanut butter 16 g per tbsp" },
  "maxprotein-pb": { kind: "spoon",  density: 1.08,  source: "peanut butter 16 g per tbsp" },
};
const RECIPES: Record<string, Measurable> = {
  "coffee":          { kind: "liquid", density: 1.03, source: "milk coffee ≈ milk, 1.03 g/ml" },
  "sambar":          { kind: "bowl",   density: 1.02, source: "thin, mostly water — estimate" },
  "chole":           { kind: "bowl",   density: 1.06, source: "thick gravy with whole chana — estimate" },
  "chole-dry":       { kind: "bowl",   density: 0.8,  source: "whole chana with air between them: ~120 g a 150 ml katori — estimate" },
  "chutney-coconut": { kind: "spoon",  density: 1.05, source: "thick paste — estimate" },
};

export function measurableFor(targetType: "ingredient" | "recipe", targetId: string): Measurable | null {
  if (targetType === "ingredient") return INGREDIENTS[targetId] ?? null;
  if (targetId.startsWith("dal-")) return { kind: "bowl", density: 1.05, source: "thick varan — estimate" };
  return RECIPES[targetId] ?? null;
}

/** The containers offered for a food, yours first. */
export function containersFor(m: Measurable, mine: Container[] = []): Container[] {
  const std = BY_KIND[m.kind].map(id => CONTAINERS.find(c => c.id === id)!);
  return [...(MINE_FOR[m.kind] ? mine.map(c => ({ ...c, mine: true })) : []), ...std];
}

export const gramsFor = (ml: number, density: number) => ml * density;

/** "1½", "¼"… for quantities picked in quarter steps. */
export function fraction(q: number) {
  const whole = Math.floor(q), part = Math.round((q - whole) * 4) / 4;
  const sym = part === 0.25 ? "¼" : part === 0.5 ? "½" : part === 0.75 ? "¾" : "";
  return `${whole || (sym ? "" : "0")}${sym}`;
}
