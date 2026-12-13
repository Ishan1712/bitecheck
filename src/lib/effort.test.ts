import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mechanicalWorkJ, workKcal, effortScore, inferSessionMet, attributeKcal,
  totalVolumeKg, MET_LIGHT, MET_VIGOROUS, type LoggedExercise,
} from "./effort";
import { metKcalNet } from "./nutrition";

const KG = 80;
const ex = (id: string, mechanic: "compound"|"isolation", sets: [number, number][]): LoggedExercise =>
  ({ exerciseId: id, mechanic, sets: sets.map(([reps, loadKg]) => ({ reps, loadKg })) });

const SQUAT   = ex("squat",   "compound",  [[8,80],[8,80],[8,80],[8,80]]);
const BENCH   = ex("bench",   "compound",  [[8,50],[8,50],[8,50]]);
const DEADLIFT= ex("dead",    "compound",  [[5,100],[5,100],[5,100],[5,100]]);
const CURL    = ex("curl",    "isolation", [[12,15],[12,15],[12,15]]);

test("tonnage-derived calories are ~16% of the real cost — the reason they aren't used", () => {
  const session = [SQUAT, BENCH, DEADLIFT, CURL];
  const fromWork = session.reduce((k, e) => k + workKcal(mechanicalWorkJ(e, KG)), 0);
  const fromMet  = metKcalNet(5.0, KG, 60);
  assert.ok(fromWork < fromMet * 0.25,
    `tonnage gave ${fromWork.toFixed(0)} kcal against ${fromMet.toFixed(0)} — it must not drive the budget`);
});

test("mechanical work rises with load, reps and range of motion", () => {
  assert.ok(mechanicalWorkJ(SQUAT, KG) > mechanicalWorkJ(BENCH, KG));
  const heavier = ex("squat", "compound", [[8,100],[8,100],[8,100],[8,100]]);
  assert.ok(mechanicalWorkJ(heavier, KG) > mechanicalWorkJ(SQUAT, KG));
});

test("bodyweight work is not scored as zero", () => {
  const pushups = ex("pushup", "compound", [[20,0],[20,0],[20,0]]);
  assert.ok(mechanicalWorkJ(pushups, KG) > 0);
  assert.ok(effortScore(pushups, KG) > 0);
  assert.equal(totalVolumeKg(pushups), 0, "…even though its tonnage is genuinely 0 kg");
});

test("session MET stays inside the Compendium's published range", () => {
  const heavy = inferSessionMet([SQUAT, DEADLIFT, BENCH], 60, KG);
  const light = inferSessionMet([CURL], 60, KG);
  for (const m of [heavy, light]) {
    assert.ok(m >= MET_LIGHT && m <= MET_VIGOROUS, `${m} escaped 3.5–6.0`);
  }
  assert.ok(heavy > light, "heavy compound work must read harder than isolation work");
});

test("the same minutes cost more for squats than for curls", () => {
  const a = metKcalNet(inferSessionMet([SQUAT, DEADLIFT], 60, KG), KG, 60);
  const b = metKcalNet(inferSessionMet([CURL], 60, KG), KG, 60);
  assert.ok(a - b > 10, `only ${(a-b).toFixed(0)} kcal apart — the whole point is that these differ`);
});

test("a normal gym hour reads near the Compendium's 3.5, a heavy dense one near 5.5", () => {
  // 02054: multiple exercises, 8–15 reps = 3.5 MET. 18 mixed sets in an hour.
  const normal = [
    ex("press", "compound", [[10,40],[10,40],[10,40]]), ex("row", "compound", [[10,40],[10,40],[10,40]]),
    ex("legpress", "compound", [[12,60],[12,60],[12,60]]), ex("curl", "isolation", [[12,10],[12,10],[12,10]]),
    ex("ext", "isolation", [[12,15],[12,15],[12,15]]), ex("calf", "isolation", [[15,30],[15,30],[15,30]]),
  ];
  const m = inferSessionMet(normal, 60, KG);
  assert.ok(m >= 3.5 && m <= 4.3, `normal hour read ${m}`);
  // 25 heavy compound sets in an hour — towards 02050's vigorous 6.0.
  const heavy = Array.from({ length: 5 }, (_, i) => ex(`h${i}`, "compound", [[8,80],[8,80],[8,80],[8,80],[8,80]]));
  const h = inferSessionMet(heavy, 60, KG);
  assert.ok(h >= 5.0 && h <= 6.0, `heavy hour read ${h}`);
});

