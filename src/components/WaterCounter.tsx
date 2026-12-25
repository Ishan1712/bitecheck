"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/queue";
import { WATER_TARGET_ML } from "@/lib/sleep";

const GLASS = 250;

export function WaterCounter({ date, ml }: { date: string; ml: number }) {
  const [local, setLocal] = useState(ml);
  const [, start] = useTransition();
  const router = useRouter();

  const bump = (d: number) => {
    const next = Math.max(0, local + d);
    setLocal(next);
    start(async () => { await send({ op:"water", date, deltaMl: d }).catch(() => {}); router.refresh(); });
  };
  const glasses = Math.round(local / GLASS);
  const pct = Math.min(100, local / WATER_TARGET_ML * 100);

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-rule bg-surface px-3.5 py-2.5">
    <div className="flex items-center gap-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Water</span>
      <span className="tnum font-display text-lg font-semibold">{glasses}</span>
      <span className="font-mono text-[11px] text-ink-3">glasses · {(local/1000).toFixed(2)} of {WATER_TARGET_ML/1000} L</span>
      <div className="ml-auto flex gap-1">
        <button type="button" onClick={() => bump(-GLASS)} aria-label="one glass fewer"
          className="size-9 rounded-md border border-rule font-display text-lg leading-none hover:border-accent">−</button>
        <button type="button" onClick={() => bump(GLASS)} aria-label="one glass more"
          className="size-9 rounded-md border border-rule font-display text-lg leading-none hover:border-accent">+</button>
        <button type="button" onClick={() => bump(500)} aria-label="a 500 ml bottle"
          className="h-9 rounded-md border border-rule px-2 font-mono text-[11px] leading-none hover:border-accent">+½ L</button>
      </div>
    </div>
    <div className="h-1.5 overflow-hidden rounded-full bg-rule" role="progressbar" aria-label="Water today"
      aria-valuemin={0} aria-valuemax={WATER_TARGET_ML} aria-valuenow={local}>
      <div className={`h-full rounded-full ${local >= WATER_TARGET_ML ? "bg-ok" : "bg-accent"}`} style={{ width: `${pct}%` }} />
    </div>
    </div>
  );
}
