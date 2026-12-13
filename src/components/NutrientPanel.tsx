import type { Macros } from "@/lib/nutrition";
import { dailyValues } from "@/lib/daily-values";

// Iron is a few mg a day, so it keeps a decimal; the other mg values don't need one.
const fmt = (n: number, unit: "g" | "mg") =>
  n < 10 ? n.toFixed(1) : unit === "mg" ? Math.round(n).toLocaleString("en-IN") : Math.round(n).toString();

/** Beyond protein, carbs and fat — each against its daily value. */
export function NutrientPanel({ totals, targetKcal, sex, restaurantItems }: {
  totals: Macros; targetKcal: number; sex: "male" | "female"; restaurantItems: number;
}) {
  const rows = dailyValues(targetKcal, sex);
  return (
    <details className="group rounded-xl border border-rule bg-surface p-4" open>
      <summary className="flex cursor-pointer list-none items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Nutrients</h2>
        <span className="text-ink-3 transition-transform group-open:rotate-90">›</span>
      </summary>
      <ul className="mt-3 flex flex-col gap-2.5">
        {rows.map(r => {
          const now = totals[r.key];
          const pct = r.goal ? Math.min(1, now / r.goal) : 0;
          const over = r.kind === "under" && r.goal != null && now > r.goal;
          const met = r.kind === "reach" && r.goal != null && now >= r.goal;
          const col = over ? "var(--risk)" : r.kind === "under" ? "var(--ink-3)" : met ? "var(--ok)" : "var(--accent)";
          return (
            <li key={r.key} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                <span>{r.label}</span>
                <span className="tnum shrink-0">
                  <strong className={over ? "text-risk" : met ? "text-ok" : "text-ink"}>{fmt(now, r.unit)}</strong>
                  <span className="text-ink-3">
                    {r.goal != null ? ` ${r.kind === "under" ? "of max" : "/"} ${fmt(r.goal, r.unit)}` : ""} {r.unit}
                  </span>
                </span>
              </div>
              {r.goal != null && (
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                  <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: col }} />
                </div>
              )}
              <span className="text-[11px] text-ink-3">
                {r.kind === "under" ? "stay under · " : r.kind === "reach" ? "aim for · " : ""}{r.source}
              </span>
            </li>
          );
        })}
      </ul>
      {restaurantItems > 0 && (
        <p className="mt-3 text-[12px] leading-relaxed text-warn">
          Restaurant meals have no nutrient breakdown, so these totals leave out {restaurantItems === 1 ? "1 item" : `${restaurantItems} items`} —
          real sodium and saturated fat are higher.
        </p>
      )}
      <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
        Homemade dishes: salt is an estimate (it goes in by taste), so sodium is the least certain number here.
      </p>
    </details>
  );
}