test("denser sessions read harder than the same work spread thin", () => {
  const dense = inferSessionMet([SQUAT, BENCH, DEADLIFT], 45, KG);
  const slow  = inferSessionMet([SQUAT, BENCH, DEADLIFT], 120, KG);
  assert.ok(dense > slow);
});

test("an empty session falls back to light, never to zero or NaN", () => {
  assert.equal(inferSessionMet([], 60, KG), MET_LIGHT);
  assert.equal(inferSessionMet([ex("x","compound",[])], 0, KG), MET_LIGHT);
});

test("per-exercise calories always sum back to the session total", () => {
  const session = [SQUAT, BENCH, DEADLIFT, CURL];
  const total = metKcalNet(5.5, KG, 60);
  const split = attributeKcal(session, total, KG);
  const sum = split.reduce((s, x) => s + x.kcal, 0);
  assert.ok(Math.abs(sum - total) < 0.01, "an allocation must not create or destroy calories");
  assert.ok(Math.abs(split.reduce((s,x) => s + x.share, 0) - 1) < 1e-9);
});

test("compounds take a bigger share than isolation work at equal tonnage", () => {
  const press = ex("press", "compound",  [[10,30],[10,30]]);
  const raise = ex("raise", "isolation", [[10,30],[10,30]]);
  const [p, r] = attributeKcal([press, raise], 300, KG);
  assert.ok(p.kcal > r.kcal, "same tonnage, more muscle recruited");
});

/* ── more work never costs fewer calories ─────────────────────────
 * Regression: the MET used to depend on the compound SHARE of the work, so
 * heavier calf raises (isolation) diluted the share and LOWERED the session's
 * calories. These are the user's actual sets from that session. */
import { inferSessionMet as met_ } from "./effort";
{
  const s = (x: [number, number][]) => x.map(([reps, loadKg]) => ({ reps, loadKg }));
  const session = (calf: [number, number][] | null) => [
    { exerciseId: "goblet", mechanic: "compound" as const, sets: s([[14,10],[12,12.5],[12,15]]) },
    { exerciseId: "legext", mechanic: "isolation" as const, sets: s([[10,15],[10,15],[10,20]]) },
    { exerciseId: "legpress", mechanic: "compound" as const, sets: s([[10,20],[8,34],[8,34]]) },
    ...(calf ? [{ exerciseId: "calf", mechanic: "isolation" as const, sets: s(calf) }] : []),
  ];

  test("heavier calf raises never lower the session's calories", () => {
    const light = met_(session([[14,10],[14,10],[12,10]]), 60, 70.5);
    const heavy = met_(session([[14,30],[14,46],[12,56]]), 60, 70.5);
    const none  = met_(session(null), 60, 70.5);
    assert.ok(heavy >= light, `heavy ${heavy} < light ${light}`);
    assert.ok(light >= none, `adding an exercise lowered MET: ${light} < ${none}`);
  });

  test("adding a set or adding weight anywhere never lowers MET (property)", () => {
    let seed = 7;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 300; trial++) {
      const ex = Array.from({ length: 1 + Math.floor(r() * 5) }, (_, i) => ({
        exerciseId: `e${i}`, mechanic: (r() < 0.5 ? "compound" : "isolation") as "compound" | "isolation",
        bodyweight: r() < 0.25,
        sets: Array.from({ length: 1 + Math.floor(r() * 4) }, () => ({ reps: 5 + Math.floor(r() * 10), loadKg: Math.round(r() * 80) })),
      }));
      const minutes = 20 + Math.floor(r() * 70);
      const base = met_(ex, minutes, 70);
      const i = Math.floor(r() * ex.length);
      const heavier = ex.map((e, n) => n === i ? { ...e, sets: e.sets.map(x => ({ ...x, loadKg: x.loadKg + 10 })) } : e);
      const moreSets = ex.map((e, n) => n === i ? { ...e, sets: [...e.sets, e.sets[0]] } : e);
      const extraEx = [...ex, { exerciseId: "x", mechanic: "isolation" as const, sets: [{ reps: 12, loadKg: 20 }] }];
      assert.ok(met_(heavier, minutes, 70) >= base, `heavier lowered MET (trial ${trial})`);
      assert.ok(met_(moreSets, minutes, 70) >= base, `extra set lowered MET (trial ${trial})`);
      assert.ok(met_(extraEx, minutes, 70) >= base, `extra exercise lowered MET (trial ${trial})`);
    }
  });
}
