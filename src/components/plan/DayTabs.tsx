import Link from "next/link";
import { WEEKDAYS } from "@/lib/date";

/** Mon … Sun across the top of a plan page; today's day is dotted. */
export function DayTabs({ base, day, todayDay, titles }: {
  base: string; day: number; todayDay: number; titles: Record<number, string>;
}) {
  return (
    <nav aria-label="Day of the week" className="grid grid-cols-7 gap-1">
      {WEEKDAYS.map((w, i) => {
        const d = i + 1, on = d === day;
        return (
          <Link key={w} href={`${base}?day=${d}`} aria-current={on ? "page" : undefined}
            className={`flex flex-col items-center rounded-lg border px-1 py-1.5 ${
              on ? "border-accent bg-accent-soft text-accent-ink" : "border-rule bg-surface text-ink-2 hover:border-accent"}`}>
            <span className="text-[12.5px] font-semibold">{w}{d === todayDay && <span aria-label="today"> •</span>}</span>
            <span className="w-full truncate text-center font-mono text-[9px] text-ink-3">{titles[d] ?? ""}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export const dayParam = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 7 ? n : fallback;
};
