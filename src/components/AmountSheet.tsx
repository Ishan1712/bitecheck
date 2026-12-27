"use client";
import { useState, useMemo } from "react";
import type { Macros } from "@/lib/nutrition";
import { containersFor, fraction, type Measurable, type Container } from "@/lib/measures";
import { MeasureArt, tintFor } from "./MeasureArt";
import { MyCupForm } from "./MyCupForm";
import type { ResolvedPart } from "@/lib/food";
import type { PartAmount } from "@/lib/builds";
import { pickVariant, type VariantOption } from "@/lib/variants";

export type SheetFood = {
  targetType: "ingredient" | "recipe"; targetId: string;
  label: string; nameMr: string | null;
  per100: Macros; confidence: "measured"|"estimated"|"guess"; logAs: "weight"|"unit";
  portions: { id:string; label:string; grams:number; isDefault:boolean; errorBand:number }[];
  measure?: Measurable | null;
  myContainers?: Container[];
  build?: { note: string; parts: ResolvedPart[] } | null;
  variants?: VariantOption[] | null;
};

export function AmountSheet({
  food, initialGrams, initialQty, initialParts, busy, onCancel, onSubmit, onDelete, onSwitch,
}: {
  food: SheetFood; initialGrams?: number; initialQty?: number; initialParts?: PartAmount[] | null; busy?: boolean;
  onCancel: () => void;
  onSubmit: (v: { grams:number; qty:number; portionId:string|null; parts?: PartAmount[] }) => void;
  onDelete?: () => void;
  /** Boneless ↔ with bone: load the other version, keeping the amount. */
  onSwitch?: (v: VariantOption, keep: { grams: number; qty: number }) => void;
}) {
  const def = food.portions.find(p => p.isDefault) ?? food.portions[0] ?? null;
  const counted = food.logAs === "unit" && !!def;

  const [portionId, setPortionId] = useState<string | null>(def?.id ?? null);
  const [qty, setQty]     = useState(initialQty ?? 1);
  // Counted foods resolve grams from qty; the field stays editable, which is
  // what makes a bigger-than-usual chapati a one-tap correction.
  const [grams, setGrams] = useState(() =>
    initialGrams ?? (counted ? (def?.grams ?? 100) : 150));
  const [touched, setTouched] = useState(initialGrams != null);

  const portion = food.portions.find(p => p.id === portionId) ?? def;
  const classic = counted && !touched ? (portion?.grams ?? 0) * qty : grams;

  /* ── measuring by cup / glass / spoon ── */
  const ms = food.measure ?? null;
  const [mine, setMine] = useState<Container[]>(food.myContainers ?? []);
  const options = useMemo(() => {
    if (!ms) return [];
    // Your usual portion, if this is a drink with one (e.g. your 110 ml coffee).
    const std = containersFor(ms, mine);
    // Skip "your usual" when a standard size already matches it (curd: 100 g = small vati).
    const usualMl = def ? Math.round(def.grams / ms.density) : 0;
    const usual: Container[] = def && ms.kind !== "spoon" && !std.some(c => Math.abs(c.ml - usualMl) <= c.ml * 0.05)
      ? [{ id: `usual:${def.id}`, label: `Your usual (${def.label})`, ml: Math.round(def.grams / ms.density), shape: /glass/i.test(def.label) ? "tumbler" : "cup", hint: "as you answered" }]
      : [];
    return [...usual, ...std];
  }, [ms, def, mine]);
  /* ── logging by parts (rice + chicken, chillas + paneer + soya) ── */
  const bp = food.build?.parts ?? null;
  const [amounts, setAmounts] = useState<Record<string, number>>(() => Object.fromEntries((bp ?? []).map(p => {
    const saved = initialParts?.find(a => a.key === p.key);
    return [p.key, saved ? +(saved.grams / p.unitG).toFixed(2) : initialParts ? 0 : p.amount];
  })));
  const [mineParts, setMineParts] = useState<Set<string>>(() => new Set(initialParts ? (bp ?? []).map(p => p.key) : []));
  const setPart = (key: string, v: number) => {
    const part = bp?.find(p => p.key === key);
    if (!bp || !part) return;
    const n = Math.max(0, Math.round(v * 100) / 100);
    setAmounts(a => {
      const next = { ...a, [key]: n };
      // Paneer and soya follow the number of chillas until you set them.
      for (const f of bp) if (f.follows === key && !mineParts.has(f.key))
        next[f.key] = Math.round(f.amount * n / part.amount);
      return next;
    });
    setMineParts(s => new Set(s).add(key));
  };
  const partG = (p: ResolvedPart) => (amounts[p.key] ?? 0) * p.unitG;
  const built = useMemo(() => (bp ?? []).reduce((t, p) => {
    const g = partG(p);
    return { grams: t.grams + g, kcal: t.kcal + p.per100.kcal * g / 100, protein: t.protein + p.per100.protein * g / 100,
             carbs: t.carbs + p.per100.carbs * g / 100, fat: t.fat + p.per100.fat * g / 100 };
  }, { grams: 0, kcal: 0, protein: 0, carbs: 0, fat: 0 }), [bp, amounts]);

  const [mode, setMode] = useState<"build" | "measure" | "classic">(
    bp && (initialParts || initialGrams == null) ? "build"
    : ms && ms.kind !== "spoon" && initialGrams == null ? "measure" : "classic");
  const [cid, setCid] = useState<string>(() => options[0]?.id ?? "");
  const [mq, setMq] = useState(1);
  const [typedMl, setTypedMl] = useState<number | null>(null);
  const [addingCup, setAddingCup] = useState(false);
  const chosen = options.find(o => o.id === cid) ?? options[0];
  const ml = typedMl ?? (chosen ? chosen.ml * mq : 0);
  const measured = ms ? ml * ms.density : 0;

  const effective = mode === "build" && bp ? built.grams : mode === "measure" && ms ? measured : classic;
  const m = useMemo(() => mode === "build" && bp ? built : ({
    kcal: food.per100.kcal * effective / 100,
    protein: food.per100.protein * effective / 100,
    carbs: food.per100.carbs * effective / 100,
    fat: food.per100.fat * effective / 100,
  }), [food.per100, effective, mode, bp, built]);
  const tabs = [
    ...(bp ? [["build", bp.map(p => p.short.replace(/^./, c => c.toUpperCase())).join(" + ")]] : []),
    ...(ms ? [["measure", ms.kind === "spoon" ? "Spoons" : "Cup / vati / ml"]] : []),
    ["classic", counted ? "Count / weigh" : "Weigh (g)"],
  ] as ["build" | "measure" | "classic", string][];

  const setQtySafe = (n: number) => { setQty(Math.max(1, n)); setTouched(false); };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" onClick={onCancel}>
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-rule bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:rounded-2xl"
           onClick={e => e.stopPropagation()}>
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-xl font-semibold">{food.label}</h2>
          {food.nameMr && <span className="text-[12px] text-ink-3">{food.nameMr}</span>}
        </div>
        <p className="tnum mt-0.5 font-mono text-[11px] text-ink-3">
          {Math.round(food.per100.kcal)} kcal/100g · {food.per100.protein.toFixed(1)} P
        </p>

        {food.variants?.[0]?.axes && onSwitch && (() => {
          const vs = food.variants!, cur = vs.find(v => v.targetId === food.targetId);
          return vs[0].axes!.map((_, i) => {
            const values = [...new Set(vs.map(v => v.axes![i]))];
            return (
              <div key={i} role="group" aria-label={i === 0 ? "Which one" : "How it's cooked"}
                className={`mt-2 grid gap-1 rounded-lg border border-rule p-1 ${values.length > 2 ? "grid-cols-4" : "grid-cols-2"}`}>
                {values.map(val => {
                  const on = cur?.axes?.[i] === val;
                  return (
                    <button key={val} type="button" aria-pressed={on} disabled={busy}
                      onClick={() => { const v = pickVariant(vs, food.targetId, i, val); if (v && !on) onSwitch(v, { grams: Math.round(effective), qty }); }}
                      className={`rounded-md py-1.5 text-[12.5px] ${on ? "bg-accent-soft font-medium text-accent-ink" : "text-ink-2"}`}>{val}</button>
                  );
                })}
              </div>
            );
          });
        })()}
        {food.variants && !food.variants[0]?.axes && onSwitch && (
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-rule p-1">
            {food.variants.map(v => {
              const on = v.targetId === food.targetId;
              return (
                <button key={v.targetId} type="button" aria-pressed={on} disabled={busy}
                  onClick={() => { if (!on) onSwitch(v, { grams: Math.round(effective), qty }); }}
                  className={`rounded-md py-2 text-[13px] ${on ? "bg-accent-soft font-medium text-accent-ink" : "text-ink-2"}`}>{v.label}</button>
              );
            })}
          </div>
        )}

        {tabs.length > 1 && (
          <div className={`mt-3 grid gap-1 rounded-lg bg-surface-2 p-1 ${tabs.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {tabs.map(([k, l]) => (
              <button key={k} type="button" onClick={() => setMode(k)}
                className={`rounded-md py-2 text-[13px] ${mode === k ? "bg-surface font-medium text-ink shadow-sm" : "text-ink-2"}`}>{l}</button>
            ))}
          </div>
        )}

        {bp && mode === "build" ? (
          <div className="mt-3 flex flex-col gap-2.5">
            {bp.map(p => {
              const amt = amounts[p.key] ?? 0, g = partG(p);
              return (
                <div key={p.key} className="rounded-xl border border-rule p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-medium">{p.label}</span>
                    <span className="tnum font-mono text-[11.5px] text-ink-2">
                      {Math.round(p.per100.kcal * g / 100)} kcal · {(p.per100.protein * g / 100).toFixed(1)} P
                    </span>
                  </div>
                  <p className="text-[11.5px] text-ink-3">{p.hint}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Step onClick={() => setPart(p.key, amt - p.step)} label={`less ${p.short}`}>−</Step>
                    {p.counted ? (
                      <span className="flex flex-1 items-baseline justify-center gap-1.5">
                        <span className="tnum font-display text-2xl font-semibold">{fraction(amt)}</span>
                        <span className="text-[13px] text-ink-2">{amt === 1 ? p.counted.one : p.counted.many}</span>
                        <span className="tnum font-mono text-[11px] text-ink-3">= {Math.round(g)} g</span>
                      </span>
                    ) : (
                      <span className="flex flex-1 items-center justify-center gap-1.5">
                        <input type="number" inputMode="decimal" min={0} step={p.step} value={p.ml ? amt : Math.round(amt)}
                          aria-label={`${p.label}, ${p.ml ? "ml" : "grams"}`}
                          onChange={e => setPart(p.key, Number(e.target.value))}
                          className="tnum w-24 rounded-md border border-rule bg-ground px-2.5 py-2 text-right font-mono text-[16px]" />
                        <span className="font-mono text-[12px] text-ink-3">{p.ml ? "ml" : "g"}</span>
                        {p.ml ? <span className="tnum font-mono text-[11px] text-ink-3">= {Math.round(g)} g</span> : null}
                      </span>
                    )}
                    <Step onClick={() => setPart(p.key, amt + p.step)} label={`more ${p.short}`}>+</Step>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.presets.map(x => (
                      <button key={x.label} type="button" onClick={() => setPart(p.key, x.amount)}
                        className={`rounded-md border px-2.5 py-1 text-[12px] ${amt === x.amount ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}>
                        {x.label}{!p.counted && !/(g|ml|none)$/.test(x.label) ? <span className="text-ink-3"> · {x.amount} {p.ml ? "ml" : "g"}</span> : null}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            <p className="tnum rounded-lg bg-surface-2 px-3 py-2 text-[12.5px] text-ink-2">
              Plate total <strong className="text-ink">{Math.round(built.grams)} g</strong>. {food.build?.note}
            </p>
          </div>
        ) : ms && mode === "measure" ? (
          <div className="mt-3 flex max-h-[52dvh] flex-col gap-3 overflow-y-auto">
            <div className="grid grid-cols-3 gap-1.5">
              {options.map(o => (
                <button key={o.id} type="button" onClick={() => { setCid(o.id); setTypedMl(null); }}
                  className={`flex flex-col items-center rounded-xl border px-1 pb-1.5 pt-1 text-center ${
                    o.id === chosen?.id && typedMl == null ? "border-accent bg-accent-soft" : "border-rule"}`}>
                  <MeasureArt shape={o.shape} ml={o.ml} tint={tintFor(food.targetId)} size={64} />
                  <span className="text-[12px] font-medium leading-tight">{o.label}</span>
                  <span className="tnum text-[10.5px] text-ink-3">= {Math.round(o.ml * ms.density)} g</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] text-ink-2">How many</span>
              <div className="flex items-center gap-1">
                <Step onClick={() => { setMq(q => Math.max(0.25, q - 0.25)); setTypedMl(null); }} label="a quarter less">−</Step>
                <span className="tnum w-14 text-center font-display text-2xl font-semibold">{fraction(mq)}</span>
                <Step onClick={() => { setMq(q => q + 0.25); setTypedMl(null); }} label="a quarter more">+</Step>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[0.25, 0.5, 0.75, 1, 1.5, 2].map(q => (
                <button key={q} type="button" onClick={() => { setMq(q); setTypedMl(null); }}
                  className={`rounded-md border px-2.5 py-1 text-[12.5px] ${mq === q && typedMl == null ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}>
                  {fraction(q)}
                </button>
              ))}
            </div>

            <label className="flex items-center justify-between gap-3">
              <span className="text-[13px] text-ink-2">Or type the amount</span>
              <span className="flex items-center gap-1.5">
                <input type="number" inputMode="decimal" min={1} step="5" placeholder={String(Math.round(ml))}
                  value={typedMl ?? ""} onChange={e => setTypedMl(e.target.value === "" ? null : Number(e.target.value))}
                  className="tnum w-24 rounded-md border border-rule bg-ground px-2.5 py-2 text-right font-mono text-[15px]" />
                <span className="font-mono text-[12px] text-ink-3">ml</span>
              </span>
            </label>

            <p className="tnum rounded-lg bg-surface-2 px-3 py-2 text-[12.5px] text-ink-2">
              {typedMl != null ? `${Math.round(ml)} ml` : `${fraction(mq)} × ${chosen?.label} (${chosen?.ml} ml)`}
              {" × "}{ms.density} g/ml = <strong className="text-ink">{Math.round(measured)} g</strong>
            </p>

            {ms.kind !== "spoon" && (addingCup
              ? <MyCupForm onDone={c => { setAddingCup(false); if (c) { setMine(m => [...m, c]); setCid(c.id); setTypedMl(null); setMq(1); } }} />
              : <button type="button" onClick={() => setAddingCup(true)}
                  className="self-start text-[12.5px] text-accent-ink underline">
                  + Add my own cup or glass (exact)
                </button>)}
            <p className="text-[11px] leading-relaxed text-ink-3">
              Standard sizes are typical — real cups and glasses vary a lot. Spoons are measuring spoons
              (5 ml / 15 ml); kitchen-drawer spoons can hold anywhere from half to 1½ times that.{" "}
              <a href="/measures" className="underline">See all sizes</a>
            </p>
          </div>
        ) : counted ? (
          <div className="mt-4 flex flex-col gap-3">
            {food.portions.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {food.portions.map(p => (
                  <button key={p.id} type="button"
                    onClick={() => { setPortionId(p.id); setTouched(false); }}
                    className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] ${
                      p.id === portionId ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}>
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] text-ink-2">{portion?.label ?? "servings"}</span>
              <div className="flex items-center gap-1">
                <Step onClick={() => setQtySafe(qty - 1)} label="one fewer">−</Step>
                <span className="tnum w-12 text-center font-display text-2xl font-semibold">{qty}</span>
                <Step onClick={() => setQtySafe(qty + 1)} label="one more">+</Step>
              </div>
            </div>
            <label className="flex items-center justify-between gap-3">
              <span className="text-[13px] text-ink-2">
                Weight {touched ? <em className="text-accent">corrected</em> : <span className="text-ink-3">(tap to correct)</span>}
              </span>
              <span className="flex items-center gap-1.5">
                <input type="number" inputMode="decimal" min={1} step="1"
                  value={Math.round(effective)}
                  onChange={e => { setGrams(Number(e.target.value)); setTouched(true); }}
                  className="tnum w-24 rounded-md border border-rule bg-ground px-2.5 py-2 text-right font-mono text-[15px]" />
                <span className="font-mono text-[12px] text-ink-3">g</span>
              </span>
            </label>
          </div>
        ) : (
          <label className="mt-4 flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Weigh it</span>
            <span className="flex items-center gap-2">
              <input type="number" inputMode="decimal" autoFocus min={1} step="1" value={grams}
                onChange={e => { setGrams(Number(e.target.value)); setTouched(true); }}
                className="tnum w-full rounded-lg border border-rule bg-ground px-3 py-3 text-right font-display text-3xl font-semibold" />
              <span className="font-mono text-[13px] text-ink-3">g</span>
            </span>
            <span className="flex flex-wrap gap-1.5 pt-1">
              {[50,100,150,200,250].map(n => (
                <button key={n} type="button" onClick={() => { setGrams(n); setTouched(true); }}
                  className="rounded-md border border-rule px-2.5 py-1 font-mono text-[11px] text-ink-2 hover:border-accent">
                  {n}
                </button>
              ))}
            </span>
          </label>
        )}

        <dl className="tnum mt-4 grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-rule bg-rule">
          {[["kcal", Math.round(m.kcal)], ["P", m.protein.toFixed(1)],
            ["C", m.carbs.toFixed(1)], ["F", m.fat.toFixed(1)]].map(([k,v]) => (
            <div key={k as string} className="bg-surface px-2 py-2 text-center">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-ink-3">{k}</dt>
              <dd className="font-display text-lg font-semibold">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onCancel}
            className="rounded-lg border border-rule px-4 py-2.5 text-[14px] text-ink-2">Cancel</button>
          {onDelete && (
            <button type="button" onClick={onDelete} disabled={busy}
              className="rounded-lg border border-risk/40 px-4 py-2.5 text-[14px] text-risk disabled:opacity-50">
              Delete
            </button>
          )}
          <button type="button" disabled={busy || !(effective > 0)}
            onClick={() => onSubmit(mode === "build" && bp
              ? { grams: Math.round(effective), qty: 1, portionId: null,
                  parts: bp.map(p => ({ key: p.key, grams: +partG(p).toFixed(1) })).filter(a => a.grams > 0) }
              : { grams: Math.round(effective), qty, portionId })}
            className="ml-auto rounded-lg bg-accent px-6 py-2.5 text-[14px] font-semibold text-white disabled:opacity-50">
            {busy ? "Saving…" : onDelete ? "Save" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}

const Step = ({ onClick, label, children }: { onClick:()=>void; label:string; children:React.ReactNode }) => (
  <button type="button" onClick={onClick} aria-label={label}
    className="size-11 rounded-lg border border-rule bg-ground font-display text-xl leading-none text-ink hover:border-accent">
    {children}
  </button>
);
