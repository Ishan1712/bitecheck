import Link from "next/link";
import { NotToday } from "@/components/NotToday";
import { db } from "@/db";
import { bodyLog } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getProfile } from "@/lib/train";
import { bodyHistory, latestOf, weighInsOf } from "@/lib/adaptive";
import { movingAverage } from "@/lib/trend";
import { today, shiftDate, prettyDate } from "@/lib/date";
import { BodyForm, ClearBody } from "@/components/BodyForm";

export const dynamic = "force-dynamic";

export default async function BodyPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const date = d ?? today();
  const [p, [row], history] = await Promise.all([
    getProfile(),
    db.select().from(bodyLog).where(eq(bodyLog.date, date)),
    bodyHistory(),
  ]);
  const latest = latestOf(history);
  const ma = movingAverage(weighInsOf(history));
  const avg = ma.at(-1);
  const recent = [...history].reverse().slice(0, 30);
  const hasMeasure = row && (row.weightKg != null || row.waistIn != null || row.neckIn != null || row.hipIn != null);

  // How often are you weighing? The plan's load-bearing caveat, made visible.
  const last28 = history.filter(h => h.weightKg != null && h.date > shiftDate(today(), -28)).length;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Weigh-in</h1>
          <p className="font-mono text-[11px] text-ink-3">{prettyDate(date)} · {date}</p>
        </div>
        <nav className="flex gap-1">
          <Day to={shiftDate(date, -1)}>←</Day>
          {date !== today() && <Day to={today()}>Today</Day>}
          {date < today() && <Day to={shiftDate(date, 1)}>→</Day>}
        </nav>
      </header>

      <NotToday date={date} base="/body" />
      <BodyForm key={date} date={date} heightCm={p.heightCm} sex={p.sex}
        row={hasMeasure ? { weightKg: row.weightKg, waistIn: row.waistIn, neckIn: row.neckIn, hipIn: row.hipIn, notes: row.notes } : null} />

      <dl className="tnum grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
        <Tile k="7-day avg" v={avg ? `${avg.avg.toFixed(1)}` : "—"} unit="kg"
          sub={avg ? `${avg.n} reading${avg.n === 1 ? "" : "s"}` : "no weigh-ins yet"} />
        <Tile k="Body fat" v={latest.bodyfatPct != null ? latest.bodyfatPct.toFixed(1) : "—"} unit="%"
          sub={latest.bodyfatDate ? `goal ${p.targetBfPct}%` : "needs waist + neck"} />
        <Tile k="Waist" v={latest.waistIn != null ? latest.waistIn.toString() : "—"} unit="in"
          sub="moves ~0.35 cm/wk" />
      </dl>

      {last28 > 0 && last28 < 16 && (
        <p className="rounded-lg border border-rule border-l-[3px] border-l-warn bg-surface px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
          <strong className="text-ink">{last28} weigh-in{last28 === 1 ? "" : "s"} in the last 4 weeks.</strong>{" "}
          Weekly readings carry ~0.6 kg of noise against a 0.41 kg weekly signal, so adaptive TDEE
          needs 8–10 weeks to settle. Weighing daily gets it there in 3–4 — this page and Trends
          show the 7-day average, not the daily bounce.
        </p>
      )}

      <section className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between border-b border-rule pb-1">
          <h2 className="font-display text-lg font-semibold">Recent</h2>
          <Link href="/trends" className="font-mono text-[11px] text-accent-ink hover:underline">Trends →</Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-1 py-4 text-[13px] text-ink-2">No measurements yet. Your first weigh-in starts the trend.</p>
        ) : (
          <ul className="flex flex-col">
            {recent.map(r => {
              const m = ma.find(x => x.date === r.date);
              return (
                <li key={r.date} className="flex items-center gap-3 border-b border-rule/60 px-1 py-2">
                  <Link href={`/body?d=${r.date}`} className="min-w-0 flex-1 hover:text-accent-ink">
                    <span className="text-[13.5px]">{prettyDate(r.date)}</span>
                    <span className="ml-2 font-mono text-[10.5px] text-ink-3">{r.date}</span>
                    {r.notes && <span className="block truncate text-[11.5px] text-ink-3">{r.notes}</span>}
                  </Link>
                  <span className="tnum shrink-0 text-right font-mono text-[12px] text-ink-2">
                    {r.weightKg != null && <span className="text-ink">{r.weightKg} kg</span>}
                    {m && m.n > 1 && <span className="text-ink-3"> · avg {m.avg.toFixed(1)}</span>}
                    {r.waistIn != null && <span> · {r.waistIn}″</span>}
                    {r.bodyfatPct != null && <span> · {r.bodyfatPct}%</span>}
                  </span>
                  <ClearBody date={r.date} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

const Tile = ({ k, v, unit, sub }: { k: string; v: string; unit: string; sub: string }) => (
  <div className="bg-surface px-3.5 py-3">
    <dt className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-3">{k}</dt>
    <dd className="mt-1 font-display text-2xl font-semibold">
      {v}<span className="ml-0.5 font-sans text-[11px] font-normal text-ink-3">{v !== "—" && unit}</span>
    </dd>
    <dd className="font-mono text-[10px] text-ink-3">{sub}</dd>
  </div>
);

const Day = ({ to, children }: { to: string; children: React.ReactNode }) => (
  <Link href={`/body?d=${to}`}
    className="rounded-md border border-rule bg-surface px-2.5 py-1.5 font-mono text-[12px] text-ink-2 hover:border-accent hover:text-accent-ink">
    {children}
  </Link>
);
