"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** Add / remove an exercise from the open session without leaving the
 *  library. Adding pre-fills last time's sets. Removing deletes that
 *  exercise's sets, so it takes a second tap to confirm. */
export function AddToSession({ sessionId, exerciseId, added }: {
  sessionId: string; exerciseId: string; added: boolean;
}) {
  const [busy, start] = useTransition();
  const [isIn, setIn] = useState(added);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState(false);
  const router = useRouter();

  // An unanswered "Remove?" quietly goes back to "Added ✓".
  useEffect(() => {
    if (!confirm) return;
    const t = setTimeout(() => setConfirm(false), 3000);
    return () => clearTimeout(t);
  }, [confirm]);

  const call = (body: object, next: boolean) => start(async () => {
    setErr(false);
    const r = await fetch("/api/train", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    }).catch(() => null);
    if (r?.status === 401) { window.location.href = "/login"; return; }
    if (!r?.ok) { setErr(true); return; }
    setIn(next); setConfirm(false);
    router.refresh();
  });

  const base = "w-[5.5rem] shrink-0 rounded-lg py-2 text-center text-[13px] font-semibold disabled:opacity-50";

  if (!isIn) {
    return (
      <button type="button" disabled={busy}
        onClick={() => call({ op: "sets", sessionId, exerciseId, prefill: true }, true)}
        className={`${base} text-white ${err ? "bg-risk" : "bg-accent"}`}>
        {busy ? "…" : err ? "Retry" : "Add"}
      </button>
    );
  }
  return confirm ? (
    <button type="button" disabled={busy} aria-label="Confirm: remove from session"
      onClick={() => call({ op: "exercise-remove", sessionId, exerciseId }, false)}
      className={`${base} bg-risk text-white`}>
      {busy ? "…" : "Remove?"}
    </button>
  ) : (
    <button type="button" onClick={() => setConfirm(true)} aria-label="Added — tap to remove from session"
      className={`${base} bg-ok-soft font-medium text-ok hover:bg-risk-soft hover:text-risk`}>
      {err ? "Retry" : "Added ✓"}
    </button>
  );
}
