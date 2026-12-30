/* Seed the food side of the database: ingredients, recipes, portions, profile.
 *
 *   npm run db:seed              # empty database only
 *   npm run db:seed -- --add-new # add items new to src/seed/*, touch nothing else
 *   npm run db:seed -- --force   # replace recipes on a database that has them
 *
 * Food log, training, body log and the exercise library are never touched.
 * --force exists because re-seeding throws away every recipe correction made
 * in the editor (weighed batches, oil amounts) — logged entries keep their
 * snapshot either way, but the corrections themselves would be gone. */
import { openDb } from "./db";
import { ingredients, recipes, recipeItems, portions, profile, exercises } from "../src/db/schema";
import { count, and, eq, sql, type Column } from "drizzle-orm";

/** The value an upsert tried to insert, for ON CONFLICT DO UPDATE. */
const excluded = (c: Column) => sql.raw(`excluded."${c.name}"`);
function chunks<T>(rows: T[], n = 400): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += n) out.push(rows.slice(i, i + n));
  return out;
}
import { INGREDIENTS } from "../src/seed/ingredients";
import { RECIPES as HOME_RECIPES } from "../src/seed/recipes";
import { STREET } from "../src/seed/street";
import { FISH_RECIPES } from "../src/seed/fish";
import { CHICKEN_FRY_RECIPES } from "../src/seed/chicken";
const RECIPES = [...HOME_RECIPES, ...STREET, ...FISH_RECIPES, ...CHICKEN_FRY_RECIPES];
import { PORTIONS, OUTSIDE } from "../src/seed/portions";
import { BAND_EXERCISES } from "../src/seed/band-exercises";
import { loadChains } from "../src/seed/chains";
import { recipePer100, round, macrosOf, NUTRIENTS, type Macros } from "../src/lib/nutrition";

/** [id, old seed name, new name] */
/** [id, old name, new name, other changes] — applied only while a recipe still
 *  has its old name, so a name you've changed in the editor is never touched. */
const RENAMES: [string, string, string, Partial<typeof recipes.$inferInsert>?][] = [
  ["chole", "Chole", "Chole, homemade"],
  ["chicken-sukka", "Chicken sukka", "Chicken sukka, boneless"],
  // Fish fry / curry now come in every fish (src/seed/fish.ts); the originals are pomfret.
  ["fish-fry", "Fish fry", "Fish fry, Pomfret (tawa)", { notes: "Pomfret, rava-coated, shallow-fried on a tawa. Switch fish or method on the amount sheet." }],
  ["fish-curry", "Fish curry, Malvani", "Fish curry, Malvani (Pomfret)", { notes: "Pomfret in a Malvani coconut gravy. Switch fish on the amount sheet." }],
  // Chicken fry now comes per cut and method (src/seed/chicken.ts); the original is boneless, air-fried.
  ["fried-chicken", "Fried chicken, air-fried", "Chicken fry, Boneless (air-fried)", { notes: "Boneless chicken, besan-coated, air-fried. Switch cut or method on the amount sheet." }],
  // Boiled eggs now switch between whole eggs and egg whites.
  ["eggs-boiled", "Boiled eggs", "Boiled eggs, whole", { notes: "Whole eggs, boiled. Switch to egg whites on the amount sheet." }],
  // Bone-in pieces are counted, not weighed.
  ["mutton-sukka", "Mutton sukka", "Mutton sukka, with bone", {
    logAs: "unit",
    notes: "Curry-cut goat on the bone. Weigh or count it WITH the bones: they're in the weight but carry no calories. 700 g raw ≈ 16 pieces, ≈ 45 g each cooked with their masala.",
  }],
];

