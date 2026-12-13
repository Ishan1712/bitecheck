import Link from "next/link";
import { notFound } from "next/navigation";
import { getRecipe } from "@/lib/queries";
import { CONF, METHOD, kc, g } from "@/lib/format";
import { saveRecipe, scaleBatch } from "../actions";
import { ScaleButtons } from "./ScaleButtons";

export const dynamic = "force-dynamic";

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getRecipe(id);
  if (!data) notFound();

  const { recipe: r, items, per100, rawG, portion } = data;
  const conf = CONF[r.confidence];
  const save = saveRecipe.bind(null, id);
  const scale = async (f: number) => { "use server"; await scaleBatch(id, f); };
  const piece = r.logAs === "unit" && r.servesPieces ? r.cookedWeightG / r.servesPieces : null;
  const totalKcal = per100 ? per100.kcal * r.cookedWeightG / 100 : 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/recipes" className="font-mono text-[11px] text-ink-3 hover:text-accent">← Recipes</Link>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight">{r.name}</h1>
          {r.nameMr && <span className="text-ink-3">{r.nameMr}</span>}
          <span className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider ${conf.cls}`}>{conf.label}</span>
        </div>
        <p className="mt-1 font-mono text-[11px] text-ink-3">
          {METHOD[r.cookingMethod]} · {JSON.parse(r.mealTypes).join(" · ")}
        </p>
        {r.notes && <p className="mt-2.5 max-w-prose text-[13.5px] leading-relaxed text-ink-2">{r.notes}</p>}
      </div>

      {per100 && (
        <dl className="tnum grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-4">
          {[["kcal / 100 g", kc(per100.kcal)], ["protein", `${per100.protein.toFixed(1)} g`],
            ["carbs", `${per100.carbs.toFixed(1)} g`], ["fat", `${per100.fat.toFixed(1)} g`]].map(([k,v]) => (
            <div key={k} className="bg-surface px-3.5 py-3">
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-3">{k}</dt>
              <dd className="mt-1 font-display text-2xl font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {per100 && (
        <p className="tnum -mt-2 font-mono text-[11.5px] text-ink-3">
          batch {g(rawG)} raw → {g(r.cookedWeightG)} cooked · {kc(totalKcal)} kcal total
          {piece && <> · <span className="text-accent-ink">1 piece ≈ {g(piece)} = {kc(per100.kcal*piece/100)} kcal</span></>}
          {portion && !piece && <> · {portion.label} = {g(portion.grams)}</>}
        </p>
      )}

      {items.length > 0 && (
        <form action={save} className="flex flex-col gap-4">
          <section className="flex flex-col gap-2">
            <h2 className="border-b-2 border-ink pb-1.5 font-display text-lg font-semibold">Ingredients</h2>
            <p className="text-[13px] text-ink-2">Raw weights, heaviest contributor first. Oil is just another row — that&rsquo;s the point.</p>
            <ul className="divide-y divide-rule overflow-hidden rounded-lg border border-rule bg-surface">
              {items.map(it => (
                <li key={it.id} className="flex items-center gap-3 px-3.5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-medium">{it.ingredient.name}</div>
                    <div className="font-mono text-[10.5px] text-ink-3">
                      {kc(it.ingredient.kcal)} kcal/100g
                      {!it.scalesWithBatch && <span className="ml-1.5 text-warn">· pinned</span>}
                      {it.note && <span className="ml-1.5 italic">· {it.note}</span>}
                    </div>
                  </div>
                  <div className="tnum w-16 shrink-0 text-right font-mono text-[12px] text-ink-3">
                    {kc(it.contribution.kcal)} kcal
                  </div>
                  <label className="shrink-0">
                    <span className="sr-only">{it.ingredient.name} grams</span>
                    <input type="number" name={`item-${it.id}-g`} defaultValue={it.rawG} min={0} step="0.1"
                      className="tnum w-20 rounded-md border border-rule bg-ground px-2 py-1.5 text-right font-mono text-[13px]" />
                  </label>
                  <span className="font-mono text-[11px] text-ink-3">g</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="border-b-2 border-ink pb-1.5 font-display text-lg font-semibold">Cooked batch weight</h2>
            <div className="rounded-lg border border-rule bg-surface p-3.5">
              <p className="max-w-prose text-[13px] leading-relaxed text-ink-2">
                The one number that can&rsquo;t be derived. Water leaves the pot, so weighing your
                serving fixes <em>how much</em> — never <em>how concentrated</em>. Tick the box when
                you&rsquo;ve actually weighed a batch and this dish becomes{" "}
                <span className="font-medium text-ok">measured</span>.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2">
                  <input type="number" name="cookedWeightG" defaultValue={r.cookedWeightG} min={1} step="0.1"
                    className="tnum w-28 rounded-md border border-rule bg-ground px-2.5 py-2 text-right font-mono text-[14px]" />
                  <span className="font-mono text-[12px] text-ink-3">g cooked</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                  <input type="checkbox" name="cookedWeighed" defaultChecked={r.cookedWeighed}
                    className="size-4 accent-[var(--accent)]" />
                  I weighed this batch
                </label>
                {r.yieldFactor && !r.cookedWeighed && (
                  <span className="font-mono text-[11px] text-warn">
                    currently derived · yield ×{r.yieldFactor}
                  </span>
                )}
              </div>
            </div>
          </section>

          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">Notes</span>
            <textarea name="notes" defaultValue={r.notes ?? ""} rows={2}
              className="rounded-md border border-rule bg-surface px-3 py-2 text-[13.5px]" />
          </label>

          <button type="submit"
            className="self-start rounded-lg bg-accent px-5 py-2.5 text-[14px] font-semibold text-white hover:opacity-90">
            Save recipe
          </button>
          <p className="-mt-2 max-w-prose text-[12px] text-ink-3">
            Saving changes this dish from now on. Entries already logged keep the numbers they were
            logged with — history is never rewritten.
          </p>
        </form>
      )}

      {items.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="border-b-2 border-ink pb-1.5 font-display text-lg font-semibold">Batch size</h2>
          <p className="max-w-prose text-[13px] leading-relaxed text-ink-2">
            Scales every ingredient and the cooked weight together, so the per-100&nbsp;g profile
            holds steady. Ingredients marked <span className="text-warn">pinned</span> stay put —
            that&rsquo;s for anything that goes in by the spoonful regardless of pot size.
          </p>
          <ScaleButtons action={scale} />
        </section>
      )}
    </div>
  );
}
