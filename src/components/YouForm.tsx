"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { planFor, deficitForPace } from "@/lib/plan";
import { bodyFatFor } from "@/lib/nutrition";
import { saveYou } from "@/app/profile/actions";

type Profile = {
  sex: "male" | "female"; age: number; heightCm: number; targetBfPct: number;
  stepsBaseline: number; trainDaysWeek: number; sessionMin: number; cricketMinWeek: number; treadmillMinWeek: number;
  deficit: number; proteinPerKg: number; fatPct: number;
  targetKcal: number; targetProtein: number; targetCarbs: number; targetFat: number;
};
type Latest = { weightKg: number | null; weightDate: string | null; waistIn: number | null; neckIn: number | null; hipIn: number | null };

const str = (n: number | null) => (n == null ? "" : String(n));
const num = (s: string) => (s.trim() === "" ? null : Number(s));
const fmt = (n: number) => Math.round(n).toLocaleString("en-IN");

export function YouForm({ firstTime, profile: p, latest, treadmill }: {
  firstTime: boolean; profile: Profile; latest: Latest; treadmill: { speedKmh: number; gradePct: number };
}) {
  const [sex, setSex] = useState(p.sex);
  const [age, setAge] = useState(str(p.age));
  const [cm, setCm] = useState(str(p.heightCm));
  const [waist, setWaist] = useState(str(latest.waistIn));
  const [neck, setNeck] = useState(str(latest.neckIn));
  const [hip, setHip] = useState(str(latest.hipIn));
  const [goalBf, setGoalBf] = useState(str(p.targetBfPct));
  const [steps, setSteps] = useState(str(p.stepsBaseline));
  const [days, setDays] = useState(str(p.trainDaysWeek));
  const [sessMin, setSessMin] = useState(str(p.sessionMin));
  const [treadMin, setTreadMin] = useState(str(p.treadmillMinWeek));
  const [cricketMin, setCricketMin] = useState(str(p.cricketMinWeek));
  const [deficit, setDeficit] = useState(str(p.deficit));
  const [protein, setProtein] = useState(str(p.proteinPerKg));
  const [fatPct, setFatPct] = useState(str(p.fatPct));
  const [apply, setApply] = useState(firstTime);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();

  // Height in feet and inches too — how most of us know it.
  const totalIn = (num(cm) ?? 0) / 2.54;
  const ft = Math.floor(Math.round(totalIn) / 12), inch = Math.round(totalIn) - ft * 12;
  const setFtIn = (f: number, i: number) => setCm(((f * 12 + i) * 2.54).toFixed(1));

  // Weight comes from the Weight card above (your latest weigh-in).
  const weight = latest.weightKg;
  const bf = bodyFatFor(sex, num(cm) ?? 0, { waistIn: num(waist), neckIn: num(neck), hipIn: num(hip) });

  const plan = useMemo(() => {
    const need = [num(age), num(cm), weight, num(deficit), num(protein), num(fatPct)];
    if (need.some(v => v == null || !(v >= 0))) return null;
    return planFor({
      sex, age: num(age)!, heightCm: num(cm)!, weightKg: weight!, bodyfatPct: bf, targetBfPct: num(goalBf) ?? 14,
      stepsPerDay: num(steps) ?? 0, trainDaysWeek: num(days) ?? 0, sessionMin: num(sessMin) ?? 0,
      cricketMinWeek: num(cricketMin) ?? 0, treadmillMinWeek: num(treadMin) ?? 0,
      treadmillKmh: treadmill.speedKmh, treadmillGrade: treadmill.gradePct,
      deficit: num(deficit)!, proteinPerKg: num(protein)!, fatPct: num(fatPct)!,
    });
  }, [sex, age, cm, weight, bf, goalBf, steps, days, sessMin, cricketMin, treadMin, deficit, protein, fatPct, treadmill]);

  const save = () => start(async () => {
    setMsg(null);
    // Only what you changed becomes today's weigh-in — re-saving the screen
    // must not invent a measurement.
    const changed = (s: string, was: number | null) => (num(s) != null && num(s) !== was ? num(s)! : undefined);
    const r = await saveYou({
      sex, age: num(age) ?? NaN, heightCm: num(cm) ?? NaN,
      measured: {
        waistIn: changed(waist, latest.waistIn),
        neckIn: changed(neck, latest.neckIn), hipIn: sex === "female" ? changed(hip, latest.hipIn) : undefined,
      },
      targetBfPct: num(goalBf) ?? NaN, stepsBaseline: num(steps) ?? NaN,
      trainDaysWeek: num(days) ?? NaN, sessionMin: num(sessMin) ?? NaN,
      cricketMinWeek: num(cricketMin) ?? NaN, treadmillMinWeek: num(treadMin) ?? NaN,
      deficit: num(deficit) ?? NaN, proteinPerKg: num(protein) ?? NaN, fatPct: num(fatPct) ?? NaN,
      applyTarget: apply,
    }).catch(() => ({ ok: false as const, error: "No connection — nothing was saved." }));
    if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
    setMsg({ ok: true, text: r.target ? `Saved · daily target is now ${fmt(r.target)} kcal` : "Saved" });
    setApply(false);
    router.refresh();
  });

  const paces = [0.5, 0.75, 1].map(pct => ({ pct, kcal: weight ? deficitForPace(pct, weight) : null }));

  return (
    <form onSubmit={e => { e.preventDefault(); save(); }} className="flex flex-col gap-3">
      <Card title="About you" why="Mifflin-St Jeor BMR uses sex, age, height and weight. Height and sex also set your stride (steps → km).">
        <Seg value={sex} onChange={setSex} options={[["male", "Male"], ["female", "Female"]]} />
        <div className="grid grid-cols-[1fr_2fr] gap-2.5">
          <Field label="Age" unit="yr" value={age} onChange={setAge} />
          <div className="flex flex-col gap-1">
            <span className="text-[11.5px] text-ink-3">Height</span>
            <div className="flex items-center gap-1.5">
              <Box value={String(ft)} onChange={v => setFtIn(Number(v) || 0, inch)} w="w-12" />
              <span className="text-[12px] text-ink-3">ft</span>
              <Box value={String(inch)} onChange={v => setFtIn(ft, Number(v) || 0)} w="w-12" />
              <span className="text-[12px] text-ink-3">in =</span>
              <Box value={cm} onChange={setCm} w="w-20" />
              <span className="text-[12px] text-ink-3">cm</span>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Body fat (tape)"
        why={`US Navy method: waist${sex === "female" ? ", hip" : ""} and neck. Sets your goal weight and lean mass.`}>
        <div className={`grid gap-2.5 ${sex === "female" ? "grid-cols-3" : "grid-cols-2"}`}>
          <Field label="Waist" unit="in" value={waist} onChange={setWaist} placeholder="?" />
          <Field label="Neck" unit="in" value={neck} onChange={setNeck} placeholder="?" />
          {sex === "female" && <Field label="Hip" unit="in" value={hip} onChange={setHip} placeholder="?" />}
        </div>
        <p className="text-[12px] leading-relaxed text-ink-3">
          {latest.waistIn != null
            ? <>Your last tape measurement. Change a number only if you measured it today; it&rsquo;s saved with today&rsquo;s weigh-in.</>
            : <>Not measured yet — enter today&rsquo;s.</>}
          {" "}Waist at the navel, neck just below the Adam&rsquo;s apple{sex === "female" ? ", hip at the widest point" : ""}.
        </p>
        {bf != null && <p className="tnum text-[13px] text-ink-2">Body fat ≈ <strong className="text-ink">{bf.toFixed(1)}%</strong>
          {plan?.leanKg ? <> · lean mass {plan.leanKg.toFixed(1)} kg</> : null}</p>}
      </Card>

      <Card title="Your usual week" why="Sets the starting burn. Each session you log is counted exactly; this is only the first estimate.">
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Steps a day (phone)" value={steps} onChange={setSteps} />
          <Field label="Weights days" unit="/wk" value={days} onChange={setDays} />
          <Field label="Minutes per weights session" unit="min" value={sessMin} onChange={setSessMin} />
          <Field label={`Treadmill (${treadmill.speedKmh} km/h · ${treadmill.gradePct}%)`} unit="min/wk" value={treadMin} onChange={setTreadMin} />
          <Field label="Cricket" unit="min/wk" value={cricketMin} onChange={setCricketMin} />
        </div>
      </Card>

      <Card title="Goal" why="Helms et al. 2014: lose 0.5–1% of body weight a week to keep the most muscle.">
        <Field label="Goal body fat" unit="%" value={goalBf} onChange={setGoalBf} />
        <span className="text-[11.5px] text-ink-3">Pace</span>
        <div className="grid grid-cols-3 gap-1.5">
          {paces.map(x => (
            <button key={x.pct} type="button" disabled={x.kcal == null} onClick={() => x.kcal != null && setDeficit(String(x.kcal))}
              className={`flex flex-col items-center rounded-lg border px-1 py-2 ${
                x.kcal != null && num(deficit) === x.kcal ? "border-accent bg-accent-soft" : "border-rule"}`}>
              <span className="text-[13.5px] font-medium">{x.pct}% a week</span>
              <span className="tnum text-[11px] text-ink-3">{x.kcal != null ? `−${fmt(x.kcal)} kcal/day` : "needs weight"}</span>
            </button>
          ))}
        </div>
        <Field label="Or a daily deficit of" unit="kcal" value={deficit} onChange={setDeficit} />
      </Card>

      <Card title="Protein and fat" why="Morton 2018 meta-analysis: gains level off around 1.6 g/kg; higher (up to ~2.2) helps keep muscle in a deficit. Helms 2014: fat 15–30% of calories. Carbs fill the rest.">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <Field label="Protein" unit="g/kg" value={protein} onChange={setProtein} />
            <Chips values={[1.6, 2.0, 2.2]} value={num(protein)} onPick={v => setProtein(String(v))} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Field label="Fat" unit="% kcal" value={fatPct} onChange={setFatPct} />
            <Chips values={[20, 25, 30]} value={num(fatPct)} onPick={v => setFatPct(String(v))} />
          </div>
        </div>
      </Card>

      {plan ? (
        <section className="flex flex-col gap-2 rounded-xl border border-accent/50 bg-surface p-4">
          <h2 className="font-display text-lg font-semibold">Your numbers</h2>
          <dl className="tnum flex flex-col gap-1 text-[13.5px]">
            <Row k="Resting (BMR)" v={plan.bmr} />
            <Row k={`Steps (${fmt(num(steps) ?? 0)}/day)`} v={plan.steps} />
            <Row k="Training, averaged over the week" v={plan.training} />
            <Row k="Digesting food (10%)" v={plan.digestion} />
            <Row k="You burn about" v={plan.burn} strong />
            <Row k="Minus deficit" v={-(num(deficit) ?? 0)} />
          </dl>
          <div className="flex items-baseline justify-between border-t border-rule pt-2">
            <span className="text-[14px]">Eat each day</span>
            <span className="tnum font-display text-3xl font-bold">{fmt(plan.eat)}<span className="ml-1 text-[12px] font-normal text-ink-3">kcal</span></span>
          </div>
          <p className="tnum text-[13px] text-ink-2">
            Protein <strong className="text-ink">{plan.protein} g</strong> · Carbs <strong className="text-ink">{plan.carbs} g</strong> · Fat <strong className="text-ink">{plan.fat} g</strong>
            {plan.proteinPerLeanKg ? <span className="text-ink-3"> · {plan.proteinPerLeanKg.toFixed(1)} g/kg lean</span> : null}
          </p>
          <p className="tnum text-[13px] text-ink-2">
            Losing ~{plan.kgPerWeek.toFixed(2)} kg a week ({plan.pctPerWeek.toFixed(2)}% of body weight)
            {plan.goalKg != null && plan.weeks != null && <> · {num(goalBf)}% body fat at ~{plan.goalKg.toFixed(1)} kg, about {Math.round(plan.weeks)} weeks</>}
          </p>
          {plan.warnings.map(w => <p key={w} className="text-[12.5px] text-warn">{w}</p>)}
          <p className="text-[11.5px] leading-relaxed text-ink-3">
            Formulas are a starting point; Mifflin-St Jeor is within ±10% for most people. After 3–4 weeks of logging,
            Trends measures your real burn from your weight and food and adjusts the target.
          </p>
          <label className="mt-1 flex items-start gap-2.5 rounded-lg bg-surface-2 px-3 py-2.5 text-[13px]">
            <input type="checkbox" checked={apply} onChange={e => setApply(e.target.checked)} className="mt-0.5 size-4 accent-[var(--accent)]" />
            <span>
              Set my daily targets to these: {fmt(plan.eat)} kcal · P {plan.protein} · C {plan.carbs} · F {plan.fat}
              <span className="block text-[11.5px] text-ink-3">
                Now: {fmt(p.targetKcal)} kcal · P {p.targetProtein} · C {p.targetCarbs} · F {p.targetFat}
              </span>
            </span>
          </label>
        </section>
      ) : (
        <p className="rounded-xl border border-rule bg-surface p-4 text-[13px] text-ink-2">Save your weight above to see your numbers.</p>
      )}

      {msg && <p role="status" className={`text-[13px] ${msg.ok ? "text-ok" : "text-risk"}`}>{msg.text}</p>}
      <button disabled={busy} className="rounded-lg bg-accent py-3 text-[15px] font-semibold text-white disabled:opacity-60">
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

const Card = ({ title, why, children }: { title: string; why: string; children: React.ReactNode }) => (
  <section className="flex flex-col gap-2.5 rounded-xl border border-rule bg-surface p-4">
    <div>
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="text-[11.5px] leading-relaxed text-ink-3">{why}</p>
    </div>
    {children}
  </section>
);

const Box = ({ value, onChange, w }: { value: string; onChange: (v: string) => void; w: string }) => (
  <input inputMode="decimal" value={value} onChange={e => onChange(e.target.value)}
    className={`tnum ${w} rounded-lg border border-rule bg-ground px-2 py-2 text-right font-mono text-[15px]`} />
);

const Field = ({ label, unit, value, onChange, placeholder }: {
  label: string; unit?: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) => (
  <label className="flex min-w-0 flex-col gap-1">
    <span className="truncate text-[11.5px] text-ink-3">{label}</span>
    <span className="flex items-center gap-1.5">
      <input inputMode="decimal" value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)}
        className="tnum w-full min-w-0 rounded-lg border border-rule bg-ground px-2.5 py-2 text-right font-mono text-[15px]" />
      {unit && <span className="shrink-0 text-[11.5px] text-ink-3">{unit}</span>}
    </span>
  </label>
);

function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
      {options.map(([k, label]) => (
        <button key={k} type="button" onClick={() => onChange(k)}
          className={`rounded-md py-2 text-[14px] font-medium ${k === value ? "bg-surface text-ink shadow-sm" : "text-ink-2"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

const Chips = ({ values, value, onPick }: { values: number[]; value: number | null; onPick: (v: number) => void }) => (
  <div className="flex gap-1">
    {values.map(v => (
      <button key={v} type="button" onClick={() => onPick(v)}
        className={`flex-1 rounded-full border px-2 py-1 text-[12px] ${v === value ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}>
        {v}
      </button>
    ))}
  </div>
);

const Row = ({ k, v, strong }: { k: string; v: number; strong?: boolean }) => (
  <div className={`flex justify-between ${strong ? "border-t border-rule pt-1 font-semibold" : "text-ink-2"}`}>
    <dt>{k}</dt><dd>{v < 0 ? "−" : ""}{fmt(Math.abs(v))}</dd>
  </div>
);
