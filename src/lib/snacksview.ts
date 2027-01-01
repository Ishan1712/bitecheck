import "server-only";
import { db } from "@/db";
import { portions } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { resolveFood, amountFor } from "@/lib/food";
import { listIngredients } from "@/lib/queries";
import { isOutsideIngredient } from "@/lib/picker";
import { macrosOf, add, round, ZERO, type Macros } from "@/lib/nutrition";
import { SNACK_SECTIONS, rankExplore, type ExploreSort, type ExploreGroup } from "@/lib/snacks";

/** One thing to log: total grams, plus the portion it was counted in. */
export type LogItem = { targetType: "ingredient" | "recipe"; targetId: string; grams: number; portionId: string | null; qty: number };
export type SnackCard = {
  key: string; title: string; amount: string; tip?: string;
  m: Macros; items: LogItem[]; missing: boolean;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** The curated sections, each snack resolved to what it's worth today. */
export async function snackSections() {
  return Promise.all(SNACK_SECTIONS.map(async s => ({
    ...s,
    cards: await Promise.all(s.snacks.map(async (x): Promise<SnackCard> => {
      const parts = await Promise.all(x.items.map(async it => {
        const f = await resolveFood({ targetType: it.targetType, targetId: it.targetId });
        if (!f) return null;
        const qty = it.qty ?? 1;
        const p = f.portions.find(q => q.isDefault) ?? null;
        const grams = round1((p?.grams ?? 100) * qty);
        const amount = p ? (qty > 1 ? `${qty} × ${p.label}` : p.label) : `${grams} g`;
        return { f, grams, amount, log: { targetType: it.targetType, targetId: it.targetId, grams, portionId: p?.id ?? null, qty } as LogItem };
      }));
      const ok = parts.filter(p => p !== null);
      const m = round(ok.reduce((acc, p) => add(acc, amountFor(p.f, p.grams)), ZERO));
      return {
        key: x.key,
        title: x.title ?? ok[0]?.f.label ?? x.key,
        amount: ok.map(p => p.amount).join(" + "),
        tip: x.tip,
        m,
        items: ok.map(p => p.log),
        missing: ok.length !== parts.length,
      };
    })),
  })));
}

export type ExploreRow = {
  id: string; name: string; group: string; per100: Macros;
  portion: { id: string; label: string; grams: number } | null;
  m: Macros;                      // for the default portion, or per 100 g
};

/** Every packaged, dairy, fruit and protein item, with its default portion. */
export async function exploreRows(sort: ExploreSort, group: ExploreGroup | "all"): Promise<ExploreRow[]> {
  const groups = group === "all" ? ["packaged", "dairy", "fruit", "protein"] : [group];
  const [ings, defaults] = await Promise.all([
    listIngredients(),
    db.select().from(portions).where(and(eq(portions.targetType, "ingredient"), eq(portions.isDefault, true))),
  ]);
  const byTarget = new Map(defaults.map(p => [p.targetId, p]));
  const rows = ings
    .filter(i => groups.includes(i.group) && !isOutsideIngredient(i.id) && i.kcal > 0)
    .map(i => {
      const per100 = macrosOf(i);
      const p = byTarget.get(i.id);
      const grams = p?.grams ?? 100;
      const m = Object.fromEntries(Object.entries(per100).map(([k, v]) => [k, round1(v * grams / 100)])) as Macros;
      return { id: i.id, name: i.name, group: i.group, per100, portion: p ? { id: p.id, label: p.label, grams: p.grams } : null, m };
    });
  return rankExplore(rows, sort);
}
