import Link from "next/link";
import { libraryIndex, sessionContents, type LibraryRow } from "@/lib/train";
import { AddToSession } from "@/components/AddToSession";
import { ExerciseThumb } from "@/components/ExerciseViewer";
import { exerciseImg } from "@/lib/format";
import { REGIONS, MUSCLE_LABEL, COMMON, LIFTING_CATEGORIES, muscleShort, regionOf } from "@/lib/muscles";

export const dynamic = "force-dynamic";

type SP = { q?: string; muscle?: string; equipment?: string; all?: string; session?: string; d?: string };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function LibraryPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [lib, sess] = await Promise.all([
    libraryIndex(),
    sp.session ? sessionContents(sp.session) : Promise.resolve(null),
  ]);
  const session = sess && sp.session ? { id: sp.session, ...sess } : null;
  const date = sp.d ?? session?.date ?? "";

  /** Build a link that keeps the session context and changes the rest. */
  const href = (patch: Partial<SP>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ session: sp.session, d: sp.d, ...patch })) if (v) p.set(k, v);
    return `/train/library?${p}`;
  };

  const lifting = (e: LibraryRow) => LIFTING_CATEGORIES.includes(e.libCategory ?? "");
  const q = sp.q?.trim().toLowerCase();
  const back = session ? `/train?d=${date}` : "/train";

  return (
    <div className={`flex flex-col gap-4 ${session ? "pb-16" : ""}`}>
      <header>
        <Link href={sp.muscle || q ? href({}) : back} className="text-[13px] text-ink-3 hover:text-accent-ink">
          ← {sp.muscle || q ? "All muscles" : "Training"}
        </Link>
        <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight">
          {sp.muscle ? MUSCLE_LABEL[sp.muscle] ?? cap(sp.muscle) : q ? `“${sp.q}”` : "Exercises"}
        </h1>
        {session && (
          <p className="mt-0.5 text-[13px] text-ink-2">
            Adding to your weights session · {session.exerciseIds.size} exercise{session.exerciseIds.size === 1 ? "" : "s"} so far
          </p>
        )}
      </header>

      <form action="/train/library" className="flex gap-2">
        {sp.session && <input type="hidden" name="session" value={sp.session} />}
        {sp.d && <input type="hidden" name="d" value={sp.d} />}
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search — leg press, curl, row…" aria-label="Search exercises"
          className="min-w-0 flex-1 rounded-lg border border-rule bg-surface px-3 py-2.5 text-[16px]" />
        <button className="rounded-lg bg-accent px-4 py-2.5 text-[14px] font-semibold text-white">Search</button>
      </form>

      {q ? (
        <SearchResults rows={lib.filter(e => e.name.toLowerCase().includes(q)).slice(0, 80)} session={session} />
      ) : sp.muscle ? (
        <MuscleView muscle={sp.muscle} lib={lib} lifting={lifting} sp={sp} href={href} session={session} />
      ) : (
        <RegionGrid lib={lib} lifting={lifting} href={href} session={session} />
      )}

      {session && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-surface/95 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur">
          <Link href={back}
            className="mx-auto block max-w-3xl rounded-lg bg-accent py-3 text-center text-[14.5px] font-semibold text-white">
            Done — back to session ({session.exerciseIds.size})
          </Link>
        </div>
      )}
    </div>
  );
}

type Session = { id: string; exerciseIds: Set<string> } | null;

