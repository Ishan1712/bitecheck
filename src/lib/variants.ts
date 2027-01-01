/* Dishes that come in versions you switch between on the amount sheet:
 * chicken or mutton sukka (boneless or with bone, whole dish or just the pieces), fish, chicken fry, eggs, oats.
 *
 * Each version is its own recipe with its own per-100 g profile. With the
 * bone in, part of what's on the plate is bone you don't eat, so 100 g of the
 * dish carries less meat; that's why these are not just a different weight.
 * The switch swaps the food the entry points at, which edits are allowed to
 * do only within the same group.
 *
 * Shared by the server and the sheet. No server-only imports here. */

import { FISH, FRY_METHODS, fishFryId, fishCurryId, CHICKEN_CUTS, chickenFryId } from "./fish";

/** axes: this option's value on each choice the sheet shows, e.g.
 *  ["Surmai", "Air-fried"] — one row of buttons per axis. Without axes the
 *  group is a single row of labels. */
export type VariantOption = { targetType: "ingredient" | "recipe"; targetId: string; label: string; axes?: string[] };

const GROUPS: VariantOption[][] = [
  // Sukka: boneless or with bone × the whole dish or just the pieces (half the masala left).
  ...(["chicken", "mutton"] as const).map(meat => {
    const id = (bone: boolean, pieces: boolean) =>
      (meat === "chicken" ? (bone ? "chicken-sukka-bone" : "chicken-sukka") : (bone ? "mutton-sukka" : "mutton-sukka-boneless"))
      + (pieces ? "-pieces" : "");
    return [false, true].flatMap(bone => [false, true].map(pieces => {
      const axes = [bone ? "With bone" : "Boneless", pieces ? "Pieces, half masala" : "Whole dish"];
      return { targetType: "recipe" as const, targetId: id(bone, pieces), label: axes.join(", "), axes };
    }));
  }),
  // Fish fry: which fish × tawa or air fryer.
  FISH.flatMap(f => FRY_METHODS.map(m => ({ targetType: "recipe" as const, targetId: fishFryId(f.key, m.key),
    label: `${f.label}, ${m.label}`, axes: [f.label, m.label] }))),
  // Fish curry: which fish.
  FISH.map(f => ({ targetType: "recipe" as const, targetId: fishCurryId(f.key), label: f.label, axes: [f.label] })),
  // Boiled eggs: whole or whites only.
  [
    { targetType: "recipe", targetId: "eggs-boiled", label: "Whole egg" },
    { targetType: "recipe", targetId: "eggs-boiled-white", label: "Egg white" },
  ],
  // Oats with milk: which oats.
  [
    { targetType: "recipe", targetId: "oats-milk", label: "Pintola rolled" },
    { targetType: "recipe", targetId: "oats-hp-milk", label: "Pintola HP choc" },
    { targetType: "recipe", targetId: "oats-yogabar-dark-chocolate-milk", label: "Yogabar Dark Choc" },
    { targetType: "recipe", targetId: "oats-yogabar-filter-kaapi-milk", label: "Yogabar Filter Kaapi" },
    { targetType: "recipe", targetId: "oats-yogabar-fruit-nut-milk", label: "Yogabar Fruit & Nut" },
    { targetType: "recipe", targetId: "oats-yogabar-kesar-pista-kulfi-milk", label: "Yogabar Kesar Pista" },
  ],
  // Chicken fry: which cut × tawa or air fryer.
  CHICKEN_CUTS.flatMap(c => FRY_METHODS.map(m => ({ targetType: "recipe" as const, targetId: chickenFryId(c.key, m.key),
    label: `${c.label}, ${m.label}`, axes: [c.label, m.label] }))),
];

/** Picking `value` on axis `i` from the current option: keep the other axes
 *  where that combination exists, else take the first option with the value. */
export function pickVariant(options: VariantOption[], current: string, i: number, value: string): VariantOption | null {
  const cur = options.find(o => o.targetId === current);
  const hits = options.filter(o => o.axes?.[i] === value);
  return hits.find(o => o.axes!.every((v, j) => j === i || v === cur?.axes?.[j])) ?? hits[0] ?? null;
}

const same = (o: VariantOption, t: string, id: string) => o.targetType === t && o.targetId === id;

/** The versions this food can switch between (itself included), or null. */
export function variantsFor(targetType: string, targetId: string): VariantOption[] | null {
  return GROUPS.find(g => g.some(o => same(o, targetType, targetId))) ?? null;
}

/** True when an edit may move an entry from one food to the other. */
export function areVariants(t: string, a: string, b: string): boolean {
  const g = variantsFor(t, a);
  return !!g && g.some(o => same(o, t, b));
}
