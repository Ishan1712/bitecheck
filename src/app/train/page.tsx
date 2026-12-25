import Link from "next/link";
import { NotToday } from "@/components/NotToday";
import { db } from "@/db";
import { bodyLog } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sessionsFor, setsFor, exerciseById, lastSetsFor, balanceFor, trainingDaysThisWeek, getProfile, recentTreadmill } from "@/lib/train";
import { treadmillSteps } from "@/lib/nutrition";
import { exerciseImg } from "@/lib/format";
import { parseBands } from "@/lib/bands";
import { today, shiftDate, prettyDate } from "@/lib/date";
import { TrainDay, type SessionView } from "@/components/TrainDay";
import { EnergyBalance } from "@/components/EnergyBalance";
import { StepsInput } from "@/components/StepsInput";

export const dynamic = "force-dynamic";

export default async function TrainPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const date = d ?? today();

  const [p, raw, balance, week, body, presets] = await Promise.all([
    getProfile(), sessionsFor(date), balanceFor(date), trainingDaysThisWeek(date),
    db.select({ steps: bodyLog.steps }).from(bodyLog).where(eq(bodyLog.date, date)),
    recentTreadmill(),
  ]);

  const sessions: SessionView[] = await Promise.all(raw.map(async s => {
    const rows = await setsFor(s.id);
    const byEx = new Map<string, typeof rows>();
    for (const r of rows) byEx.set(r.exerciseId, [...(byEx.get(r.exerciseId) ?? []), r]);
    return {
      id: s.id, kind: s.kind, minutes: s.minutes, intensityMet: s.intensityMet,
      speedKmh: s.speedKmh, gradePct: s.gradePct, kcalNet: s.kcalNet, kcalGross: s.kcalGross,
      metDerived: s.metDerived,
      steps: s.kind === "treadmill" && s.speedKmh != null ? treadmillSteps(s.speedKmh, s.minutes, p.heightCm, p.sex === "male") : s.stepsInside,
      exercises: await Promise.all([...byEx].map(async ([exerciseId, sets]) => {
        const [prev, ex] = await Promise.all([lastSetsFor(exerciseId, date), exerciseById(exerciseId)]);
        return {
          exerciseId, name: ex?.name ?? exerciseId,
          muscle: (JSON.parse(ex?.primaryMuscles ?? "[]") as string[])[0] ?? null,
          image: exerciseImg(ex?.imageStart),
          band: ex?.equipment === "bands",
          sets: sets.map(x => ({ reps: x.reps, loadKg: x.loadKg, bands: parseBands(x.bands) })),
          last: prev && { date: prev.date, sets: prev.sets.map(x => ({ reps: x.reps, loadKg: x.loadKg, bands: parseBands(x.bands) })) },
        };
      })),
    };
  }));

  const total = sessions.reduce((n, s) => n + s.kcalNet, 0);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Training</h1>
          <p className="text-[13px] text-ink-3">
            {prettyDate(date)}{total > 0 && <> · <span className="tnum text-ink-2">{total} kcal burned</span></>}
          </p>
        </div>
        <nav className="flex gap-1">
          <Day to={shiftDate(date, -1)} label="Previous day">←</Day>
          {date !== today() && <Day to={today()} label="Back to today">Today</Day>}
          {date < today() && <Day to={shiftDate(date, 1)} label="Next day">→</Day>}
        </nav>
      </header>

      <NotToday date={date} base="/train" />
      <TrainDay key={date} date={date} sessions={sessions} presets={presets} playsCricket={(p.cricketMinWeek ?? 0) > 0} />
      <StepsInput key={`steps-${date}`} date={date} steps={body[0]?.steps ?? 0}
        sessionSteps={balance.treadmillSteps} sessionLabel={stepsLabel(sessions)} kcalPerStep={balance.kcalPerStep} />
      <EnergyBalance b={balance} week={week} />

      <Link href="/train/library"
        className="rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13.5px] text-ink-2 hover:border-accent">
        Exercise library →
      </Link>
    </div>
  );
}

/** "on treadmill", "during cricket", "on treadmill + cricket" */
function stepsLabel(sessions: SessionView[]) {
  const t = sessions.some(s => s.kind === "treadmill" && s.steps);
  const c = sessions.some(s => s.kind !== "treadmill" && s.steps);
  return t && c ? "on treadmill + cricket" : c ? "during cricket" : "on treadmill";
}

const Day = ({ to, label, children }: { to: string; label: string; children: React.ReactNode }) => (
  <Link href={`/train?d=${to}`} aria-label={label}
    className="rounded-md border border-rule bg-surface px-2.5 py-1.5 font-mono text-[12px] text-ink-2 hover:border-accent hover:text-accent-ink">
    {children}
  </Link>
);
