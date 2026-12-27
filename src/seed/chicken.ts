/* Chicken fry (tawa or air-fried) for each cut in lib/fish.ts. 500 g raw
 * chicken, besan coating; oil 14 g in the air fryer (measured on the
 * original batch) vs 25 g shallow-fried on a tawa (same rate as fish fry,
 * 20 g per 400 g). The boneless air-fried one is the original "fried-chicken". */
import type { SeedRecipe } from "./recipes";
import { CHICKEN_CUTS, chickenFryId } from "../lib/fish";

const fry = CHICKEN_CUTS.flatMap(c => ([["tawa", 25], ["air", 14]] as const).map(([m, oil]): SeedRecipe => ({
  id: chickenFryId(c.key, m),
  name: `Chicken fry, ${c.label} (${m === "air" ? "air-fried" : "tawa"})`,
  meals: ["lunch", "dinner"], method: m === "air" ? "air_fry" : "pan_fry", yieldFactor: c.fryYield,
  items: [{ ing: c.ing, g: 500, note: c.key === "bone" ? "curry-cut pieces, weighed with the bone" : "raw, skinless" },
          { ing: "besan", g: 40, note: "coating" },
          { ing: "groundnut-oil", g: oil, note: m === "air" ? "air-fried batch — direct observation" : "≈5 tsp on the tawa" },
          { ing: "masala-mix", g: 8, note: "chilli, turmeric, salt, lemon" }],
  notes: `${c.label} chicken, besan-coated, ${m === "air" ? "air-fried" : "shallow-fried on a tawa"}.${c.key === "bone" ? " Weigh it with the bones: they're in the weight but carry no calories." : ""} Switch cut or method on the amount sheet.`,
})));

/** Everything except the original boneless air-fried recipe, which stays in recipes.ts. */
export const CHICKEN_FRY_RECIPES = fry.filter(r => r.id !== "fried-chicken");
