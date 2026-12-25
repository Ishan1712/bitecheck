import "server-only";
import { TAPE } from "@/lib/tape";
import { db } from "@/db";
import { bodyLog, foodLog, profile, tdeeEstimates } from "@/db/schema";
import { asc, desc, eq, isNotNull, min } from "drizzle-orm";
import { dailySummaries, type DaySummary } from "@/lib/history";
import { getProfile } from "@/lib/train";
import { today, weekStart, shiftDate } from "@/lib/date";
import {
  estimateTdee, suggestTarget, carbsFor, movingAverage, weightTrend, weightAtBodyFat,
  projectDate, plannedKgPerWeek, ESTIMATE_RULES, type WeighIn,
} from "@/lib/trend";

/* ── Phase 4: the body record ──────────────────────────────────── */

export type BodyRow = typeof bodyLog.$inferSelect;

/** Every day with a weight, waist or neck measurement, oldest first. */
export async function bodyHistory(): Promise<BodyRow[]> {
  return (await db.select().from(bodyLog).orderBy(asc(bodyLog.date)))
    .filter(r => r.weightKg != null || r.waistIn != null || r.neckIn != null || r.hipIn != null
              || TAPE.some(t => r[t.key] != null));
}

export const weighInsOf = (rows: BodyRow[]): WeighIn[] =>
  rows.filter(r => r.weightKg != null).map(r => ({ date: r.date, kg: r.weightKg! }));

/** The latest reading of each measurement, wherever it was taken. Waist and
 *  neck are often measured on different days from weight. */
export function latestOf(rows: BodyRow[]) {
  const last = <K extends keyof BodyRow>(k: K) => [...rows].reverse().find(r => r[k] != null);
  const w = last("weightKg"), waist = last("waistIn"), neck = last("neckIn"), hip = last("hipIn"), bf = last("bodyfatPct");
  return {
    weightKg: w?.weightKg ?? null, weightDate: w?.date ?? null,
    waistIn: waist?.waistIn ?? null, neckIn: neck?.neckIn ?? null, hipIn: hip?.hipIn ?? null,
    bodyfatPct: bf?.bodyfatPct ?? null, bodyfatDate: bf?.date ?? null,
  };
}

/* ── weekly review ─────────────────────────────────────────────── */

export type WeekRow = {
  weekStart: string; loggedDays: number; meanKcal: number | null; meanProtein: number | null;
  meanDeficit: number | null; trainingDays: number; avgKg: number | null; weighIns: number;
  waistIn: number | null; bodyfatPct: number | null;
};

/** One row per Monday-start week, newest first. Means are over LOGGED days
 *  only: an empty day is a gap in the record, not a zero-calorie day. */
export function weeklyReview(days: DaySummary[], body: BodyRow[], weeks = 12): WeekRow[] {
  const thisWeek = weekStart(today());
  const out: WeekRow[] = [];
  for (let i = 0; i < weeks; i++) {
    const ws = shiftDate(thisWeek, -7 * i), we = shiftDate(ws, 6);
    const d = days.filter(x => x.date >= ws && x.date <= we);
    const logged = d.filter(x => x.entries > 0);
    const b = body.filter(x => x.date >= ws && x.date <= we);
    const kg = b.filter(x => x.weightKg != null);
    const mean = (f: (x: DaySummary) => number) => logged.length ? logged.reduce((s, x) => s + f(x), 0) / logged.length : null;
    const lastWith = <K extends keyof BodyRow>(k: K) => [...b].reverse().find(x => x[k] != null)?.[k] as number | undefined;
    if (!d.length && !b.length && i > 0) continue;
    out.push({
      weekStart: ws, loggedDays: logged.length,
      meanKcal: mean(x => x.kcal), meanProtein: mean(x => x.protein), meanDeficit: mean(x => x.deficit),
      trainingDays: d.filter(x => x.sessions > 0).length,
      avgKg: kg.length ? kg.reduce((s, x) => s + x.weightKg!, 0) / kg.length : null, weighIns: kg.length,
      waistIn: lastWith("waistIn") ?? null, bodyfatPct: lastWith("bodyfatPct") ?? null,
    });
  }
  return out;
}

/* ── Phase 5: adaptive TDEE, once a week ───────────────────────── */

async function computeFor(weekOf: string) {
  const [days, body, [first]] = await Promise.all([
    dailySummaries(400),
    bodyHistory(),
    db.select({ d: min(foodLog.date) }).from(foodLog),
  ]);
  const intake = days.map(d => ({ date: d.date, kcal: d.entries > 0 ? d.kcal : null, modelledTdee: d.tdee }));
  return estimateTdee(intake, weighInsOf(body), weekOf, first?.d ?? null);
}

export type Adjustment = { from: number; to: number } | null;

/** Called on page load. The first visit in a new week computes and stores
 *  that week's reading; if it's trustworthy and auto-adjust is on, it moves
 *  the intake target (by at most 150 kcal). Later visits just read the row.
 *  Returns the adjustment when this week's reading moved the target, so the
 *  Today screen can say so for the rest of the week. */
