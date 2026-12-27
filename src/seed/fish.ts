/* Fish fry (tawa or air-fried) and Malvani fish curry for every fish in
 * lib/fish.ts. Same recipe, only the fish changes — and, for the fry, the
 * oil: 20 g (≈4 tsp) on a tawa vs 5 g (≈1 tsp, brushed or sprayed) in the
 * air fryer, for 400 g of cleaned fish. Pomfret keeps the original ids. */
import type { SeedRecipe } from "./recipes";
import { FISH, fishFryId, fishCurryId } from "../lib/fish";

const fry = FISH.flatMap(f => ([["tawa", 20], ["air", 5]] as const).map(([m, oil]): SeedRecipe => ({
  id: fishFryId(f.key, m),
  name: `Fish fry, ${f.label} (${m === "air" ? "air-fried" : "tawa"})`,
  ...(f.key === "pomfret" && m === "tawa" ? { nameMr: "मासे फ्राय" } : {}),
  meals: ["lunch", "dinner"], method: m === "air" ? "air_fry" : "pan_fry", yieldFactor: f.fryYield,
  items: [{ ing: f.ing, g: 400, note: f.key === "crab" ? "edible meat — weigh without the shell" : "cleaned, raw" },
          { ing: "rava", g: 40, note: "coating" },
          { ing: "groundnut-oil", g: oil, note: m === "air" ? "≈1 tsp, brushed or sprayed" : "≈4 tsp on the tawa" },
          { ing: "masala-mix", g: 8, note: "chilli, turmeric, salt, lemon" }],
  notes: `${f.label}, rava-coated, ${m === "air" ? "air-fried with about 1 tsp oil" : "shallow-fried on a tawa"}. Switch fish or method on the amount sheet.`,
})));

const curry = FISH.map((f): SeedRecipe => ({
  id: fishCurryId(f.key),
  name: `Fish curry, Malvani (${f.label})`,
  ...(f.key === "pomfret" ? { nameMr: "माशाची आमटी" } : {}),
  meals: ["lunch", "dinner"], method: "boil", cookedG: 900,
  items: [{ ing: f.ing, g: 400, note: f.key === "crab" ? "edible meat — the shell isn't counted" : "cleaned, raw" },
          { ing: "coconut-fresh", g: 80 }, { ing: "onion", g: 80 }, { ing: "groundnut-oil", g: 15 },
          { ing: "ginger-garlic", g: 10 }, { ing: "masala-mix", g: 15, note: "Malvani masala, kokum, salt" }],
  notes: `${f.label} in a Malvani coconut gravy. Switch fish on the amount sheet.`,
}));

/** Everything except the two original pomfret recipes, which stay in recipes.ts. */
export const FISH_RECIPES = [...fry, ...curry].filter(r => r.id !== "fish-fry" && r.id !== "fish-curry");

