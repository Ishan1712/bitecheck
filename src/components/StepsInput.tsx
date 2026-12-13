"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** The phone's total for the day. Steps walked on the treadmill (or counted
 *  while you played cricket) are already inside that total and are counted
 *  by the session, so they're taken out here rather than paid for twice. */
export function StepsInput({ date, steps, sessionSteps, sessionLabel, kcalPerStep }: {
  date: string; steps: number; sessionSteps: number; sessionLabel: string; kcalPerStep: number;
}) {
  const [v, setV] = useState(steps || 0);
  const [busy, start] = useTransition();
  const router = useRouter();

  const save = (n: number) => start(async () => {
    await fetch("/api/train", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ op: "steps", date, steps: n }),
    }).catch(() => {});
    router.refresh();
  });

  const counted = Math.max(0, v - sessionSteps);
  const fmt = (n: number) => n.toLocaleString("en-IN");

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-rule bg-surface p-4">
      <div className="flex items-center gap-3">
        <label htmlFor="steps" className="flex-1">
          <span className="block font-display text-lg font-semibold">Steps</span>
          <span className="text-[12px] text-ink-3">Total from your phone, sessions included</span>
        </label>
        <input id="steps" type="number" inputMode="numeric" min={0} step={100} value={v}
          onChange={e => setV(Number(e.target.value))}
          onBlur={() => v !== steps && save(v)}
          onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          className="tnum w-28 rounded-lg border border-rule bg-ground px-2.5 py-2.5 text-right font-mono text-[16px]" />
      </div>
      <p className="tnum text-[13px] text-ink-2">
        {sessionSteps > 0 && v > 0 ? (
          <>{fmt(v)} − {fmt(Math.min(v, sessionSteps))} {sessionLabel} = <strong className="text-ink">{fmt(counted)}</strong> steps
            {" "}→ <strong className="text-ink">{Math.round(counted * kcalPerStep)} kcal</strong></>
        ) : (
          <>→ <strong className="text-ink">{Math.round(v * kcalPerStep)} kcal</strong></>
        )}
        {busy && <span className="ml-2 text-ink-3">saving…</span>}
      </p>
    </section>
  );
}
