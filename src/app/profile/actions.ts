"use server";
import { db } from "@/db";
import { profile, bodyLog } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getProfile, recentTreadmill } from "@/lib/train";
import { bodyHistory, latestOf } from "@/lib/adaptive";
import { bodyFatFor } from "@/lib/nutrition";
import { planFor } from "@/lib/plan";
import { today } from "@/lib/date";

export type YouInput = {
  sex: "male" | "female"; age: number; heightCm: number;
  /** Only the measurements you changed — each becomes part of today's weigh-in. */
  measured: { weightKg?: number; waistIn?: number; neckIn?: number; hipIn?: number };
  targetBfPct: number; stepsBaseline: number;
  trainDaysWeek: number; sessionMin: number; cricketMinWeek: number; treadmillMinWeek: number;
  deficit: number; proteinPerKg: number; fatPct: number;
  /** Also replace the daily calorie and macro targets with the plan's. */
  applyTarget: boolean;
};

const check = (v: number, lo: number, hi: number, what: string) => {
  if (!(Number.isFinite(v) && v >= lo && v <= hi)) throw new Error(`${what} should be between ${lo} and ${hi}.`);
};

export async function saveYou(i: YouInput): Promise<{ ok: true; target?: number } | { ok: false; error: string }> {
  try {
    if (i.sex !== "male" && i.sex !== "female") throw new Error("Pick male or female — BMR and body fat depend on it.");
    check(i.age, 15, 90, "Age");
    check(i.heightCm, 120, 220, "Height (cm)");
    check(i.targetBfPct, 5, 40, "Goal body fat %");
    check(i.stepsBaseline, 0, 40000, "Steps a day");
    check(i.trainDaysWeek, 0, 7, "Weights days a week");
    check(i.sessionMin, 0, 240, "Minutes per session");
    check(i.cricketMinWeek, 0, 900, "Cricket minutes a week");
    check(i.treadmillMinWeek, 0, 900, "Treadmill minutes a week");
    check(i.deficit, 0, 1200, "Daily deficit");
    check(i.proteinPerKg, 1.2, 3.0, "Protein g/kg");
    check(i.fatPct, 15, 40, "Fat %");
    const m = i.measured;
    if (m.weightKg != null) check(m.weightKg, 30, 250, "Weight (kg)");
    if (m.waistIn != null) check(m.waistIn, 20, 70, "Waist (in)");
    if (m.neckIn != null) check(m.neckIn, 9, 25, "Neck (in)");
    if (m.hipIn != null) check(m.hipIn, 25, 70, "Hip (in)");

    // 1. Anything you measured goes into today's weigh-in, like the Weigh-in screen.
    const date = today();
    const patch = Object.fromEntries(Object.entries(m).filter(([, v]) => v != null));
    if (Object.keys(patch).length) {
      await db.insert(bodyLog).values({ date, waterMl: 0, ...patch })
        .onConflictDoUpdate({ target: bodyLog.date, set: patch });
    }

    const prev = await getProfile();
    const history = await bodyHistory();
    const latest = latestOf(history);
    const weightKg = m.weightKg ?? latest.weightKg ?? prev.weightKg;
    if (weightKg == null) throw new Error("Enter your weight — every calorie figure starts from it.");

    // 2. The details themselves.
    await db.update(profile).set({
      sex: i.sex, age: Math.round(i.age), heightCm: i.heightCm, weightKg,
      targetBfPct: i.targetBfPct, stepsBaseline: Math.round(i.stepsBaseline),
      trainDaysWeek: Math.round(i.trainDaysWeek), sessionMin: Math.round(i.sessionMin),
      cricketMinWeek: Math.round(i.cricketMinWeek), treadmillMinWeek: Math.round(i.treadmillMinWeek),
      targetDeficit: Math.round(i.deficit), proteinPerKg: i.proteinPerKg, fatPct: i.fatPct,
      setUpAt: new Date(),
    }).where(eq(profile.id, 1));

    // 3. Height or sex may have changed: re-derive body fat on every day with
    //    a tape measurement, so the trend stays one consistent equation.
    if (prev.heightCm !== i.heightCm || prev.sex !== i.sex || Object.keys(patch).length) {
      for (const r of await db.select().from(bodyLog)) {
        if (r.waistIn == null && r.neckIn == null) continue;
        const bf = bodyFatFor(i.sex, i.heightCm, r);
        await db.update(bodyLog).set({ bodyfatPct: bf != null ? +bf.toFixed(1) : null }).where(eq(bodyLog.date, r.date));
      }
    }

    // 4. Optionally, the starting targets.
    let target: number | undefined;
    if (i.applyTarget) {
      const tm = (await recentTreadmill(1))[0] ?? { speedKmh: 5.5, gradePct: 8 };
      const bf = latestOf(await bodyHistory()).bodyfatPct;
      const plan = planFor({
        sex: i.sex, age: i.age, heightCm: i.heightCm, weightKg, bodyfatPct: bf, targetBfPct: i.targetBfPct,
        stepsPerDay: i.stepsBaseline, trainDaysWeek: i.trainDaysWeek, sessionMin: i.sessionMin,
        cricketMinWeek: i.cricketMinWeek, treadmillMinWeek: i.treadmillMinWeek,
        treadmillKmh: tm.speedKmh, treadmillGrade: tm.gradePct,
        deficit: i.deficit, proteinPerKg: i.proteinPerKg, fatPct: i.fatPct,
      });
      target = plan.eat;
      await db.update(profile).set({
        targetKcal: plan.eat, targetProtein: plan.protein, targetFat: plan.fat, targetCarbs: plan.carbs,
        targetPrevKcal: prev.targetKcal, targetSetAt: new Date(),
      }).where(eq(profile.id, 1));
    }

    for (const p of ["/", "/profile", "/body", "/train", "/trends", "/history"]) revalidatePath(p);
    return { ok: true, target };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
