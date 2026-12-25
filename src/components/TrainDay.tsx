"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SessionForm, effortLabel, cyclingLabel, CRICKET_MINUTES, type TreadmillPreset, type EditableSession } from "./SessionForm";
import { SetLogger, type SetV } from "./SetLogger";
import { bandsLabel, bandsLb } from "@/lib/bands";
import { muscleShort } from "@/lib/muscles";
import { ExerciseThumb } from "./ExerciseViewer";

export type SessionView = {
  id: string; kind: string; minutes: number; intensityMet: number;
  speedKmh: number | null; gradePct: number | null; kcalNet: number; kcalGross: number | null;
  metDerived: boolean; steps: number | null;
  exercises: { exerciseId: string; name: string; muscle: string | null; image: string | null; band?: boolean; sets: SetV[]; last: { date: string; sets: SetV[] } | null }[];
};

const TITLE: Record<string, string> = { lifting: "Weights", treadmill: "Treadmill", cricket: "Cricket", cycling: "Indoor cycling", cardio: "Cardio", other: "Other" };

const isSunday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() === 0;

export function TrainDay({ date, sessions, presets, playsCricket }: {
  date: string; sessions: SessionView[]; presets: TreadmillPreset[];
  /** The profile's usual week includes cricket. */
  playsCricket: boolean;
}) {
  // Closed until asked for: an open form on an empty day turned one stray tap
  // into a session on whatever day happened to be showing.
  const [adding, setAdding] = useState<false | "any" | "cricket">(false);
  // If your usual week has cricket, Sunday offers it in one tap (the form still opens first).
  const sundayCricket = playsCricket && isSunday(date) && !sessions.some(s => s.kind === "cricket");
  const [editing, setEditing] = useState<string | null>(null);
  const [openEx, setOpenEx] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {sessions.map(s => editing === s.id ? (
        <SessionForm key={s.id} date={date} presets={presets} onDone={() => setEditing(null)}
          edit={{ id: s.id, kind: s.kind as EditableSession["kind"], minutes: s.minutes, met: s.intensityMet,
                  speedKmh: s.speedKmh, gradePct: s.gradePct,
                  hasSets: s.exercises.some(e => e.sets.length > 0), date,
                  stepsInside: s.kind === "cricket" ? s.steps : null }} />
      ) : (
        <section key={s.id} className="flex flex-col gap-3 rounded-xl border border-rule bg-surface p-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-semibold">{TITLE[s.kind] ?? s.kind}</h2>
              <p className="tnum text-[13px] text-ink-2">
                {s.minutes} min
                {s.kind === "treadmill" && s.speedKmh != null
                  ? ` · ${s.speedKmh} km/h · ${s.gradePct}% incline`
                  : s.kind === "cricket"
                    ? ` · batting, bowling, fielding${s.steps ? ` · ${s.steps.toLocaleString("en-IN")} steps` : ""}`
                    : s.kind === "cycling"
                    ? ` · ${cyclingLabel(s.intensityMet).label.toLowerCase()} · ${cyclingLabel(s.intensityMet).watts}`
                    : ` · ${s.metDerived ? "effort from your sets" : `${effortLabel(s.intensityMet)} effort`}`}
              </p>
            </div>
            <div className="tnum shrink-0 text-right">
              <span className="font-display text-2xl font-bold">{s.kcalNet}</span>
              <span className="ml-1 text-[12px] text-ink-3">kcal</span>
            </div>
          </div>

          {s.kind === "treadmill" && (
            <details className="text-[12.5px] text-ink-2">
              <summary className="cursor-pointer text-ink-3">
                Machine shows ~{s.kcalGross ?? s.kcalNet}?{s.steps ? ` · ~${s.steps.toLocaleString("en-IN")} steps` : ""}
              </summary>
              <p className="mt-1.5 leading-relaxed">
                The machine adds the calories your body burns at rest anyway
                {s.kcalGross != null && s.kcalGross > s.kcalNet ? ` (${s.kcalGross - s.kcalNet} kcal)` : ""}.
                Those are already in your daily total, so bitecheck counts {s.kcalNet}.
                {s.steps ? <> The ~{s.steps.toLocaleString("en-IN")} steps from this walk are taken out of your
                  phone&rsquo;s step count, so the same walking isn&rsquo;t counted twice.</> : null}
              </p>
            </details>
          )}

          {s.kind === "cricket" && (
            <details className="text-[12.5px] text-ink-2">
              <summary className="cursor-pointer text-ink-3">How is this worked out?</summary>
              <p className="mt-1.5 leading-relaxed">
                Cricket is 4.8 MET (2024 Compendium, code 15150) over {s.minutes} minutes. The 1 MET your body burns
                at rest is already in your daily total, so bitecheck counts the other 3.8 — {s.kcalNet} kcal
                {s.kcalGross != null ? ` (a watch would show ~${s.kcalGross})` : ""}.
                {s.steps
                  ? <> The {s.steps.toLocaleString("en-IN")} steps your phone counted during the game are taken out of
                    the day&rsquo;s step count, so they aren&rsquo;t counted twice.</>
                  : <> Your phone was in the bag, so none of the day&rsquo;s steps came from the game.</>}
              </p>
            </details>
          )}

          {s.kind === "cycling" && (
            <details className="text-[12.5px] text-ink-2">
              <summary className="cursor-pointer text-ink-3">Bike shows ~{s.kcalGross ?? s.kcalNet}? How is this worked out?</summary>
              <p className="mt-1.5 leading-relaxed">
                {cyclingLabel(s.intensityMet).label} indoor cycling is {s.intensityMet} MET (2024 Compendium, code{" "}
                {cyclingLabel(s.intensityMet).code}) over {s.minutes} minutes. The 1 MET your body burns at rest is
                already in your daily total, so bitecheck counts the other {+(s.intensityMet - 1).toFixed(1)} — {s.kcalNet} kcal
                {s.kcalGross != null ? ` (the bike or a watch would show ~${s.kcalGross})` : ""}. Bike consoles often read
                high: they don&rsquo;t know your weight or fitness.
              </p>
            </details>
          )}

          {s.kind === "lifting" && (
            <div className="flex flex-col gap-1.5">
              {s.exercises.map(e => openEx === `${s.id}:${e.exerciseId}` ? (
                <SetLogger key={e.exerciseId} sessionId={s.id} exerciseId={e.exerciseId} name={e.name}
                  initial={e.sets} last={e.last} band={e.band} onDone={() => setOpenEx(null)} />
              ) : (
                <div key={e.exerciseId} className="flex items-center gap-2.5 rounded-lg bg-surface-2 py-1.5 pl-1.5 pr-3">
                <ExerciseThumb exerciseId={e.exerciseId} name={e.name} src={e.image} size="size-11" />
                <button type="button" onClick={() => setOpenEx(`${s.id}:${e.exerciseId}`)}
                  className="flex min-w-0 flex-1 items-center gap-3 py-1 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px]">{e.name}</span>
                    {e.muscle && <span className="block text-[11.5px] text-ink-3">{muscleShort(e.muscle)}</span>}
                  </span>
                  <span className="tnum shrink-0 text-[12.5px] text-ink-2">{summarise(e.sets)}</span>
                </button>
                </div>
              ))}
              <Link href={`/train/library?session=${s.id}&d=${date}`}
                className="rounded-lg border border-dashed border-rule-strong px-3 py-2.5 text-center text-[13.5px] text-ink-2 hover:border-accent hover:text-accent-ink">
                + Add exercise
              </Link>
            </div>
          )}

          <SessionActions id={s.id} onEdit={() => { setEditing(s.id); setAdding(false); }} />
        </section>
      ))}

      {adding
        ? <SessionForm key={adding} date={date} presets={presets} onDone={() => setAdding(false)}
            initialKind={adding === "cricket" ? "cricket" : undefined} />
        : <div className="flex gap-2">
            {sundayCricket && (
              <button type="button" onClick={() => { setAdding("cricket"); setEditing(null); }}
                className="flex-1 rounded-xl border border-accent/60 bg-accent-soft py-3.5 text-[14px] font-medium text-accent-ink hover:border-accent">
                + Sunday cricket · {CRICKET_MINUTES / 60} h
              </button>
            )}
            <button type="button" onClick={() => { setAdding("any"); setEditing(null); }}
              className="flex-1 rounded-xl border border-dashed border-rule-strong py-3.5 text-[14px] font-medium text-ink-2 hover:border-accent hover:text-accent-ink">
              + Add session
            </button>
          </div>}
    </div>
  );
}

