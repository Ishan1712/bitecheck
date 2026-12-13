import Link from "next/link";
import { trendsData } from "@/lib/adaptive";
import { WeightChart } from "@/components/WeightChart";
import { prettyDate, shortDate, shiftDate } from "@/lib/date";
import { setAutoAdjust, setTarget, recompute } from "./actions";

export const dynamic = "force-dynamic";

const kc = (n: number) => Math.round(n).toLocaleString("en-IN");

export default async function TrendsPage() {
  const t = await trendsData();
  const p = t.profile;
  const e = t.current;
  const lastBf = t.latest.bodyfatPct;

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Trends</h1>
        <p className="mt-1 max-w-prose text-[14px] text-ink-2">
          Is it working? The 7-day average weight, where it&rsquo;s heading, and what your
          body says you actually burn, measured against what you logged.
        </p>
      </header>

      {/* ── headline numbers ─────────────────────────────────── */}
      <dl className="tnum grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule sm:grid-cols-4">
        <Tile k="Weight · 7d avg" v={t.currentKg != null ? t.currentKg.toFixed(1) : "—"} unit="kg" />
        <Tile k="Body fat" v={lastBf != null ? lastBf.toFixed(1) : "—"} unit="%"
          sub={lastBf == null ? "log waist + neck" : `goal ${p.targetBfPct}%`} />
        <Tile k={`Goal at ${p.targetBfPct}%`} v={t.goalKg != null ? t.goalKg.toFixed(1) : "—"} unit="kg"
          sub={lastBf == null ? "log waist + neck" : "lean mass held"} />
        <Tile k="Trend" v={t.trend ? `${t.trend.kgPerWeek > 0 ? "+" : ""}${t.trend.kgPerWeek.toFixed(2)}` : "—"} unit="kg/wk"
          sub={t.trend ? `plan ${t.plannedRate.toFixed(2)}` : "needs 2+ weigh-ins"} />
      </dl>

      <WeightChart points={t.ma} goalKg={t.goalKg} plannedRate={t.plannedRate} />

      {/* ── projection ───────────────────────────────────────── */}
      {t.projection && t.goalKg != null && (
        <section className="flex flex-col gap-2 rounded-xl border border-rule bg-surface p-4">
          <h2 className="font-display text-lg font-semibold">When you reach {t.goalKg.toFixed(1)} kg</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Projection label={`At the plan's ${Math.abs(t.plannedRate).toFixed(2)} kg/week`} p={t.projection.atPlan} />
            <Projection label={t.trend ? `At your actual ${t.trend.kgPerWeek.toFixed(2)} kg/week` : "At your actual rate"}
              p={t.projection.atTrend}
              empty={!t.trend || t.trend.n < 3 || t.trend.spanDays < 14
                ? "Needs 3+ weigh-ins over two weeks."
                : "Your trend isn't heading down yet."} />
          </div>
          <p className="text-[11.5px] leading-relaxed text-ink-3">
            The trend uses the last {t.trendSpanDays} days of weigh-ins. The goal assumes lean mass holds
            while fat comes off, which is what 2 g/kg protein and lifting five days a week protect.
          </p>
        </section>
      )}

      {/* ── adaptive TDEE ────────────────────────────────────── */}
      <section className="flex flex-col gap-3 rounded-xl border border-rule bg-surface p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Adaptive TDEE</h2>
          {e && <StatusChip status={e.status} />}
        </div>

        {e && e.status !== "insufficient" ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">What you burn — measured</div>
                <div className="tnum font-display text-3xl font-bold">
                  {kc(e.adaptiveTdee)}
                  <span className="ml-1 font-sans text-[12px] font-normal text-ink-3">± {kc(e.bandKcal)}</span>
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">What the formulas said</div>
                <div className="tnum font-display text-3xl font-bold text-ink-2">{kc(e.modelledTdee)}</div>
              </div>
            </div>
            <p className="text-[13px] leading-relaxed text-ink-2">
              Over {shortDate(e.windowStart)} – {shortDate(e.windowEnd)} you logged a mean{" "}
              <strong className="text-ink">{kc(e.meanIntake)} kcal</strong> on {e.loggedDays} of {e.windowDays} days,
              and the scale trend moved <strong className="text-ink">{e.slopeKgWeek.toFixed(2)} kg/week</strong>{" "}
              ({e.weighIns} weigh-ins). Energy balance says you burned{" "}
              <strong className="text-ink">{kc(e.adaptiveTdee)}</strong> a day, which is{" "}
              {Math.abs(e.adaptiveTdee - e.modelledTdee) < 50
                ? <>within 50 kcal of the model. The recipes and formulas are holding up.</>
                : <>{kc(Math.abs(e.adaptiveTdee - e.modelledTdee))} kcal {e.adaptiveTdee > e.modelledTdee ? "more" : "less"} than
                   the model. That gap is every oil, batch-weight and restaurant error, netted out.</>}
            </p>
          </>
        ) : (
          <p className="text-[13px] leading-relaxed text-ink-2">
            {e?.note ?? "Nothing logged yet."}{" "}
            It needs {t.rules.discardDays} days to pass (early loss is water), then {t.rules.minWindowDays}+ days
            with food logged on at least {Math.round(t.rules.minCoverage * 100)}% of them, and{" "}
            {t.rules.minWeighIns}+ weigh-ins.
          </p>
        )}

        {e?.note && e.status !== "insufficient" && <p className="text-[12px] text-ink-3">{e.note}</p>}

        {/* target */}
        <div className="flex flex-col gap-2.5 rounded-lg border border-rule bg-ground p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Daily intake target</span>
              <div className="tnum font-display text-2xl font-bold">
                {kc(p.targetKcal)} <span className="font-sans text-[12px] font-normal text-ink-3">kcal</span>
              </div>
              <div className="tnum font-mono text-[10.5px] text-ink-3">
                {p.targetProtein} P · {p.targetCarbs} C · {p.targetFat} F · built for a {kc(p.targetDeficit)} kcal deficit
              </div>
            </div>
            {e?.suggestedKcal != null && (
              <div className="text-right text-[12px] text-ink-2">
                This week&rsquo;s reading: <strong className="text-ink">{kc(e.suggestedKcal)}</strong>
                <div className="font-mono text-[10.5px] text-ink-3">
                  {e.applied ? "applied automatically" : p.autoAdjust ? "within 25 kcal — left alone" : "auto-adjust is off"}
                </div>
              </div>
            )}
          </div>

          {t.adjusted && (
            <p className="text-[12.5px] text-accent-ink">
              Moved from {kc(t.adjusted.from)} to {kc(t.adjusted.to)} this week. Carbs absorbed the change;
              protein and fat stay put.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <form action={setAutoAdjust.bind(null, !p.autoAdjust)}>
              <button className={`rounded-md border px-3 py-1.5 text-[12.5px] font-medium ${p.autoAdjust
                ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}
                aria-pressed={p.autoAdjust}>
                Auto-adjust weekly: {p.autoAdjust ? "on" : "off"}
              </button>
            </form>
            <form action={setTarget} className="flex items-center gap-1.5">
              <input name="kcal" type="number" inputMode="numeric" min={1200} max={4000} step={10}
                defaultValue={Math.round(p.targetKcal)} aria-label="Daily intake target in kcal"
                className="tnum w-24 rounded-md border border-rule bg-surface px-2 py-1.5 text-right font-mono text-[13px]" />
              <button className="rounded-md border border-rule px-3 py-1.5 text-[12.5px] text-ink-2 hover:border-accent">Set</button>
            </form>
            <form action={recompute}>
              <button className="rounded-md px-2 py-1.5 font-mono text-[11px] text-ink-3 hover:text-accent-ink"
                title="Logged last week's food late? Take this week's reading again.">
                re-read this week
              </button>
            </form>
          </div>
          <p className="text-[11.5px] leading-relaxed text-ink-3">
            Each Monday the first visit takes a new reading. When it&rsquo;s tight (± {t.rules.okBandKcal} kcal or better), the
            target moves toward measured TDEE − {kc(p.targetDeficit)}, by at most 150 kcal a week and never below 1,500.
          </p>
        </div>

        {t.estimates.length > 1 && (
          <details className="text-[12.5px]">
            <summary className="cursor-pointer font-mono text-[11px] text-ink-3">Past readings ({t.estimates.length})</summary>
            <ul className="mt-2 flex flex-col">
              {t.estimates.map(x => (
                <li key={x.weekStart} className="tnum flex items-center gap-3 border-b border-rule/60 py-1.5 font-mono text-[11.5px]">
                  <span className="w-20 text-ink-2">wk {shortDate(x.weekStart)}</span>
                  <span className="flex-1">
                    {x.status === "insufficient" ? <span className="text-ink-3">no reading</span>
                      : <>{kc(x.adaptiveTdee)} <span className="text-ink-3">± {kc(x.bandKcal)}</span></>}
                  </span>
                  <span className="text-ink-3">
                    {x.suggestedKcal != null ? `→ ${kc(x.suggestedKcal)}${x.applied ? " ✓" : ""}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* ── weekly review ────────────────────────────────────── */}
      <section className="flex flex-col gap-1.5">
        <h2 className="border-b border-rule pb-1 font-display text-lg font-semibold">Week by week</h2>
        <div className="overflow-x-auto">
          <table className="tnum w-full min-w-[560px] text-left font-mono text-[11.5px]">
            <thead className="text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
              <tr>
                <th className="py-1.5 pr-2 font-normal">Week of</th>
                <th className="py-1.5 pr-2 text-right font-normal">Logged</th>
                <th className="py-1.5 pr-2 text-right font-normal">Intake</th>
                <th className="py-1.5 pr-2 text-right font-normal">Protein</th>
                <th className="py-1.5 pr-2 text-right font-normal">Deficit</th>
                <th className="py-1.5 pr-2 text-right font-normal">Trained</th>
                <th className="py-1.5 pr-2 text-right font-normal">Avg kg</th>
                <th className="py-1.5 text-right font-normal">Waist · BF</th>
              </tr>
            </thead>
            <tbody>
              {t.weeks.map(w => (
                <tr key={w.weekStart} className="border-t border-rule/70">
                  <td className="py-2 pr-2 text-ink">
                    <Link href={`/?d=${w.weekStart}`} className="hover:text-accent-ink">{shortDate(w.weekStart)}–{shortDate(shiftDate(w.weekStart, 6))}</Link>
                  </td>
                  <td className="py-2 pr-2 text-right text-ink-2">{w.loggedDays}/7</td>
                  <td className="py-2 pr-2 text-right">{w.meanKcal != null ? kc(w.meanKcal) : "—"}</td>
                  <td className={`py-2 pr-2 text-right ${w.meanProtein != null && w.meanProtein >= p.targetProtein ? "text-ok" : ""}`}>
                    {w.meanProtein != null ? Math.round(w.meanProtein) : "—"}
                  </td>
                  <td className={`py-2 pr-2 text-right ${w.meanDeficit == null ? "" : w.meanDeficit >= 0 ? "text-ok" : "text-risk"}`}>
                    {w.meanDeficit != null ? `${w.meanDeficit >= 0 ? "−" : "+"}${kc(Math.abs(w.meanDeficit))}` : "—"}
                  </td>
                  <td className={`py-2 pr-2 text-right ${w.trainingDays >= 5 ? "text-ok" : "text-ink-2"}`}>{w.trainingDays}/5</td>
                  <td className="py-2 pr-2 text-right">
                    {w.avgKg != null ? w.avgKg.toFixed(1) : "—"}
                    {w.weighIns > 0 && <span className="text-ink-3"> ·{w.weighIns}</span>}
                  </td>
                  <td className="py-2 text-right text-ink-2">
                    {w.waistIn != null ? `${w.waistIn}″` : "—"}{w.bodyfatPct != null ? ` · ${w.bodyfatPct}%` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11.5px] text-ink-3">
          Means are over logged days only. Deficit uses the formula TDEE; the adaptive reading above is the measured one.
          {" "}<Link href="/body" className="text-accent-ink underline">Log a weigh-in</Link>
          {" · "}<Link href="/history" className="text-accent-ink underline">Day by day</Link>
        </p>
      </section>
    </div>
  );
}

const Tile = ({ k, v, unit, sub }: { k: string; v: string; unit: string; sub?: string }) => (
  <div className="bg-surface px-3.5 py-3">
    <dt className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-3">{k}</dt>
    <dd className="mt-1 font-display text-2xl font-semibold">
      {v}<span className="ml-0.5 font-sans text-[11px] font-normal text-ink-3">{v !== "—" && unit}</span>
    </dd>
    {sub && <dd className="font-mono text-[10px] text-ink-3">{sub}</dd>}
  </div>
);

function Projection({ label, p, empty }: {
  label: string; p: { date: string; weeks: number } | null; empty?: string;
}) {
  return (
    <div className="rounded-lg border border-rule bg-ground px-3.5 py-3">
      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">{label}</div>
      {p ? (
        <div className="mt-1">
          <span className="font-display text-xl font-semibold">{p.weeks === 0 ? "Reached" : prettyDate(p.date)}</span>
          {p.weeks > 0 && <span className="ml-2 font-mono text-[11px] text-ink-3">{p.date} · {p.weeks.toFixed(1)} weeks</span>}
        </div>
      ) : (
        <div className="mt-1 text-[12.5px] text-ink-2">{empty}</div>
      )}
    </div>
  );
}

function StatusChip({ status }: { status: "ok" | "wide" | "insufficient" }) {
  const m = {
    ok: ["tight enough to act on", "bg-ok-soft text-ok"],
    wide: ["still noisy — shown, not applied", "bg-warn-soft text-warn"],
    insufficient: ["not enough data yet", "bg-surface-2 text-ink-3"],
  }[status];
  return <span className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider ${m[1]}`}>{m[0]}</span>;
}
