import "server-only";
import { db } from "@/db";
import { ingredients, recipes, recipeItems, portions } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { recipePer100, round, scale, macrosOf } from "@/lib/nutrition";

export type ResolvedRecipe = Awaited<ReturnType<typeof getRecipe>>;

const toMacros = macrosOf;

export async function listRecipes() {
  const rows = await db.select().from(recipes).orderBy(asc(recipes.name));
  const ings = new Map((await db.select().from(ingredients)).map(i => [i.id, i]));
  const items = await db.select().from(recipeItems);

  return rows.map(r => {
    const mine = items.filter(it => it.recipeId === r.id);
    if (!mine.length) {
      return { ...r, per100: null, itemCount: 0 };   // outside-food rows carry no ingredients
    }
    const { per100 } = recipePer100(
      mine.map(it => ({ per100: toMacros(ings.get(it.ingredientId)!), rawG: it.rawG, scalesWithBatch: it.scalesWithBatch })),
      { cookedWeightG: r.cookedWeightG },
    );
    return { ...r, per100: round(per100), itemCount: mine.length };
  });
}

export async function getRecipe(id: string) {
  const [r] = await db.select().from(recipes).where(eq(recipes.id, id));
  if (!r) return null;

  const ings = new Map((await db.select().from(ingredients)).map(i => [i.id, i]));
  const rows = await db.select().from(recipeItems).where(eq(recipeItems.recipeId, id));

  const items = rows.map(it => {
    const ing = ings.get(it.ingredientId)!;
    const contribution = round(scale(macrosOf(ing), it.rawG / 100));
    return { ...it, ingredient: ing, contribution };
  }).sort((a,b) => b.contribution.kcal - a.contribution.kcal);

  const resolved = items.length
    ? recipePer100(items.map(it => ({ per100: toMacros(it.ingredient), rawG: it.rawG, scalesWithBatch: it.scalesWithBatch })),
                   { cookedWeightG: r.cookedWeightG })
    : null;

  const portion = (await db.select().from(portions).where(eq(portions.targetId, id)))
                    .find(p => p.isDefault) ?? null;

  return {
    recipe: r, items, portion,
    per100: resolved ? round(resolved.per100) : null,
    rawG: resolved?.rawG ?? 0,
    allIngredients: [...ings.values()].sort((a,b) => a.name.localeCompare(b.name)),
  };
}

export async function listIngredients() {
  return db.select().from(ingredients).orderBy(asc(ingredients.group), asc(ingredients.name));
}
