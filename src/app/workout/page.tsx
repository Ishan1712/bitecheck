import Link from "next/link";
import { planWeek, workoutDay } from "@/lib/planview";
import { today, weekdayOf, WEEKDAYS } from "@/lib/date";
import { DayTabs, dayParam } from "@/components/plan/DayTabs";
import { StartPlanWorkout } from "@/components/plan/StartPlanWorkout";

export const dynamic = "force-dynamic";

export default async function WorkoutPlanPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const t = today(), todayDay = weekdayOf(t);
  const day = dayParam((await searchParams).day, todayDay);
  const [week, lifts] = await Promise.all([planWeek(), workoutDay(day, t)]);
  const titles = Object.fromEntries(week.map(w => [w.day, w.title]));
  const d = week.find(w => w.day === day);
  const totalSets = lifts.reduce((n, l) => n + l.sets, 0);

  // Consecutive exercises with the same superset letter are shown as one block.
  const blocks: (typeof lifts)[] = [];
  for (const l of lifts) {
    const prev = blocks.at(-1);
    if (prev && l.superset && prev[0].superset === l.superset) prev.push(l); else blocks.push([l]);
  }

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Workout plan</h1>
        <p className="text-[13px] text-ink-3">Your week of training: weights first, then cardio.</p>
      </header>

      <DayTabs base="/workout" day={day} todayDay={todayDay} titles={titles} />

      {!d ? (
        <p className="rounded-lg border border-rule bg-surface px-3.5 py-3 text-[13px] text-ink-2">Nothing planned for {WEEKDAYS[day - 1]} yet.</p>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-3 border-b border-rule pb-1">
            <h2 className="font-display text-xl font-semibold">{WEEKDAYS[day - 1]} · {d.title}</h2>
            {lifts.length > 0 && <span className="tnum font-mono text-[11.5px] text-ink-3">{totalSets} sets · {d.minutes ?? 45} min</span>}
          </div>

          {blocks.length > 0 && (
            <ol className="flex flex-col gap-2">
              {blocks.map((b, bi) => (
                <li key={b[0].id} className={`rounded-xl border bg-surface ${b.length > 1 ? "border-accent/50" : "border-rule"}`}>
                  {b.length > 1 && (
                    <p className="border-b border-rule/60 px-3 pt-2 pb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-accent-ink">
                      Superset — one set of each back to back, then rest
                    </p>
                  )}
                  {b.map(l => (
                    <div key={l.id} className="flex gap-3 px-3 py-2.5">
                      {l.image
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={l.image} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-md bg-ground object-cover" />
                        : <span className="grid size-14 shrink-0 place-items-center rounded-md bg-ground font-mono text-[11px] text-ink-3">{bi + 1}</span>}
                      <div className="min-w-0 flex-1">
                        <p className="flex items-baseline gap-2">
                          <span className="text-[14px] font-semibold">{l.name}</span>
                          <span className="tnum ml-auto shrink-0 font-mono text-[13px] text-ink">
                            {l.sets} × {l.repsLo === l.repsHi ? l.repsLo : `${l.repsLo}–${l.repsHi}`}
                          </span>
                        </p>
                        {l.muscle && <p className="font-mono text-[10.5px] text-ink-3">{l.muscle}</p>}
                        {l.note && <p className="text-[12px] leading-snug text-ink-2">{l.note}</p>}
                        <p className="tnum font-mono text-[10.5px] text-ink-3">
                          {l.last ? `last time ${l.last.date}: ${l.last.sets} sets, top ${l.last.top} kg (${l.last.reps.join(", ")} reps)` : "new — not logged yet"}
                        </p>
                        {l.missing && <p className="text-[11px] text-risk">not in the exercise library</p>}
                        {l.band && (
                          <p className="mt-1 flex items-center gap-2 rounded-md bg-surface-2 px-2 py-1 text-[12px] text-ink-2">
                            {l.band.image
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={l.band.image} alt="" width={28} height={28} loading="lazy" className="size-7 shrink-0 rounded object-cover" />
                              : null}
                            <span className="min-w-0">
                              <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-3">Band swap </span>
                              {l.band.name}{l.band.note && <span className="text-ink-3"> — {l.band.note}</span>}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </li>
              ))}
            </ol>
          )}

          {d.cardio && (
            <p className="rounded-lg border border-rule border-l-[3px] border-l-accent bg-surface px-3.5 py-2.5 text-[13px] text-ink-2">
              <strong className="text-ink">Cardio:</strong> {d.cardio}
            </p>
          )}
          {d.notes && <p className="text-[12.5px] leading-relaxed text-ink-2">{d.notes}</p>}

          {lifts.length > 0 && day === todayDay && <StartPlanWorkout date={t} day={day} label={d.title} hasBands={lifts.some(l => l.band)} />}
          {lifts.length > 0 && day !== todayDay && (
            <p className="text-[12px] text-ink-3">The start button shows on the day itself — {WEEKDAYS[day - 1]}.</p>
          )}

          <ul className="flex flex-col gap-1 text-[12px] leading-relaxed text-ink-3">
            <li>Warm up 5 min, then 1–2 light sets of the first exercise only. Don&apos;t log warm-up sets — only working sets count, and they set the &ldquo;last time&rdquo; numbers.</li>
            <li>Use the same weight for every working set of an exercise.</li>
            <li>Rest ~2 min on the first lift, 60–90 s on the rest. Stop each set 1–2 reps before failure.</li>
            <li>When every set reaches the top of the range, go up next time (next dumbbell, or 2.5–5 kg on machines).</li>
            <li>Short on time? Drop the last exercise, never the first.</li>
          </ul>
        </>
      )}

      <div className="flex gap-2">
        <Link href={`/diet?day=${day}`} className="flex-1 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] hover:border-accent">Diet plan →</Link>
        <Link href={`/train?d=${t}`} className="flex-1 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] hover:border-accent">Training →</Link>
      </div>
    </div>
  );
}
