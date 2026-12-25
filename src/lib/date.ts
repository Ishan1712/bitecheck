/* Calendar dates are YYYY-MM-DD strings in YOUR time zone, not the server's.
 *
 * On Vercel the server clock is UTC, which would file a 1am IST snack under
 * yesterday. So "today" is always read in NEXT_PUBLIC_BITECHECK_TZ (default Asia/Kolkata),
 * and every other date operation is pure calendar arithmetic done in UTC,
 * where no DST or offset can shift a day. */
const TZ = process.env.NEXT_PUBLIC_BITECHECK_TZ ?? "Asia/Kolkata";

const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

/** Calendar date of an instant, in the app's time zone — a 10pm dinner lands on today. */
export const today = (d = new Date()) => ymd.format(d);   // en-CA formats as YYYY-MM-DD

const parse = (iso: string) => { const [y,m,d] = iso.split("-").map(Number); return Date.UTC(y, m-1, d); };
const fmt = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const shiftDate = (iso: string, days: number) => fmt(parse(iso) + days * 86400_000);

/** Whole days from a to b (b − a). */
export const daysBetween = (a: string, b: string) => Math.round((parse(b) - parse(a)) / 86400_000);

export const prettyDate = (iso: string) => {
  const t = today();
  if (iso === t) return "Today";
  if (iso === shiftDate(t, -1)) return "Yesterday";
  return new Date(parse(iso)).toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short", timeZone:"UTC" });
};

/** Short "12 Dec" label for chart axes and week rows. */
export const shortDate = (iso: string) =>
  new Date(parse(iso)).toLocaleDateString("en-IN", { day:"numeric", month:"short", timeZone:"UTC" });

/** Meal times: breakfast 10am · lunch 3pm · dinner 10pm, snacks between.
 *  Runs in the browser, so the phone's own clock is the right one. */
export function mealForNow(d = new Date()): "breakfast"|"lunch"|"dinner"|"snack" {
  const h = d.getHours() + d.getMinutes()/60;
  if (h >=  7   && h < 12.5) return "breakfast";
  if (h >= 12.5 && h < 17.5) return "lunch";
  if (h >= 19   && h < 24)   return "dinner";
  return "snack";
}

/** Monday of the week containing `iso`. Training frequency is counted per
 *  calendar week because the 5-day requirement is a weekly average. */
export function weekStart(iso: string): string {
  const dow = new Date(parse(iso)).getUTCDay();     // 0 = Sunday
  return shiftDate(iso, -((dow + 6) % 7));
}

/** 1 = Monday … 7 = Sunday, for a YYYY-MM-DD date. */
export const weekdayOf = (iso: string) => ((new Date(parse(iso)).getUTCDay() + 6) % 7) + 1;
export const WEEKDAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] as const;
