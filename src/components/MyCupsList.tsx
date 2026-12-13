"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Container } from "@/lib/measures";
import { MeasureArt } from "./MeasureArt";
import { MyCupForm } from "./MyCupForm";

export function MyCupsList({ cups }: { cups: Container[] }) {
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const router = useRouter();
  const remove = async (id: string) => {
    await fetch("/api/containers", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ op: "delete", id }) }).catch(() => {});
    setConfirm(null); router.refresh();
  };
  return (
    <div className="flex flex-col gap-2">
      {cups.length === 0 && !adding && (
        <p className="text-[13px] text-ink-2">None yet. Weigh your usual coffee cup and water glass once — it takes a minute and makes every drink exact.</p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {cups.map(c => (
          <div key={c.id} className="flex flex-col items-center rounded-xl border border-rule bg-surface p-2 text-center">
            <MeasureArt shape={c.shape} ml={c.ml} tint="#9fd3e6" size={80} />
            <span className="text-[13px] font-medium">{c.label}</span>
            {confirm === c.id ? (
              <span className="mt-1 flex gap-1">
                <button onClick={() => remove(c.id)} className="rounded bg-risk px-2 py-0.5 text-[11.5px] text-white">Remove</button>
                <button onClick={() => setConfirm(null)} className="rounded border border-rule px-2 py-0.5 text-[11.5px]">Keep</button>
              </span>
            ) : (
              <button onClick={() => setConfirm(c.id)} className="mt-1 text-[11.5px] text-ink-3 hover:text-risk">remove</button>
            )}
          </div>
        ))}
      </div>
      {adding
        ? <MyCupForm onDone={c => { setAdding(false); if (c) router.refresh(); }} />
        : <button type="button" onClick={() => setAdding(true)}
            className="self-start rounded-lg border border-dashed border-rule-strong px-3 py-2 text-[13px] text-ink-2 hover:border-accent hover:text-accent-ink">
            + Add my own cup or glass
          </button>}
    </div>
  );
}