export async function ensureWeeklyEstimate(): Promise<Adjustment> {
  const ws = weekStart(today());
  const [existing] = await db.select().from(tdeeEstimates).where(eq(tdeeEstimates.weekStart, ws));
  if (existing) return appliedFrom(existing);

  const e = await computeFor(ws);
  const p = await getProfile();
  const suggested = e.status === "ok" ? suggestTarget(e.adaptiveTdee, p.targetDeficit, p.targetKcal) : null;
  const apply = suggested != null && p.autoAdjust && Math.abs(suggested - p.targetKcal) >= 25;

  // Two requests landing at once: only the one whose insert wins may adjust.
  const inserted = await db.insert(tdeeEstimates).values({
    weekStart: ws, computedAt: new Date(), ...e,
    suggestedKcal: suggested, applied: apply,
  }).onConflictDoNothing().returning();
  if (!inserted.length) {
    const [row] = await db.select().from(tdeeEstimates).where(eq(tdeeEstimates.weekStart, ws));
    return row ? appliedFrom(row) : null;
  }
  if (apply) {
    await db.update(profile).set({
      targetKcal: suggested!, targetCarbs: carbsFor(suggested!, p.targetProtein, p.targetFat),
      targetPrevKcal: p.targetKcal, targetSetAt: new Date(),
    }).where(eq(profile.id, 1));
    return { from: p.targetKcal, to: suggested! };
  }
  return null;
}

async function appliedFrom(row: typeof tdeeEstimates.$inferSelect): Promise<Adjustment> {
  if (!row.applied || row.suggestedKcal == null) return null;
  const p = await getProfile();
  // A manual target set since then wins — don't announce a move that's been overridden.
  if (p.targetPrevKcal == null || Math.round(p.targetKcal) !== Math.round(row.suggestedKcal)) return null;
  return { from: p.targetPrevKcal, to: row.suggestedKcal };
}

/** Throw away this week's stored reading and take it again — for when last
 *  week's food was logged late. Never re-applies a target that was already
 *  moved this week (it reverts that move first, so the cap still holds). */
export async function recomputeThisWeek() {
  const ws = weekStart(today());
  const [row] = await db.select().from(tdeeEstimates).where(eq(tdeeEstimates.weekStart, ws));
  if (row?.applied) {
    const p = await getProfile();
    if (p.targetPrevKcal != null) {
      await db.update(profile).set({
        targetKcal: p.targetPrevKcal, targetCarbs: carbsFor(p.targetPrevKcal, p.targetProtein, p.targetFat),
        targetPrevKcal: null,
      }).where(eq(profile.id, 1));
    }
  }
  await db.delete(tdeeEstimates).where(eq(tdeeEstimates.weekStart, ws));
  return ensureWeeklyEstimate();
}

/* ── everything the Trends page shows ──────────────────────────── */

export async function trendsData() {
  const adjusted = await ensureWeeklyEstimate();
  const [p, body, days, estimates, [lastW]] = await Promise.all([
    getProfile(), bodyHistory(), dailySummaries(400),
    db.select().from(tdeeEstimates).orderBy(desc(tdeeEstimates.weekStart)).limit(26),
    db.select({ d: bodyLog.date }).from(bodyLog).where(isNotNull(bodyLog.weightKg)).orderBy(desc(bodyLog.date)).limit(1),
  ]);

  const weighIns = weighInsOf(body);
  const ma = movingAverage(weighIns);
  const latest = latestOf(body);

  // Recent trend: the last 4 weeks for daily weighers, 8 for weekly ones —
  // the same rule adaptive TDEE uses, for the same reason.
  const ref = lastW?.d ?? today();
  const recent28 = weighIns.filter(w => w.date > shiftDate(ref, -28));
  const span = recent28.length >= 16 ? 28 : 56;
  const trend = weightTrend(weighIns.filter(w => w.date > shiftDate(ref, -span)));

  // Goal weight: only from a measured body fat (waist + neck). No guess without one.
  const currentKg = ma.at(-1)?.avg ?? latest.weightKg;
  const goalKg = currentKg != null && latest.bodyfatPct != null
    ? weightAtBodyFat(currentKg, latest.bodyfatPct, p.targetBfPct)
    : null;
  const plannedRate = plannedKgPerWeek(p.targetDeficit);
  const from = today();
  const projection = currentKg == null || goalKg == null ? null : {
    atPlan: projectDate(from, currentKg, goalKg, plannedRate),
    atTrend: trend && trend.n >= 3 && trend.spanDays >= 14 ? projectDate(from, currentKg, goalKg, trend.kgPerWeek) : null,
  };

  return {
    profile: p, adjusted, body, weighIns, ma, latest, trend, trendSpanDays: span,
    goalKg, currentKg, plannedRate, projection,
    weeks: weeklyReview(days, body, 12),
    estimates, current: estimates[0] ?? null, rules: ESTIMATE_RULES,
  };
}
