import Link from "next/link";
import { today, prettyDate } from "@/lib/date";

/** Unmissable when you're logging for a day that isn't today. */
export function NotToday({ date, base }: { date: string; base: string }) {
  if (date === today()) return null;
  return (
    <div className="flex items-center gap-3 rounded-lg border border-warn/40 bg-warn-soft px-3.5 py-2.5">
      <p className="flex-1 text-[13px] text-warn">
        You&rsquo;re logging for <strong>{prettyDate(date)}</strong>{date > today() ? " (a future day)" : ""} — not today.
      </p>
      <Link href={base} className="shrink-0 rounded-md bg-surface px-2.5 py-1 text-[12.5px] font-medium text-ink hover:text-accent-ink">
        Go to today
      </Link>
    </div>
  );
}
