"use server";
import { db } from "@/db";
import { recipes, recipeItems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

/** Editing a recipe changes it from here on. Past food_log rows keep their
 *  snapshot — that is the whole point of storing macros as literal columns. */
export async function saveRecipe(id: string, form: FormData) {
  const cooked = Number(form.get("cookedWeightG"));
  const weighed = form.get("cookedWeighed") === "on";
  if (!Number.isFinite(cooked) || cooked <= 0) throw new Error("Cooked weight must be greater than 0 g.");

  await db.update(recipes).set({
    cookedWeightG: cooked,
    cookedWeighed: weighed,
    // Weighing the batch is the one thing that upgrades a dish out of `estimated`.
    confidence: weighed ? "measured" : (form.get("confidence") as "estimated"|"guess") ?? "estimated",
    notes: (form.get("notes") as string) || null,
    updatedAt: new Date(),
  }).where(eq(recipes.id, id));

  for (const [k, v] of form.entries()) {
    const m = /^item-(.+)-g$/.exec(k);
    if (!m) continue;
    const grams = Number(v);
    if (Number.isFinite(grams) && grams >= 0) {
      await db.update(recipeItems).set({ rawG: grams }).where(eq(recipeItems.id, m[1]));
    }
  }
  revalidatePath(`/recipes/${id}`);
  revalidatePath("/recipes");
}

/** Scale every scaling ingredient at once, and the cooked weight with them. */
export async function scaleBatch(id: string, factor: number) {
  if (!(factor > 0)) throw new Error("Scale factor must be greater than 0.");
  await db.transaction(async tx => {
    const [r] = await tx.select().from(recipes).where(eq(recipes.id, id));
    if (!r) throw new Error("Recipe not found.");
    for (const it of await tx.select().from(recipeItems).where(eq(recipeItems.recipeId, id))) {
      if (it.scalesWithBatch) {
        await tx.update(recipeItems).set({ rawG: +(it.rawG * factor).toFixed(1) }).where(eq(recipeItems.id, it.id));
      }
    }
    await tx.update(recipes).set({ cookedWeightG: +(r.cookedWeightG * factor).toFixed(1), updatedAt: new Date() })
      .where(eq(recipes.id, id));
  });

  revalidatePath(`/recipes/${id}`);
  revalidatePath("/recipes");
}

export async function toggleScales(itemId: string, recipeId: string, value: boolean) {
  await db.update(recipeItems).set({ scalesWithBatch: value }).where(eq(recipeItems.id, itemId));
  revalidatePath(`/recipes/${recipeId}`);
}
