import type { Balance } from "@/lib/train";
import { today } from "@/lib/date";

const fmt = (n: number) => Math.round(n).toLocaleString("en-IN");

/** Burned − eaten, said in words. The burn is a WHOLE-DAY figure (your
 *  resting burn covers all 24 hours) while eating happens through the day,
 *  so on today it answers the useful question: how much can I still eat? */
export function EnergyBalance({ b, week }: {
  b: Balance; week: { days: number; target: number };
}) {
  const isToday = b.date === today();
  const gap = b.deficit;                      // burned − eaten; positive = deficit
  // Same "left" as the rings at the top: target − eaten. If you eat exactly
  // that, digestion rises by 10% of it, and the day ends here:
  const left = b.targetKcal - b.intake;
  const endsAt = gap - left * 0.9;

  const parts = [
    { k: "Your body at rest", why: "heart, brain, breathing — all 24 hours", v: b.bmr, col: "var(--accent)" },
    { k: "Steps", why: b.countedSteps > 0 ? `${fmt(b.countedSteps)} steps${b.treadmillSteps > 0 ? " (session steps taken out)" : ""}` : "none entered yet", v: b.neat, col: "var(--ok)" },
    { k: "Exercise", why: b.exercise > 0 ? (isToday ? "your sessions today" : "your sessions that day") : "no session logged", v: b.exercise, col: "var(--warn)" },
    { k: "Digesting food", why: "10% of what you ate", v: b.tef, col: "var(--ink-3)" },
  ];

  let verdict: React.ReactNode;
  if (gap < 0) {
    verdict = <>You&rsquo;ve eaten <strong>{fmt(-gap)} kcal more</strong> than you burned{isToday ? " today" : ""} — a surplus.</>;
  } else if (isToday && left >= 10) {
    verdict = <>Eat the <strong>{fmt(left)} kcal</strong> left in your target and today ends at
      about a <strong>{fmt(Math.abs(endsAt))} kcal {endsAt >= 0 ? "deficit" : "surplus"}</strong> — your plan aims for {fmt(b.plannedDeficit)}.
      {b.exercise === 0 && b.neat === 0 ? " (Steps and exercise you add later raise it.)" : ""}</>;
  } else if (isToday && left < 0 && gap >= 0) {
    verdict = <>You&rsquo;re {fmt(-left)} kcal past your target, but still {fmt(gap)} under what you burned
      {gap >= b.plannedDeficit ? " — still on plan." : ` — ${fmt(b.plannedDeficit - gap)} short of the plan's ${fmt(b.plannedDeficit)} gap.`}</>;
  } else if (gap >= b.plannedDeficit) {
    verdict = <>That&rsquo;s at or past your plan&rsquo;s {fmt(b.plannedDeficit)} kcal gap{isToday ? " — you're done eating for the day." : "."}</>;
  } else {
    verdict = <>Your plan aims for {fmt(b.plannedDeficit)}; this is {fmt(b.plannedDeficit - gap)} kcal short of it
      {isToday ? " — more food today shrinks it further." : "."}</>;
  }

  return (
    <section className="flex flex-col gap-3.5 rounded-xl border border-rule bg-surface p-4">
      <h2 className="font-display text-lg font-semibold">Energy balance</h2>

      <dl className="tnum flex flex-col gap-1.5 text-[15px]">
        <div className="flex items-baseline justify-between">
          <dt>Burned <span className="text-[12px] text-ink-3">{isToday ? "today (whole day)" : "that day"}</span></dt>
          <dd className="font-semibold">{fmt(b.tdee)}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt>− Eaten <span className="text-[12px] text-ink-3">{isToday ? "so far" : ""}</span></dt>
          <dd className="font-semibold">{fmt(b.intake)}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-rule pt-1.5">
          <dt className="font-semibold">= {gap >= 0 ? "Deficit" : "Surplus"}</dt>
          <dd className={`font-display text-2xl font-bold ${gap >= 0 ? "text-ok" : "text-risk"}`}>
            {fmt(Math.abs(gap))}<span className="ml-1 font-sans text-[12px] font-normal text-ink-3">kcal</span>
          </dd>
        </div>
      </dl>

      <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-[13.5px] leading-relaxed text-ink-2">{verdict}</p>

      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] text-ink-2">
          <span>Where the {fmt(b.tdee)} burned comes from</span>
          <span className="text-ink-3 transition-transform group-open:rotate-90">›</span>
        </summary>
        <div className="mt-2.5 flex h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
          {parts.filter(p => p.v > 0).map(p => (
            <div key={p.k} style={{ width: `${p.v / Math.max(b.tdee, 1) * 100}%`, background: p.col }} />
          ))}
        </div>
        <ul className="mt-2 flex flex-col">
          {parts.map(p => (
            <li key={p.k} className="flex items-center gap-2.5 border-b border-rule/60 py-2 last:border-0">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: p.col }} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px]">{p.k}</span>
                <span className="block text-[11.5px] text-ink-3">{p.why}</span>
              </span>
              <span className="tnum shrink-0 text-[14px] font-medium">{fmt(p.v)}</span>
            </li>
          ))}
        </ul>
      </details>

      <p className={`flex items-center gap-2 text-[13px] ${week.days >= week.target ? "text-ok" : "text-ink-2"}`}>
        <span className="tnum font-semibold">{week.days} of {week.target}</span>
        training days this week{week.days >= week.target ? " — on track ✓" : ""}
      </p>
    </section>
  );
}
