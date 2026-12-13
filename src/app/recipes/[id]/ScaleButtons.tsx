"use client";
import { useTransition } from "react";

const STEPS = [
  { f: 0.5,  label: "½×" },
  { f: 0.75, label: "¾×" },
  { f: 1.5,  label: "1½×" },
  { f: 2,    label: "2×" },
];

export function ScaleButtons({ action }: { action: (f: number) => Promise<void> }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      {STEPS.map(s => (
        <button key={s.f} type="button" disabled={pending}
          onClick={() => start(() => { void action(s.f); })}
          className="rounded-lg border border-rule bg-surface px-4 py-2.5 font-mono text-[13px] hover:border-accent hover:text-accent-ink disabled:opacity-50">
          {s.label}
        </button>
      ))}
      {pending && <span className="self-center font-mono text-[11px] text-ink-3">scaling…</span>}
    </div>
  );
}
