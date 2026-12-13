"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/queue";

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

  return (
    <div className="flex items-center gap-3 rounded-lg border border-rule bg-surface px-3.5 py-2.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Water</span>
      <span className="tnum font-display text-lg font-semibold">{glasses}</span>
      <span className="font-mono text-[11px] text-ink-3">glasses · {(local/1000).toFixed(2)} L</span>
      <div className="ml-auto flex gap-1">
        <button type="button" onClick={() => bump(-GLASS)} aria-label="one glass fewer"
          className="size-9 rounded-md border border-rule font-display text-lg leading-none hover:border-accent">−</button>
        <button type="button" onClick={() => bump(GLASS)} aria-label="one glass more"
          className="size-9 rounded-md border border-rule font-display text-lg leading-none hover:border-accent">+</button>
      </div>
    </div>
  );
}