/* ── 1. pick a muscle ─────────────────────────────────────────── */
function RegionGrid({ lib, lifting, href, session }: {
  lib: LibraryRow[]; lifting: (e: LibraryRow) => boolean; href: (p: Partial<SP>) => string; session: Session;
}) {
  const count = (m: string) => lib.filter(e => lifting(e) && e.muscles.includes(m)).length;
  const inSession = (m: string) => session ? lib.filter(e => session.exerciseIds.has(e.id) && e.muscles.includes(m)).length : 0;
  return (
    <div className="flex flex-col gap-4">
      {REGIONS.filter(r => r.muscles.some(m => count(m) > 0)).map(r => (
        <section key={r.key} className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-semibold">{r.label}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {r.muscles.filter(m => count(m) > 0).map(m => {
              const n = inSession(m);
              return (
                <Link key={m} href={href({ muscle: m })}
                  className={`flex flex-col rounded-xl border px-3.5 py-3 hover:border-accent ${
                    n ? "border-ok/50 bg-ok-soft" : "border-rule bg-surface"}`}>
                  <span className="text-[14.5px] font-medium">{muscleShort(m)}</span>
                  <span className="text-[12px] text-ink-3">
                    {n ? <span className="text-ok">{n} added · </span> : null}{count(m)} exercises
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ── 2. one muscle: common first, then the rest ───────────────── */
function MuscleView({ muscle, lib, lifting, sp, href, session }: {
  muscle: string; lib: LibraryRow[]; lifting: (e: LibraryRow) => boolean;
  sp: SP; href: (p: Partial<SP>) => string; session: Session;
}) {
  const region = regionOf(muscle);
  const showAll = sp.all === "1";
  const mine = lib.filter(e => e.muscles.includes(muscle) && (showAll || lifting(e)));
  const byId = new Map(lib.map(e => [e.id, e]));
  const equip = sp.equipment;
  const keep = (e: LibraryRow) => !equip || (e.equipment ?? "body only") === equip;

  const common = (COMMON[muscle] ?? []).map(id => byId.get(id)).filter((e): e is LibraryRow => !!e && keep(e));
  const commonIds = new Set(common.map(e => e.id));
  const rest = mine.filter(e => !commonIds.has(e.id) && keep(e));
  const equipments = [...new Set(mine.map(e => e.equipment ?? "body only"))].sort();

  return (
    <div className="flex flex-col gap-4">
      {region && region.muscles.length > 1 && (
        <nav className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]" aria-label={`${region.label} muscles`}>
          {region.muscles.map(m => (
            <Link key={m} href={href({ muscle: m })}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] ${
                m === muscle ? "border-accent bg-accent text-white" : "border-rule bg-surface text-ink-2 hover:border-accent"}`}>
              {muscleShort(m)}
            </Link>
          ))}
        </nav>
      )}

      {equipments.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          <Link href={href({ muscle, all: sp.all })}
            className={`rounded-md border px-2.5 py-1 text-[12.5px] ${!equip ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}>
            Any equipment
          </Link>
          {equipments.map(x => (
            <Link key={x} href={href({ muscle, all: sp.all, equipment: x === equip ? undefined : x })}
              className={`rounded-md border px-2.5 py-1 text-[12.5px] ${x === equip ? "border-accent bg-accent-soft text-accent-ink" : "border-rule text-ink-2"}`}>
              {cap(x)}
            </Link>
          ))}
        </div>
      )}

      {common.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-semibold">Common</h2>
          <ExerciseList rows={common} session={session} />
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg font-semibold">
          {common.length ? "More" : "All"} {muscleShort(muscle).toLowerCase()} exercises
          <span className="ml-1.5 text-[13px] font-normal text-ink-3">{rest.length}</span>
        </h2>
        {rest.length
          ? <ExerciseList rows={rest} session={session} />
          : <p className="text-[13px] text-ink-3">Nothing else with that equipment.</p>}
        <Link href={href({ muscle, equipment: equip, all: showAll ? undefined : "1" })}
          className="self-start text-[13px] text-accent-ink underline">
          {showAll ? "Hide stretches and jumps" : "Show stretches and jumps too"}
        </Link>
      </section>
    </div>
  );
}

/* ── 3. search ────────────────────────────────────────────────── */
function SearchResults({ rows, session }: { rows: LibraryRow[]; session: Session }) {
  return rows.length
    ? <ExerciseList rows={rows} session={session} showMuscle />
    : <p className="rounded-lg border border-rule bg-surface px-4 py-8 text-center text-[13.5px] text-ink-2">No exercise matches that.</p>;
}

function ExerciseList({ rows, session, showMuscle }: { rows: LibraryRow[]; session: Session; showMuscle?: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {rows.map(e => (
        <li key={e.id} className="flex items-center gap-3 rounded-xl border border-rule bg-surface p-2.5">
          <ExerciseThumb exerciseId={e.id} name={e.name} src={exerciseImg(e.imageStart)} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[14px] font-medium leading-snug">{e.name}</span>
            <span className="truncate text-[12px] text-ink-3">
              {showMuscle && e.muscles[0] ? `${muscleShort(e.muscles[0])} · ` : ""}{cap(e.equipment ?? "body only")}
            </span>
          </div>
          {session && <AddToSession sessionId={session.id} exerciseId={e.id} added={session.exerciseIds.has(e.id)} />}
        </li>
      ))}
    </ul>
  );
}
