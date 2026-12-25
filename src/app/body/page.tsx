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
import { TAPE } from "@/lib/tape";
import { bodyNow } from "@/lib/bodynow";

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
  const hasMeasure = row && (row.weightKg != null || row.waistIn != null || row.neckIn != null || row.hipIn != null
    || TAPE.some(t => row[t.key] != null));
  // Latest of each tape measurement, and how it moved since the reading before.
  const tapeNow = TAPE.map(t => {
    const rs = history.filter(h => h[t.key] != null);
    const a = rs.at(-1), b = rs.at(-2);
    return { ...t, v: a?.[t.key] ?? null, date: a?.date ?? null, delta: a && b ? a[t.key]! - b[t.key]! : null };
  });

  // What the latest numbers say — worked out live, never stored.
  const nowKg = avg?.avg ?? latest.weightKg ?? p.weightKg;
  const now = nowKg != null ? bodyNow({ weightKg: nowKg, bodyfatPct: latest.bodyfatPct, heightCm: p.heightCm,
    waistIn: latest.waistIn, targetBfPct: p.targetBfPct }) : null;
  const kgPerWeek = p.targetDeficit * 7 / 7700;
  const shoulders = tapeNow.find(t => t.key === "shouldersIn")?.v ?? null;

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
        row={hasMeasure ? { weightKg: row.weightKg, waistIn: row.waistIn, neckIn: row.neckIn, hipIn: row.hipIn, notes: row.notes,
          ...Object.fromEntries(TAPE.map(t => [t.key, row[t.key]])) } : null} />

      <dl className="tnum grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
        <Tile k="7-day avg" v={avg ? `${avg.avg.toFixed(1)}` : "—"} unit="kg"
          sub={avg ? `${avg.n} reading${avg.n === 1 ? "" : "s"}` : "no weigh-ins yet"} />
        <Tile k="Body fat" v={latest.bodyfatPct != null ? latest.bodyfatPct.toFixed(1) : "—"} unit="%"
          sub={latest.bodyfatDate ? `goal ${p.targetBfPct}%` : "needs waist + neck"} />
        <Tile k="Waist" v={latest.waistIn != null ? latest.waistIn.toString() : "—"} unit="in"
          sub="moves ~0.35 cm/wk" />
      </dl>

      {now && now.leanKg != null && (
        <section className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between border-b border-rule pb-1">
            <h2 className="font-display text-lg font-semibold">Your body now</h2>
            <span className="font-mono text-[10.5px] text-ink-3">{nowKg!.toFixed(1)} kg · {latest.bodyfatPct}% fat · {p.heightCm} cm</span>
          </div>
          <dl className="tnum grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
            <Tile k="Lean mass" v={now.leanKg.toFixed(1)} unit="kg" sub="muscle, bone, water — keep it" />
            <Tile k="Fat mass" v={now.fatKg!.toFixed(1)} unit="kg" sub="what the diet takes off" />
            <Tile k="FFMI" v={now.ffmiNorm!.toFixed(1)} unit="" sub={`raw ${now.ffmi!.toFixed(1)} · 20–22 = trained`} />
            <Tile k="Waist ÷ height" v={now.whtr != null ? now.whtr.toFixed(2) : "—"} unit=""
              sub={`under 0.50 = waist < ${now.waistLineIn.toFixed(1)}″`} />
            <Tile k="BMI" v={now.bmi.toFixed(1)} unit="" sub="ignores muscle — FFMI is better" />
            <Tile k="Shoulder ÷ waist" v={shoulders != null && latest.waistIn ? (shoulders / latest.waistIn).toFixed(2) : "—"} unit=""
              sub={shoulders != null ? "1.6 is the classic V-taper" : "measure shoulders all round"} />
          </dl>
          {now.goals.length > 0 && (
            <table className="tnum w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-rule font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">
                  <th className="py-1 font-normal">Body fat</th><th className="py-1 font-normal">Weight</th>
                  <th className="py-1 font-normal">To lose</th><th className="py-1 font-normal">At {kgPerWeek.toFixed(2)} kg/wk</th>
                </tr>
              </thead>
              <tbody>
                {now.goals.map(g => (
                  <tr key={g.pct} className="border-b border-rule/50">
                    <td className="py-1.5">{g.pct}%{g.pct === p.targetBfPct && <span className="ml-1 text-[10.5px] text-accent-ink">your goal</span>}</td>
                    <td className="py-1.5">{g.kg.toFixed(1)} kg</td>
                    <td className="py-1.5">{g.toLose.toFixed(1)} kg</td>
                    <td className="py-1.5">{kgPerWeek > 0 ? `~${Math.ceil(g.toLose / kgPerWeek)} weeks` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="text-[11.5px] leading-relaxed text-ink-3">
            Body fat is the US Navy tape method (waist, neck, height) — about ±3–4%, so watch its trend, not one reading.
            Goal weights assume lean mass is kept: lifting plus {p.proteinPerKg} g protein per kg.
          </p>
        </section>
      )}

      {tapeNow.some(t => t.v != null) && (
        <section className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between border-b border-rule pb-1">
            <h2 className="font-display text-lg font-semibold">Tape</h2>
            <span className="font-mono text-[10.5px] text-ink-3">latest · change since the last reading</span>
          </div>
          <dl className="tnum grid grid-cols-4 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
            {tapeNow.map(t => (
              <div key={t.key} className="bg-surface px-3 py-2.5">
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-3">{t.label}</dt>
                <dd className="font-display text-xl font-semibold">
                  {t.v ?? "—"}{t.v != null && <span className="ml-0.5 font-sans text-[11px] font-normal text-ink-3">in</span>}
                </dd>
                <dd className="font-mono text-[10px] text-ink-3">
                  {t.delta != null ? `${t.delta > 0 ? "+" : ""}${t.delta.toFixed(1)} since last` : t.date ?? "not measured"}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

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
