"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BANDS, bandsKg, bandsLb, cleanBands, type BandKey } from "@/lib/bands";

/** bands: the resistance bands held together for the set (band exercises only). */
export type SetV = { reps: number; loadKg: number; bands?: BandKey[] | null };

/** Sets, reps and weight — the strength-progression record. This does NOT
 *  drive calories: no validated formula converts tonnage into kcal, and the
 *  app answers both questions honestly rather than inventing one. */
export function SetLogger({
  sessionId, exerciseId, name, initial, last, onDone, band = false,
}: {
  sessionId:string; exerciseId:string; name:string;
  initial:SetV[]; last:{ date:string; sets:SetV[] }|null; onDone?:()=>void;
  /** A resistance-band exercise: each set is logged by the bands used. */
  band?: boolean;
}) {
  // Pre-filled from last session, so you only change what actually moved.
  const first: SetV = band ? { reps:12, loadKg:bandsKg(["red"]), bands:["red"] } : { reps:8, loadKg:20 };
  const seed = initial.length ? initial : (last?.sets ?? [first]);
  const [sets, setSets] = useState<SetV[]>(seed.map(s => ({ ...s,
    ...(band ? { bands: s.bands?.length ? [...s.bands] : ["red" as BandKey] } : {}) })));
  const [err, setErr] = useState<string|null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();

  const patch = (i:number, k:"reps"|"loadKg", v:number) =>
    setSets(s => s.map((x,n) => n===i ? { ...x, [k]:v } : x));
  // Tap a colour to add it to the set or take it off; their pulls add up.
  const toggleBand = (i:number, k:BandKey) => setSets(s => s.map((x,n) => {
    if (n !== i) return x;
    const have = x.bands ?? [];
    const next = cleanBands(have.includes(k) ? have.filter(b => b !== k) : [...have, k]);
    return { ...x, bands: next, loadKg: bandsKg(next) };
  }));

  const save = () => start(async () => {
    setErr(null);
    if (band && sets.some(x => !x.bands?.length)) { setErr("Pick the band (or bands) for every set."); return; }
    const r = await fetch("/api/train", {
      method:"POST", headers:{ "content-type":"application/json" },
      body: JSON.stringify({ op:"sets", sessionId, exerciseId, sets }),
    });
    if (!r.ok) { setErr((await r.json()).error ?? "That didn't save."); return; }
    router.refresh(); onDone?.();
  });

  const [confirmRemove, setConfirmRemove] = useState(false);
  const remove = () => start(async () => {
    setErr(null);
    const r = await fetch("/api/train", {
      method:"POST", headers:{ "content-type":"application/json" },
      body: JSON.stringify({ op:"exercise-remove", sessionId, exerciseId }),
    }).catch(() => null);
    if (!r?.ok) { setErr("That didn't remove — check the connection."); return; }
    router.refresh(); onDone?.();
  });

  const volume = sets.reduce((s,x) => s + x.reps * x.loadKg, 0);
  const lastVolume = last?.sets.reduce((s,x) => s + x.reps * x.loadKg, 0) ?? 0;

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-rule bg-surface p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-base font-semibold">{name}</h3>
        {last && (
          <span className="tnum font-mono text-[10.5px] text-ink-3">
            last {last.date} · {lastVolume.toLocaleString()} kg
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-1.5">
        {sets.map((s,i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="tnum w-6 shrink-0 font-mono text-[11px] text-ink-3">{i+1}</span>
            <input type="number" inputMode="numeric" min={1} value={s.reps}
              onChange={e => patch(i,"reps",Number(e.target.value))} aria-label={`Set ${i+1} reps`}
              className="tnum w-16 rounded-md border border-rule bg-ground px-2 py-2 text-right font-mono text-[14px]" />
            <span className="font-mono text-[11px] text-ink-3">reps</span>
            {band ? (
              <span className="flex flex-wrap items-center gap-1" role="group" aria-label={`Set ${i+1} bands`}>
                {BANDS.map(b => {
                  const on = !!s.bands?.includes(b.key);
                  return (
                    <button key={b.key} type="button" onClick={() => toggleBand(i, b.key)} aria-pressed={on}
                      aria-label={`${b.label} band, ${b.lb} lb`} title={`${b.label} · ${b.lb} lb`}
                      className={`grid size-8 place-items-center rounded-full border-2 ${on ? "border-ink" : "border-transparent opacity-35"}`}>
                      <span className="size-5 rounded-full ring-1 ring-black/10" style={{ background: b.swatch }} />
                    </button>
                  );
                })}
                <span className="tnum font-mono text-[11px] text-ink-2">{bandsLb(s.bands ?? [])} lb</span>
              </span>
            ) : (<>
            <input type="number" inputMode="decimal" min={0} step={2.5} value={s.loadKg}
              onChange={e => patch(i,"loadKg",Number(e.target.value))} aria-label={`Set ${i+1} weight`}
              className="tnum w-20 rounded-md border border-rule bg-ground px-2 py-2 text-right font-mono text-[14px]" />
            <span className="font-mono text-[11px] text-ink-3">kg</span>
            </>)}
            <button type="button" onClick={() => setSets(x => x.filter((_,n) => n!==i))}
              aria-label={`Remove set ${i+1}`}
              className="ml-auto size-8 rounded-md border border-rule text-ink-3 hover:border-risk hover:text-risk">×</button>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-2">
        <button type="button"
          onClick={() => setSets(s => { const l = s.at(-1) ?? first; return [...s, { ...l, bands: l.bands ? [...l.bands] : l.bands }]; })}
          className="rounded-md border border-rule px-3 py-1.5 text-[12.5px] text-ink-2 hover:border-accent">
          + Set
        </button>
        <span className="tnum ml-auto font-mono text-[11px] text-ink-3">
          volume {volume.toLocaleString()} kg
          {lastVolume > 0 && (
            <span className={volume >= lastVolume ? "ml-1.5 text-ok" : "ml-1.5 text-warn"}>
              {volume >= lastVolume ? "▲" : "▼"} {Math.abs(volume-lastVolume).toLocaleString()}
            </span>
          )}
        </span>
      </div>

      {err && <p className="text-[12px] text-risk">{err}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={busy || !sets.length}
          className="flex-1 rounded-lg bg-accent px-4 py-2 text-[13.5px] font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : "Save sets"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone}
            className="rounded-lg border border-rule px-4 py-2 text-[13.5px] text-ink-2">Cancel</button>
        )}
      </div>

      {confirmRemove ? (
        <div className="flex items-center gap-2 rounded-lg bg-risk-soft px-3 py-2">
          <span className="flex-1 text-[13px] text-risk">Remove {name} and its sets from this session?</span>
          <button type="button" onClick={remove} disabled={busy}
            className="rounded-md bg-risk px-3 py-1.5 text-[13px] font-medium text-white">Remove</button>
          <button type="button" onClick={() => setConfirmRemove(false)}
            className="rounded-md border border-rule bg-surface px-3 py-1.5 text-[13px] text-ink-2">Keep</button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmRemove(true)}
          className="self-start text-[12.5px] text-ink-3 hover:text-risk">Remove exercise from session</button>
      )}
    </div>
  );
}