async function main() {
  const { db, close, where } = await openDb();
  const force = process.argv.includes("--force");
  const addNew = process.argv.includes("--add-new");
  console.log(`Seeding ${where}\n`);

  const [{ n: existing }] = await db.select({ n: count() }).from(recipes);
  if (existing > 0 && !force && !addNew) {
    console.error(`This database already has ${existing} recipes. Re-seeding would replace every
recipe correction made in the editor. Logged food keeps its numbers either way.
To add only NEW items from src/seed/* (safe):  npm run db:seed -- --add-new
To replace everything:                          npm run db:seed -- --force`);
    await close(); process.exit(1);
  }

  const now = new Date();
  const per100 = new Map<string, Macros>();
  const ingRows: (typeof ingredients.$inferInsert)[] = [];
  const recRows: (typeof recipes.$inferInsert)[] = [];
  const itemRows: (typeof recipeItems.$inferInsert)[] = [];
  const porRows: (typeof portions.$inferInsert)[] = [];
  const report: string[] = [];

  /* ── ingredients ─────────────────────────────────────────────── */
  for (const i of INGREDIENTS) {
    ingRows.push({
      id:i.id, name:i.name, nameMr:i.nameMr ?? null, group:i.group, source:i.source,
      kcal:i.kcal, protein:i.protein, carbs:i.carbs, fat:i.fat,
      fiber:i.fiber ?? 0, satFat:i.satFat ?? 0, sugar:i.sugar ?? 0, sodium:i.sodium ?? 0,
      potassium:i.potassium ?? 0, calcium:i.calcium ?? 0, iron:i.iron ?? 0,
      isLiquid:i.isLiquid ?? false, density:i.density ?? 1, notes:i.notes ?? null,
    });
    per100.set(i.id, macrosOf(i));
  }

  /* ── recipes ─────────────────────────────────────────────────── */
  for (const r of RECIPES) {
    const items = r.items.map(it => {
      const p = per100.get(it.ing);
      if (!p) throw new Error(`recipe ${r.id}: unknown ingredient "${it.ing}"`);
      return { per100:p, rawG:it.g, scalesWithBatch: it.scales ?? true };
    });
    const { per100: prof, cookedG, rawG } = recipePer100(items, {
      cookedWeightG: r.cookedG, yieldFactor: r.yieldFactor,
    });
    const conf = r.confidence ?? (r.method === "raw" ? "measured" : "estimated");

    recRows.push({
      id:r.id, name:r.name, nameMr:r.nameMr ?? null, mealTypes:JSON.stringify(r.meals),
      cookedWeightG:cookedG, cookedWeighed:false, yieldFactor:r.yieldFactor ?? null,
      servesPieces:r.pieces ?? null, cookingMethod:r.method, confidence:conf,
      logAs:r.logAs ?? "weight", notes:r.notes ?? null, updatedAt:now,
    });
    r.items.forEach((it, n) => itemRows.push({
      id:`${r.id}-${n}`, recipeId:r.id, ingredientId:it.ing, rawG:it.g,
      scalesWithBatch: it.scales ?? true, note: it.note ?? null,
    }));

    const p = round(prof);
    if (r.logAs === "unit" && r.pieces) {
      const pieceG = cookedG / r.pieces;
      porRows.push({
        id:`p-${r.id}`, targetType:"recipe", targetId:r.id,
        label: r.pieceLabel ?? `1 ${r.name.toLowerCase()}`, grams:+pieceG.toFixed(1), isDefault:true, errorBand:0,
      });
      report.push(`  ${r.name.padEnd(30)} ${p.kcal.toString().padStart(4)} kcal/100g  ·  per piece ${pieceG.toFixed(0).padStart(3)} g = ${Math.round(p.kcal*pieceG/100).toString().padStart(3)} kcal, ${(p.protein*pieceG/100).toFixed(1)} P`);
    } else {
      report.push(`  ${r.name.padEnd(30)} ${p.kcal.toString().padStart(4)} kcal/100g  ${p.protein.toFixed(1).padStart(5)} P  ${p.carbs.toFixed(1).padStart(5)} C  ${p.fat.toFixed(1).padStart(5)} F   (batch ${rawG.toFixed(0)}g raw → ${cookedG.toFixed(0)}g cooked)`);
    }
  }

  /* ── outside food ──────────────────────────────────────────────
     Given a synthetic ingredient + one recipe_item each, so they resolve
     through exactly the same path as a homemade dish. No special case. */
  for (const o of OUTSIDE) {
    const ingId = `${o.id}-ing`;
    const f = 100 / o.grams;
    ingRows.push({
      id:ingId, name:o.name, nameMr:null, group:"packaged", source:"estimate",
      kcal:+(o.kcal*f).toFixed(1), protein:+(o.protein*f).toFixed(1),
      carbs:+(o.carbs*f).toFixed(1), fat:+(o.fat*f).toFixed(1),
      fiber:0, satFat:0, sugar:0, sodium:0, isLiquid:false, density:1,
      notes:"Restaurant estimate, over-estimated 15%. ±30%.",
    });
    recRows.push({
      id:o.id, name:o.name, nameMr:null, mealTypes:JSON.stringify(o.meals),
      cookedWeightG:o.grams, cookedWeighed:false, yieldFactor:null, servesPieces:1,
      cookingMethod:"pan_fry", confidence:"guess", logAs:"unit",
      notes:"Log it anyway — a missing meal corrupts adaptive TDEE worse than a wrong one, because the app blames your metabolism instead of the biryani.",
      updatedAt:now,
    });
    itemRows.push({ id:`${o.id}-0`, recipeId:o.id, ingredientId:ingId, rawG:o.grams, scalesWithBatch:true, note:null });
    porRows.push({
      id:`p-${o.id}`, targetType:"recipe", targetId:o.id, label:"1 serving",
      grams:o.grams, isDefault:true, errorBand:Math.round(o.kcal*0.30),
    });
  }

  /* ── chain restaurants — the chains' own published figures ──────
     Same shape as outside food: one synthetic ingredient + one item. */
  const CHAINS = loadChains();
  for (const c of CHAINS) {
    const ingId = `${c.id}-ing`;
    const per100 = Object.fromEntries(NUTRIENTS.map(k => [k, +(c.totals[k] * 100 / c.grams).toFixed(2)]));
    ingRows.push({
      id:ingId, name:c.label, nameMr:null, group:"packaged", source:"label",
      ...per100, isLiquid:false, density:1, notes:c.notes,
    } as typeof ingredients.$inferInsert);
    recRows.push({
      id:c.id, name:c.label, nameMr:null, mealTypes:JSON.stringify(c.meals),
      cookedWeightG:c.grams, cookedWeighed:false, yieldFactor:null, servesPieces:c.slices ?? 1,
      cookingMethod:"pan_fry", confidence:"measured", logAs:"unit", notes:c.notes, updatedAt:now,
    });
    itemRows.push({ id:`${c.id}-0`, recipeId:c.id, ingredientId:ingId, rawG:c.grams, scalesWithBatch:true, note:null });
    const band = Math.round(c.totals.kcal * 0.10);
    if (c.slices) {
      porRows.push({ id:`p-${c.id}`, targetType:"recipe", targetId:c.id, label:"1 slice",
        grams:+(c.grams / c.slices).toFixed(1), isDefault:true, errorBand:Math.round(band / c.slices) });
      porRows.push({ id:`p-${c.id}-whole`, targetType:"recipe", targetId:c.id, label:`Whole pizza (${c.slices} slices)`,
        grams:c.grams, isDefault:false, errorBand:band });
    } else {
      porRows.push({ id:`p-${c.id}`, targetType:"recipe", targetId:c.id, label:"1 serving",
        grams:c.grams, isDefault:true, errorBand:band });
    }
  }

  /* ── portions ────────────────────────────────────────────────── */
  const generic = PORTIONS.filter(p => p.targetId !== "__generic");
  for (const p of generic) porRows.push({ ...p, isDefault:p.isDefault ?? false, errorBand:p.errorBand ?? 0 });

  /* ── write it all, atomically ──────────────────────────────────
     The profile is only inserted when missing: Phase 5 moves targetKcal,
     and a food re-seed must not silently reset it. */
  if (addNew) {
    /* Insert only ids that don't exist yet. Existing rows — including every
       correction made in the editor — are left exactly as they are. */
    const n = { ingredients: 0, recipes: 0, items: 0, portions: 0 };
    await db.transaction(async tx => {
      const before = new Set((await tx.select({ id: ingredients.id }).from(ingredients)).map(r => r.id));
      // Ingredients have no editor either — the seed is their only source, so
      // corrected and newly added nutrients (fibre … iron) are brought up to date.
      // Batched: one row at a time is thousands of round trips, and over the
      // internet the long transaction got its connection reset before it ended.
      const ingSet = Object.fromEntries([...NUTRIENTS, "name", "source", "notes"]
        .map(k => [k, excluded(ingredients[k as keyof typeof ingredients.$inferSelect] as Column)]));
      for (const rows of chunks(ingRows))
        await tx.insert(ingredients).values(rows).onConflictDoUpdate({ target: ingredients.id, set: ingSet });
      n.ingredients = ingRows.filter(r => !before.has(r.id)).length;
      const created = new Set((await tx.insert(recipes).values(recRows).onConflictDoNothing()
        .returning({ id: recipes.id })).map(r => r.id));
      n.recipes = created.size;
      // Renames of seed dishes — applied only while the name is still the
      // old seed name, so a name changed in the editor is never overwritten.
      for (const [id, from, to, more] of RENAMES)
        await tx.update(recipes).set({ name: to, ...more }).where(and(eq(recipes.id, id), eq(recipes.name, from)));
      // Ingredients rows only for recipes created just now — never graft onto
      // an existing recipe, whose item list may have been edited.
      const mine = itemRows.filter(it => created.has(it.recipeId));
      if (mine.length) n.items = (await tx.insert(recipeItems).values(mine).onConflictDoNothing().returning({ id: recipeItems.id })).length;
      // Portions have no editor in the app, so the seed is their only source:
      // new ones are added and corrected weights (e.g. dragon fruit 200 → 285 g)
      // are updated. Past food_log entries keep their snapshot either way.
      for (const rows of chunks(porRows)) {
        const r = await tx.insert(portions).values(rows).onConflictDoUpdate({
          target: portions.id, set: { label: excluded(portions.label), grams: excluded(portions.grams),
            isDefault: excluded(portions.isDefault), errorBand: excluded(portions.errorBand) },
        }).returning({ id: portions.id });
        n.portions += r.length;
      }
    });
    console.log(`  added: ${n.ingredients} ingredients · ${n.recipes} recipes · ${n.items} recipe items`);
    console.log(`  portions: ${n.portions} added or brought up to date`);
    console.log("  ingredient nutrients brought up to date; recipes, profile and logs untouched");
    const [{ n: exN }] = await db.select({ n: count() }).from(exercises);
    if (exN) await upsertBandMoves(db);
    await close();
    return;
  }

  await db.transaction(async tx => {
    await tx.delete(recipeItems);
    await tx.delete(recipes);
    await tx.delete(portions);
    await tx.delete(ingredients);
    await tx.insert(ingredients).values(ingRows);
    await tx.insert(recipes).values(recRows);
    await tx.insert(recipeItems).values(itemRows);
    await tx.insert(portions).values(porRows);
    await tx.insert(profile).values({
      // Starting values only — the Profile screen asks for the real ones.
      id:1, heightCm:170, age:30, sex:"male",
      targetKcal:2000, targetProtein:120, targetCarbs:225, targetFat:65,
      targetBfPct:15, stepsBaseline:6000, targetDeficit:450, autoAdjust:true,
      trainDaysWeek:3, sessionMin:60, cricketMinWeek:0, treadmillMinWeek:0,
    }).onConflictDoNothing();
  });

  console.log(`  ingredients   ${INGREDIENTS.length} + ${OUTSIDE.length} outside`);
  console.log(`  recipes       ${RECIPES.length} + ${OUTSIDE.length} outside + ${CHAINS.length} chain items`);
  console.log(`  portions      ${generic.length} + ${RECIPES.filter(r=>r.logAs==="unit").length} recipe units + ${OUTSIDE.length} outside`);
  console.log(`  profile       kept if present, else created`);

  const [{ n: exN }] = await db.select({ n: count() }).from(exercises);
  console.log(exN
    ? `  exercises     ${exN} left untouched`
    : `  exercises     0 — run: npm run db:exercises`);
  if (exN) await upsertBandMoves(db);

  console.log("\nPer-100 g profiles — computed, not typed in:\n");
  report.forEach(l => console.log(l));
  await close();
  console.log("\nDone.");
}

/** Our own resistance-band moves (src/seed/band-exercises.ts), upserted by id
 *  in every seed mode. Only once the library is imported — before that, the
 *  exercise table is empty on purpose and db:exercises brings them in. */
async function upsertBandMoves(db: Awaited<ReturnType<typeof openDb>>["db"]) {
  const keys = ["name","equipment","force","mechanic","level","primaryMuscles","secondaryMuscles","instructions","imageStart","imageEnd"] as const;
  await db.insert(exercises).values(BAND_EXERCISES).onConflictDoUpdate({ target: exercises.id,
    set: Object.fromEntries(keys.map(k => [k, excluded(exercises[k])])) });
  console.log(`  band moves    ${BAND_EXERCISES.length} added or brought up to date`);
}

main().catch(e => { console.error(e); process.exit(1); });
