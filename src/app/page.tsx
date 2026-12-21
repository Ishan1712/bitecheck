import Link from "next/link";
import { NotToday } from "@/components/NotToday";
import { db } from "@/db";
import { bodyLog } from "@/db/schema";
import { eq } from "drizzle-orm";
import { entriesFor, sumEntries, quickAdd, searchFoods, resolveFood, MEALS, type Meal, type FoodLogRow } from "@/lib/food";
import { today, shiftDate, prettyDate } from "@/lib/date";
import { MacroRings } from "@/components/MacroRings";
import { NutrientPanel } from "@/components/NutrientPanel";
import { EnergyBalance } from "@/components/EnergyBalance";
import { Logger, type PickerFood, type LoggedEntry } from "@/components/Logger";
import { WaterCounter } from "@/components/WaterCounter";
import { QueueFlusher } from "@/components/QueueFlusher";
import { balanceFor, trainingDaysThisWeek, getProfile } from "@/lib/train";
import { ensureWeeklyEstimate } from "@/lib/adaptive";

export const dynamic = "force-dynamic";

const LABEL: Record<Meal,string> = {
  breakfast:"Breakfast", lunch:"Lunch", dinner:"Dinner", snack:"Snacks",
};
const TIME: Record<Meal,string> = {
  breakfast:"10am", lunch:"3pm", dinner:"10pm", snack:"between",
};

export default async function TodayPage({
  searchParams,
}: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const date = d ?? today();

  // Phase 5: the first visit of a new week computes that week's adaptive
  // TDEE and, when it's trustworthy, moves the target before it's shown.
  const adjusted = await ensureWeeklyEstimate();

  const [target, rows, body, balance, week, foods] = await Promise.all([
    getProfile(),
    entriesFor(date),
    db.select({ waterMl: bodyLog.waterMl }).from(bodyLog).where(eq(bodyLog.date, date)),
    balanceFor(date),
    trainingDaysThisWeek(date),
    searchFoods("", undefined, 1000),
  ]);
  const totals = sumEntries(rows);
  const water = body[0]?.waterMl ?? 0;

  const soft = rows.filter(r => r.confidence !== "measured")
                   .reduce((s, r) => s + r.kcal, 0);

  const sections = await Promise.all(MEALS.map(async meal => ({
    meal,
    entries: rows.filter(r => r.meal === meal),
    quick: await quickFor(meal),
    all: pickerAll(foods, meal),
  })));

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">{prettyDate(date)}</h1>
          <p className="font-mono text-[11px] text-ink-3">{date}</p>
        </div>
        <nav className="flex gap-1">
          <DayLink to={shiftDate(date,-1)} label="Previous day">←</DayLink>
          {date !== today() && <DayLink to={today()} label="Back to today">Today</DayLink>}
          {date < today() && <DayLink to={shiftDate(date,1)} label="Next day">→</DayLink>}
        </nav>
      </header>

      {!target.setUpAt && (
        <Link href="/profile"
          className="flex items-center gap-3 rounded-xl border border-accent/60 bg-accent-soft px-4 py-3 hover:border-accent">
          <span className="min-w-0 flex-1">
            <strong className="block text-[14px] text-accent-ink">First, check your details</strong>
            <span className="block text-[12.5px] leading-relaxed text-ink-2">
              Every number here uses your weight, height, age and sex. Until you save yours, it uses starting values.
            </span>
          </span>
          <span className="shrink-0 text-[18px] text-accent-ink">→</span>
        </Link>
      )}
      <NotToday date={date} base="/" />
      <MacroRings totals={totals} target={target} />

      {adjusted && (
        <Link href="/trends" className="rounded-lg border border-rule border-l-[3px] border-l-accent bg-surface px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-2 hover:border-accent">
          <strong className="text-ink">Target moved to {Math.round(adjusted.to).toLocaleString()} kcal</strong>{" "}
          (was {Math.round(adjusted.from).toLocaleString()}) — this week&rsquo;s adaptive TDEE reading. See why →
        </Link>
      )}

      {rows.length > 0 && soft / Math.max(totals.kcal,1) > 0.4 && (
        <p className="rounded-lg border border-rule border-l-[3px] border-l-warn bg-surface px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
          <strong className="text-ink">{Math.round(soft/totals.kcal*100)}% of today</strong> came from
          estimated or guessed entries. That&rsquo;s expected while batch weights are unmeasured —
          adaptive TDEE corrects it from week three.
        </p>
      )}

      {sections.map(({ meal, entries, quick, all }) => {
        const kcal = entries.reduce((s,r) => s+r.kcal, 0);
        return (
          <section key={meal} className="flex flex-col gap-1.5">
            <h2 className="flex items-baseline gap-2 border-b border-rule pb-1">
              <span className="font-display text-lg font-semibold">{LABEL[meal]}</span>
              <span className="font-mono text-[10px] text-ink-3">{TIME[meal]}</span>
              {kcal > 0 && <span className="tnum ml-auto font-mono text-[12px] text-ink-2">{Math.round(kcal)} kcal</span>}
            </h2>
            <Logger date={date} meal={meal} quick={quick} all={all} entries={entries.map(toEntry)} />
          </section>
        );
      })}

      <NutrientPanel totals={totals} targetKcal={target.targetKcal} sex={target.sex}
        restaurantItems={rows.filter(r => r.targetId.startsWith("out-")).length} />
      <EnergyBalance b={balance} week={week} />
      <WaterCounter date={date} ml={water} />

      <div className="flex gap-2 pt-1">
        <Link href={`/train?d=${date}`} className="flex-1 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] hover:border-accent">
          Training →
        </Link>
        <Link href={`/body?d=${date}`} className="flex-1 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] hover:border-accent">
          Weigh-in →
        </Link>
        <Link href="/trends" className="flex-1 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] hover:border-accent">
          Trends →
        </Link>
      </div>

      <QueueFlusher />
    </div>
  );
}

const DayLink = ({ to, label, children }: { to:string; label:string; children:React.ReactNode }) => (
  <Link href={`/?d=${to}`} aria-label={label}
    className="rounded-md border border-rule bg-surface px-2.5 py-1.5 font-mono text-[12px] text-ink-2 hover:border-accent hover:text-accent-ink">
    {children}
  </Link>
);

const toEntry = (r: FoodLogRow): LoggedEntry => ({
  id:r.id, label:r.label, grams:r.grams, qty:r.qty, kcal:r.kcal, protein:r.protein,
  confidence:r.confidence, targetType:r.targetType, targetId:r.targetId,
  parts: r.parts ? JSON.parse(r.parts) : null,
});

async function quickFor(meal: Meal): Promise<PickerFood[]> {
  return Promise.all((await quickAdd(meal, 12)).map(async r => {
    const f = await resolveFood({ targetType: r.targetType, targetId: r.targetId });
    return {
      targetType: r.targetType, targetId: r.targetId, label: r.label,
      nameMr: f?.nameMr ?? null, confidence: f?.confidence ?? "estimated",
      hint: `${Math.round(r.grams)} g last time`,
    };
  }));
}

/** The full list is fetched once per page and ordered per meal here — four
 *  round trips to the database for the same rows would be wasted latency. */
function pickerAll(foods: Awaited<ReturnType<typeof searchFoods>>, meal: Meal): PickerFood[] {
  return foods.map(f => ({
    targetType: f.targetType, targetId: f.targetId, label: f.label,
    nameMr: f.nameMr, confidence: f.confidence, forThisMeal: f.meals.includes(meal),
  }));
}
