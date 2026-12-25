"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** The morning weigh-in, on Today: after the toilet, before food or water,
 *  same scale. One number a day is what lets Trends average out the bounce. */
export function MorningWeight({ date, kg, lastKg }: { date: string; kg: number | null; lastKg: number | null }) {
  const [v, setV] = useState("");
  const [editing, setEditing] = useState(kg == null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();

  const save = () => start(async () => {
    setErr(null);
    const n = Number(v);
    if (!(n >= 30 && n <= 250)) { setErr("Weight should be between 30 and 250 kg."); return; }
    try {
      const r = await fetch("/api/train", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "body", date, weightKg: n }) });
      if (r.status === 401) { window.location.href = "/login?next=/"; return; }
      const j = await r.json();
      if (!r.ok) { setErr(j.error ?? "That didn't save."); return; }
      setV(""); setEditing(false);
      router.refresh();
    } catch { setErr("No connection — nothing was saved. Try again when you're online."); }
  });

  return (
    <section className="flex flex-col gap-2 rounded-lg border border-rule bg-surface px-3.5 py-2.5">
      <div className="flex items-center gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Morning weight</span>
        {kg != null && !editing ? (
          <>
            <span className="tnum font-display text-lg font-semibold">{kg}<span className="ml-0.5 font-sans text-[11px] font-normal text-ink-3">kg</span></span>
            {lastKg != null && <span className="tnum font-mono text-[11px] text-ink-3">{kg - lastKg > 0 ? "+" : ""}{(kg - lastKg).toFixed(1)} vs last</span>}
            <button type="button" onClick={() => setEditing(true)} className="ml-auto text-[12px] text-accent-ink hover:underline">Change</button>
          </>
        ) : (
          <form onSubmit={e => { e.preventDefault(); save(); }} className="ml-auto flex items-center gap-2">
            <input inputMode="decimal" value={v} onChange={e => setV(e.target.value)} aria-label="Weight in kg"
              placeholder={lastKg != null ? String(lastKg) : "kg"}
              className="tnum w-20 rounded-md border border-rule bg-ground px-2 py-1.5 text-right font-mono text-[15px]" />
            <span className="text-[12px] text-ink-3">kg</span>
            <button disabled={busy || v.trim() === ""}
              className="rounded-md bg-accent px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50">
              {busy ? "Saving…" : "Save"}
            </button>
          </form>
        )}
      </div>
      {kg == null && !err && <p className="text-[11.5px] text-ink-3">After the toilet, before food or water. Every morning, rest days too.</p>}
      {err && <p role="alert" className="text-[12px] text-risk">{err}</p>}
    </section>
  );
}
