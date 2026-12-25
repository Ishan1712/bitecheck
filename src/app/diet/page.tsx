import Link from "next/link";
import { getProfile } from "@/lib/train";
import { planWeek, dietDay } from "@/lib/planview";
import { today, weekdayOf, WEEKDAYS } from "@/lib/date";
import { DayTabs, dayParam } from "@/components/plan/DayTabs";
import { LogPlanMeal } from "@/components/plan/LogPlanMeal";
import type { Meal } from "@/lib/food";

export const dynamic = "force-dynamic";

const LABEL: Record<Meal, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "5 pm / after workout", dinner: "Dinner" };
const ORDER: Meal[] = ["breakfast", "lunch", "snack", "dinner"];

export default async function DietPlanPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const t = today(), todayDay = weekdayOf(t);
  const day = dayParam((await searchParams).day, todayDay);
  const [p, week, plan] = await Promise.all([getProfile(), planWeek(), dietDay(day, t)]);
  const titles = Object.fromEntries(week.map(w => [w.day, w.title]));
  const meals = [...plan.meals].sort((a, b) => ORDER.indexOf(a.meal) - ORDER.indexOf(b.meal));
  const tot = plan.total;
  const fatPct = tot.kcal ? tot.fat * 9 / tot.kcal * 100 : 0;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Diet plan</h1>
        <p className="text-[13px] text-ink-3">
          Your week of meals. Numbers come from the same recipes you log, so a day eaten as planned logs to the total shown.
        </p>
      </header>

      <DayTabs base="/diet" day={day} todayDay={todayDay} titles={titles} />

      {meals.length === 0 ? (
        <p className="rounded-lg border border-rule bg-surface px-3.5 py-3 text-[13px] text-ink-2">
          No meals planned for {WEEKDAYS[day - 1]} yet.
        </p>
      ) : (
        <>
          <dl className="tnum grid grid-cols-4 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
            <Tile k="kcal" v={Math.round(tot.kcal).toLocaleString("en-IN")} sub={`target ${Math.round(p.targetKcal).toLocaleString("en-IN")}`} />
            <Tile k="Protein" v={`${Math.round(tot.protein)} g`} sub={`target ${Math.round(p.targetProtein)} g`} />
            <Tile k="Fat" v={`${Math.round(tot.fat)} g`} sub={`${Math.round(fatPct)}% of kcal`} />
            <Tile k="Fibre" v={`${Math.round(tot.fiber)} g`} sub={`carbs ${Math.round(tot.carbs)} g`} />
          </dl>

          {meals.map(m => (
            <section key={m.meal} className="flex flex-col gap-1">
              <div className="flex items-center gap-2 border-b border-rule pb-1">
                <h2 className="font-display text-lg font-semibold">{LABEL[m.meal]}</h2>
                <span className="tnum font-mono text-[11.5px] text-ink-3">
                  {Math.round(m.total.kcal)} kcal · {Math.round(m.total.protein)} g P
                </span>
                <span className="ml-auto">
                  <LogPlanMeal date={t} day={day} meal={m.meal} logged={day === todayDay && m.logged} label={LABEL[m.meal]} />
                </span>
              </div>
              <ul className="flex flex-col">
                {m.items.map(i => (
                  <li key={i.id} className="flex items-baseline gap-3 border-b border-rule/50 px-1 py-1.5">
                    <span className="min-w-0 flex-1 text-[13.5px]">
                      {i.label}
                      <span className="ml-1.5 font-mono text-[11px] text-ink-3">{i.amount ? `${i.amount} · ` : ""}{Math.round(i.grams)} g</span>
                      {i.missing && <span className="ml-1.5 text-[11px] text-risk">not in the food list</span>}
                    </span>
                    <span className="tnum shrink-0 font-mono text-[12px] text-ink-2">
                      {Math.round(i.m.kcal)} kcal · {Math.round(i.m.protein)} g
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <p className="text-[12px] leading-relaxed text-ink-3">
            &ldquo;Log to today&rdquo; adds the meal to today on the Today page, at these amounts — edit any item there if you ate more or less.
            Weigh the protein (chicken, fish, sukka) and rice for the first two weeks.
          </p>
        </>
      )}

      <div className="flex gap-2">
        <Link href={`/workout?day=${day}`} className="flex-1 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] hover:border-accent">Workout plan →</Link>
        <Link href="/" className="flex-1 rounded-lg border border-rule bg-surface px-3.5 py-2.5 text-[13px] hover:border-accent">Today →</Link>
      </div>
    </div>
  );
}

const Tile = ({ k, v, sub }: { k: string; v: string; sub: string }) => (
  <div className="bg-surface px-3 py-2.5">
    <dt className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-3">{k}</dt>
    <dd className="font-display text-xl font-semibold">{v}</dd>
    <dd className="font-mono text-[10px] text-ink-3">{sub}</dd>
  </div>
);
