/* Dishes that come in versions you switch between on the amount sheet:
 * chicken or mutton sukka, boneless or with the bone in.
 *
 * Each version is its own recipe with its own per-100 g profile. With the
 * bone in, part of what's on the plate is bone you don't eat, so 100 g of the
 * dish carries less meat; that's why these are not just a different weight.
 * The switch swaps the food the entry points at, which edits are allowed to
 * do only within the same group.
 *
 * Shared by the server and the sheet. No server-only imports here. */

export type VariantOption = { targetType: "ingredient" | "recipe"; targetId: string; label: string };

const GROUPS: VariantOption[][] = [
  [
    { targetType: "recipe", targetId: "chicken-sukka", label: "Boneless" },
    { targetType: "recipe", targetId: "chicken-sukka-bone", label: "With bone" },
  ],
  [
    { targetType: "recipe", targetId: "mutton-sukka-boneless", label: "Boneless" },
    { targetType: "recipe", targetId: "mutton-sukka", label: "With bone" },
  ],
];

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
