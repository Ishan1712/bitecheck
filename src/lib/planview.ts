import "server-only";
import { db } from "@/db";
import { planDays, planMeals, planLifts, exercises, foodLog } from "@/db/schema";
import { eq, asc, inArray } from "drizzle-orm";
import { resolveFood, amountFor, MEALS, type Meal } from "@/lib/food";
import { add, ZERO, type Macros } from "@/lib/nutrition";
import { lastSetsFor } from "@/lib/train";
import { exerciseImg } from "@/lib/format";

/* Reads your plan (schema: plan_days / plan_meals / plan_lifts) for the
 * Diet plan and Workout plan pages. Food is resolved against today's
 * recipes, so a recipe change moves the plan's totals with it. */

export const planWeek = () => db.select().from(planDays).orderBy(asc(planDays.day));

export type PlanItem = { id: string; label: string; grams: number; amount: string | null;
  targetType: "ingredient" | "recipe"; targetId: string; m: Macros; missing: boolean };

export async function dietDay(day: number, logDate: string) {
  const rows = await db.select().from(planMeals).where(eq(planMeals.day, day)).orderBy(asc(planMeals.pos));
  const logged = await db.select({ meal: foodLog.meal, targetId: foodLog.targetId })
    .from(foodLog).where(eq(foodLog.date, logDate));
  const items: (PlanItem & { meal: Meal })[] = await Promise.all(rows.map(async r => {
    const f = await resolveFood({ targetType: r.targetType, targetId: r.targetId });
    return { id: r.id, meal: r.meal, label: f?.label ?? r.targetId, grams: r.grams, amount: r.amount,
      targetType: r.targetType, targetId: r.targetId, m: f ? amountFor(f, r.grams) : ZERO, missing: !f };
  }));
  const meals = MEALS.map(meal => {
    const its = items.filter(i => i.meal === meal);
    const total = its.reduce((t, i) => add(t, i.m), ZERO);
    // "Logged" once everything in the meal is on that day under that meal.
    const have = new Set(logged.filter(l => l.meal === meal).map(l => l.targetId));
    return { meal, items: its, total, logged: its.length > 0 && its.every(i => have.has(i.targetId)) };
  }).filter(m => m.items.length);
  return { meals, total: meals.reduce((t, m) => add(t, m.total), ZERO) };
}

export async function workoutDay(day: number, date: string) {
  const lifts = await db.select().from(planLifts).where(eq(planLifts.day, day)).orderBy(asc(planLifts.pos));
  const ids = [...new Set(lifts.flatMap(l => l.bandExerciseId ? [l.exerciseId, l.bandExerciseId] : [l.exerciseId]))];
  const ex = ids.length ? await db.select().from(exercises).where(inArray(exercises.id, ids)) : [];
  const byId = new Map(ex.map(e => [e.id, e]));
  return Promise.all(lifts.map(async l => {
    const e = byId.get(l.exerciseId);
    const last = await lastSetsFor(l.exerciseId, date);
    return { ...l, name: e?.name ?? l.exerciseId, missing: !e,
      muscle: (JSON.parse(e?.primaryMuscles ?? "[]") as string[])[0] ?? null,
      image: exerciseImg(e?.imageStart),
      band: l.bandExerciseId ? { id: l.bandExerciseId, name: byId.get(l.bandExerciseId)?.name ?? l.bandExerciseId,
        image: exerciseImg(byId.get(l.bandExerciseId)?.imageStart), note: l.bandNote } : null,
      last: last && { date: last.date, top: Math.max(...last.sets.map(s => s.loadKg)), sets: last.sets.length,
        reps: last.sets.map(s => s.reps) } };
  }));
}
