/* Dishes you log by their parts: how much rice and how much chicken were
 * actually on YOUR plate, or how many chillas and how much paneer and soya
 * went into them. A biryani's chicken isn't spread evenly through the pot,
 * so one per-100 g figure for the whole dish is ±15% on any one plate;
 * logging the parts removes that.
 *
 * Each part is an ordinary food in the database with its own per-100 g
 * profile. The logged entry is the sum of the parts, and the parts are
 * stored on the entry so tapping it later reopens the same amounts.
 *
 * Shared by the server (which does the maths that gets saved) and the
 * picker (which shows it live). No server-only imports here. */

export type BuildPreset = { label: string; amount: number };
export type BuildPart = {
  key: string;
  label: string;
  /** Word used in the saved entry's name: "rice 240 g", "2 chillas". */
  short: string;
  targetType: "ingredient" | "recipe";
  targetId: string;
  /** Counted in pieces (grams per piece = the food's default portion) instead of grams. */
  counted?: { one: string; many: string };
  /** Default amount: grams, or pieces when counted. */
  amount: number;
  /** One tap on − / + changes the amount by this much. */
  step: number;
  presets: BuildPreset[];
  hint: string;
  /** Keeps its proportion to that (counted) part until you change it yourself. */
  follows?: string;
};
export type Build = { id: string; note: string; parts: BuildPart[] };

const RICE_VATI: BuildPreset[] = [
  { label: "1 vati", amount: 120 }, { label: "1½ vati", amount: 180 },
  { label: "2 vati", amount: 240 }, { label: "3 vati", amount: 360 },
];

