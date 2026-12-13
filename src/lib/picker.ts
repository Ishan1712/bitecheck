/** Grouping for the add-food picker. Pure, so the "where did my dish go"
 *  class of bug is testable rather than only visible in the browser. */
export type Pickable = {
  targetType: "ingredient" | "recipe"; targetId: string;
  label: string; nameMr: string | null; forThisMeal?: boolean;
};

export type Group<T> = { title: string; items: T[] };

const key = (f: Pickable) => `${f.targetType}:${f.targetId}`;

export function groupFoods<T extends Pickable>(
  { recent, all, meal, query }: { recent: T[]; all: T[]; meal: string; query: string },
): Group<T>[] {
  const needle = query.trim().toLowerCase();
  const match = (f: T) =>
    !needle || f.label.toLowerCase().includes(needle) || (f.nameMr ?? "").includes(needle);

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
