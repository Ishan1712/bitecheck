"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const NAV = [
  { href: "/", label: "Today", dated: true },
  { href: "/train", label: "Training", dated: true },
  { href: "/diet", label: "Diet plan" },
  { href: "/workout", label: "Workout plan" },
  { href: "/snacks", label: "Snacks" },
  { href: "/body", label: "Weigh-in", dated: true },
  { href: "/trends", label: "Trends" },
  { href: "/history", label: "History" },
  { href: "/recipes", label: "Recipes" },
  { href: "/ingredients", label: "Ingredients" },
  { href: "/measures", label: "Measures" },
];

/** The day you're looking at travels with you between Today, Training and
 *  Weigh-in. Before, these links always went to today — so picking 9 Dec on
 *  Today and tapping Training quietly switched you to today's training. */
export function MainNav() {
  const path = usePathname();
  const d = useSearchParams().get("d");
  const active = (h: string) => h === "/" ? path === "/" : path.startsWith(h);
  return (
    <nav className="flex min-w-0 flex-1 gap-1 overflow-x-auto whitespace-nowrap pr-6 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_80%,transparent)]">
      {NAV.map(n => (
        <Link key={n.href} href={n.dated && d ? `${n.href}?d=${d}` : n.href}
          aria-current={active(n.href) ? "page" : undefined}
          className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium hover:bg-accent-soft hover:text-accent-ink ${
            active(n.href) ? "bg-accent-soft text-accent-ink" : "text-ink-2"}`}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

/** Static fallback while the URL is read (and for pages rendered without one). */
export function MainNavStatic() {
  return (
    <nav className="flex min-w-0 flex-1 gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
      {NAV.map(n => (
        <Link key={n.href} href={n.href} className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-ink-2">{n.label}</Link>
      ))}
    </nav>
  );
}

/** Always in reach — the menu above scrolls sideways on a phone, so Profile
 *  (weight, height, age…) gets its own button at the right of the bar. */
export function ProfileButton() {
  const on = usePathname().startsWith("/profile");
  return (
    <Link href="/profile" aria-label="Profile — weight, height, age" aria-current={on ? "page" : undefined}
      className={`ml-1.5 grid size-9 shrink-0 place-items-center rounded-full border ${
        on ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2 hover:border-accent hover:text-accent-ink"}`}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
      </svg>
    </Link>
  );
}