const BUILDS_LIST: Build[] = [
  {
    id: "chicken-biryani",
    note: "Weigh or estimate the rice and the chicken separately. The chicken is cooked weight with the masala on it; your batch was weighed boneless.",
    parts: [
      { key: "rice", label: "Biryani rice", short: "rice", targetType: "recipe", targetId: "biryani-rice",
        amount: 240, step: 20, presets: RICE_VATI, hint: "cooked · 1 vati ≈ 120 g" },
      { key: "chicken", label: "Chicken with masala", short: "chicken", targetType: "recipe", targetId: "biryani-chicken",
        amount: 120, step: 10,
        presets: [{ label: "2 pcs", amount: 80 }, { label: "3 pcs", amount: 120 }, { label: "4 pcs", amount: 160 }, { label: "6 pcs", amount: 240 }],
        hint: "cooked, boneless · 1 piece ≈ 40 g" },
    ],
  },
  {
    id: "ni-chicken-biryani",
    note: "A restaurant plate is usually 2 bone-in pieces on about 300 g of rice. The chicken weight here includes the bone.",
    parts: [
      { key: "rice", label: "Biryani rice", short: "rice", targetType: "recipe", targetId: "ni-biryani-rice",
        amount: 300, step: 25,
        presets: [{ label: "½ plate", amount: 150 }, { label: "1 plate", amount: 300 }, { label: "1½ plate", amount: 450 }, { label: "2 plates", amount: 600 }],
        hint: "cooked · a plate's rice ≈ 300 g" },
      { key: "chicken", label: "Chicken pieces, bone-in", short: "chicken", targetType: "recipe", targetId: "ni-biryani-chicken",
        amount: 180, step: 15,
        presets: [{ label: "1 pc", amount: 90 }, { label: "2 pcs", amount: 180 }, { label: "3 pcs", amount: 270 }, { label: "4 pcs", amount: 360 }],
        hint: "with bone · 1 piece ≈ 90 g" },
    ],
  },
  {
    id: "chicken-fried-rice",
    note: "The rice is your egg fried rice without chicken; the chicken is your stir-fried chicken, weighed cooked.",
    parts: [
      { key: "rice", label: "Egg fried rice", short: "rice", targetType: "recipe", targetId: "egg-fried-rice",
        amount: 280, step: 20, presets: RICE_VATI, hint: "cooked · 1 vati ≈ 120 g" },
      { key: "chicken", label: "Stir-fried chicken", short: "chicken", targetType: "recipe", targetId: "chicken-stir-fry",
        amount: 70, step: 10,
        presets: [{ label: "50 g", amount: 50 }, { label: "75 g", amount: 75 }, { label: "100 g", amount: 100 }, { label: "150 g", amount: 150 }],
        hint: "cooked, boneless · 100 g cooked ≈ 128 g raw" },
    ],
  },
  {
    id: "ic-fried-rice-chicken",
    note: "Restaurant veg fried rice plus the chicken in it. Extra chicken on top? Raise the chicken.",
    parts: [
      { key: "rice", label: "Fried rice (restaurant)", short: "rice", targetType: "recipe", targetId: "ic-fried-rice-veg",
        amount: 350, step: 25,
        presets: [{ label: "½ plate", amount: 175 }, { label: "1 plate", amount: 350 }, { label: "1½ plate", amount: 525 }],
        hint: "cooked · a plate ≈ 350 g" },
      { key: "chicken", label: "Chicken pieces", short: "chicken", targetType: "recipe", targetId: "chicken-stir-fry",
        amount: 60, step: 10,
        presets: [{ label: "40 g", amount: 40 }, { label: "60 g", amount: 60 }, { label: "100 g", amount: 100 }, { label: "150 g", amount: 150 }],
        hint: "cooked · a plate usually has 50–70 g" },
    ],
  },
  {
    id: "chilla-besan-soya-paneer",
    note: "Paneer and soya are the totals for all the chillas together. They follow the number of chillas until you change them.",
    parts: [
      { key: "chilla", label: "Besan chilla", short: "chilla", targetType: "recipe", targetId: "chilla-besan",
        counted: { one: "chilla", many: "chillas" }, amount: 2, step: 1,
        presets: [{ label: "1", amount: 1 }, { label: "2", amount: 2 }, { label: "3", amount: 3 }, { label: "4", amount: 4 }],
        hint: "batter + oil on the tawa" },
      { key: "paneer", label: "Paneer", short: "paneer", targetType: "ingredient", targetId: "paneer",
        amount: 40, step: 5, follows: "chilla",
        presets: [{ label: "20 g", amount: 20 }, { label: "40 g", amount: 40 }, { label: "60 g", amount: 60 }, { label: "100 g", amount: 100 }],
        hint: "grated, total" },
      { key: "soya", label: "Soya chunks", short: "soya", targetType: "ingredient", targetId: "soya-chunks",
        amount: 20, step: 5, follows: "chilla",
        presets: [{ label: "10 g", amount: 10 }, { label: "20 g", amount: 20 }, { label: "30 g", amount: 30 }, { label: "50 g", amount: 50 }],
        hint: "DRY weight, total · 10 g dry ≈ 30 g soaked" },
    ],
  },
];

export const BUILDS: Record<string, Build> = Object.fromEntries(BUILDS_LIST.map(b => [b.id, b]));
export const buildFor = (targetType: string, targetId: string) =>
  targetType === "recipe" ? BUILDS[targetId] ?? null : null;

/** What the client sends and the log stores: each part's amount in grams. */
export type PartAmount = { key: string; grams: number };

/** "rice 240 g · chicken 120 g", "2 chillas · paneer 40 g · soya 20 g". */
export function describeParts(b: Build, amounts: PartAmount[], unitG: Record<string, number>) {
  return b.parts.map(p => {
    const g = amounts.find(a => a.key === p.key)?.grams ?? 0;
    if (!(g > 0)) return null;
    if (p.counted) {
      const n = Math.round((g / (unitG[p.key] || 1)) * 4) / 4;
      return `${n} ${n === 1 ? p.counted.one : p.counted.many}`;
    }
    return `${p.short} ${Math.round(g)} g`;
  }).filter(Boolean).join(" · ");
}
