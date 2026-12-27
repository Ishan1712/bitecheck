/* Load your diet and workout plan from a JSON file into the database.
 *
 *   npm run db:plan -- /path/to/my-plan.json
 *
 * The plan is personal, so keep the file OUTSIDE this repo. The script
 * replaces the whole plan (plan_days, plan_meals, plan_lifts) in one
 * transaction, after checking that every food and exercise exists.
 *
 * File shape:
 *   { "days":  [{ "day": 1, "title": "Push A", "kind": "lifting", "minutes": 45,
 *                 "cardio": "Incline walk, 30 min", "notes": null }],
 *     "meals": [{ "day": 1, "meal": "breakfast", "targetType": "recipe",
 *                 "targetId": "idli", "grams": 150, "amount": "3 idlis" }],
 *     "lifts": [{ "day": 1, "exerciseId": "Leg_Press", "sets": 4, "repsLo": 10,
 *                 "repsHi": 12, "superset": null, "note": null,
 *                 "bandExerciseId": "Squats_-_With_Bands", "bandNote": null }] }
 * bandExerciseId is the resistance-band version, for home days (optional).
 * Days run 1 (Monday) to 7 (Sunday); meals and lifts keep the file's order. */
import { readFileSync } from "node:fs";
import { openDb } from "./db";
import { planDays, planMeals, planLifts, ingredients, recipes, exercises } from "../src/db/schema";
import { inArray } from "drizzle-orm";

type Day = typeof planDays.$inferInsert;
type MealIn = Omit<typeof planMeals.$inferInsert, "id" | "pos">;
type LiftIn = Omit<typeof planLifts.$inferInsert, "id" | "pos">;

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Give the plan file: npm run db:plan -- /path/to/plan.json");
  const plan = JSON.parse(readFileSync(file, "utf8")) as { days: Day[]; meals: MealIn[]; lifts: LiftIn[] };
  const okDay = (d: number) => Number.isInteger(d) && d >= 1 && d <= 7;
  for (const x of [...plan.days, ...plan.meals, ...plan.lifts])
    if (!okDay(x.day)) throw new Error(`Day must be 1–7, got ${x.day}`);

  const { db, close, where } = await openDb();
  try {
    // Every food and exercise must exist — a typo would show as a blank row.
    const recIds = plan.meals.filter(m => m.targetType === "recipe").map(m => m.targetId);
    const ingIds = plan.meals.filter(m => m.targetType === "ingredient").map(m => m.targetId);
    const exIds = plan.lifts.flatMap(l => l.bandExerciseId ? [l.exerciseId, l.bandExerciseId] : [l.exerciseId]);
    const have = new Set([
      ...(recIds.length ? await db.select({ id: recipes.id }).from(recipes).where(inArray(recipes.id, recIds)) : []),
      ...(ingIds.length ? await db.select({ id: ingredients.id }).from(ingredients).where(inArray(ingredients.id, ingIds)) : []),
      ...(exIds.length ? await db.select({ id: exercises.id }).from(exercises).where(inArray(exercises.id, exIds)) : []),
    ].map(r => r.id));
    const missing = [...new Set([...recIds, ...ingIds, ...exIds])].filter(id => !have.has(id));
    if (missing.length) throw new Error(`Not in the database: ${missing.join(", ")}`);

    const pos = new Map<number, number>();
    const next = (d: number) => { const n = (pos.get(d) ?? 0) + 1; pos.set(d, n); return n; };
    const meals = plan.meals.map(m => { const p = next(m.day); return { ...m, id: `m${m.day}-${p}`, pos: p }; });
    pos.clear();
    const lifts = plan.lifts.map(l => { const p = next(l.day); return { ...l, id: `l${l.day}-${p}`, pos: p }; });

    await db.transaction(async tx => {
      await tx.delete(planMeals); await tx.delete(planLifts); await tx.delete(planDays);
      if (plan.days.length) await tx.insert(planDays).values(plan.days);
      if (meals.length) await tx.insert(planMeals).values(meals);
      if (lifts.length) await tx.insert(planLifts).values(lifts);
    });
    console.log(`Plan loaded into ${where}: ${plan.days.length} days, ${meals.length} meal items, ${lifts.length} exercises.`);
  } finally { await close(); }
}
main().catch(e => { console.error(e.message); process.exit(1); });
