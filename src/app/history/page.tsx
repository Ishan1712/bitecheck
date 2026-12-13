import Link from "next/link";
import { dailySummaries, rollup } from "@/lib/history";
import { prettyDate } from "@/lib/date";
import { getProfile } from "@/lib/train";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const [days, p] = await Promise.all([dailySummaries(60), getProfile()]);
  const r = rollup(days, p.targetProtein);

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">History</h1>
        <p className="mt-1 max-w-prose text-[14px] text-ink-2">
          Every day you&rsquo;ve logged, stored against its own date. This record is the
          input to adaptive TDEE — which is why a skipped day matters more than a wrong one.
        </p>
      </header>

      {r ? (
        <>
          <dl className="tnum grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule sm:grid-cols-4">
            {[
              ["Days logged", r.days],
              ["Mean intake", `${Math.round(r.meanKcal).toLocaleString()}`],
              ["Mean deficit", `${Math.round(r.meanDeficit).toLocaleString()}`],
              ["Protein hit", `${Math.round(r.proteinHitRate*100)}%`],
            ].map(([k,v]) => (
              <div key={k as string} className="bg-surface px-3.5 py-3">
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-3">{k}</dt>
                <dd className="mt-1 font-display text-2xl font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <p className="rounded-lg border border-rule border-l-[3px] border-l-accent bg-surface px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
            {r.days < 14
              ? <>Adaptive TDEE needs about three weeks before it says anything trustworthy — the first
                 14 days get discarded, because early weight loss includes glycogen and water rather
                 than fat. <strong className="text-ink">{14 - r.days} more days</strong> until it can start.</>
              : <>{Math.round(r.softShare*100)}% of logged calories came from estimated or guessed
                 entries, and you trained on {r.trainingDays} of the last {days.length} days.</>}
          </p>
        </>
      ) : (
        <p className="rounded-lg border border-rule bg-surface px-4 py-8 text-center text-[13.5px] text-ink-2">
          Nothing logged yet. Entries you add on the <Link href="/" className="text-accent-ink underline">Today</Link>{" "}
          screen are saved against that day and will appear here.
        </p>
      )}

      <ul className="flex flex-col gap-1.5">
        {days.map(d => (
          <li key={d.date}>
            <Link href={`/?d=${d.date}`}
              className="flex items-center gap-3 rounded-lg border border-rule bg-surface px-3.5 py-2.5 hover:border-accent">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[14px] font-medium">{prettyDate(d.date)}</span>
                  <span className="font-mono text-[10.5px] text-ink-3">{d.date}</span>
                  {d.sessions > 0 && (
                    <span className="rounded bg-warn-soft px-1.5 py-px font-mono text-[9px] uppercase tracking-wider text-warn">
                      trained
                    </span>
                  )}
                </div>
                <span className="tnum font-mono text-[10.5px] text-ink-3">
                  {d.entries} {d.entries === 1 ? "entry" : "entries"}
                  {d.protein > 0 && ` · ${Math.round(d.protein)} P`}
                  {d.steps > 0 && ` · ${d.steps.toLocaleString()} steps`}
                  {d.weightKg && ` · ${d.weightKg} kg`}
                </span>
              </div>
              <div className="tnum shrink-0 text-right">
                <div className="font-display text-lg font-semibold">{Math.round(d.kcal).toLocaleString()}</div>
                <div className={`font-mono text-[10.5px] ${d.deficit >= 0 ? "text-ok" : "text-risk"}`}>
                  {d.deficit >= 0 ? "−" : "+"}{Math.abs(Math.round(d.deficit)).toLocaleString()}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
