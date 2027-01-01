"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/queue";
import type { LogItem } from "@/lib/snacksview";

/** One tap logs a snack (every part of a combination) to today's snacks.
 *  Goes through the offline queue like any other entry, so it's never lost;
 *  each part gets its own clientId, so a replay never double-counts. */
export function LogSnack({ date, items, label }: { date: string; items: LogItem[]; label: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const go = () => start(async () => {
    setMsg(null);
    try {
      const base = crypto.randomUUID();
      let queued = false;
      for (const [i, it] of items.entries()) {
        const r = await send({ op: "add", clientId: `${base}:${i}`, date, meal: "snack", ...it });
        queued ||= r.queued;
      }
      setMsg(queued ? "Saved offline — it'll sync." : "Logged to today's snacks.");
      router.refresh();
    } catch (e) { setMsg((e as Error).message); }
  });
  if (!items.length) return null;
  return (
    <span className="flex items-center gap-2">
      {msg && <span role="status" className="text-[11.5px] text-ink-3">{msg}</span>}
      <button type="button" onClick={go} disabled={busy} aria-label={`Log ${label} to today's snacks`}
        className="shrink-0 rounded-md bg-accent px-2.5 py-1 text-[12.5px] font-semibold text-white disabled:opacity-50">
        {busy ? "Logging…" : "Log"}
      </button>
    </span>
  );
}
