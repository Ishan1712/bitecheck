"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { bodyFatFor } from "@/lib/nutrition";
import { TAPE, type TapeKey, type Tape } from "@/lib/tape";

type Row = { weightKg: number | null; waistIn: number | null; neckIn: number | null; hipIn: number | null; notes: string | null } & Tape;

/** Weight, waist and neck for one day. Any subset is fine: waist is the
 *  better fat signal for a weekly weigher, because it barely moves with water. */
export function BodyForm({ date, row, heightCm, sex }: {
  date: string; row: Row | null; heightCm: number; sex: "male" | "female";
}) {
  const female = sex === "female";
  const [hip, setHip] = useState(row?.hipIn?.toString() ?? "");
  const [kg, setKg] = useState(row?.weightKg?.toString() ?? "");
  const [waist, setWaist] = useState(row?.waistIn?.toString() ?? "");
  const [neck, setNeck] = useState(row?.neckIn?.toString() ?? "");
  const [notes, setNotes] = useState(row?.notes ?? "");
  const [tape, setTape] = useState<Record<TapeKey, string>>(() =>
    Object.fromEntries(TAPE.map(t => [t.key, row?.[t.key]?.toString() ?? ""])) as Record<TapeKey, string>);
  const tapeCount = TAPE.filter(t => tape[t.key].trim() !== "").length;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();

  const num = (s: string) => (s.trim() === "" ? null : Number(s));
  const bfPreview = bodyFatFor(sex, heightCm, { waistIn: num(waist), neckIn: num(neck), hipIn: num(hip) });

  const save = () => start(async () => {
    setMsg(null);
    const body = { op: "body", date, weightKg: num(kg), waistIn: num(waist), neckIn: num(neck),
                   hipIn: female ? num(hip) : null, notes,
                   ...Object.fromEntries(TAPE.map(t => [t.key, num(tape[t.key])])) };
    if (body.weightKg == null && body.waistIn == null && body.neckIn == null && body.hipIn == null && tapeCount === 0) {
      setMsg({ ok: false, text: "Enter at least one measurement." }); return;
    }
    try {
      const r = await fetch("/api/train", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      });
      if (r.status === 401) { window.location.href = `/login?next=/body?d=${date}`; return; }
      const j = await r.json();
      if (!r.ok) { setMsg({ ok: false, text: j.error ?? "That didn't save." }); return; }
      setMsg({ ok: true, text: j.bodyfatPct != null ? `Saved · body fat ${j.bodyfatPct}%` : "Saved" });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: "No connection — nothing was saved. Try again when you're online." });
    }
  });

  const field = "tnum w-full rounded-lg border border-rule bg-ground px-3 py-2.5 text-right font-mono text-[16px]";
  return (
    <form onSubmit={e => { e.preventDefault(); save(); }}
      className="flex flex-col gap-3 rounded-xl border border-rule bg-surface p-4">
      <div className={`grid gap-2.5 ${female ? "grid-cols-4" : "grid-cols-3"}`}>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Weight · kg</span>
          <input inputMode="decimal" value={kg} onChange={e => setKg(e.target.value)} placeholder="70.0" className={field} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Waist · in</span>
          <input inputMode="decimal" value={waist} onChange={e => setWaist(e.target.value)} placeholder="34.0" className={field} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Neck · in</span>
          <input inputMode="decimal" value={neck} onChange={e => setNeck(e.target.value)} placeholder="13" className={field} />
        </label>
        {female && (
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Hip · in</span>
            <input inputMode="decimal" value={hip} onChange={e => setHip(e.target.value)} placeholder="38" className={field} />
          </label>
        )}
      </div>
      <details open={tapeCount > 0} className="rounded-lg border border-rule px-3 py-2">
        <summary className="cursor-pointer text-[13px] text-ink-2">
          Tape measurements{tapeCount > 0 ? ` · ${tapeCount} of ${TAPE.length}` : " — chest, shoulder, arms, legs"}
        </summary>
        <div className="mt-2.5 grid grid-cols-4 gap-2.5">
          {TAPE.map(t => (
            <label key={t.key} className="flex flex-col gap-1" title={t.how}>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">{t.label} · in</span>
              <input inputMode="decimal" value={tape[t.key]} placeholder="—"
                onChange={e => setTape(v => ({ ...v, [t.key]: e.target.value }))} className={field} />
            </label>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
          Right side, same spot each time, every 2–4 weeks. {TAPE.map(t => `${t.label}: ${t.how}`).join(". ")}.
        </p>
      </details>
      <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Note (optional) — e.g. after a salty dinner"
        className="rounded-lg border border-rule bg-ground px-3 py-2 text-[13.5px]" />
      <div className="flex items-center gap-3">
        <button disabled={busy} className="rounded-lg bg-accent px-4 py-2.5 text-[13.5px] font-semibold text-white disabled:opacity-60">
          {busy ? "Saving…" : row ? "Update" : "Save"}
        </button>
        {bfPreview != null && !msg && (
          <span className="tnum font-mono text-[12px] text-ink-2">US Navy body fat ≈ {bfPreview.toFixed(1)}%</span>
        )}
        {msg && <span role="status" className={`text-[12.5px] ${msg.ok ? "text-ok" : "text-risk"}`}>{msg.text}</span>}
      </div>
      <p className="text-[11.5px] leading-relaxed text-ink-3">
        Same conditions every time: morning, after the toilet, before food or water. Waist at the navel, neck just below the larynx{female ? ", hip at the widest point" : ""}.
      </p>
    </form>
  );
}

/** Clears that day's measurements. Steps and water logged that day are kept. */
export function ClearBody({ date }: { date: string }) {
  const [busy, start] = useTransition();
  const [armed, setArmed] = useState(false);
  const router = useRouter();
  const clear = () => start(async () => {
    await fetch("/api/train", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ op: "body-delete", date }),
    }).catch(() => {});
    setArmed(false);
    router.refresh();
  });
  return armed ? (
    <span className="flex gap-1.5">
      <button onClick={clear} disabled={busy}
        className="rounded-md bg-risk px-2 py-1 font-mono text-[10.5px] text-white">{busy ? "…" : "Clear"}</button>
      <button onClick={() => setArmed(false)}
        className="rounded-md border border-rule px-2 py-1 font-mono text-[10.5px] text-ink-2">Keep</button>
    </span>
  ) : (
    <button onClick={() => setArmed(true)} aria-label={`Clear measurements for ${date}`}
      className="rounded-md px-2 py-1 font-mono text-[10.5px] text-ink-3 hover:text-risk">remove</button>
  );
}
