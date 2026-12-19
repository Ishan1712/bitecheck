import { listIngredients } from "@/lib/queries";
import { kc } from "@/lib/format";
import { isOutsideIngredient } from "@/lib/picker";

export const dynamic = "force-dynamic";

const GROUPS: Record<string,string> = {
  staple:"Staples & flours", dal:"Dals & pulses", vegetable:"Vegetables",
  protein:"Meat, egg & protein", fish:"Fish", dairy:"Dairy", fat:"Fats",
  fruit:"Fruit", packaged:"Packaged", spice:"Spice & aromatics",
};
const SRC: Record<string,string> = {
  ifct:"IFCT", usda:"USDA", label:"Label", derived:"Derived", estimate:"Estimate", other:"Lab study",
};

export default async function IngredientsPage() {
  // Restaurant and chain items carry a synthetic ingredient each; they are
  // dishes, listed under Recipes, not ingredients.
  const rows = (await listIngredients()).filter(r => !isOutsideIngredient(r.id));
  const byGroup = Object.keys(GROUPS).map(k => [k, rows.filter(r => r.group === k)] as const)
                        .filter(([,v]) => v.length);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Ingredients</h1>
        <p className="mt-1.5 max-w-prose text-[15px] text-ink-2">
          {rows.length} raw items, per 100&nbsp;g, from IFCT 2017 unless noted (USDA, or the pack label). Carbs are net of fibre, which is listed on its own. These are the
          strongest numbers in the system — all the real uncertainty lives one layer up, in the recipes.
        </p>
      </div>
      {byGroup.map(([k, list]) => (
        <section key={k} className="flex flex-col gap-2">
          <h2 className="flex items-baseline gap-2 border-b-2 border-ink pb-1.5 font-display text-lg font-semibold">
            {GROUPS[k]} <span className="font-mono text-[11px] font-normal text-ink-3">{list.length}</span>
          </h2>
          {/* Stacked rows, not a table: a phone is 402 px wide. */}
          <ul className="flex flex-col rounded-lg border border-rule bg-surface">
            {list.map(i => (
              <li key={i.id} className="flex flex-col gap-0.5 border-b border-rule px-3 py-2.5 last:border-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="font-medium">{i.name}</span>
                    {i.nameMr && <span className="ml-1.5 text-[11px] text-ink-3">{i.nameMr}</span>}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-ink-3">{SRC[i.source]}</span>
                </div>
                <p className="tnum font-mono text-[12.5px] text-ink-2">
                  <strong className="text-ink">{kc(i.kcal)}</strong> kcal · P {i.protein.toFixed(1)} · C {i.carbs.toFixed(1)} · F {i.fat.toFixed(1)}
                </p>
                {!i.id.startsWith("out-") && (
                  <p className="tnum text-[11.5px] leading-relaxed text-ink-3">
                    Fibre {i.fiber.toFixed(1)} g · Sugar {i.sugar.toFixed(1)} g · Sat fat {i.satFat.toFixed(1)} g ·
                    Sodium {Math.round(i.sodium)} mg · Potassium {Math.round(i.potassium)} mg ·
                    Calcium {Math.round(i.calcium)} mg · Iron {i.iron.toFixed(1)} mg
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
