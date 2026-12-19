import Link from "next/link";
import { listRecipes } from "@/lib/queries";
import { CONF, METHOD, kc, g } from "@/lib/format";
import { isChain } from "@/lib/picker";

export const dynamic = "force-dynamic";

export default async function RecipesPage() {
  const all = await listRecipes();
  // Outside food carries one synthetic ingredient, so it has a per-100 g
  // profile too — tell it apart by id, not by that.
  const outside = all.filter(r => r.id.startsWith("out-"));
  const chainRows = all.filter(r => isChain(r.id));
  const cooked  = all.filter(r => !r.id.startsWith("out-") && !isChain(r.id));
  const byChain = new Map<string, typeof chainRows>();
  for (const r of chainRows) {
    const c = r.name.split(" · ")[0];
    byChain.set(c, [...(byChain.get(c) ?? []), r]);
  }
  const chains = [...byChain.entries()];
  const est = cooked.filter(r => r.confidence === "estimated").length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Recipes</h1>
        <p className="mt-1.5 max-w-prose text-[15px] text-ink-2">
          Each dish is entered once and reused forever. The per-100&nbsp;g profile is{" "}
          <em>computed</em> from the ingredients and the cooked batch weight — never typed in.
        </p>
      </div>

      {est > 0 && (
        <div className="rounded-lg border border-rule border-l-[3px] border-l-warn bg-surface p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.11em] text-warn">Part C skipped</p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">
            <strong className="text-ink">{est} of {cooked.length} recipes</strong> run on published yield
            factors rather than a weighed batch — roughly ±10% each. Weighing any batch once
            upgrades that dish to <span className="font-medium text-ok">measured</span> permanently,
            and past log entries keep their original numbers.
          </p>
        </div>
      )}

      <Section title="Cooked & homemade" count={cooked.length} rows={cooked} />
      <Section title="Restaurant & outside" count={outside.length} rows={outside} />
      {chains.map(([chain, rows]) => (
        <details key={chain} className="group">
          <summary className="flex cursor-pointer list-none items-baseline gap-2 border-b-2 border-ink pb-1.5 font-display text-lg font-semibold">
            {chain} <span className="font-mono text-[11px] font-normal text-ink-3">{rows.length} items · their published figures</span>
            <span className="ml-auto text-ink-3 transition-transform group-open:rotate-90">›</span>
          </summary>
          <div className="mt-2"><Section title="" count={rows.length} rows={rows} bare /></div>
        </details>
      ))}
    </div>
  );
}

function Section({ title, count, rows, bare }: { title: string; count: number; rows: Awaited<ReturnType<typeof listRecipes>>; bare?: boolean }) {
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-2">
      {!bare && (
        <h2 className="flex items-baseline gap-2 border-b-2 border-ink pb-1.5 font-display text-lg font-semibold">
          {title} <span className="font-mono text-[11px] font-normal text-ink-3">{count}</span>
        </h2>
      )}
      <ul className="flex flex-col gap-1.5">
        {rows.map(r => {
          const c = CONF[r.confidence];
          return (
            <li key={r.id}>
              <Link href={`/recipes/${r.id}`}
                className="flex items-center gap-3 rounded-lg border border-rule bg-surface px-3.5 py-3 hover:border-rule-strong hover:bg-surface-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="font-medium">{r.name}</span>
                    {r.nameMr && <span className="text-[12px] text-ink-3">{r.nameMr}</span>}
                    <span className={`rounded px-1.5 py-px font-mono text-[9.5px] uppercase tracking-wider ${c.cls}`}>
                      {c.label}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-3">
                    {METHOD[r.cookingMethod]} · batch {g(r.cookedWeightG)}
                    {r.logAs === "unit" && r.servesPieces ? ` · ${r.servesPieces} pieces` : ""}
                  </p>
                </div>
                {r.per100 && (
                  <div className="tnum shrink-0 text-right font-mono text-[12px] leading-tight">
                    <div className="text-[15px] font-medium text-ink">{kc(r.per100.kcal)}</div>
                    <div className="text-ink-3">kcal/100g</div>
                    <div className="mt-0.5 text-accent-ink">{r.per100.protein.toFixed(1)} P</div>
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
