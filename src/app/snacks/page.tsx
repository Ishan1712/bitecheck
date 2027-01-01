import Link from "next/link";
import { today } from "@/lib/date";
import { snackSections, exploreRows, type SnackCard } from "@/lib/snacksview";
import { EXPLORE_SORTS, EXPLORE_GROUPS, sortParam, groupParam, proteinPer100kcal, type ExploreSort, type ExploreGroup } from "@/lib/snacks";
import { LogSnack } from "@/components/LogSnack";

export const dynamic = "force-dynamic";

const GROUP_LABEL: Record<ExploreGroup | "all", string> = {
  all: "All", packaged: "Packaged", dairy: "Dairy", fruit: "Fruit", protein: "Meat, egg & protein",
};

export default async function SnacksPage({ searchParams }: { searchParams: Promise<{ sort?: string; group?: string }> }) {
  const sp = await searchParams;
  const sort = sortParam(sp.sort), group = groupParam(sp.group);
  const t = today();
  const [sections, rows] = await Promise.all([snackSections(), exploreRows(sort, group)]);
  const href = (s: ExploreSort, g: ExploreGroup | "all") =>
    `/snacks?${new URLSearchParams({ ...(s !== "protein" && { sort: s }), ...(g !== "all" && { group: g }) })}#explore`;

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Snacks</h1>
        <p className="text-[13px] text-ink-3">
          Protein at 5 PM, carbs before the gym. Numbers are from the same foods you log, and &ldquo;Log&rdquo; adds the snack to today.
        </p>
      </header>

      <nav className="flex flex-wrap gap-1.5 text-[12.5px]">
        {sections.map(s => (
          <a key={s.key} href={`#${s.key}`} className="rounded-full border border-rule px-3 py-1 text-ink-2 hover:border-accent hover:text-accent-ink">{s.title}</a>
        ))}
        <a href="#explore" className="rounded-full border border-rule px-3 py-1 text-ink-2 hover:border-accent hover:text-accent-ink">Explore all</a>
      </nav>

      {sections.map(s => (
        <section key={s.key} id={s.key} className="flex scroll-mt-4 flex-col gap-2">
          <div className="border-b border-rule pb-1">
            <h2 className="font-display text-xl font-semibold">{s.title}</h2>
            <p className="text-[12.5px] text-ink-3">{s.when}. {s.goal}</p>
          </div>
          <ul className="flex flex-col gap-1.5">
            {s.cards.map(c => <Card key={c.key} c={c} date={t} warn={s.key === "easy"} />)}
          </ul>
        </section>
      ))}

      <section id="explore" className="flex scroll-mt-4 flex-col gap-2">
        <div className="border-b border-rule pb-1">
          <h2 className="font-display text-xl font-semibold">Explore all</h2>
          <p className="text-[12.5px] text-ink-3">
            Every packaged, dairy, fruit and protein food in the app, per its usual portion (or per 100 g). &ldquo;P/100 kcal&rdquo; is grams of protein in 100 kcal: 10+ is excellent.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[12px]">
          {EXPLORE_SORTS.map(x => (
            <Link key={x.key} href={href(x.key, group)} aria-current={x.key === sort ? "true" : undefined}
              className={`rounded-md px-2.5 py-1 ${x.key === sort ? "bg-accent-soft font-semibold text-accent-ink" : "border border-rule text-ink-2"}`}>{x.label}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 text-[12px]">
          {(["all", ...EXPLORE_GROUPS] as const).map(g => (
            <Link key={g} href={href(sort, g)} aria-current={g === group ? "true" : undefined}
              className={`rounded-md px-2.5 py-1 ${g === group ? "bg-accent-soft font-semibold text-accent-ink" : "border border-rule text-ink-2"}`}>{GROUP_LABEL[g]}</Link>
          ))}
        </div>
        {sort === "carbs" && <p className="text-[12px] text-ink-3">Only foods with under 20 % of their calories from fat.</p>}
        <p className="font-mono text-[11px] text-ink-3">{rows.length} foods</p>
        <ul className="flex flex-col rounded-lg border border-rule bg-surface">
          {rows.map(r => (
            <li key={r.id} className="flex items-start gap-3 border-b border-rule px-3 py-2.5 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium">{r.name}</p>
                <p className="tnum font-mono text-[12px] text-ink-2">
                  <span className="text-ink-3">{r.portion ? r.portion.label : "100 g"} · </span>
                  <strong className="text-ink">{Math.round(r.m.kcal)}</strong> kcal · P {r.m.protein.toFixed(1)} · C {r.m.carbs.toFixed(1)} · F {r.m.fat.toFixed(1)}
                </p>
                <p className="tnum font-mono text-[10.5px] text-ink-3">P/100 kcal {proteinPer100kcal(r.per100).toFixed(1)}</p>
              </div>
              <LogSnack date={t} label={r.name}
                items={[{ targetType: "ingredient", targetId: r.id, grams: r.portion?.grams ?? 100, portionId: r.portion?.id ?? null, qty: 1 }]} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Card({ c, date, warn }: { c: SnackCard; date: string; warn: boolean }) {
  const fatPct = c.m.kcal ? Math.round(c.m.fat * 9 / c.m.kcal * 100) : 0;
  return (
    <li className={`flex items-start gap-3 rounded-xl border bg-surface px-3 py-2.5 ${warn ? "border-risk/40" : "border-rule"}`}>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{c.title}</p>
        <p className="font-mono text-[11px] text-ink-3">{c.amount}</p>
        <p className="tnum font-mono text-[12.5px] text-ink-2">
          <strong className="text-ink">{Math.round(c.m.kcal)}</strong> kcal · P <strong className="text-ink">{c.m.protein.toFixed(1)}</strong> · C {c.m.carbs.toFixed(1)} · F {c.m.fat.toFixed(1)}
          <span className="text-ink-3"> ({fatPct}% fat)</span>
        </p>
        {c.tip && <p className="text-[12px] leading-snug text-ink-2">{c.tip}</p>}
        {c.missing && <p className="text-[11px] text-risk">part of this isn&apos;t in the food list</p>}
      </div>
      <LogSnack date={date} items={c.items} label={c.title} />
    </li>
  );
}
