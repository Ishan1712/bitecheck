/* ────────────────────────────────────────────────────────────────
   THE SNACKS TAB — what to reach for between lunch and the gym.

   Two moments, each with its own job:
     · 5 PM, a protein snack: 15–25 g protein with almost no fat, so the
       six hours from lunch to the gym aren't protein-free.
     · About 7 PM, before the gym: 30–45 g carbs, little fat (fat slows
       digestion), eaten 45–90 min before lifting.
   Then the "go easy" list: snacks sold as protein that are mostly fat.

   Only references live here. Every number on the page is worked out from
   the same ingredients and portions you log, so a tap on "Log" records
   exactly what the card shows.
   ──────────────────────────────────────────────────────────────── */

export type SnackItem = {
  targetType: "ingredient" | "recipe";
  targetId: string;
  /** How many of the food's default portion (2 dates, 3 rice cakes). */
  qty?: number;
};
export type Snack = {
  key: string;
  /** Shown instead of the food's own name — needed for combinations. */
  title?: string;
  items: SnackItem[];
  tip?: string;
};
export type SnackSection = { key: string; title: string; when: string; goal: string; snacks: Snack[] };

const ing = (targetId: string, qty = 1): SnackItem => ({ targetType: "ingredient", targetId, qty });
const rec = (targetId: string, qty = 1): SnackItem => ({ targetType: "recipe", targetId, qty });
const one = (targetId: string, tip?: string): Snack => ({ key: targetId, items: [ing(targetId)], tip });

export const SNACK_SECTIONS: SnackSection[] = [
  {
    key: "protein", title: "5 PM: protein snack", when: "Around 5 PM, with your last coffee",
    goal: "15–25 g protein, almost no fat. Replaces the cookie.",
    snacks: [
      one("epigamia-turbo-shake-chocolate", "Best pick: 25 g protein, under 1 g fat."),
      one("epigamia-turbo-shake-vanilla-caramel"),
      one("epigamia-turbo-shake-coffee"),
      one("epigamia-turbo-shake-cookies-cream"),
      one("amul-high-protein-milk", "35 g protein: good on a low-protein day."),
      one("amul-protein-lassi", "Cheap, no added sugar."),
      one("amul-protein-lassi-rose"),
      one("amul-protein-buttermilk"),
      one("amul-protein-shake-blueberry"),
      one("yogabar-shake-double-chocolate"),
      one("yogabar-shake-cold-coffee"),
      one("epigamia-turbo-natural", "A spoonable cup instead of a drink."),
      { key: "egg-whites-3", title: "3 boiled egg whites", items: [rec("eggs-boiled-white", 3)] },
      { key: "eggs-2", title: "2 boiled eggs", items: [rec("eggs-boiled", 2)], tip: "More fat than the whites (the yolks)." },
    ],
  },
  {
    key: "pregym", title: "Before the gym", when: "About 7 PM, 45–90 min before lifting",
    goal: "30–45 g carbs and little fat, for fuel. Fruit beats anything fried or nutty here.",
    snacks: [
      { key: "banana-dates-2", title: "Banana + 2 dates", items: [ing("banana"), ing("dates", 2)], tip: "The simplest. Add 2 more dates on leg day." },
      one("amul-kool-protein-chocolate", "Carbs and 10 g protein in one bottle."),
      one("amul-kool-protein-coffee"),
      one("amul-kool-protein-kesar"),
      one("amul-kool-protein-vanilla"),
      { key: "apple-dates-3", title: "Apple + 3 dates", items: [ing("apple"), ing("dates", 3)] },
      { key: "buttermilk-banana", title: "Amul Protein Buttermilk + banana", items: [ing("amul-protein-buttermilk"), ing("banana")], tip: "Protein and carbs together." },
      { key: "ricecakes-banana", title: "3 rice cakes + banana", items: [ing("pintola-rice-cake-salted", 3), ing("banana")], tip: "Something dry and crunchy. Top the cakes with banana slices." },
      { key: "mango-dates-2", title: "Mango + 2 dates", items: [ing("mango"), ing("dates", 2)] },
      { key: "grapes-banana", title: "Bowl of grapes + banana", items: [ing("grapes"), ing("banana")] },
      one("makhana-plain", "Only the plain one: flavoured makhana is roasted in oil."),
      { key: "chikoo-2", title: "2 chikoos", items: [ing("chikoo", 2)] },
    ],
  },
  {
    key: "easy", title: "Go easy", when: "Sold as protein, but mostly fat",
    goal: "Fine once in a while. Don't make them the daily snack.",
    snacks: [
      one("maxprotein-cookie", "263 kcal for 10 g protein."),
      one("yogabar-20g-protein-bar-choco-pb"),
      one("yogabar-protein-wafer-cookies-cream"),
    ],
  },
];

/** Every food the tab points at, for the seed check in the tests. */
export const snackRefs = (): SnackItem[] => SNACK_SECTIONS.flatMap(s => s.snacks.flatMap(x => x.items));

/* ── explore: every packaged, dairy and fruit item, ranked ───────── */

export type ExploreSort = "protein" | "carbs" | "lowfat";
export const EXPLORE_SORTS: { key: ExploreSort; label: string }[] = [
  { key: "protein", label: "Most protein per kcal" },
  { key: "carbs",   label: "Pre-gym carbs" },
  { key: "lowfat",  label: "Lowest fat" },
];
export const EXPLORE_GROUPS = ["packaged", "dairy", "fruit", "protein"] as const;
export type ExploreGroup = (typeof EXPLORE_GROUPS)[number];

export const sortParam = (s: string | undefined): ExploreSort =>
  EXPLORE_SORTS.some(x => x.key === s) ? (s as ExploreSort) : "protein";
export const groupParam = (g: string | undefined): ExploreGroup | "all" =>
  (EXPLORE_GROUPS as readonly string[]).includes(g ?? "") ? (g as ExploreGroup) : "all";

type Per100 = { kcal: number; protein: number; carbs: number; fat: number };
/** Grams of protein in 100 kcal: the number that says "filling for the calories". */
export const proteinPer100kcal = (m: Per100) => (m.kcal > 0 ? (m.protein / m.kcal) * 100 : 0);
/** Share of the calories that come from fat, 0–1. */
export const fatShare = (m: Per100) => (m.kcal > 0 ? (m.fat * 9) / m.kcal : 0);

/** protein: most protein per kcal first.
 *  carbs:   most carbs per kcal first, among foods with under 20 % of kcal from fat.
 *  lowfat:  least fat per kcal first. */
export function rankExplore<T extends { per100: Per100 }>(rows: T[], sort: ExploreSort): T[] {
  const r = [...rows];
  if (sort === "protein") return r.sort((a, b) => proteinPer100kcal(b.per100) - proteinPer100kcal(a.per100));
  if (sort === "lowfat") return r.sort((a, b) => fatShare(a.per100) - fatShare(b.per100));
  const carbsPer = (m: Per100) => (m.kcal > 0 ? m.carbs / m.kcal : 0);
  return r.filter(x => fatShare(x.per100) < 0.2).sort((a, b) => carbsPer(b.per100) - carbsPer(a.per100));
}
