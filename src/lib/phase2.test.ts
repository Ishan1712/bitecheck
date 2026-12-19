import { test } from "node:test";
import assert from "node:assert/strict";
import { score, HALF_LIFE_DAYS } from "./rank";
import { today, shiftDate, mealForNow, weekStart } from "./date";

const NOW = 1_700_000_000;
const daysAgo = (d: number) => NOW - d * 86400;

test("a food eaten at THIS meal outranks a more frequent one from another meal", () => {
  const breakfastRegular = score({ n:5,  inMeal:5, lastEpochSec:daysAgo(1) }, NOW);
  const dinnerFavourite  = score({ n:12, inMeal:0, lastEpochSec:daysAgo(1) }, NOW);
  assert.ok(breakfastRegular > dinnerFavourite,
    "meal match must beat raw frequency — that's what makes it two-tap");
});

test("recency decays on a 14-day half-life", () => {
  const fresh = score({ n:10, inMeal:0, lastEpochSec:NOW }, NOW);
  const old   = score({ n:10, inMeal:0, lastEpochSec:daysAgo(HALF_LIFE_DAYS) }, NOW);
  assert.ok(Math.abs(old / fresh - Math.exp(-1)) < 1e-9);
});

test("something eaten once yesterday beats something eaten twice last year", () => {
  assert.ok(score({ n:1, inMeal:1, lastEpochSec:daysAgo(1) }, NOW) >
            score({ n:2, inMeal:2, lastEpochSec:daysAgo(365) }, NOW));
});

/* ── dates ─────────────────────────────────────────────────── */

test("date is local, not UTC — a 10pm dinner lands on today", () => {
  const late = new Date(2026, 7, 27, 22, 30);   // 27 Aug 2026, 10:30pm local
  assert.equal(today(late), "2026-08-27");
});

