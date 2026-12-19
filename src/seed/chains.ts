/* Chain restaurants — each chain's own published nutrition figures for its
 * India menu, one JSON file per chain in ./chains/. Unlike the OUTSIDE
 * estimates, these are the company's numbers, so they are logged as
 * measured. Items get the "ch-" id prefix (see lib/picker.ts): there are
 * hundreds, so the picker fetches them only when you search.
 *
 * Carbs in the files are TOTAL carbohydrate, as the chains print them; they
 * are converted to net-of-fibre here to match every other food in the app.
 * When a chain doesn't publish a serving weight, the grams are nominal
 * (assumed 250 kcal/100 g) — the calories per serving are still exact,
 * because the per-100 g profile and the serving use the same grams. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Macros } from "../lib/nutrition";

type Meal = "breakfast" | "lunch" | "dinner" | "snack";

export type ChainFileItem = {
  name: string; size?: string | null; crust?: string | null;
  basis?: "pizza" | "slice" | "serving" | "piece" | "100g" | null; slices?: number | null;
  /** pizzas published per serving of N slices (Domino's: Regular 4, Medium 3, Large 2) */
  servingSlices?: number | null;
  variant?: string | null;
  grams: number | null;
  kcal: number; protein: number; carbs: number; fat: number;
  fiber?: number | null; sugar?: number | null; satFat?: number | null; sodium?: number | null;
  veg?: boolean | null; category?: string | null; source?: string | null;
};
export type ChainFile = {
  chain: string; region?: string; retrieved?: string; source_urls?: string[];
  /** Crust that is the default and so isn't repeated in every item name. */
  default_crust?: string | null;
  items: ChainFileItem[];
};

export type SeedChainItem = {
  id: string; chain: string; label: string; meals: Meal[];
  /** grams of ONE serving as sold (a whole pizza, for pizzas) */
  grams: number; gramsPublished: boolean;
  /** per serving, as sold */
  totals: Macros;
  /** pizzas: slices per pizza — logged by the slice */
  slices: number | null;
  notes: string;
};

const slug = (s: string) => s.toLowerCase().normalize("NFKD")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

const mealsFor = (category?: string | null): Meal[] =>
  category === "breakfast" ? ["breakfast"]
  : category && ["beverage", "dessert", "dip", "side"].includes(category) ? ["snack", "lunch", "dinner"]
  : ["lunch", "dinner", "snack"];

export function loadChains(dir = join(__dirname, "chains")): SeedChainItem[] {
  const out: SeedChainItem[] = [];
  const seen = new Set<string>();
  for (const file of readdirSync(dir).filter(f => f.endsWith(".json")).sort()) {
    const data = JSON.parse(readFileSync(join(dir, file), "utf8")) as ChainFile;
    const chainSlug = slug(file.replace(/\.json$/, ""));
    for (const it of data.items) {
      const crust = it.crust && it.crust !== data.default_crust ? it.crust : null;
      const variant = it.variant && /2nd listing/i.test(it.variant) ? "2nd listing" : null;
      const extra = [it.size, crust, variant].filter(Boolean).join(", ");
      const label = `${data.chain} · ${it.name}${extra ? ` (${extra})` : ""}`;
      let id = `ch-${chainSlug}-${slug(`${it.name} ${extra}`)}`;
      for (let n = 2; seen.has(id); n++) id = `ch-${chainSlug}-${slug(`${it.name} ${extra}`)}-${n}`;
      seen.add(id);

      // Normalise every figure to "one serving as sold".
      // A pizza becomes ONE WHOLE PIZZA: per-slice figures × slices, and
      // per-serving figures × (slices ÷ slices in a serving).
      const toWhole = it.slices && it.basis === "slice" ? it.slices
        : it.slices && it.servingSlices ? it.slices / it.servingSlices : 1;
      const k = it.basis === "100g" && it.grams ? it.grams / 100 : toWhole;
      const fiber = (it.fiber ?? 0) * k;
      const totals: Macros = {
        kcal: it.kcal * k, protein: it.protein * k, fat: it.fat * k,
        carbs: Math.max(0, it.carbs * k - fiber), fiber,
        sugar: (it.sugar ?? 0) * k, satFat: (it.satFat ?? 0) * k, sodium: (it.sodium ?? 0) * k,
        potassium: 0, calcium: 0, iron: 0,
      };
      const gramsPublished = it.grams != null && it.grams > 0;
      const servingG = gramsPublished
        ? it.grams! * (it.basis === "100g" ? 1 : toWhole)
        : Math.max(1, Math.round(totals.kcal / 2.5));
      const missing = (["fiber", "sugar", "satFat", "sodium"] as const).filter(n => it[n] == null);

      out.push({
        id, chain: data.chain, label, meals: mealsFor(it.category),
        grams: +servingG.toFixed(1), gramsPublished, totals,
        slices: it.category === "pizza" && it.slices ? it.slices : null,
        notes: [
          `${data.chain} ${data.region ?? "India"} published figures${data.retrieved ? `, retrieved ${data.retrieved}` : ""}.`,
          gramsPublished ? null : "Serving weight not published: grams are nominal, calories per serving are exact.",
          missing.length ? `Not published: ${missing.join(", ")} (counted as 0).` : null,
          it.source ? `Source: ${it.source}` : null,
        ].filter(Boolean).join(" "),
      });
    }
  }
  return out;
}
