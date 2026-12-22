"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { today as todayIso, prettyDate } from "@/lib/date";

export type TreadmillPreset = { speedKmh: number; gradePct: number };
export type EditableSession = {
  id: string; kind: "lifting" | "treadmill" | "cricket" | "cycling" | "cardio" | "other";
  minutes: number; met: number; speedKmh: number | null; gradePct: number | null; hasSets: boolean;
  date: string; stepsInside: number | null;
};
type Kind = "lifting" | "treadmill" | "cycling" | "cricket";
const KINDS: [Kind, string][] = [["lifting", "Weights"], ["treadmill", "Treadmill"], ["cycling", "Cycling"], ["cricket", "Cricket"]];
const HEADING: Record<Kind, string> = { lifting: "weights", treadmill: "treadmill", cycling: "indoor cycling", cricket: "cricket" };

/** Indoor cycling, 2024 Adult Compendium (Bicycling) values. Watts are what
 *  the bike's console shows; without a console, go by how it felt. */
export const CYCLING = [
  { met: 4.0,  label: "Easy",       watts: "~50 W",      hint: "can chat freely",          code: "01214" },
  { met: 6.0,  label: "Moderate",   watts: "90–100 W",   hint: "talk in short sentences",  code: "01220" },
  { met: 6.8,  label: "Steady",     watts: "101–125 W",  hint: "don't know? pick this",    code: "01200 general / 01224" },
  { met: 8.0,  label: "Hard",       watts: "126–150 W",  hint: "a few words at a time",    code: "01228" },
  { met: 9.0,  label: "Spin class", watts: "RPM / spin", hint: "instructor-led intervals", code: "01270" },
  { met: 10.3, label: "Very hard",  watts: "151–199 W",  hint: "can't talk",               code: "01232" },
];
export const cyclingLabel = (met: number) =>
  CYCLING.reduce((a, b) => Math.abs(b.met - met) < Math.abs(a.met - met) ? b : a);
/** A usual Sunday match. */
export const CRICKET_MINUTES = 120;

/** Plain words, not MET numbers. Each is a 2024 Compendium value:
 *  02056 bodyweight/general 3.0 · 02054 multi-exercise 8–15 reps 3.5 ·
 *  02052 squats & deadlifts 5.0 · 02050 vigorous bodybuilding/powerlifting 6.0 */
export const EFFORT = [
  { met: 3.0, label: "Easy",      hint: "light, long rests" },
  { met: 3.5, label: "Normal",    hint: "8–15 reps, usual rests" },
  { met: 5.0, label: "Hard",      hint: "heavy squats, deadlifts" },
  { met: 6.0, label: "Very hard", hint: "heavy, short rests" },
];
export const effortLabel = (met: number) =>
  met < 3.25 ? "easy" : met < 4.25 ? "normal" : met < 5.5 ? "hard" : "very hard";

const DEFAULT_PRESETS: TreadmillPreset[] = [
  { speedKmh: 5.5, gradePct: 8 }, { speedKmh: 5.0, gradePct: 15 },
];

