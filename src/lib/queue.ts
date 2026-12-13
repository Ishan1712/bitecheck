"use client";
/* Offline write queue.
 *
 * The phone may be offline, the server may be unreachable, or the sign-in
 * cookie may have expired. A failed write must never be a lost meal — a
 * missing entry corrupts adaptive TDEE far worse than a wrong one, because the
 * app attributes the unexplained weight change to your metabolism.
 *
 * Every write carries a clientId, so replaying a queued entry is idempotent. */

// "thali" was the app's first name. Renaming the store would orphan writes still queued offline.
const DB = "thali-queue", STORE = "writes";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "clientId" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

const tx = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open();
  return new Promise<T>((res, rej) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
};

export type QueuedWrite = { clientId: string; body: unknown; queuedAt: number };

export const enqueue = (clientId: string, body: unknown) =>
  tx("readwrite", s => s.put({ clientId, body, queuedAt: Date.now() } satisfies QueuedWrite));

export const pending = () => tx<QueuedWrite[]>("readonly", s => s.getAll() as IDBRequest<QueuedWrite[]>);
const drop = (clientId: string) => tx("readwrite", s => s.delete(clientId));

/** POST, and fall back to the queue if the server can't be reached. */
export async function send(body: Record<string, unknown> & { clientId?: string }) {
  const clientId = body.clientId ?? crypto.randomUUID();
  const payload = { ...body, clientId };
  try {
    const r = await fetch("/api/log", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (r.status === 401) {
      // Signed out. The entry is fine — keep it, and it replays after sign-in.
      await enqueue(clientId, payload);
      return { ok: true as const, queued: true as const, result: null, signedOut: true as const };
    }
    if (!r.ok) {
      const { error } = await r.json().catch(() => ({ error: "That didn't save." }));
      throw new Error(error);
    }
    return { ok: true as const, queued: false as const, result: await r.json() };
  } catch (e) {
    // Network failure — queue it. A validation failure (4xx) is thrown above
    // with a real message and should NOT be queued, so re-check reachability.
    if (navigator.onLine && !(e instanceof TypeError)) throw e;
    await enqueue(clientId, payload);
    return { ok: true as const, queued: true as const, result: null };
  }
}

/** Replay everything that piled up. Safe to call repeatedly. */
export async function flush(): Promise<number> {
  let sent = 0;
  for (const w of await pending()) {
    try {
      const r = await fetch("/api/log", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(w.body),
      });
      // 401 = signed out: stop and keep everything until the next sign-in.
      if (r.status === 401) break;
      // Any other 4xx means the server understood and refused — retrying forever
      // won't help, so drop it rather than blocking the queue behind one bad row.
      if (r.ok || (r.status >= 400 && r.status < 500)) { await drop(w.clientId); sent++; }
    } catch { break; }   // still offline; try again on the next reconnect
  }
  return sent;
}
