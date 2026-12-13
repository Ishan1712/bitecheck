"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AmountSheet, type SheetFood } from "./AmountSheet";
import { Chip } from "./Chip";
import { send } from "@/lib/queue";
import { groupFoods, countGroups } from "@/lib/picker";

export type PickerFood = {
  targetType: "ingredient"|"recipe"; targetId: string; label: string;
  nameMr: string|null; confidence: "measured"|"estimated"|"guess";
  hint?: string; forThisMeal?: boolean;
};
export type LoggedEntry = {
  id: string; label: string; grams: number; qty: number; kcal: number; protein: number;
  confidence: "measured"|"estimated"|"guess"; targetType: "ingredient"|"recipe"; targetId: string;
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
  const [sheet, setSheet] = useState<{ food: SheetFood; entry?: LoggedEntry } | null>(null);
  const [err, setErr]     = useState<string | null>(null);
  const [busy, start]     = useTransition();

  async function pick(f: { targetType:"ingredient"|"recipe"; targetId:string }, entry?: LoggedEntry) {
    setErr(null);
    const r = await fetch(`/api/food?type=${f.targetType}&id=${encodeURIComponent(f.targetId)}`);
    if (!r.ok) { setErr("Couldn't load that food."); return; }
    setSheet({ food: await r.json(), entry });
    setOpen(false);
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
  const groups = groupFoods({ recent: quick, all, meal, query: q });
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
            </ul>
          </div>
        </div>
      )}

      {sheet && (
        <AmountSheet
          food={sheet.food} busy={busy}
          initialGrams={sheet.entry?.grams} initialQty={sheet.entry?.qty}
          onCancel={() => setSheet(null)}
          onDelete={sheet.entry ? () => run({ op:"delete", id: sheet.entry!.id }) : undefined}
          onSubmit={v => run(
            sheet.entry
              ? { op:"edit", id: sheet.entry.id, grams: v.grams }
              : { op:"add", date, meal, targetType: sheet.food.targetType, targetId: sheet.food.targetId, ...v },
          )}
        />
      )}
    </>
  );
}