/** Add a session, or edit one (pass `edit`). */
export function SessionForm({ date, onDone, presets, edit, initialKind }: {
  date: string; onDone?: () => void; presets?: TreadmillPreset[]; edit?: EditableSession; initialKind?: Kind;
}) {
  const [kind, setKind] = useState<Kind>(
    edit ? (edit.kind === "treadmill" || edit.kind === "cricket" || edit.kind === "cycling" ? edit.kind : "lifting") : initialKind ?? "lifting");
  const [minutes, setMinutes] = useState(edit?.minutes ?? (kind === "cricket" ? CRICKET_MINUTES : 60));
  const [phoneOn, setPhoneOn] = useState(edit?.stepsInside != null);
  const [gameSteps, setGameSteps] = useState<number>(edit?.stepsInside ?? 0);
  const [met, setMet] = useState(edit ? (EFFORT.find(e => effortLabel(e.met) === effortLabel(edit.met))?.met ?? 3.5) : 3.5);
  const [cycMet, setCycMet] = useState(edit?.kind === "cycling" ? cyclingLabel(edit.met).met : 6.8);
  const [speed, setSpeed] = useState(edit?.speedKmh ?? 5.5);
  const [grade, setGrade] = useState(edit?.gradePct ?? 8);
  const [day, setDay] = useState(edit?.date ?? date);
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const quick = (presets?.length ? presets : DEFAULT_PRESETS).slice(0, 3);

  const pickKind = (k: Kind) => {
    setKind(k);
    // A match is two hours, a gym session one — unless you've typed your own.
    if (k === "cricket" && minutes === 60) setMinutes(CRICKET_MINUTES);
    if (k !== "cricket" && minutes === CRICKET_MINUTES) setMinutes(60);
  };

  const submit = () => start(async () => {
    setErr(null);
    if (kind === "cricket" && phoneOn && !(gameSteps > 0)) {
      setErr("Type the steps your phone counted during the game, or choose \"No\".");
      return;
    }
    const detail = kind === "treadmill" ? { speedKmh: speed, gradePct: grade }
      : kind === "cricket" ? { stepsInside: phoneOn ? gameSteps : null }
      : kind === "cycling" ? { met: cycMet }
      : { met };
    const body = edit
      ? { op: "session-edit", id: edit.id, minutes, date: day, ...detail }
      : { op: "session", date, kind, minutes, ...detail };
    try {
      const r = await fetch("/api/train", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      });
      if (r.status === 401) { window.location.href = `/login?next=/train?d=${date}`; return; }
      if (!r.ok) { setErr((await r.json()).error ?? "That didn't save."); return; }
      onDone?.();
      // Moved to another day? Go there, so it doesn't just vanish.
      if (edit && day !== edit.date) router.push(`/train?d=${day}`);
      else router.refresh();
    } catch {
      setErr("No connection — nothing was saved. Try again when you're online.");
    }
  });

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-accent/50 bg-surface p-4">
      {edit ? (
        <h3 className="font-display text-lg font-semibold">Edit {HEADING[kind]}</h3>
      ) : (
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-surface-2 p-1">
          {KINDS.map(([k, label]) => (
            <button key={k} type="button" onClick={() => pickKind(k)}
              className={`rounded-md py-2 text-[14px] font-medium ${
                k === kind ? "bg-surface text-ink shadow-sm" : "text-ink-2"}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      {kind === "treadmill" ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            {quick.map(p => {
              const on = speed === p.speedKmh && grade === p.gradePct;
              return (
                <button key={`${p.speedKmh}-${p.gradePct}`} type="button"
                  onClick={() => { setSpeed(p.speedKmh); setGrade(p.gradePct); }}
                  className={`rounded-full border px-3 py-1.5 text-[12.5px] ${
                    on ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}>
                  {p.speedKmh} km/h · {p.gradePct}%
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Num label="Minutes" value={minutes} onChange={setMinutes} step={5} min={1} max={300} />
            <Num label="Speed km/h" value={speed} onChange={setSpeed} step={0.1} min={3} max={6.4} />
            <Num label="Incline %" value={grade} onChange={setGrade} step={0.5} min={0} max={30} />
          </div>
        </>
      ) : kind === "cycling" ? (
        <>
          <p className="text-[12.5px] leading-relaxed text-ink-2">
            Stationary bike or spin class. Pick the watts on the bike&rsquo;s screen if it shows them, otherwise how it felt.
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {CYCLING.map(c => (
              <button key={c.met} type="button" onClick={() => setCycMet(c.met)}
                className={`flex flex-col items-center rounded-lg border px-2 py-2 ${
                  c.met === cycMet ? "border-accent bg-accent-soft" : "border-rule"}`}>
                <span className="text-[14px] font-medium">{c.label}</span>
                <span className="tnum text-[11px] text-ink-2">{c.watts}</span>
                <span className="text-[11px] text-ink-3">{c.hint}</span>
              </button>
            ))}
          </div>
          <Num label="Minutes pedalling" value={minutes} onChange={setMinutes} step={5} min={1} max={300} />
          <p className="tnum text-[11.5px] text-ink-3">
            {cycMet} MET · 2024 Compendium {CYCLING.find(c => c.met === cycMet)?.code}. Leave out warm-up rests and time off the bike.
          </p>
        </>
      ) : kind === "cricket" ? (
        <>
          <p className="text-[12.5px] leading-relaxed text-ink-2">
            Batting, bowling and fielding — <span className="tnum">4.8 MET</span> (2024 Compendium 15150).
            Count the time you were playing; leave out long spells sitting while your team bats.
          </p>
          <Num label="Minutes playing" value={minutes} onChange={setMinutes} step={15} min={1} max={480} />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] text-ink-2">Phone or watch on you while playing?</span>
            <div className="grid grid-cols-2 gap-1.5">
              {([[false, "No — in the bag"], [true, "Yes"]] as const).map(([on, label]) => (
                <button key={label} type="button" onClick={() => setPhoneOn(on)}
                  className={`rounded-lg border py-2 text-[13.5px] ${
                    phoneOn === on ? "border-accent bg-accent-soft font-medium" : "border-rule text-ink-2"}`}>
                  {label}
                </button>
              ))}
            </div>
            {phoneOn && (
              <>
                <Num label="Steps it counted during the game" value={gameSteps} onChange={setGameSteps} step={100} min={0} max={50000} />
                <p className="text-[11.5px] leading-relaxed text-ink-3">
                  From your phone&rsquo;s hourly step chart for the match hours. They&rsquo;re already in this
                  session&rsquo;s calories, so they come out of the day&rsquo;s step count.
                </p>
              </>
            )}
          </div>
        </>
      ) : (
        <>
          {edit?.hasSets ? (
            <p className="text-[12.5px] text-ink-2">Effort is worked out from the sets you logged.</p>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {EFFORT.map(c => (
                <button key={c.met} type="button" onClick={() => setMet(c.met)}
                  className={`flex flex-col items-center rounded-lg border px-2 py-2 ${
                    c.met === met ? "border-accent bg-accent-soft" : "border-rule"}`}>
                  <span className="text-[14px] font-medium">{c.label}</span>
                  <span className="text-[11px] text-ink-3">{c.hint}</span>
                </button>
              ))}
            </div>
          )}
          <Num label="Minutes" value={minutes} onChange={setMinutes} step={5} min={1} max={300} />
        </>
      )}

      {edit && (
        <label className="flex items-center gap-3">
          <span className="text-[13px] text-ink-2">Day</span>
          <input type="date" value={day} max={todayIso()} onChange={e => setDay(e.target.value)}
            className="tnum rounded-lg border border-rule bg-ground px-2.5 py-2 font-mono text-[15px]" />
          {day !== edit.date && <span className="text-[12px] text-warn">moves this session</span>}
        </label>
      )}

      {err && <p role="alert" className="text-[12.5px] text-risk">{err}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={submit} disabled={busy}
          className="flex-1 rounded-lg bg-accent px-5 py-2.5 text-[14px] font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : edit ? "Save changes" : date === todayIso() ? "Add session" : `Add session · ${prettyDate(date)}`}
        </button>
        {onDone && (
          <button type="button" onClick={onDone}
            className="rounded-lg border border-rule px-4 py-2.5 text-[14px] text-ink-2">Cancel</button>
        )}
      </div>
    </div>
  );
}

const Num = ({ label, value, onChange, ...r }: {
  label: string; value: number; onChange: (n: number) => void;
  step?: number; min?: number; max?: number;
}) => (
  <label className="flex flex-col gap-1">
    <span className="text-[11px] text-ink-3">{label}</span>
    <input type="number" inputMode="decimal" value={value} {...r}
      onChange={e => onChange(Number(e.target.value))}
      className="tnum w-full rounded-lg border border-rule bg-ground px-2.5 py-2.5 text-right font-mono text-[16px]" />
  </label>
);
