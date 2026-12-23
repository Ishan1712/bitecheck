"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AmountSheet, type SheetFood } from "./AmountSheet";
import { Chip } from "./Chip";
import { send } from "@/lib/queue";
import { groupFoods, countGroups } from "@/lib/picker";
import type { PartAmount } from "@/lib/builds";

export type PickerFood = {
  targetType: "ingredient"|"recipe"; targetId: string; label: string;
  nameMr: string|null; confidence: "measured"|"estimated"|"guess";
  hint?: string; forThisMeal?: boolean;
};
export type LoggedEntry = {
  id: string; label: string; grams: number; qty: number; kcal: number; protein: number;
  confidence: "measured"|"estimated"|"guess"; targetType: "ingredient"|"recipe"; targetId: string;
  parts?: PartAmount[] | null;
};

/* One client island owns all logging interaction for the day. */
export function Logger({
  date, meal, quick, all, entries,
}: {
  date: string; meal: "breakfast"|"lunch"|"dinner"|"snack";
  quick: PickerFood[]; all: PickerFood[]; entries: LoggedEntry[];
}) {
  const router = useRouter();
  const [open, setOpen]   = useState(false);
  const [q, setQ]         = useState("");
  const [sheet, setSheet] = useState<{ food: SheetFood; entry?: LoggedEntry; keep?: { grams: number; qty: number } } | null>(null);
  const [err, setErr]     = useState<string | null>(null);
  const [busy, start]     = useTransition();
  // Chain-restaurant items are fetched as you type — hundreds of them would
  // otherwise be sent with every page. Offline, the search just finds none.
  const [chains, setChains] = useState<{ q: string; items: PickerFood[] }>({ q: "", items: [] });
  useEffect(() => {
    const needle = q.trim();
    if (!open || needle.length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/food?search=${encodeURIComponent(needle)}&meal=${meal}`, { signal: ctl.signal })
        .then(r => (r.ok ? r.json() : []))
        .then((items: PickerFood[]) => setChains({ q: needle, items }))
        .catch(() => {});
    }, 200);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, open, meal]);

  async function pick(f: { targetType:"ingredient"|"recipe"; targetId:string }, entry?: LoggedEntry) {
    setErr(null);
    const r = await fetch(`/api/food?type=${f.targetType}&id=${encodeURIComponent(f.targetId)}`);
    if (!r.ok) { setErr("Couldn't load that food."); return; }
    setSheet({ food: await r.json(), entry });
    setOpen(false);
  }

  /* Boneless ↔ with bone: same sheet, other recipe, same amount typed so far.
     Counted versions keep the count; weighed ones keep the grams. */
  async function switchTo(v: { targetType: "ingredient"|"recipe"; targetId: string }, keep: { grams: number; qty: number }) {
    if (!sheet) return;
    setErr(null);
    const r = await fetch(`/api/food?type=${v.targetType}&id=${encodeURIComponent(v.targetId)}`);
    if (!r.ok) { setErr("Couldn't load that version."); return; }
    const food: SheetFood = await r.json();
    // Weighed → counted: turn the grams into pieces of the new version.
    const piece = food.portions.find(p => p.isDefault)?.grams;
    const qty = food.logAs === "unit" && sheet.food.logAs !== "unit" && piece
      ? Math.max(1, Math.round(keep.grams / piece)) : keep.qty;
    setSheet({ food, entry: sheet.entry, keep: { grams: keep.grams, qty } });
  }

  const run = (body: Record<string, unknown>) => start(async () => {
    try {
      const res = await send(body);
      setSheet(null);
      if (res.queued) setErr("Saved offline — it'll sync when the PC is reachable.");
      router.refresh();
    } catch (e) { setErr((e as Error).message); }
  });

  /* Recents rank first, but they never REPLACE the full list — with three
     entries logged, showing only three foods made every other dish look
     missing. Meal ordering likewise sorts rather than hides. */
  const local = groupFoods({ recent: quick, all, meal, query: q });
  const shown = new Set(local.flatMap(g => g.items.map(f => `${f.targetType}:${f.targetId}`)));
  const chainHits = q.trim().length >= 2 && chains.q === q.trim()
    ? chains.items.filter(f => !shown.has(`${f.targetType}:${f.targetId}`)) : [];
  const groups = chainHits.length ? [...local, { title: "Restaurants & chains", items: chainHits }] : local;
  const total = countGroups(groups);

  return (
    <>
      {entries.length > 0 && (
        <ul className="flex flex-col divide-y divide-rule">
          {entries.map(e => (
            <li key={e.id}>
              <button type="button" onClick={() => void pick(e, e)}
                className="flex w-full items-center gap-3 py-2 text-left hover:bg-surface-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="truncate text-[14px]">{e.label}</span>
                    {e.confidence !== "measured" && <Chip c={e.confidence} />}
                  </div>
                  <span className="tnum font-mono text-[10.5px] text-ink-3">{Math.round(e.grams)} g</span>
                </div>
                <div className="tnum shrink-0 text-right font-mono text-[12px]">
                  <div className="text-[14px] font-medium">{Math.round(e.kcal)}</div>
                  <div className="text-accent-ink">{e.protein.toFixed(1)} P</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={() => { setOpen(true); setQ(""); }}
        className="mt-1 w-full rounded-lg border border-dashed border-rule-strong py-2.5 text-[13px] text-ink-2 hover:border-accent hover:text-accent-ink">
        + Add to {meal}
      </button>

      {err && <p className="mt-2 text-[12px] text-risk">{err}</p>}

      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setOpen(false)}>
          <div className="flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-2xl border border-rule bg-surface sm:rounded-2xl"
               onClick={e => e.stopPropagation()}>
            <div className="border-b border-rule p-3">
              <input autoFocus value={q} onChange={e => setQ(e.target.value)}
                placeholder="Search all foods…"
                className="w-full rounded-lg border border-rule bg-ground px-3 py-2.5 text-[14px]" />
            </div>
            <ul className="flex-1 overflow-y-auto p-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]">
              {groups.map(g => (
                <li key={g.title}>
                  <p className="px-2.5 pb-1 pt-2 font-mono text-[9.5px] uppercase tracking-[0.11em] text-ink-3">
                    {g.title}
                  </p>
                  <ul>
                    {g.items.map(f => (
                      <li key={`${f.targetType}:${f.targetId}`}>
                        <button type="button" onClick={() => void pick(f)}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2.5 text-left hover:bg-accent-soft">
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-1.5">
                              <span className="truncate text-[14px]">{f.label}</span>
                              {f.nameMr && <span className="shrink-0 text-[11px] text-ink-3">{f.nameMr}</span>}
                            </span>
                            {f.hint && <span className="tnum font-mono text-[10.5px] text-ink-3">{f.hint}</span>}
                          </span>
                          {f.confidence !== "measured" && <Chip c={f.confidence} />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
              {!total && (
                <li className="px-3 py-6 text-center text-[13px] text-ink-3">
                  Nothing matches &ldquo;{q}&rdquo;.
                </li>
              )}
              {q.trim().length < 2 && (
                <li className="px-3 pb-2 pt-3 text-center text-[11.5px] text-ink-3">
                  Eating out? Search McDonald&rsquo;s, Domino&rsquo;s or KFC — or the item&rsquo;s name.
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {sheet && (
        <AmountSheet
          key={sheet.food.targetId}
          food={sheet.food} busy={busy}
          initialGrams={sheet.keep ? (sheet.food.logAs === "unit" ? undefined : sheet.keep.grams) : sheet.entry?.grams}
          initialQty={sheet.keep?.qty ?? sheet.entry?.qty} initialParts={sheet.entry?.parts}
          onSwitch={(v, keep) => void switchTo(v, keep)}
          onCancel={() => setSheet(null)}
          onDelete={sheet.entry ? () => run({ op:"delete", id: sheet.entry!.id }) : undefined}
          onSubmit={v => run(
            sheet.entry
              ? { op:"edit", id: sheet.entry.id, grams: v.grams, parts: v.parts ?? null,
                  ...(sheet.food.targetId !== sheet.entry.targetId ? { targetId: sheet.food.targetId } : {}) }
              : { op:"add", date, meal, targetType: sheet.food.targetType, targetId: sheet.food.targetId, ...v },
          )}
        />
      )}
    </>
  );
}
