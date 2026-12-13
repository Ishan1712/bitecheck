"use client";
import { useState } from "react";
import type { Container, Shape } from "@/lib/measures";
import { MeasureArt } from "./MeasureArt";

const SHAPES: { shape: Shape; label: string }[] = [
  { shape: "chai", label: "Small cup" }, { shape: "cup", label: "Cup" }, { shape: "mug", label: "Mug" },
  { shape: "tumbler", label: "Steel glass" }, { shape: "glass", label: "Glass" }, { shape: "katori", label: "Katori" },
  { shape: "bottle", label: "Bottle" },
];

/** Save one of your own containers, measured once on the kitchen scale.
 *  Water is 1 g per ml, so "full minus empty" in grams IS its volume. */
export function MyCupForm({ onDone }: { onDone: (c: Container | null) => void }) {
  const [label, setLabel] = useState("");
  const [shape, setShape] = useState<Shape>("cup");
  const [empty, setEmpty] = useState<string>("");
  const [full, setFull] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ml = Number(full) - Number(empty || 0);

  const save = async () => {
    setErr(null); setBusy(true);
    try {
      const r = await fetch("/api/containers", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "add", label, ml, shape }),
      });
      const j = await r.json();
      if (!r.ok) { setErr(j.error ?? "That didn't save."); return; }
      onDone({ id: j.id, label: label.trim(), ml: Math.round(ml), shape, hint: "yours — weighed", mine: true });
    } catch {
      setErr("No connection — try again when you're online.");
    } finally { setBusy(false); }
  };

  const field = "tnum w-full rounded-md border border-rule bg-ground px-2.5 py-2 text-right font-mono text-[15px]";
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-accent/40 bg-surface p-3">
      <p className="text-[13px] font-medium">Add your own — measured once, exact forever</p>
      <ol className="list-decimal pl-5 text-[12px] leading-relaxed text-ink-2">
        <li>Put the empty cup on your kitchen scale and note the grams.</li>
        <li>Fill it with water to where you normally fill it, weigh again.</li>
        <li>Full − empty = how many ml it holds (1 g of water = 1 ml).</li>
      </ol>
      <input value={label} onChange={e => setLabel(e.target.value)} placeholder="Name — e.g. Blue coffee mug"
        className="rounded-md border border-rule bg-ground px-2.5 py-2 text-[14px]" />
      <div className="grid grid-cols-4 gap-1">
        {SHAPES.map(s => (
          <button key={s.shape} type="button" onClick={() => setShape(s.shape)}
            className={`flex flex-col items-center rounded-lg border py-1 ${shape === s.shape ? "border-accent bg-accent-soft" : "border-rule"}`}>
            <MeasureArt shape={s.shape} ml={s.shape === "chai" ? 100 : s.shape === "glass" ? 350 : 250} size={40} showMl={false} />
            <span className="text-[10.5px]">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-[11.5px] text-ink-3">Empty (g)
          <input inputMode="decimal" value={empty} onChange={e => setEmpty(e.target.value)} placeholder="180" className={field} />
        </label>
        <label className="flex flex-col gap-1 text-[11.5px] text-ink-3">Full of water (g)
          <input inputMode="decimal" value={full} onChange={e => setFull(e.target.value)} placeholder="420" className={field} />
        </label>
      </div>
      <p className="tnum text-[13px] text-ink-2">
        Holds <strong className="text-ink">{ml > 0 ? Math.round(ml) : "—"} ml</strong>
      </p>
      {err && <p role="alert" className="text-[12.5px] text-risk">{err}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={busy || !(ml > 0) || !label.trim()}
          className="flex-1 rounded-lg bg-accent py-2 text-[13.5px] font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : "Save my cup"}
        </button>
        <button type="button" onClick={() => onDone(null)}
          className="rounded-lg border border-rule px-3 py-2 text-[13.5px] text-ink-2">Cancel</button>
      </div>
    </div>
  );
}
