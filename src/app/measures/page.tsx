import { db } from "@/db";
import { portions, ingredients, recipes } from "@/db/schema";
import { myContainers } from "@/lib/food";
import { CONTAINERS } from "@/lib/measures";
import { MeasureArt, tintFor } from "@/components/MeasureArt";
import { MyCupsList } from "@/components/MyCupsList";

export const dynamic = "force-dynamic";

/** What each standard piece weight is based on. */
const BASIS: Record<string, string> = {
  "p-egg": "USDA large egg without shell, 50 g",
  "p-egg-medium": "USDA medium egg without shell, 44 g",
  "p-banana": "USDA medium banana, 7–8 in, edible 118 g",
  "p-banana-small": "USDA small banana, 6–7 in, edible 101 g",
  "p-banana-large": "USDA large banana, 8–9 in, edible 136 g",
  "p-apple": "USDA medium apple, 182 g",
  "p-pomegranate": "USDA 1 cup arils = 174 g; a small bowl ≈ 150 g",
  "p-pomegranate-cup": "USDA 1 cup arils, 174 g",
  "p-dragon": "Whole fruit ≈ 395–450 g, flesh 65–72% → ≈ 285 g",
  "p-dragon-half": "Half of the above",
  "p-milk-cup": "200 ml × 1.03 g/ml",
  "p-whey": "Pack label: 33 g scoop",
  "p-pintola": "USDA peanut butter, 16 g per tbsp",
  "p-maxprotein": "USDA peanut butter, 16 g per tbsp",
  "p-mp-cookie": "Pack label: 55 g cookie",
  "p-oats": "Pack label: 40 g serving",
};

const SPOONABLE = [
  { id: "groundnut-oil", label: "Oil", density: 0.916 },
  { id: "ghee", label: "Ghee", density: 0.917 },
  { id: "sugar", label: "Sugar", density: 0.845 },
  { id: "pintola-pb", label: "Peanut butter", density: 1.08 },
  { id: "toned-milk", label: "Milk", density: 1.03 },
];

export default async function MeasuresPage() {
  const [mine, ps, ings, recs] = await Promise.all([
    myContainers(), db.select().from(portions), db.select({ id: ingredients.id, name: ingredients.name }).from(ingredients),
    db.select({ id: recipes.id, name: recipes.name }).from(recipes),
  ]);
  const name = new Map([...ings, ...recs].map(x => [x.id, x.name]));
  const drink = CONTAINERS.filter(c => !c.shape.startsWith("spoon"));
  const pieces = ps.filter(p => p.isDefault || BASIS[p.id])
    .sort((a, b) => (name.get(a.targetId) ?? "").localeCompare(name.get(b.targetId) ?? ""));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Measures</h1>
        <p className="mt-1 max-w-prose text-[14px] text-ink-2">
          What each cup, glass and spoon in bitecheck means, and what every standard piece weighs.
          Calories are always worked out from grams: <strong className="text-ink">grams = ml × density</strong>.
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-semibold">Cups, glasses & bowls</h2>
        <p className="text-[12.5px] text-ink-3">Drawn to scale with each other. Typical sizes — real ones vary (chai cups 60–150 ml, steel glasses 150–400 ml, mugs 250–350 ml).</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {drink.map(c => (
            <figure key={c.id} className="flex flex-col items-center rounded-xl border border-rule bg-surface p-2 text-center">
              <MeasureArt shape={c.shape} ml={c.ml} tint="#9fd3e6" size={86} />
              <figcaption className="text-[13px] font-medium">{c.label}</figcaption>
              <span className="text-[11px] text-ink-3">{c.hint}</span>
              <span className="tnum mt-1 text-[11px] text-ink-2">milk {Math.round(c.ml * 1.03)} g</span>
            </figure>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-semibold">Spoons</h2>
        <p className="text-[12.5px] text-ink-3">
          Measuring spoons: teaspoon 5 ml, tablespoon 15 ml (= 3 teaspoons). Kitchen-drawer spoons are not standard —
          one study of 71 household teaspoons found 2.5–7.3 ml. Use measuring spoons, or weigh.
        </p>
        <div className="overflow-hidden rounded-xl border border-rule bg-surface">
          <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 border-b border-rule px-3 py-2">
            <span />
            <span className="flex flex-col items-center text-[12px] font-medium"><MeasureArt shape="spoon-tsp" ml={5} size={64} />Teaspoon</span>
            <span className="flex flex-col items-center text-[12px] font-medium"><MeasureArt shape="spoon-tbsp" ml={15} size={64} />Tablespoon</span>
          </div>
          {SPOONABLE.map(f => (
            <div key={f.id} className="tnum grid grid-cols-[1fr_auto_auto] items-center gap-x-4 border-b border-rule/60 px-3 py-2 last:border-0">
              <span className="flex items-center gap-2 text-[13.5px]">
                <span className="size-3 rounded-full border border-rule" style={{ background: tintFor(f.id) }} />{f.label}
              </span>
              <span className="w-[64px] text-center font-mono text-[13px]">{(5 * f.density).toFixed(1)} g</span>
              <span className="w-[64px] text-center font-mono text-[13px]">{(15 * f.density).toFixed(1)} g</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-semibold">My cups & glasses</h2>
        <MyCupsList cups={mine} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-semibold">Standard pieces</h2>
        <p className="text-[12.5px] text-ink-3">Used when you tap +/− instead of weighing. Every one can be corrected at log time.</p>
        <ul className="flex flex-col">
          {pieces.map(p => (
            <li key={p.id} className="tnum flex items-baseline gap-3 border-b border-rule/60 py-2">
              <span className="min-w-0 flex-1">
                <span className="text-[13.5px]">{name.get(p.targetId) ?? p.targetId}</span>
                <span className="ml-1.5 text-[12px] text-ink-3">{p.label}</span>
                <span className="block text-[11.5px] text-ink-3">{BASIS[p.id] ?? (p.targetId.startsWith("out-")
                  ? "Restaurant estimate — ±30%, weigh it if you can"
                  : "From your recipe: cooked batch ÷ pieces")}</span>
              </span>
              <span className="shrink-0 font-mono text-[13px]">{Math.round(p.grams)} g</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
