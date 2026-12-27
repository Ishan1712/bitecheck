import { NextResponse } from "next/server";
import { TAPE, type Tape } from "@/lib/tape";
import { db } from "@/db";
import { workoutSessions, exerciseLog, bodyLog, exercises, planDays, planLifts } from "@/db/schema";
import { eq, and, asc, inArray } from "drizzle-orm";
import { kcalForSession, weightOn, getProfile, lastSetsFor } from "@/lib/train";
import { bodyFatFor } from "@/lib/nutrition";
import { inferSessionMet, isBodyweight, type LoggedExercise } from "@/lib/effort";
import { restingKcal, metKcalNet } from "@/lib/nutrition";
import { revalidatePath } from "next/cache";
import { today } from "@/lib/date";
import { cleanBands, bandsKg, joinBands, parseBands } from "@/lib/bands";

/* Same JSON-over-POST shape as /api/log so the offline queue can replay
   training entries exactly the same way. */

type Body =
  | { op:"session"; clientId?:string; date:string; kind:"lifting"|"cardio"|"treadmill"|"cricket"|"cycling"|"other";
      minutes:number; met?:number; speedKmh?:number; gradePct?:number; notes?:string;
      /** cricket: steps the phone counted during the game, if it was on you */
      stepsInside?:number|null }
  | { op:"session-delete"; id:string }
  | { op:"exercise-remove"; sessionId:string; exerciseId:string }
  | { op:"session-edit"; id:string; minutes:number; met?:number; speedKmh?:number; gradePct?:number; date?:string;
      stepsInside?:number|null }
  | { op:"sets"; clientId?:string; sessionId:string; exerciseId:string;
      /** bands: the resistance bands held together for that set (lib/bands.ts);
       *  the set's load is then their summed rating, whatever loadKg says. */
      sets?:{ reps:number; loadKg:number; bands?:string[]|null }[];
      /** Adding from the library: start from last time's sets, if any. */
      prefill?:boolean }
  | { op:"steps"; date:string; steps:number }
  | ({ op:"body"; date:string; weightKg?:number|null; waistIn?:number|null; neckIn?:number|null; hipIn?:number|null; notes?:string|null } & Tape)
  | { op:"body-delete"; date:string }
  /** Workout plan page: start that day's session with every planned exercise in it. */
  | { op:"plan-start"; clientId?:string; date:string; day:number;
      /** Home day: use each exercise's resistance-band version where there is one. */
      bands?:boolean };

