import { daysBetween, shiftDate, shortDate } from "@/lib/date";

type Point = { date: string; kg: number; avg: number; n: number };

/** Raw readings as faint dots, the 7-day average as the line you read, the
 *  goal as a dashed rule, and the plan's 0.41 kg/week as a faint guide from
 *  the first reading. Plain SVG, rendered on the server — no chart library,
 *  no client JavaScript, works offline from the cached page. */
export function WeightChart({ points, goalKg, plannedRate }: {
  points: Point[]; goalKg: number | null; plannedRate: number;
}) {
  if (points.length < 2) {
    return (
      <div className="rounded-xl border border-rule bg-surface px-4 py-10 text-center text-[13px] text-ink-2">
        The chart appears after your second weigh-in.
      </div>
    );
  }

  const W = 640, H = 220, L = 40, R = 12, T = 12, B = 26;
  const first = points[0].date, last = points.at(-1)!.date;
  const spanDays = Math.max(daysBetween(first, last), 7);
  const planEnd = points[0].avg + plannedRate / 7 * spanDays;

  const ys = [...points.flatMap(p => [p.kg, p.avg]), planEnd, ...(goalKg != null ? [goalKg] : [])];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max(0.4, (hi - lo) * 0.08);
  lo = Math.floor((lo - pad) * 2) / 2; hi = Math.ceil((hi + pad) * 2) / 2;

  const x = (d: string) => L + daysBetween(first, d) / spanDays * (W - L - R);
  const y = (kg: number) => T + (hi - kg) / (hi - lo) * (H - T - B);

  const step = hi - lo > 8 ? 2 : hi - lo > 4 ? 1 : 0.5;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(+v.toFixed(1));

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map(f => shiftDate(first, Math.round(f * spanDays)));
  const avgPath = points.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.avg).toFixed(1)}`).join("");

  return (
    <figure className="rounded-xl border border-rule bg-surface p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img"
        aria-label={`Weight from ${points[0].kg} kg on ${first} to ${points.at(-1)!.kg} kg on ${last}`}>
        {ticks.map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--rule)" strokeWidth={1} />
            <text x={L - 6} y={y(v) + 3.5} textAnchor="end" fontSize={10} fill="var(--ink-3)"
              className="font-mono">{v}</text>
          </g>
        ))}
        {xTicks.map(d => (
          <text key={d} x={x(d)} y={H - 8} textAnchor="middle" fontSize={10} fill="var(--ink-3)"
            className="font-mono">{shortDate(d)}</text>
        ))}

        {goalKg != null && goalKg >= lo && goalKg <= hi && (
          <g>
            <line x1={L} x2={W - R} y1={y(goalKg)} y2={y(goalKg)} stroke="var(--ok)" strokeWidth={1.25} strokeDasharray="5 4" />
            <text x={W - R} y={y(goalKg) - 4} textAnchor="end" fontSize={10} fill="var(--ok)" className="font-mono">
              goal {goalKg.toFixed(1)}
            </text>
          </g>
        )}

        <line x1={x(first)} y1={y(points[0].avg)} x2={x(shiftDate(first, spanDays))} y2={y(planEnd)}
          stroke="var(--ink-3)" strokeWidth={1} strokeDasharray="2 4" />

        {points.map(p => (
          <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r={2.6} fill="var(--ink-3)" opacity={0.55}>
            <title>{`${p.date}: ${p.kg} kg (7-day avg ${p.avg.toFixed(1)}, ${p.n} reading${p.n === 1 ? "" : "s"})`}</title>
          </circle>
        ))}
        <path d={avgPath} fill="none" stroke="var(--accent)" strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <figcaption className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 px-1 font-mono text-[10px] text-ink-3">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-accent" />7-day average</span>
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-ink-3 opacity-60" />each weigh-in</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t border-dashed border-ink-3" />plan: {Math.abs(plannedRate).toFixed(2)} kg/week</span>
      </figcaption>
    </figure>
  );
}
