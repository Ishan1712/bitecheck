import { getProfile, recentTreadmill } from "@/lib/train";
import { bodyHistory, latestOf } from "@/lib/adaptive";
import { YouForm } from "@/components/YouForm";
import { WeightCard } from "@/components/WeightCard";

export const dynamic = "force-dynamic";

/** Your details: everything the calorie maths is built on, in one place. */
export default async function ProfilePage() {
  const [p, history, tm] = await Promise.all([getProfile(), bodyHistory(), recentTreadmill(1)]);
  const latest = latestOf(history);

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-[13px] leading-relaxed text-ink-2">
          Every calorie number in bitecheck starts from these. Check them once; change them when something changes.
        </p>
      </header>

      {!p.setUpAt && (
        <p className="rounded-lg border border-rule border-l-[3px] border-l-warn bg-surface px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
          <strong className="text-ink">Not checked yet.</strong> These are starting values, not yours.
          Enter your own and save.
        </p>
      )}

      <WeightCard kg={latest.weightKg ?? p.weightKg} date={latest.weightDate} />

      <YouForm
        key={`${latest.weightKg}-${latest.weightDate}`}
        firstTime={!p.setUpAt}
        profile={{
          sex: p.sex, age: p.age, heightCm: p.heightCm, targetBfPct: p.targetBfPct,
          stepsBaseline: p.stepsBaseline, trainDaysWeek: p.trainDaysWeek, sessionMin: p.sessionMin,
          cricketMinWeek: p.cricketMinWeek, treadmillMinWeek: p.treadmillMinWeek,
          deficit: p.targetDeficit, proteinPerKg: p.proteinPerKg, fatPct: p.fatPct,
          targetKcal: p.targetKcal, targetProtein: p.targetProtein, targetCarbs: p.targetCarbs, targetFat: p.targetFat,
        }}
        latest={{
          weightKg: latest.weightKg ?? p.weightKg, weightDate: latest.weightDate,
          waistIn: latest.waistIn, neckIn: latest.neckIn, hipIn: latest.hipIn,
        }}
        treadmill={tm[0] ?? { speedKmh: 5.5, gradePct: 8 }}
      />
    </div>
  );
}
