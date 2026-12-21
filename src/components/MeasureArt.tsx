import type { Shape } from "@/lib/measures";

/** Drawn containers. Drinkware and bowls are scaled to each other by the
 *  cube root of volume — a 350 ml glass is drawn full size, a 100 ml chai
 *  cup about two-thirds as tall — so the pictures compare the way the real
 *  things do. Spoons are drawn at their own (much larger) scale, tablespoon
 *  ~1.44× the teaspoon, since true scale would make them invisible. */
export function MeasureArt({ shape, ml, tint = "var(--accent)", size = 72, showMl = true }: {
  shape: Shape; ml: number; tint?: string; size?: number; showMl?: boolean;
}) {
  const spoon = shape === "spoon-tsp" || shape === "spoon-tbsp";
  // 0.7 fits the tallest shape (a 350 ml glass, 110 units) under the ml label.
  const s = spoon ? (shape === "spoon-tbsp" ? 1 : 0.69) : 0.7 * Math.cbrt(Math.min(ml, 600) / 350);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${ml} ml`}>
      <g transform={`translate(50 ${spoon ? 50 : 97}) scale(${Math.max(0.32, s)})`}>
        {DRAW[shape](tint)}
      </g>
      {showMl && (
        <text x={50} y={spoon ? 94 : 13} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--ink-2)"
          className="font-mono">{ml} ml</text>
      )}
    </svg>
  );
}

const line = { fill: "none", stroke: "var(--ink-2)", strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const steel = "var(--surface-2)";

/* Each shape is drawn with its base at y=0, rising to negative y. */
const DRAW: Record<Shape, (tint: string) => React.ReactNode> = {
  chai: t => (<>
    <path d="M-17,-58 L-13,0 L13,0 L17,-58 Z" fill="var(--surface)" />
    <path d="M-16,-44 L-13,0 L13,0 L16,-44 Z" fill={t} opacity={0.85} />
    <path d="M-17,-58 L-13,0 L13,0 L17,-58" {...line} />
    {[-10, 0, 10].map(x => <line key={x} x1={x * 1.4} y1={-54} x2={x} y2={-4} stroke="var(--ink-3)" strokeWidth={0.8} opacity={0.5} />)}
  </>),
  cup: t => (<>
    <ellipse cx={0} cy={-2} rx={36} ry={5} fill={steel} stroke="var(--ink-3)" strokeWidth={1.5} />
    <path d="M-28,-52 Q-26,-6 0,-6 Q26,-6 28,-52 Z" fill="var(--surface)" />
    <path d="M-27,-40 Q-25,-6 0,-6 Q25,-6 27,-40 Z" fill={t} opacity={0.85} />
    <path d="M-28,-52 Q-26,-6 0,-6 Q26,-6 28,-52 Z" {...line} />
    <path d="M27,-44 Q44,-42 38,-26 Q34,-18 22,-18" {...line} />
  </>),
  mug: t => (<>
    <rect x={-26} y={-74} width={52} height={74} rx={5} fill="var(--surface)" />
    <rect x={-26} y={-60} width={52} height={60} rx={5} fill={t} opacity={0.85} />
    <rect x={-26} y={-74} width={52} height={74} rx={5} {...line} />
    <path d="M26,-60 Q46,-60 46,-40 Q46,-20 26,-20" {...line} strokeWidth={4} />
  </>),
  tumbler: t => (<>
    <defs>
      <linearGradient id="steel" x1="0" x2="1">
        <stop offset="0" stopColor="#b8c2c0" /><stop offset="0.45" stopColor="#eef2f1" /><stop offset="1" stopColor="#9aa5a3" />
      </linearGradient>
    </defs>
    <path d="M-24,-86 L-19,0 L19,0 L24,-86 Z" fill="url(#steel)" />
    <path d="M-24,-86 L-19,0 L19,0 L24,-86" {...line} />
    <ellipse cx={0} cy={-86} rx={24} ry={4} fill={t} opacity={0.85} stroke="var(--ink-2)" strokeWidth={1.5} />
  </>),
  glass: t => (<>
    <path d="M-22,-110 L-18,0 L18,0 L22,-110 Z" fill="var(--surface)" />
    <path d="M-21,-92 L-18,0 L18,0 L21,-92 Z" fill={t} opacity={0.75} />
    <path d="M-22,-110 L-18,0 L18,0 L22,-110" {...line} />
    <line x1={-14} y1={-100} x2={-12} y2={-10} stroke="#fff" strokeWidth={2} opacity={0.6} />
  </>),
  katori: t => (<>
    <path d="M-38,-34 Q-36,0 0,0 Q36,0 38,-34 Z" fill="url(#steelk)" />
    <defs>
      <linearGradient id="steelk" x1="0" x2="1">
        <stop offset="0" stopColor="#b8c2c0" /><stop offset="0.5" stopColor="#eef2f1" /><stop offset="1" stopColor="#9aa5a3" />
      </linearGradient>
    </defs>
    <ellipse cx={0} cy={-31} rx={35} ry={6} fill={t} opacity={0.9} />
    <path d="M-38,-34 Q-36,0 0,0 Q36,0 38,-34" {...line} />
    <ellipse cx={0} cy={-34} rx={38} ry={7} {...line} />
  </>),
  bottle: t => (<>
    <path d="M-8,-120 L8,-120 L8,-104 Q22,-96 22,-80 L22,-4 Q22,0 18,0 L-18,0 Q-22,0 -22,-4 L-22,-80 Q-22,-96 -8,-104 Z" fill="var(--surface)" />
    <path d="M-22,-70 L22,-70 L22,-4 Q22,0 18,0 L-18,0 Q-22,0 -22,-4 Z" fill={t} opacity={0.75} />
    <path d="M-8,-120 L8,-120 L8,-104 Q22,-96 22,-80 L22,-4 Q22,0 18,0 L-18,0 Q-22,0 -22,-4 L-22,-80 Q-22,-96 -8,-104 Z" {...line} />
  </>),
  "spoon-tsp": t => spoon(t),
  "spoon-tbsp": t => spoon(t),
};

/* A measuring spoon seen from above, bowl filled level. */
function spoon(t: string) {
  return (<>
    <rect x={10} y={-5} width={44} height={10} rx={5} fill={steel} stroke="var(--ink-2)" strokeWidth={2} />
    <ellipse cx={-14} cy={0} rx={26} ry={20} fill={steel} stroke="var(--ink-2)" strokeWidth={2} />
    <ellipse cx={-14} cy={0} rx={21} ry={15.5} fill={t} opacity={0.9} />
  </>);
}

/** Colour of the stuff being measured. */
export function tintFor(id: string) {
  if (id === "coffee") return "#b07a4a";
  if (id === "toned-milk") return "#f4ecdc";
  if (id === "groundnut-oil") return "#e8c25a";
  if (id === "ghee") return "#f2d16b";
  if (id === "sugar") return "#ffffff";
  if (id.includes("pb")) return "#b9814a";
  if (id === "sambar") return "#c8742e";
  if (id.startsWith("dal-")) return "#e3b23c";
  if (id === "chutney-coconut") return "#eef0dc";
  if (id === "curd") return "#fbf8f0";
  if (id === "chole") return "#b8692e";
  return "#9fd3e6";
}
