/** Grouping for the add-food picker. Pure, so the "where did my dish go"
 *  class of bug is testable rather than only visible in the browser. */
export type Pickable = {
  targetType: "ingredient" | "recipe"; targetId: string;
  label: string; nameMr: string | null; forThisMeal?: boolean;
};

export type Group<T> = { title: string; items: T[] };

/** Chain-restaurant items (McDonald's, Domino's, KFC…) are seeded with this id
 *  prefix. There are hundreds, so they stay out of the everyday list and are
 *  fetched only when you search. */
export const CHAIN_PREFIX = "ch-";
export const isChain = (id: string) => id.startsWith(CHAIN_PREFIX);
/** Restaurant estimates' synthetic ingredients — never logged on their own. */
export const isOutsideIngredient = (id: string) => id.startsWith("out-") || id.startsWith(CHAIN_PREFIX);

/** "Domino's" must match "dominos", "McAloo Tikki" must match "mcaloo tikki":
 *  lower-case, drop punctuation, and require every word of the query. */
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\u0900-\u097f ]+/g, "");
export function matchesQuery(label: string, query: string, alt?: string | null): boolean {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = norm(label);
  const squashed = hay.replace(/ /g, "");
  return words.every(w => hay.includes(w) || squashed.includes(w) || (alt ?? "").includes(w));
}

const key = (f: Pickable) => `${f.targetType}:${f.targetId}`;

export function groupFoods<T extends Pickable>(
  { recent, all, meal, query }: { recent: T[]; all: T[]; meal: string; query: string },
): Group<T>[] {
  const needle = query.trim().toLowerCase();
  const match = (f: T) => !needle || matchesQuery(f.label, needle, f.nameMr);

  const top = recent.filter(match);
  const seen = new Set(top.map(key));
  const rest = all.filter(f => match(f) && !seen.has(key(f)));

  return [
    { title: "Usually eaten now", items: top },
    { title: `For ${meal}`,       items: rest.filter(f => f.forThisMeal !== false) },
    { title: "Everything else",   items: rest.filter(f => f.forThisMeal === false) },
  ].filter(g => g.items.length);
}

export const countGroups = <T,>(gs: Group<T>[]) => gs.reduce((n, g) => n + g.items.length, 0);
