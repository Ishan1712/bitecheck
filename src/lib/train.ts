import "server-only";
import { db } from "@/db";
import { exercises, workoutSessions, exerciseLog, bodyLog, profile, foodLog } from "@/db/schema";
import { eq, and, desc, sql, gte, lte, ilike, or, isNotNull } from "drizzle-orm";
import { bmrMifflin, metKcalNet, acsmWalkKcalMin, everydaySteps } from "@/lib/nutrition";
import { attributeKcal, mechanicalWorkJ, totalVolumeKg, isBodyweight, type LoggedExercise } from "@/lib/effort";
import { weekStart } from "@/lib/date";

export type Session = typeof workoutSessions.$inferSelect;
export type SetRow  = typeof exerciseLog.$inferSelect;

export const sessionsFor = (date: string) =>
  db.select().from(workoutSessions).where(eq(workoutSessions.date, date));

export const setsFor = (sessionId: string) =>
  db.select().from(exerciseLog).where(eq(exerciseLog.sessionId, sessionId))
    .orderBy(exerciseLog.exerciseId, exerciseLog.setNo);

export const exerciseById = async (id: string) =>
  (await db.select().from(exercises).where(eq(exercises.id, id)))[0];

/** The profile row. Seeded once; Phase 5 moves targetKcal. */
export const getProfile = async () => {
  const [p] = await db.select().from(profile).where(eq(profile.id, 1));
  if (!p) throw new Error("No profile row — run `npm run db:seed` against this database.");
  return p;
};

/** Most recent weigh-in on or before `date`. BMR shouldn't reset on days
 *  you don't stand on the scale. */
export const weightOn = async (date: string) =>
  (await db.select({ w: bodyLog.weightKg }).from(bodyLog)
    .where(and(lte(bodyLog.date, date), isNotNull(bodyLog.weightKg)))
    .orderBy(desc(bodyLog.date)).limit(1))[0]?.w
  // Before the first weigh-in: the weight you gave on the "You" screen.
  ?? (await getProfile()).weightKg ?? FALLBACK_KG;

/** Only if neither a weigh-in nor the "You" screen has a weight — the plan's
 *  starting weight. The Today screen asks you to fill in your details. */
export const FALLBACK_KG = 70;

/** Last session's numbers for this exercise, so the logger pre-fills and you
 *  only change what actually moved. This is the strength-progression record. */
export async function lastSetsFor(exerciseId: string, beforeDate: string) {
  const prev = await db.select({ id: workoutSessions.id, date: workoutSessions.date })
    .from(workoutSessions)
    .innerJoin(exerciseLog, eq(exerciseLog.sessionId, workoutSessions.id))
    .where(and(eq(exerciseLog.exerciseId, exerciseId), lte(workoutSessions.date, beforeDate)))
    .orderBy(desc(workoutSessions.date));

  // Strictly earlier only — "last session: today" would be a confusing
  // prefill and would always show a zero delta.
  const older = prev.find(p => p.date < beforeDate);
  if (!older) return null;
  const sets = await db.select().from(exerciseLog)
    .where(and(eq(exerciseLog.sessionId, older.id), eq(exerciseLog.exerciseId, exerciseId)))
    .orderBy(exerciseLog.setNo);
  return sets.length ? { date: older.date, sets } : null;
}

export async function searchExercises(opts: { q?: string; muscle?: string; equipment?: string; limit?: number }) {
  const { q, muscle, equipment, limit = 60 } = opts;
  const where = [];
  if (q) where.push(ilike(exercises.name, `%${q}%`));
  if (equipment) where.push(eq(exercises.equipment, equipment));
  if (muscle) where.push(or(
    ilike(exercises.primaryMuscles, `%"${muscle}"%`),
    ilike(exercises.secondaryMuscles, `%"${muscle}"%`),
  ));
  return where.length
    ? db.select().from(exercises).where(and(...where)).orderBy(exercises.name).limit(limit)
    : db.select().from(exercises).orderBy(exercises.name).limit(limit);
}

