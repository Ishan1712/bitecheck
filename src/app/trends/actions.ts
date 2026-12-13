"use server";
import { db } from "@/db";
import { profile } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/train";
import { carbsFor } from "@/lib/trend";
import { recomputeThisWeek } from "@/lib/adaptive";

const refresh = () => { revalidatePath("/trends"); revalidatePath("/"); };

export async function setAutoAdjust(on: boolean) {
  await db.update(profile).set({ autoAdjust: on }).where(eq(profile.id, 1));
  refresh();
}

/** A manual target always wins over the weekly adjustment until the next one. */
export async function setTarget(form: FormData) {
  const kcal = Math.round(Number(form.get("kcal")));
  if (!(kcal >= 1200 && kcal <= 4000)) throw new Error("Target must be between 1,200 and 4,000 kcal.");
  const p = await getProfile();
  await db.update(profile).set({
    targetKcal: kcal, targetCarbs: carbsFor(kcal, p.targetProtein, p.targetFat),
    targetPrevKcal: p.targetKcal, targetSetAt: new Date(),
  }).where(eq(profile.id, 1));
  refresh();
}

export async function recompute() {
  await recomputeThisWeek();
  refresh();
}
