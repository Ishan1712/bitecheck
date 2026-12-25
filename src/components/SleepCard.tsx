"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/queue";
import { sleepMinutes, guessKind, hm, MAX_SLEEP_MIN, NIGHT_GOAL, type SleepKind } from "@/lib/sleep";

export type SleepEntry = { id: string; startAt: string; endAt: string; minutes: number; kind: SleepKind };

/** Type when you fell asleep and when you woke; the length is worked out,
 *  across midnight too. A sleep belongs to the day you woke up on, so last
 *  night and this afternoon's nap both sit on today. */
export function SleepCard({ date, entries, weekNightAvg }: {
  date: string; entries: SleepEntry[]; weekNightAvg: { min: number; n: number } | null;
}) {
  const [startAt, setStart] = useState("");
  const [endAt, setEnd] = useState("");
  const [kind, setKind] = useState<SleepKind | null>(null);   // null = follow the guess
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();

  const mins = startAt && endAt ? sleepMinutes(startAt, endAt) : null;
  const k: SleepKind = kind ?? (startAt ? guessKind(startAt) : "night");
  const night = entries.filter(e => e.kind === "night").reduce((s, e) => s + e.minutes, 0);
  const naps = entries.filter(e => e.kind === "nap").reduce((s, e) => s + e.minutes, 0);

  const save = () => start(async () => {
    setErr(null);
    if (mins == null) { setErr("Enter both times — and not the same time."); return; }
    if (mins > MAX_SLEEP_MIN) { setErr("That's more than 16 hours — check am/pm."); return; }
    try {
      await send({ op: "sleep", date, startAt, endAt, kind: k });
      setStart(""); setEnd(""); setKind(null);
      router.refresh();
    } catch (e) { setErr((e as Error).message); }
  });
  const remove = (id: string) => start(async () => {
    try { await send({ op: "sleep-delete", id }); router.refresh(); } catch (e) { setErr((e as Error).message); }
  });

  return (
    <section className="flex flex-col gap-2.5 rounded-lg border border-rule bg-surface px-3.5 py-3">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Sleep</span>
        {night + naps > 0 ? (
          <span className="tnum">
            <span className="font-display text-lg font-semibold">{hm(night + naps)}</span>
            <span className="ml-1.5 font-mono text-[11px] text-ink-3">
              {night > 0 && `night ${hm(night)}`}{night > 0 && naps > 0 && " · "}{naps > 0 && `nap ${hm(naps)}`}
            </span>
          </span>
        ) : <span className="text-[12.5px] text-ink-3">not entered</span>}
        {weekNightAvg && (
          <span className={`tnum ml-auto font-mono text-[10.5px] ${weekNightAvg.min < NIGHT_GOAL.lo ? "text-warn" : "text-ink-3"}`}>
            7-day night avg {hm(Math.round(weekNightAvg.min))}
          </span>
        )}
      </div>

      {entries.length > 0 && (
        <ul className="flex flex-col">
          {entries.map(e => (
            <li key={e.id} className="flex items-center gap-2 border-t border-rule/60 py-1.5 text-[13px]">
              <span className="tnum font-mono text-ink-2">{e.startAt} → {e.endAt}</span>
              <span className="text-ink-3">{e.kind === "night" ? "night" : "nap"} · {hm(e.minutes)}</span>
              <button type="button" onClick={() => remove(e.id)} disabled={busy} aria-label={`Remove the ${e.startAt} sleep`}
                className="ml-auto rounded px-1.5 text-[16px] leading-none text-ink-3 hover:text-risk">×</button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={e => { e.preventDefault(); save(); }} className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-0.5">
          <span className="text-[11px] text-ink-3">Fell asleep</span>
          <input type="time" value={startAt} onChange={e => { setStart(e.target.value); setKind(null); }} required
            className="tnum rounded-md border border-rule bg-ground px-2 py-1.5 font-mono text-[15px]" />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[11px] text-ink-3">Woke up</span>
          <input type="time" value={endAt} onChange={e => setEnd(e.target.value)} required
            className="tnum rounded-md border border-rule bg-ground px-2 py-1.5 font-mono text-[15px]" />
        </label>
        <div role="group" aria-label="Night or nap" className="flex overflow-hidden rounded-md border border-rule">
          {(["night", "nap"] as const).map(x => (
            <button key={x} type="button" onClick={() => setKind(x)} aria-pressed={k === x}
              className={`px-2.5 py-1.5 text-[12.5px] ${k === x ? "bg-accent-soft font-semibold text-accent-ink" : "text-ink-2"}`}>
              {x === "night" ? "Night" : "Nap"}
            </button>
          ))}
        </div>
        <button disabled={busy || mins == null}
          className="rounded-md bg-accent px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : mins != null ? `Save ${hm(mins)}` : "Save"}
        </button>
      </form>
      {err && <p role="alert" className="text-[12px] text-risk">{err}</p>}
    </section>
  );
}