export async function facets() {
  const eq_ = (await db.select({ v: exercises.equipment, n: sql<number>`count(*)::int` })
    .from(exercises).groupBy(exercises.equipment))
    .filter(r => r.v).sort((a,b) => Number(b.n) - Number(a.n));
  const muscles = new Map<string, number>();
  for (const r of await db.select({ p: exercises.primaryMuscles }).from(exercises)) {
    for (const m of JSON.parse(r.p ?? "[]") as string[]) muscles.set(m, (muscles.get(m) ?? 0) + 1);
  }
  return {
    equipment: eq_.map(r => ({ value: r.v!, n: Number(r.n) })),
    muscles: [...muscles].sort((a,b) => b[1]-a[1]).map(([value,n]) => ({ value, n })),
  };
}

/* ── the energy balance ────────────────────────────────────────
   TDEE = BMR + TEF + NEAT + exercise, resolved against intake to one
   number: today's deficit. Exercise is NET of BMR — 1 MET *is* your resting
   rate, and BMR already covers all 24 hours. */

export type Balance = {
  bmr: number; tef: number; neat: number; exercise: number;
  tdee: number; intake: number; deficit: number;
  weightKg: number; steps: number; trained: boolean;
  /** Steps the phone counted during sessions (treadmill, cricket) — excluded from NEAT. */
  treadmillSteps: number;
  /** Net kcal per everyday step at today's weight. */
  kcalPerStep: number;
  /** The daily deficit your plan aims for (Profile). */
  plannedDeficit: number;
  /** Today's calorie target (the rings' "remaining" counts down from it). */
  targetKcal: number;
  date: string;
  /** Steps that earn calories: the phone total minus steps inside sessions. */
  countedSteps: number;
};

export async function balanceFor(date: string): Promise<Balance> {
  const [p, [body], weightKg, foods, sessions] = await Promise.all([
    getProfile(),
    db.select().from(bodyLog).where(eq(bodyLog.date, date)),
    weightOn(date),
    db.select({ kcal: foodLog.kcal }).from(foodLog).where(eq(foodLog.date, date)),
    sessionsFor(date),
  ]);
  const intake = foods.reduce((s, r) => s + r.kcal, 0);
  const exercise = sessions.reduce((s, x) => s + x.kcalNet, 0);
  const steps = body?.steps ?? 0;
  const walk = everydaySteps(steps, sessions, p.heightCm, weightKg, p.sex === "male");

  const bmr  = bmrMifflin(weightKg, p.heightCm, p.age, p.sex === "male");
  const tef  = 0.10 * intake;
  const neat = walk.kcal;
  const tdee = bmr + tef + neat + exercise;

  return { bmr, tef, neat, exercise, tdee, intake, deficit: tdee - intake,
           weightKg, steps, treadmillSteps: walk.inSessions, kcalPerStep: walk.perStep, countedSteps: walk.counted,
           trained: sessions.some(s => s.kind !== "other"),
           plannedDeficit: p.targetDeficit, targetKcal: p.targetKcal, date };
}

/** Five training days a week is the load-bearing assumption of the 26-week
 *  target — at four it's 9.2 kg, not 10.6. So it gets counted, visibly. */
export async function trainingDaysThisWeek(date: string) {
  const monday = weekStart(date);
  const rows = await db.select({ d: workoutSessions.date }).from(workoutSessions)
    .where(and(gte(workoutSessions.date, monday), lte(workoutSessions.date, date)));
  const p = await getProfile();
  // Your usual week from the "You" screen: weights days, plus a cricket day.
  const target = p.trainDaysWeek + (p.cricketMinWeek > 0 ? 1 : 0);
  return { days: new Set(rows.map(r => r.d)).size, target, weekStart: monday };
}

