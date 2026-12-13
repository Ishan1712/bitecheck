"use client";
import { useEffect, useRef, useState } from "react";
import { muscleShort } from "@/lib/muscles";

type Detail = {
  name: string; equipment: string | null; primary: string[]; secondary: string[];
  instructions: string[]; imageStart: string | null; imageEnd: string | null;
};

/** A thumbnail that opens the exercise full-size: start and end position,
 *  a "play" mode that alternates them to show the movement, and the steps. */
export function ExerciseThumb({ exerciseId, name, src, size = "size-14" }: {
  exerciseId: string; name: string; src: string | null; size?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState(false);
  const [play, setPlay] = useState(true);
  const [frame, setFrame] = useState(0);

  const open = async () => {
    ref.current?.showModal();
    if (d) return;
    try {
      const r = await fetch(`/api/exercise?id=${encodeURIComponent(exerciseId)}`);
      if (!r.ok) throw new Error();
      setD(await r.json());
    } catch { setErr(true); }
  };

  // Alternate start/end once a second while playing.
  useEffect(() => {
    if (!play || !d) return;
    const t = setInterval(() => setFrame(f => 1 - f), 900);
    return () => clearInterval(t);
  }, [play, d]);

  const close = () => ref.current?.close();
  const imgs = [d?.imageStart ?? src, d?.imageEnd ?? d?.imageStart ?? src].filter(Boolean) as string[];

  return (
    <>
      <button type="button" onClick={open} aria-label={`View ${name} full size`}
        className={`group relative ${size} shrink-0 overflow-hidden rounded-lg bg-surface-2`}>
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" loading="lazy" className="size-full object-cover" />
        )}
        <span className="absolute inset-x-0 bottom-0 bg-black/45 py-px text-center text-[9px] font-medium text-white opacity-90">
          view
        </span>
      </button>

      <dialog ref={ref} onClick={e => { if (e.target === ref.current) close(); }}
        className="m-auto max-h-[92dvh] w-[min(640px,94vw)] overflow-y-auto rounded-2xl border border-rule bg-surface p-0 text-ink backdrop:bg-black/70">
        <div className="sticky top-0 z-10 flex items-start gap-3 border-b border-rule bg-surface px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold leading-tight">{name}</h2>
            {d && (
              <p className="text-[12.5px] text-ink-3">
                {d.primary.map(muscleShort).join(", ")}
                {d.secondary.length > 0 && <> · also {d.secondary.map(muscleShort).join(", ")}</>}
                {d.equipment && <> · {d.equipment}</>}
              </p>
            )}
          </div>
          <button type="button" onClick={close} aria-label="Close"
            className="size-9 shrink-0 rounded-full border border-rule text-[18px] leading-none text-ink-2 hover:border-accent">×</button>
        </div>

        <div className="flex flex-col gap-3 p-4">
          {err && <p className="text-[13px] text-risk">Couldn&rsquo;t load the details — check the connection.</p>}

          {imgs.length > 0 && (play && d ? (
            <figure className="flex flex-col items-center gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgs[frame % imgs.length]} alt={`${name}, ${frame ? "end" : "start"} position`}
                className="w-full rounded-xl bg-surface-2 object-contain" />
              <figcaption className="text-[12px] text-ink-3">{frame ? "End" : "Start"} position</figcaption>
            </figure>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {imgs.map((u, i) => (
                <figure key={i} className="flex flex-col items-center gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt={`${name}, ${i ? "end" : "start"} position`} className="w-full rounded-xl bg-surface-2 object-contain" />
                  <figcaption className="text-[12px] text-ink-3">{i ? "End" : "Start"} position</figcaption>
                </figure>
              ))}
            </div>
          ))}

          {d && imgs.length > 1 && (
            <div className="grid grid-cols-2 gap-1 self-center rounded-lg bg-surface-2 p-1">
              <button type="button" onClick={() => setPlay(true)}
                className={`rounded-md px-4 py-1.5 text-[13px] ${play ? "bg-surface font-medium shadow-sm" : "text-ink-2"}`}>Play motion</button>
              <button type="button" onClick={() => setPlay(false)}
                className={`rounded-md px-4 py-1.5 text-[13px] ${!play ? "bg-surface font-medium shadow-sm" : "text-ink-2"}`}>Both photos</button>
            </div>
          )}

          {d && d.instructions.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="font-display text-base font-semibold">How to do it</h3>
              <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[13.5px] leading-relaxed text-ink-2">
                {d.instructions.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </section>
          )}
          {!d && !err && <p className="text-center text-[13px] text-ink-3">Loading…</p>}
        </div>
      </dialog>
    </>
  );
}
