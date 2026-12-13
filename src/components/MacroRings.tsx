import { profile } from "@/db/schema";
import type { Macros } from "@/lib/nutrition";

type T = typeof profile.$inferSelect;

/** Protein first. On a cut it's the binding constraint, so it gets the
 *  big ring and calories get the number. */
export function MacroRings({ totals, target }: { totals: Macros; target: T }) {
  const rings = [
    { k:"Protein", now:totals.protein, goal:target.targetProtein, col:"var(--accent)" },
    { k:"Carbs",   now:totals.carbs,   goal:target.targetCarbs,   col:"var(--ink-2)" },
    { k:"Fat",     now:totals.fat,     goal:target.targetFat,     col:"var(--warn)" },
  ];
  const left = target.targetKcal - totals.kcal;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-rule bg-surface p-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.11em] text-ink-3">Eaten</p>
          <p className="tnum font-display text-4xl font-bold leading-none">
            {Math.round(totals.kcal).toLocaleString()}
            <span className="ml-1.5 text-base font-normal text-ink-3">kcal</span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.11em] text-ink-3">
            {left >= 0 ? "Remaining" : "Over"}
          </p>
          <p className={`tnum font-display text-2xl font-semibold leading-none ${left < 0 ? "text-risk" : "text-accent-ink"}`}>
            {Math.abs(Math.round(left)).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {rings.map(r => <Ring key={r.k} {...r} />)}
      </div>
    </div>
  );
}

function Ring({ k, now, goal, col }: { k:string; now:number; goal:number; col:string }) {
  const pct = Math.min(now / goal, 1);
  const R = 30, C = 2 * Math.PI * R;
  const over = now > goal;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 72 72" className="w-[72px]" role="img" aria-label={`${k} ${Math.round(now)} of ${goal} grams`}>
        <circle cx="36" cy="36" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="7" />
        <circle cx="36" cy="36" r={R} fill="none" stroke={over ? "var(--risk)" : col} strokeWidth="7"
          strokeLinecap="round" strokeDasharray={`${C*pct} ${C}`} transform="rotate(-90 36 36)" />
        <text x="36" y="34" textAnchor="middle" className="tnum"
          style={{ font:"600 15px var(--font-display)", fill:"var(--ink)" }}>{Math.round(now)}</text>
        <text x="36" y="47" textAnchor="middle"
          style={{ font:"400 9px var(--font-mono)", fill:"var(--ink-3)" }}>/{goal}</text>
      </svg>
      <span className="font-mono text-[10px] uppercase tracking-wider text-ink-3">{k}</span>
    </div>
  );
}