test("shiftDate crosses month and year boundaries", () => {
  assert.equal(shiftDate("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDate("2024-03-01", -1), "2024-02-29");  // leap year
  assert.equal(shiftDate("2026-12-31",  1), "2027-01-01");
});

test("meal windows match the stated 10am / 3pm / 10pm routine", () => {
  const at = (h:number, m=0) => mealForNow(new Date(2026, 7, 27, h, m));
  assert.equal(at(10),    "breakfast");
  assert.equal(at(15),    "lunch");
  assert.equal(at(22),    "dinner");
  assert.equal(at(17,45), "snack");   // between lunch and dinner
  assert.equal(at(4),     "snack");   // small hours
});

/* ── Phase 3: the burn side ─────────────────────────────────── */
import { acsmWalkKcalMin, metKcalNet } from "./nutrition";

const KG = 80;
/** Resting is 3.5 ml/kg/min = 1 MET = kg × 3.5 ÷ 200 kcal/min. */
const restingKcalMin = (kg: number) => kg * 3.5 / 200;

test("ACSM net reconciles with the MET path for both treadmill presets", () => {
  for (const [speed, grade, met] of [[5.5, 8, 7.4], [5.0, 15, 9.8]] as const) {
    const acsmNet = (acsmWalkKcalMin(speed, grade, KG) - restingKcalMin(KG)) * 15;
    const metNet  = metKcalNet(met, KG, 15);
    assert.ok(Math.abs(acsmNet - metNet) < 6,
      `${speed}km/h @${grade}%: ACSM ${acsmNet.toFixed(0)} vs MET ${metNet.toFixed(0)} kcal`);
  }
});

test("preset 1 nets ~134 kcal over 15 min at 80 kg", () => {
  const net = (acsmWalkKcalMin(5.5, 8, KG) - restingKcalMin(KG)) * 15;
  assert.ok(Math.abs(net - 134) < 3, `got ${net.toFixed(1)}`);
});

test("steeper incline burns more for the same minutes", () => {
  assert.ok(acsmWalkKcalMin(5.0, 15, KG) > acsmWalkKcalMin(5.5, 8, KG));
});

test("a training day of 60 min lifting + 15 min cardio nets 470 kcal", () => {
  const total = metKcalNet(5.0, KG, 60) + (acsmWalkKcalMin(5.5, 8, KG) - restingKcalMin(KG)) * 15;
  assert.ok(Math.abs(total - 470) < 4, `got ${total.toFixed(0)}`);
});

test("training weeks start on Monday, including across a Sunday", () => {
  assert.equal(weekStart("2026-08-27"), "2026-08-24");  // Thursday
  assert.equal(weekStart("2026-08-24"), "2026-08-24");  // Monday itself
  assert.equal(weekStart("2026-08-30"), "2026-08-24");  // Sunday belongs to the week just ended
  assert.equal(weekStart("2026-08-31"), "2026-08-31");  // next Monday starts fresh
});

/* ── coffee: 30% of the deficit, so it gets its own test ────── */

test("a cup of coffee is ~68 kcal, and two a day is ~135", () => {
  // 110 ml toned milk + 1/5 tsp sugar, the default cup of tea.
  // The label says 58 kcal per 100 ML; this table is per 100 G, so the
  // label figures are divided by the 1.03 density before use.
  const MILK_PER_100G = 58 / 1.03;
  const milkG = 110 * 1.03;
  const cup = milkG * MILK_PER_100G / 100 + 1 * 3.98;
  assert.ok(Math.abs(cup - 68) < 1.5, `cup came to ${cup.toFixed(1)} kcal`);
  assert.ok(Math.abs(cup * 2 - 135) < 3, `two a day came to ${(cup*2).toFixed(0)} kcal`);
});

test("treating the per-100ml label as per-100g over-counts", () => {
  const wrong = 110 * 1.03 * 0.58;          // density applied but label not converted
  const right = 110 * 1.03 * (58/1.03)/100;
  assert.ok(wrong > right, "the shortcut inflates every cup");
  assert.ok(Math.abs(wrong - right) < 3, "small per cup — but it runs every day for six months");
});

/* ── the add-food picker ────────────────────────────────────── */
import { groupFoods, countGroups, type Pickable } from "./picker";

const f = (id: string, label: string, forThisMeal = true): Pickable =>
  ({ targetType: "recipe", targetId: id, label, nameMr: null, forThisMeal });

const ALL = [
  f("coffee", "Coffee"), f("chicken-sukka", "Chicken sukka"),
  f("khichdi-sadhi", "Sadhi khichdi"), f("khichdi-masala", "Masala khichdi"),
  f("pohe", "Pohe", false),
];
const RECENT = [f("coffee", "Coffee"), f("chicken-sukka", "Chicken sukka")];

test("recents rank first but never hide the rest of the list", () => {
  const g = groupFoods({ recent: RECENT, all: ALL, meal: "dinner", query: "" });
  assert.equal(g[0].title, "Usually eaten now");
  assert.equal(countGroups(g), ALL.length, "every food stays reachable");
  const labels = g.flatMap(x => x.items.map(i => i.label));
  assert.ok(labels.includes("Sadhi khichdi") && labels.includes("Masala khichdi"),
    "both khichdi must be listed even when other foods are in the recents");
});

test("a food is never listed twice when it is also a recent", () => {
  const g = groupFoods({ recent: RECENT, all: ALL, meal: "dinner", query: "" });
  const ids = g.flatMap(x => x.items.map(i => i.targetId));
  assert.equal(new Set(ids).size, ids.length);
});

test("a dish tagged for another meal is demoted, not hidden", () => {
  const g = groupFoods({ recent: [], all: ALL, meal: "dinner", query: "" });
  const other = g.find(x => x.title === "Everything else");
  assert.ok(other?.items.some(i => i.label === "Pohe"),
    "breakfast dishes stay findable at dinner");
  assert.equal(countGroups(g), ALL.length);
});

test("search spans every group", () => {
  const g = groupFoods({ recent: RECENT, all: ALL, meal: "dinner", query: "khich" });
  assert.equal(countGroups(g), 2);
  assert.deepEqual(g.flatMap(x => x.items.map(i => i.label)).sort(),
                   ["Masala khichdi", "Sadhi khichdi"]);
});

/* ── treadmill: gross vs net ────────────────────────────────── */
import { restingKcal } from "./nutrition";

test("a treadmill console reads higher than bitecheck, by exactly the resting rate", () => {
  const kg = 80, mins = 25;
  const gross = acsmWalkKcalMin(4.6, 15, kg) * mins;
  const net   = gross - restingKcal(kg, mins);
  assert.ok(Math.abs(net - 284) < 1,   `net ${net.toFixed(0)}, expected 284`);
  assert.ok(Math.abs(gross - 319) < 1, `gross ${gross.toFixed(0)}, expected 319`);
  assert.ok(Math.abs(gross - net - restingKcal(kg, mins)) < 0.01,
    "the gap is the 1 MET BMR already counts — never anything else");
});

/* ── search matching (chain names, punctuation, word order) ──── */
import { matchesQuery, isChain, isOutsideIngredient } from "./picker";

test("search ignores apostrophes and case", () => {
  assert.ok(matchesQuery("Domino's · Farmhouse (Medium)", "dominos"));
  assert.ok(matchesQuery("McDonald's · McAloo Tikki Burger", "MCDONALDS"));
  assert.ok(matchesQuery("McDonald's · McAloo Tikki Burger", "mcaloo"));
});

test("every word must match, in any order", () => {
  assert.ok(matchesQuery("McDonald's · Chicken Maharaja Mac", "maharaja chicken"));
  assert.ok(!matchesQuery("McDonald's · Veg Maharaja Mac", "maharaja chicken"));
});

test("Marathi names still match", () => {
  assert.ok(matchesQuery("Kanda pohe (poha)", "पोहे", "पोहे"));
  assert.ok(matchesQuery("Kanda pohe (poha)", "poha"));
});

test("chain and restaurant ids are told apart from home food", () => {
  assert.ok(isChain("ch-kfc-zinger"));
  assert.ok(!isChain("chapati") && !isChain("chicken-sukka"));
  assert.ok(isOutsideIngredient("out-kfc-ing") && !isOutsideIngredient("oats-pintola"));
});
