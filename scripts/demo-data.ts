/* Nine weeks of believable history, so Phases 4 and 5 can be seen working
 * before three real weeks have passed. Writes ONLY to a separate demo
 * database and refuses anything else:
 *
 *   PGLITE_DIR=./.pglite-demo npm run db:setup     # once: schema + food + exercises
 *   PGLITE_DIR=./.pglite-demo npm run db:demo      # (re)generate the history
 *   PGLITE_DIR=./.pglite-demo npm run dev
 *
 * The story it tells: you log ~1,950 kcal a day, but the recipes undercount
 * (oil, batch weights), so you really burn ~2,520 against what you ate.
 * Adaptive TDEE should find that ~2,520, notice the formulas said less, and
 * move the target up — that's the feature, visible in one screen. */
import { openDb } from "./db";
import {
  foodLog, workoutSessions, exerciseLog, bodyLog, tdeeEstimates, profile,
  recipes, recipeItems, ingredients, portions,
} from "../src/db/schema";
import { eq } from "drizzle-orm";
import { recipePer100, forGrams, round, macrosOf, bodyFatNavy, metKcalNet, acsmWalkKcalMin, restingKcal, type Macros } from "../src/lib/nutrition";
import { today, shiftDate, weekStart } from "../src/lib/date";

const DIR = process.env.PGLITE_DIR ?? "";
if (process.env.DATABASE_URL || !/demo/i.test(DIR)) {
  console.error("Refusing: demo data only goes into a local demo database.\n" +
                "Run with PGLITE_DIR=./.pglite-demo and no DATABASE_URL.");
  process.exit(1);
}

/* Deterministic randomness — the same demo every run. */
let seed = 20261213;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rand(); return (s - 3) / Math.sqrt(0.5); };

const DAYS = 63, TRUE_TDEE = 2520, LOGGED = 1950;