export const kcalForSession = (kind: string, met: number, minutes: number, kg: number,
                               speedKmh?: number|null, gradePct?: number|null) =>
  kind === "treadmill" && speedKmh != null && gradePct != null
    // ACSM gives gross VO2; subtract the resting 1 MET the BMR already counts.
    ? Math.max(0, (acsmWalkKcalMin(speedKmh, gradePct, kg) - (kg * 3.5 / 200)) * minutes)
    : metKcalNet(met, kg, minutes);


/** Per-exercise calorie share and mechanical work for one session.
 *  The kcal figures are a split of the session's validated total — they sum
 *  back to it exactly. The work figure is real physics, reported as work. */
export async function exerciseBreakdown(sessionId: string, bodyKg: number) {
  const [s] = await db.select().from(workoutSessions).where(eq(workoutSessions.id, sessionId));
  const rows = await setsFor(sessionId);
  if (!s || !rows.length) return new Map<string, { kcal:number; share:number; workKj:number; volumeKg:number }>();

  const meta = new Map((await db.select({ id: exercises.id, mechanic: exercises.mechanic, equipment: exercises.equipment })
    .from(exercises)).map(e => [e.id, e]));
  const byEx = new Map<string, LoggedExercise>();
  for (const r of rows) {
    const e = byEx.get(r.exerciseId)
      ?? { exerciseId: r.exerciseId, mechanic: meta.get(r.exerciseId)?.mechanic as LoggedExercise["mechanic"],
           bodyweight: isBodyweight(meta.get(r.exerciseId)?.equipment), sets: [] };
    e.sets.push({ reps: r.reps, loadKg: r.loadKg });
    byEx.set(r.exerciseId, e);
  }
  const list = [...byEx.values()];
  const split = attributeKcal(list, s.kcalNet, bodyKg);

  return new Map(list.map((e, i) => [e.exerciseId, {
    kcal: split[i].kcal, share: split[i].share,
    workKj: mechanicalWorkJ(e, bodyKg) / 1000,
    volumeKg: totalVolumeKg(e),
  }]));
}

/** Your most recent distinct treadmill settings, newest first — the presets
 *  are whatever you actually do, not fixed values. */
export async function recentTreadmill(limit = 3) {
  const rows = await db.select({ s: workoutSessions.speedKmh, g: workoutSessions.gradePct })
    .from(workoutSessions).where(eq(workoutSessions.kind, "treadmill"))
    .orderBy(desc(workoutSessions.date)).limit(40);
  const seen = new Set<string>(), out: { speedKmh: number; gradePct: number }[] = [];
  for (const r of rows) {
    if (r.s == null || r.g == null) continue;
    const k = `${r.s}/${r.g}`;
    if (!seen.has(k)) { seen.add(k); out.push({ speedKmh: r.s, gradePct: r.g }); }
    if (out.length === limit) break;
  }
  return out;
}

/** The whole library, minimal columns — ~900 rows, small enough to group by
 *  muscle in one pass instead of a query per muscle. */
export async function libraryIndex() {
  const rows = await db.select({
    id: exercises.id, name: exercises.name, equipment: exercises.equipment,
    primaryMuscles: exercises.primaryMuscles, libCategory: exercises.libCategory, imageStart: exercises.imageStart,
  }).from(exercises).where(sql`${exercises.category} <> 'steps' and ${exercises.id} <> 'treadmill'`)
    .orderBy(exercises.name);
  return rows.map(r => ({ ...r, muscles: JSON.parse(r.primaryMuscles ?? "[]") as string[] }));
}
export type LibraryRow = Awaited<ReturnType<typeof libraryIndex>>[number];

/** Exercise ids already in a session, and the session's date. */
export async function sessionContents(sessionId: string) {
  const [s] = await db.select({ date: workoutSessions.date, kind: workoutSessions.kind })
    .from(workoutSessions).where(eq(workoutSessions.id, sessionId));
  if (!s) return null;
  const rows = await db.selectDistinct({ id: exerciseLog.exerciseId }).from(exerciseLog)
    .where(eq(exerciseLog.sessionId, sessionId));
  return { date: s.date, kind: s.kind, exerciseIds: new Set(rows.map(r => r.id)) };
}