export async function POST(req: Request) {
  let b: Body;
  try { b = await req.json(); }
  catch { return NextResponse.json({ error: "Body must be JSON." }, { status: 400 }); }
  try {
    switch (b.op) {
      case "session":        return NextResponse.json(await session(b));
      case "session-delete": return NextResponse.json(await delSession(b));
      case "session-edit":   return NextResponse.json(await editSession(b));
      case "exercise-remove": return NextResponse.json(await removeExercise(b));
      case "sets":           return NextResponse.json(await sets(b));
      case "steps":          return NextResponse.json(await steps(b));
      case "body":           return NextResponse.json(await body(b));
      case "body-delete":    return NextResponse.json(await bodyDelete(b));
      case "plan-start":     return NextResponse.json(await planStart(b));
      default:               return NextResponse.json({ error: "Unknown op." }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  } finally {
    revalidatePath("/"); revalidatePath("/train"); revalidatePath("/body"); revalidatePath("/trends"); revalidatePath("/profile"); revalidatePath("/workout");
  }
}

const currentWeight = weightOn;

async function session(b: Extract<Body,{op:"session"}>) {
  if (!(b.minutes > 0)) throw new Error("Enter how many minutes you trained.");
  const id = b.clientId ?? crypto.randomUUID();
  if ((await db.select({ id: workoutSessions.id }).from(workoutSessions).where(eq(workoutSessions.id, id))).length)
    return { ok: true, id, duplicate: true };

  const kg = await currentWeight(b.date);
  // Compendium 02054 (normal weights session) 3.5 · 15150 cricket 4.8
  const met = b.kind === "treadmill" ? 0 : b.kind === "cricket" ? CRICKET_MET : (b.met ?? 3.5);
  const stepsInside = stepsDuring(b.stepsInside, b.minutes);
  if (b.kind === "cycling" && !(b.met != null && b.met >= 3 && b.met <= 17))
    throw new Error("Pick how hard you rode.");
  if (b.kind === "treadmill" && (b.speedKmh == null || b.gradePct == null))
    throw new Error("Treadmill needs a speed and an incline.");
  if (b.kind === "treadmill" && (b.speedKmh! < 3 || b.speedKmh! > 6.4))
    throw new Error("The ACSM walking equation is only valid from 3 to 6.4 km/h.");

  const kcalNet = Math.round(
    kcalForSession(b.kind, met, b.minutes, kg, b.speedKmh, b.gradePct));
  // Gross is stored only so the UI can show why it differs from the machine.
  const kcalGross = Math.round(kcalNet + restingKcal(kg, b.minutes));

  await db.insert(workoutSessions).values({
    id, date: b.date, kind: b.kind, minutes: b.minutes,
    intensityMet: b.kind === "treadmill" ? impliedMet(b.speedKmh!, b.gradePct!) : met,
    speedKmh: b.speedKmh ?? null, gradePct: b.gradePct ?? null, stepsInside,
    kcalNet, kcalGross,                        // snapshot — weight changes later must not rewrite it
    notes: b.notes ?? null,
  }).onConflictDoNothing();
  return { ok: true, id, kcalNet, kcalGross };
}

/** 2024 Adult Compendium 15150: cricket (batting, bowling, fielding). */
const CRICKET_MET = 4.8;

/** Steps the phone counted during a session: blank means none (phone in the
 *  bag). More than ~200 a minute isn't possible while playing. */
function stepsDuring(n: number | null | undefined, minutes: number) {
  if (n == null || Number.isNaN(n) || n <= 0) return null;
  if (n > minutes * 200) throw new Error("That's more steps than the game's length allows — check the number.");
  return Math.round(n);
}

/** ACSM VO2 → MET, recorded so the session is readable without recomputing. */
const impliedMet = (speedKmh: number, gradePct: number) => {
  const m = speedKmh * 1000 / 60;
  return +((0.1*m + 1.8*m*(gradePct/100) + 3.5) / 3.5).toFixed(2);
};

/** Change a session's minutes / intensity / speed and incline. Calories are
 *  re-derived exactly as when it was first logged; a lifting session with
 *  logged sets keeps reading its intensity from those sets. */
async function editSession(b: Extract<Body,{op:"session-edit"}>) {
  if (!(b.minutes > 0)) throw new Error("Enter how many minutes you trained.");
  const [s] = await db.select().from(workoutSessions).where(eq(workoutSessions.id, b.id));
  if (!s) throw new Error("That session has already been removed.");
  // Moving it to another day: sets travel with it (they hang off the session).
  const date = b.date ?? s.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("That date isn't valid.");
  if (date > today()) throw new Error("A session can't be in the future.");
  if (date !== s.date) await db.update(workoutSessions).set({ date }).where(eq(workoutSessions.id, b.id));
  const kg = await currentWeight(date);

  if (s.kind === "treadmill") {
    const speed = b.speedKmh ?? s.speedKmh, grade = b.gradePct ?? s.gradePct;
    if (speed == null || grade == null) throw new Error("Treadmill needs a speed and an incline.");
    if (speed < 3 || speed > 6.4) throw new Error("Speed must be between 3 and 6.4 km/h (walking).");
    if (grade < 0 || grade > 30) throw new Error("Incline must be between 0 and 30%.");
    const kcalNet = Math.round(kcalForSession("treadmill", 0, b.minutes, kg, speed, grade));
    await db.update(workoutSessions).set({
      minutes: b.minutes, speedKmh: speed, gradePct: grade, intensityMet: impliedMet(speed, grade),
      kcalNet, kcalGross: Math.round(kcalNet + restingKcal(kg, b.minutes)),
    }).where(eq(workoutSessions.id, b.id));
    return { ok: true, kcalNet, date };
  }

  const met = s.kind === "cricket" ? CRICKET_MET : (b.met ?? s.intensityMet);
  const kcalNet = Math.round(metKcalNet(met, kg, b.minutes));
  const stepsInside = b.stepsInside !== undefined ? stepsDuring(b.stepsInside, b.minutes) : s.stepsInside;
  await db.update(workoutSessions).set({
    minutes: b.minutes, intensityMet: met, kcalNet, stepsInside,
    kcalGross: Math.round(kcalNet + restingKcal(kg, b.minutes)), metDerived: false,
  }).where(eq(workoutSessions.id, b.id));
  // Sets logged? Their intensity wins, now over the new duration.
  const re = s.kind === "lifting" ? await recomputeLifting(b.id) : {};
  return { ok: true, kcalNet, date, ...re };
}

/** Take one exercise (and its sets) out of a session. If it was the last one,
 *  the session keeps its current effort but stops claiming it came from sets. */
async function removeExercise(b: Extract<Body,{op:"exercise-remove"}>) {
  await db.delete(exerciseLog)
    .where(and(eq(exerciseLog.sessionId, b.sessionId), eq(exerciseLog.exerciseId, b.exerciseId)));
  const left = await db.select({ id: exerciseLog.id }).from(exerciseLog).where(eq(exerciseLog.sessionId, b.sessionId));
  if (!left.length) {
    await db.update(workoutSessions).set({ metDerived: false }).where(eq(workoutSessions.id, b.sessionId));
    return { ok: true, left: 0 };
  }
  return { ok: true, left: left.length, ...(await recomputeLifting(b.sessionId)) };
}

async function delSession(b: Extract<Body,{op:"session-delete"}>) {
  await db.delete(workoutSessions).where(eq(workoutSessions.id, b.id));
  return { ok: true };
}

async function sets(b: Extract<Body,{op:"sets"}>) {
  const [ex] = await db.select({ id: exercises.id, equipment: exercises.equipment }).from(exercises).where(eq(exercises.id, b.exerciseId));
  if (!ex) throw new Error("That exercise isn't in the library.");
  if (b.prefill) {
    // Never overwrite sets already logged for this exercise in this session.
    const have = await db.select({ id: exerciseLog.id }).from(exerciseLog)
      .where(and(eq(exerciseLog.sessionId, b.sessionId), eq(exerciseLog.exerciseId, b.exerciseId)));
    if (have.length) return { ok: true, n: have.length, existing: true };
    const [sess] = await db.select({ date: workoutSessions.date }).from(workoutSessions).where(eq(workoutSessions.id, b.sessionId));
    if (!sess) throw new Error("That session has been removed.");
    const last = await lastSetsFor(b.exerciseId, sess.date);
    // First time: a typical 3 × 10 to edit, so the session's effort estimate
    // isn't dragged down by a lone placeholder set.
    b.sets = last ? last.sets.map(x => ({ reps: x.reps, loadKg: x.loadKg, bands: parseBands(x.bands) }))
      : ex.equipment === "bands"
        ? Array.from({ length: 3 }, () => ({ reps: 12, loadKg: 0, bands: ["red"] }))
        : [{ reps: 10, loadKg: 10 }, { reps: 10, loadKg: 10 }, { reps: 10, loadKg: 10 }];
  }
  const sets = b.sets ?? [];
  if (!sets.length) throw new Error("Add at least one set.");
  if (sets.some(s => !(s.reps > 0))) throw new Error("Every set needs at least one rep.");
  const rows = sets.map(s => {
    if (s.bands == null) return { reps: s.reps, loadKg: s.loadKg ?? 0, bands: null };
    const bs = cleanBands(s.bands);
    if (!bs.length) throw new Error("Pick the band (or bands) you used for every set.");
    return { reps: s.reps, loadKg: bandsKg(bs), bands: joinBands(bs) };
  });
  // Replace this exercise's sets wholesale — simpler than diffing, and the
  // logger always submits the full list. One transaction, so a failure
  // can never leave the exercise with its old sets deleted and no new ones.
  await db.transaction(async tx => {
    await tx.delete(exerciseLog)
      .where(and(eq(exerciseLog.sessionId, b.sessionId), eq(exerciseLog.exerciseId, b.exerciseId)));
    await tx.insert(exerciseLog).values(rows.map((s, i) => ({
      id: `${b.sessionId}:${b.exerciseId}:${i}`, sessionId: b.sessionId,
      exerciseId: b.exerciseId, setNo: i + 1, reps: s.reps, loadKg: s.loadKg, bands: s.bands,
    })));
  });
  return { ok: true, n: sets.length, ...(await recomputeLifting(b.sessionId)) };
}

/** A lifting session's cost depends on WHAT was lifted, not just how long.
 *  Re-derive the MET from the exercises now logged — bounded to the
 *  Compendium's 3.5–6.0 range, so it can only move between measured values.
 *  Treadmill sessions are untouched: ACSM already knows their intensity. */
async function recomputeLifting(sessionId: string) {
  const [s] = await db.select().from(workoutSessions).where(eq(workoutSessions.id, sessionId));
  if (!s || s.kind !== "lifting") return {};

  const rows = await db.select().from(exerciseLog).where(eq(exerciseLog.sessionId, sessionId));
  if (!rows.length) return {};

  const meta = new Map((await db.select({ id: exercises.id, mechanic: exercises.mechanic, equipment: exercises.equipment }).from(exercises)
    .where(inArray(exercises.id, [...new Set(rows.map(r => r.exerciseId))]))).map(e => [e.id, e]));
  const byEx = new Map<string, LoggedExercise>();
  for (const r of rows) {
    const e = byEx.get(r.exerciseId)
      ?? { exerciseId: r.exerciseId, mechanic: meta.get(r.exerciseId)?.mechanic as LoggedExercise["mechanic"],
           bodyweight: isBodyweight(meta.get(r.exerciseId)?.equipment), sets: [] };
    e.sets.push({ reps: r.reps, loadKg: r.loadKg });
    byEx.set(r.exerciseId, e);
  }

  const kg = await currentWeight(s.date);
  const met = inferSessionMet([...byEx.values()], s.minutes, kg);
  const kcalNet = Math.round(metKcalNet(met, kg, s.minutes));
  const kcalGross = Math.round(kcalNet + restingKcal(kg, s.minutes));

  await db.update(workoutSessions)
    .set({ intensityMet: met, kcalNet, kcalGross, metDerived: true })
    .where(eq(workoutSessions.id, sessionId));

  return { met, kcalNet, kcalGross, derived: true };
}

async function steps(b: Extract<Body,{op:"steps"}>) {
  if (b.steps < 0) throw new Error("Steps can't be negative.");
  await upsertBody(b.date, { steps: b.steps });
  return { ok: true, steps: b.steps };
}

/** Phase 4 — a weigh-in. Body fat is derived (US Navy) whenever the day has
 *  both circumferences, and stored so the trend reads without recomputing. */
async function body(b: Extract<Body,{op:"body"}>) {
  const inRange = (v: number|null|undefined, lo: number, hi: number, what: string) => {
    if (v != null && !(v >= lo && v <= hi)) throw new Error(`${what} looks wrong — expected ${lo}–${hi}.`);
  };
  inRange(b.weightKg, 30, 250, "Weight (kg)");
  inRange(b.waistIn, 20, 70, "Waist (in)");
  inRange(b.neckIn, 9, 25, "Neck (in)");
  inRange(b.hipIn, 25, 70, "Hip (in)");
  for (const t of TAPE) inRange(b[t.key], t.lo, t.hi, `${t.label} (in)`);
  if (b.waistIn != null && b.neckIn != null && b.waistIn <= b.neckIn)
    throw new Error("Waist must be larger than neck for the US Navy formula.");

  await upsertBody(b.date, {
    weightKg: b.weightKg ?? null, waistIn: b.waistIn ?? null, neckIn: b.neckIn ?? null,
    hipIn: b.hipIn ?? null, notes: b.notes?.trim() || null,
    ...Object.fromEntries(TAPE.map(t => [t.key, b[t.key] ?? null])),
  });

  // Re-derive body fat from whatever the day now holds (old + new values).
  const [row] = await db.select().from(bodyLog).where(eq(bodyLog.date, b.date));
  const p = await getProfile();
  const raw = row ? bodyFatFor(p.sex, p.heightCm, row) : null;
  const bf = raw != null ? +raw.toFixed(1) : null;
  await db.update(bodyLog).set({ bodyfatPct: bf }).where(eq(bodyLog.date, b.date));
  return { ok: true, bodyfatPct: bf };
}

/** Today's lifting session (or a new one) with the plan's exercises in it.
 *  Each exercise starts from last time's sets — you only change what moved —
 *  or, the first time, the plan's sets at the bottom of the rep range.
 *  Exercises already logged today are left alone, so tapping twice is safe. */
async function planStart(b: Extract<Body,{op:"plan-start"}>) {
  const [d] = await db.select().from(planDays).where(eq(planDays.day, b.day));
  const lifts = await db.select().from(planLifts).where(eq(planLifts.day, b.day)).orderBy(asc(planLifts.pos));
  if (!d || !lifts.length) throw new Error("That day has no weights in your plan.");

  const [open] = await db.select({ id: workoutSessions.id }).from(workoutSessions)
    .where(and(eq(workoutSessions.date, b.date), eq(workoutSessions.kind, "lifting")));
  const sessionId = open?.id ?? (await session({ op: "session", clientId: b.clientId, date: b.date,
    kind: "lifting", minutes: d.minutes ?? 45, notes: `Plan: ${d.title}${b.bands ? " (bands)" : ""}` })).id;

  let added = 0;
  for (const p of lifts) {
    const l = b.bands && p.bandExerciseId ? { ...p, exerciseId: p.bandExerciseId } : p;
    const isBand = l !== p;
    const have = await db.select({ id: exerciseLog.id }).from(exerciseLog)
      .where(and(eq(exerciseLog.sessionId, sessionId), eq(exerciseLog.exerciseId, l.exerciseId)));
    if (have.length) continue;
    const last = await lastSetsFor(l.exerciseId, b.date);
    const planned = Array.from({ length: l.sets }, (_, i) => {
      const prev = last?.sets[Math.min(i, last.sets.length - 1)];
      return prev ? { reps: prev.reps, loadKg: prev.loadKg, bands: parseBands(prev.bands) }
        : isBand ? { reps: l.repsLo, loadKg: 0, bands: ["red"] } : { reps: l.repsLo, loadKg: 0 };
    });
    await sets({ op: "sets", sessionId, exerciseId: l.exerciseId, sets: planned });
    added++;
  }
  return { ok: true, sessionId, added };
}

/** Clears the measurements for a day; steps and water on that day stay. */
async function bodyDelete(b: Extract<Body,{op:"body-delete"}>) {
  await db.update(bodyLog)
    .set({ weightKg: null, waistIn: null, neckIn: null, hipIn: null, bodyfatPct: null,
           ...Object.fromEntries(TAPE.map(t => [t.key, null])) })
    .where(eq(bodyLog.date, b.date));
  return { ok: true };
}

async function upsertBody(date: string, patch: Record<string, unknown>) {
  const clean = Object.fromEntries(Object.entries(patch).filter(([,v]) => v != null));
  await db.insert(bodyLog).values({ date, waterMl: 0, ...clean })
    .onConflictDoUpdate({ target: bodyLog.date, set: Object.keys(clean).length ? clean : { date } });
}

export async function GET() {
  return NextResponse.json({ profile: await getProfile() });
}