/** "3 × 8 @ 60 kg" when every set matches, otherwise each set. Band sets
 *  read "3 × 12 · Red + Black · 50 lb". */
function summarise(sets: SetV[]) {
  if (!sets.length) return "tap to log sets";
  const load = (s: SetV) => s.bands?.length ? bandsLabel(s.bands) : `${s.loadKg} kg`;
  const f = sets[0];
  if (sets.every(s => s.reps === f.reps && load(s) === load(f)))
    return f.bands?.length ? `${sets.length} × ${f.reps} · ${load(f)}` : `${sets.length} × ${f.reps} @ ${f.loadKg} kg`;
  return sets.map(s => s.bands?.length ? `${s.reps}×${bandsLb(s.bands)} lb` : `${s.reps}×${s.loadKg}`).join(" · ");
}

function SessionActions({ id, onEdit }: { id: string; onEdit: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, start] = useTransition();
  const router = useRouter();
  const remove = () => start(async () => {
    await fetch("/api/train", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ op: "session-delete", id }),
    }).catch(() => {});
    router.refresh();
  });

  return confirm ? (
    <div className="flex items-center gap-2 rounded-lg bg-risk-soft px-3 py-2">
      <span className="flex-1 text-[13px] text-risk">Delete this session and its sets?</span>
      <button type="button" onClick={remove} disabled={busy}
        className="rounded-md bg-risk px-3 py-1.5 text-[13px] font-medium text-white">{busy ? "…" : "Delete"}</button>
      <button type="button" onClick={() => setConfirm(false)}
        className="rounded-md border border-rule bg-surface px-3 py-1.5 text-[13px] text-ink-2">Cancel</button>
    </div>
  ) : (
    <div className="flex gap-2">
      <button type="button" onClick={onEdit}
        className="rounded-md border border-rule px-3.5 py-1.5 text-[13px] text-ink-2 hover:border-accent hover:text-accent-ink">Edit</button>
      <button type="button" onClick={() => setConfirm(true)}
        className="rounded-md border border-rule px-3.5 py-1.5 text-[13px] text-ink-2 hover:border-risk hover:text-risk">Delete</button>
    </div>
  );
}
