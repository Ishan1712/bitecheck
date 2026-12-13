export const CONF = {
  measured:  { label:"measured",  cls:"bg-ok-soft text-ok" },
  estimated: { label:"estimated", cls:"bg-warn-soft text-warn" },
  guess:     { label:"guess",     cls:"bg-risk-soft text-risk" },
} as const;

export const METHOD: Record<string,string> = {
  pan_fry:"pan", air_fry:"air fryer", deep_fry:"deep fried", boil:"boiled",
  pressure_cook:"pressure", roast:"roast", steam:"steamed", tawa:"tawa", raw:"raw",
};

export const g  = (n:number) => `${Math.round(n)} g`;
export const kc = (n:number) => Math.round(n).toLocaleString();
export const p1 = (n:number) => n.toFixed(1);

/** Exercise form images. The database stores "/exercises/<folder>/0.jpg".
 *  On Vercel there's no 98 MB public/exercises folder, so images come straight
 *  from the free-exercise-db repository on GitHub. Locally, after
 *  `npm run db:exercises` has downloaded them, set
 *  NEXT_PUBLIC_EXERCISE_IMG_BASE=/exercises to serve your own copies. */
const IMG_BASE = (process.env.NEXT_PUBLIC_EXERCISE_IMG_BASE
  ?? "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises").replace(/\/$/, "");
export const exerciseImg = (stored: string | null | undefined) =>
  stored ? `${IMG_BASE}/${stored.replace(/^\/exercises\//, "")}` : null;
