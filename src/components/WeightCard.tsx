"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { shortDate, today } from "@/lib/date";

/** Your weight, changed in one tap. Saving records it as today's weigh-in —
 *  the same thing the Weigh-in screen does — so BMR, every MET figure and
 *  the trend all move with it. */
export function WeightCard({ kg, date }: { kg: number | null; date: string | null }) {
  const [v, setV] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const isToday = date === today();

  const save = () => start(async () => {
    setMsg(null);
    const n = Number(v);
    if (!(n >= 30 && n <= 250)) { setMsg({ ok: false, text: "Weight should be between 30 and 250 kg." }); return; }
    try {
      const r = await fetch("/api/train", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "body", date: today(), weightKg: n }),
      });
      if (r.status === 401) { window.location.href = "/login?next=/profile"; return; }
      const j = await r.json();
      if (!r.ok) { setMsg({ ok: false, text: j.error ?? "That didn't save." }); return; }
      setV("");
      setMsg({ ok: true, text: `Saved ${n} kg as today's weigh-in. Your numbers below now use it.` });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: "No connection — nothing was saved. Try again when you're online." });
    }
  });

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-accent/50 bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Weight</h2>
        {kg != null ? (
          <span className="tnum text-right">
            <span className="font-display text-3xl font-bold">{kg}</span>
            <span className="ml-1 text-[12px] text-ink-3">kg · {date == null ? "from your profile" : isToday ? "today" : shortDate(date)}</span>
          </span>
        ) : (
          <span className="text-[13px] text-warn">not entered yet</span>
        )}
      </div>
      <form onSubmit={e => { e.preventDefault(); save(); }} className="flex gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-rule bg-ground px-3">
          <span className="sr-only">New weight in kg</span>
          <input inputMode="decimal" value={v} onChange={e => setV(e.target.value)}
            placeholder={kg != null ? "New weight" : "Your weight"}
            className="tnum w-full min-w-0 bg-transparent py-2.5 text-right font-mono text-[16px] outline-none" />
          <span className="text-[12px] text-ink-3">kg</span>
        </label>
        <button disabled={busy || v.trim() === ""}
          className="shrink-0 rounded-lg bg-accent px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : kg != null ? "Change weight" : "Save weight"}
        </button>
      </form>
      {msg && <p role="status" className={`text-[12.5px] ${msg.ok ? "text-ok" : "text-risk"}`}>{msg.text}</p>}
      <p className="text-[11.5px] leading-relaxed text-ink-3">
        Saved as today&rsquo;s weigh-in. Weigh in the morning, after the toilet, before food or water.
        For another day, or to fix an old one, use <Link href="/body" className="text-accent-ink underline">Weigh-in</Link>.
      </p>
    </section>
  );
}
