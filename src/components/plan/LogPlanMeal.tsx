"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/queue";

/** One tap logs every item of a planned meal to today. Goes through the
 *  offline queue like any other entry, so it's never lost. */
export function LogPlanMeal({ date, day, meal, logged, label }: {
  date: string; day: number; meal: string; logged: boolean; label: string;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const go = () => {
    if (logged && !confirm(`${label} is already logged today. Log it again?`)) return;
    start(async () => {
      setMsg(null);
      try {
        const r = await send({ op: "plan-meal", date, day, meal });
        setMsg(r.queued ? "Saved offline — it'll sync." : "Logged.");
        router.refresh();
      } catch (e) { setMsg((e as Error).message); }
    });
  };
  return (
    <span className="flex items-center gap-2">
      {msg && <span role="status" className="text-[11.5px] text-ink-3">{msg}</span>}
      <button type="button" onClick={go} disabled={busy}
        className={`shrink-0 rounded-md px-2.5 py-1 text-[12.5px] font-semibold disabled:opacity-50 ${
          logged ? "border border-rule text-ink-3" : "bg-accent text-white"}`}>
        {busy ? "Logging…" : logged ? "Logged ✓" : "Log to today"}
      </button>
    </span>
  );
}
