"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** Starts today's lifting session with every exercise of the plan's day in
 *  it, pre-filled from last time, then opens Training to log the sets. */
export function StartPlanWorkout({ date, day, label }: { date: string; day: number; label: string }) {
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const go = () => start(async () => {
    setErr(null);
    try {
      const r = await fetch("/api/train", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "plan-start", clientId: crypto.randomUUID(), date, day }) });
      if (r.status === 401) { window.location.href = "/login?next=/workout"; return; }
      const j = await r.json();
      if (!r.ok) { setErr(j.error ?? "That didn't start."); return; }
      router.push(`/train?d=${date}`);
    } catch { setErr("No connection — nothing was started. Try again when you're online."); }
  });
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" onClick={go} disabled={busy}
        className="rounded-lg bg-accent px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-50">
        {busy ? "Starting…" : `Start ${label} today`}
      </button>
      {err && <p role="alert" className="text-[12.5px] text-risk">{err}</p>}
    </div>
  );
}