async function main() {
  const { db, close, where } = await openDb();
  console.log(`Demo history → ${where}`);

  /* per-100 g profiles, computed the same way the app does */
  const ings = await db.select().from(ingredients);
  const items = await db.select().from(recipeItems);
  const recs = await db.select().from(recipes);
  if (!recs.length) { console.error("No recipes — run `npm run db:setup` with the same PGLITE_DIR first."); process.exit(1); }
  const m = (i: typeof ings[number]): Macros => macrosOf(i);
  const ingById = new Map(ings.map(i => [i.id, i]));
  const food = new Map<string, { label: string; per100: Macros; conf: "measured"|"estimated"|"guess"; type: "recipe"|"ingredient" }>();
  for (const r of recs) {
    const its = items.filter(x => x.recipeId === r.id);
    if (!its.length) continue;
    const { per100 } = recipePer100(its.map(x => ({ per100: m(ingById.get(x.ingredientId)!), rawG: x.rawG, scalesWithBatch: x.scalesWithBatch })),
                                    { cookedWeightG: r.cookedWeightG });
    food.set(r.id, { label: r.name, per100, conf: r.confidence, type: "recipe" });
  }
  for (const i of ings) food.set(i.id, { label: i.name, per100: m(i), conf: i.source === "estimate" ? "estimated" : "measured", type: "ingredient" });
  const outsideG = new Map((await db.select().from(portions)).filter(p => p.targetId.startsWith("out-")).map(p => [p.targetId, p.grams]));
  const sabjis = recs.filter(r => r.id.startsWith("sabji-")).map(r => r.id);

  /* wipe this demo's logs only */
  await db.delete(exerciseLog); await db.delete(workoutSessions);
  await db.delete(foodLog); await db.delete(bodyLog); await db.delete(tdeeEstimates);
  await db.update(profile).set({ targetKcal: 1950, targetCarbs: 220, targetPrevKcal: null, targetSetAt: null, autoAdjust: true })
    .where(eq(profile.id, 1));

  const end = shiftDate(today(), -1), start = shiftDate(end, -(DAYS - 1));
  const foodRows: (typeof foodLog.$inferInsert)[] = [], bodyRows: (typeof bodyLog.$inferInsert)[] = [];
  const sessRows: (typeof workoutSessions.$inferInsert)[] = [], setRows: (typeof exerciseLog.$inferInsert)[] = [];
  let kg = 80, waist = 38;

  for (let d = 0; d < DAYS; d++) {
    const date = shiftDate(start, d);
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay();          // 0 Sun … 6 Sat
    const trains = dow >= 1 && dow <= 5 && rand() > 0.08;

    /* ── food: ~1 day in 12 goes unlogged, like real life ── */
    if (rand() > 0.08) {
      type E = [string, number, "breakfast"|"lunch"|"dinner"|"snack", boolean];   // id, grams, meal, scalable
      const day: E[] = [];
      const bf = pick([[["pohe",220]],[["thalipeeth-methi",150]],[["egg-bhurji",160]],[["dosa",180],["chutney-coconut",40]],[["idli",200],["sambar",160]]] as [string,number][][]);
      bf.forEach(([id,g]) => day.push([id,g,"breakfast",false]));
      day.push(["whey-biozyme",33,"breakfast",false]);
      if (rand() > 0.4) day.push(["coffee",150,"breakfast",false]);
      day.push(["chapati",110,"lunch",true], [pick(sabjis),180,"lunch",true], ["salad-cucumber-tomato",100,"lunch",false]);
      if (rand() > 0.5) day.push(["rice-cooked",120,"lunch",true]);
      if (dow === 6 && rand() > 0.3) {
        const out = pick(["out-biryani-life","out-shawarma-salad","out-hotel-nonveg"]);
        day.push([out, outsideG.get(out) ?? 400, "dinner", false]);
      } else {
        day.push(["chapati",110,"dinner",true],
                 [pick(["chicken-sukka","chicken-bhaji","fish-fry","paneer-roasted","egg-bhurji","mutton-sukka","khichdi-masala"]),180,"dinner",true]);
      }
      day.push([pick(["banana","apple","pintola-pb","toned-milk"]), 0, "snack", false]);
      const snackG: Record<string, number> = { banana:120, apple:150, "pintola-pb":32, "toned-milk":250 };
      day[day.length - 1][1] = snackG[day[day.length - 1][0]];

      // Scale lunch and dinner so the LOGGED day lands near 1,950 ± 120.
      const kcal = (e: E, f = 1) => food.get(e[0])!.per100.kcal * e[1] * f / 100;
      const target = LOGGED + gauss() * 120;
      const fixed = day.filter(e => !e[3]).reduce((s, e) => s + kcal(e), 0);
      const flex = day.filter(e => e[3]).reduce((s, e) => s + kcal(e), 0);
      const f = Math.max(0.6, Math.min(1.5, (target - fixed) / Math.max(flex, 1)));

      day.forEach(([id, g, meal, scal], i) => {
        const fd = food.get(id);
        if (!fd) return;
        const grams = Math.round(scal ? g * f : g);
        foodRows.push({
          id: `demo-${date}-${i}`, date, meal, targetType: fd.type, targetId: id, label: fd.label,
          portionId: null, qty: 1, grams, ...round(forGrams(fd.per100, grams)), confidence: fd.conf,
          createdAt: new Date(`${date}T${({breakfast:"04:30",lunch:"09:30",dinner:"16:30",snack:"12:00"})[meal]}:00Z`),
        });
      });
    }

    /* ── body: the truth is TRUE_TDEE; the scale adds water noise ── */
    kg -= (TRUE_TDEE - LOGGED) / 7700;
    waist -= 0.14 / 7;
    const steps = Math.round(6500 + rand() * 3000);
    const weighs = rand() > 0.12;
    const tape = dow === 1;
    bodyRows.push({
      date, steps, waterMl: 250 * Math.round(6 + rand() * 6),
      weightKg: weighs ? +(kg + gauss() * 0.45).toFixed(1) : null,
      waistIn: tape ? +waist.toFixed(1) : null, neckIn: tape ? 13 : null,
      bodyfatPct: tape ? +bodyFatNavy(+waist.toFixed(1), 15, 175 / 2.54).toFixed(1) : null,
      notes: null,
    });

    /* ── training: lifting + a treadmill finisher, weekdays ── */
    if (trains) {
      const lift = Math.round(metKcalNet(3.5, kg, 60));
      sessRows.push({ id: `demo-${date}-lift`, date, kind: "lifting", minutes: 60, intensityMet: 3.5,
        kcalNet: lift, kcalGross: Math.round(lift + restingKcal(kg, 60)), metDerived: false });
      const sets: [string, number][] = dow % 2 ? [["Barbell_Squat", 60], ["Romanian_Deadlift", 50]] : [["Barbell_Bench_Press_-_Medium_Grip", 45], ["Bent_Over_Barbell_Row", 40]];
      const wk = Math.floor(d / 7);
      sets.forEach(([ex, load]) => [1, 2, 3].forEach(n => setRows.push({
        id: `demo-${date}-lift:${ex}:${n}`, sessionId: `demo-${date}-lift`, exerciseId: ex,
        setNo: n, reps: 8, loadKg: load + wk * 2.5,
      })));
      const tm = Math.round(Math.max(0, (acsmWalkKcalMin(5.5, 8, kg) - kg * 3.5 / 200) * 15));
      sessRows.push({ id: `demo-${date}-tread`, date, kind: "treadmill", minutes: 15, intensityMet: 4.6,
        speedKmh: 5.5, gradePct: 8, kcalNet: tm, kcalGross: Math.round(tm + restingKcal(kg, 15)), metDerived: false });
    }
  }

  await db.transaction(async tx => {
    for (let i = 0; i < foodRows.length; i += 200) await tx.insert(foodLog).values(foodRows.slice(i, i + 200));
    await tx.insert(bodyLog).values(bodyRows);
    await tx.insert(workoutSessions).values(sessRows);
    for (let i = 0; i < setRows.length; i += 200) await tx.insert(exerciseLog).values(setRows.slice(i, i + 200));
  });

  console.log(`  ${start} → ${end}`);
  console.log(`  food entries ${foodRows.length} · weigh-ins ${bodyRows.filter(b => b.weightKg != null).length} · sessions ${sessRows.length}`);
  console.log(`  true TDEE ${TRUE_TDEE}, logged ~${LOGGED}: adaptive TDEE should read ~${TRUE_TDEE} for the week of ${weekStart(today())}`);
  await close();
}

main().catch(e => { console.error(e); process.exit(1); });
