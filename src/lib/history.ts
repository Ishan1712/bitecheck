import "server-only";
import { db } from "@/db";
import { foodLog, bodyLog, workoutSessions } from "@/db/schema";
import { sql } from "drizzle-orm";
import { getProfile, FALLBACK_KG } from "@/lib/train";
import { bmrMifflin, everydaySteps } from "@/lib/nutrition";

export type DaySummary = {
  date: string;
  kcal: number; protein: number; carbs: number; fat: number;
  fiber: number; entries: number;
  softKcal: number;                 // from estimated / guess entries
  exercise: number; sessions: number;
  steps: number; waterMl: number; weightKg: number | null;
  tdee: number; deficit: number;
};

/** Every day that has anything recorded — food, training, or a weigh-in.
 *  Logged data is stored against its own date and never rolls forward, so
 *  this is the full history and it is what Phase 5 reads. */
export async function dailySummaries(limit = 60): Promise<DaySummary[]> {
  const p = await getProfile();

  const food = await db.select({
      date: foodLog.date,
      kcal: sql<number>`sum(${foodLog.kcal})`, protein: sql<number>`sum(${foodLog.protein})`,
      carbs: sql<number>`sum(${foodLog.carbs})`, fat: sql<number>`sum(${foodLog.fat})`,
      fiber: sql<number>`sum(${foodLog.fiber})`, n: sql<number>`count(*)::int`,
      soft: sql<number>`sum(case when ${foodLog.confidence} <> 'measured' then ${foodLog.kcal} else 0 end)`,
    }).from(foodLog).groupBy(foodLog.date);

  const train = await db.select({
      date: workoutSessions.date,
      kcal: sql<number>`sum(${workoutSessions.kcalNet})`, n: sql<number>`count(*)::int`,
    }).from(workoutSessions).groupBy(workoutSessions.date);

  const body = await db.select().from(bodyLog);
  // Treadmill walks and cricket, so their steps aren't counted again as everyday steps.
  const walks = await db.select({ date: workoutSessions.date, kind: workoutSessions.kind,
      speedKmh: workoutSessions.speedKmh, minutes: workoutSessions.minutes, stepsInside: workoutSessions.stepsInside })
    .from(workoutSessions);

  const dates = new Set<string>([
    ...food.map(r => r.date), ...train.map(r => r.date),
    ...body.filter(b => b.steps || b.weightKg || b.waterMl).map(b => b.date),
  ]);

  // Weight carries forward — BMR shouldn't reset on days you skip the scale.
  const weighIns = body.filter(b => b.weightKg != null)
    .sort((a, b) => a.date.localeCompare(b.date));
  const weightOn = (d: string) =>
    [...weighIns].reverse().find(w => w.date <= d)?.weightKg ?? null;

  return [...dates].sort((a, b) => b.localeCompare(a)).slice(0, limit).map(date => {
    const f = food.find(r => r.date === date);
    const t = train.find(r => r.date === date);
    const b = body.find(r => r.date === date);
    const kcal = Number(f?.kcal ?? 0);
    const exercise = Number(t?.kcal ?? 0);
    const steps = b?.steps ?? 0;
    const kg = weightOn(date) ?? p.weightKg ?? FALLBACK_KG;
    const tdee = bmrMifflin(kg, p.heightCm, p.age, p.sex === "male")
               + 0.10 * kcal + everydaySteps(steps, walks.filter(w => w.date === date), p.heightCm, kg, p.sex === "male").kcal + exercise;
    return {
      date, kcal, protein:Number(f?.protein ?? 0), carbs:Number(f?.carbs ?? 0),
      fat:Number(f?.fat ?? 0), fiber:Number(f?.fiber ?? 0), entries:Number(f?.n ?? 0),
      softKcal:Number(f?.soft ?? 0), exercise, sessions:Number(t?.n ?? 0),
      steps, waterMl:b?.waterMl ?? 0, weightKg:b?.weightKg ?? null,
      tdee, deficit: tdee - kcal,
    };
  });
}

/** Only days with food logged count — a day with no entries is a gap in the
 *  record, not a zero-calorie day, and averaging it in would be a lie. */
export function rollup(days: DaySummary[], proteinTarget: number) {
  const logged = days.filter(d => d.entries > 0);
  if (!logged.length) return null;
  const sum = (f: (d: DaySummary) => number) => logged.reduce((s, d) => s + f(d), 0);
  return {
    days: logged.length,
    meanKcal: sum(d => d.kcal) / logged.length,
    meanProtein: sum(d => d.protein) / logged.length,
    meanDeficit: sum(d => d.deficit) / logged.length,
    totalDeficit: sum(d => d.deficit),
    proteinHitRate: logged.filter(d => d.protein >= proteinTarget).length / logged.length,
    softShare: sum(d => d.softKcal) / Math.max(sum(d => d.kcal), 1),
    trainingDays: days.filter(d => d.sessions > 0).length,
  };
}
