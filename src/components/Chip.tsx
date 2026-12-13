const MAP = {
  measured:  "bg-ok-soft text-ok",
  estimated: "bg-warn-soft text-warn",
  guess:     "bg-risk-soft text-risk",
} as const;

export function Chip({ c }: { c: keyof typeof MAP }) {
  return (
    <span className={`rounded px-1.5 py-px font-mono text-[9px] uppercase tracking-wider ${MAP[c]}`}>
      {c}
    </span>
  );
}
