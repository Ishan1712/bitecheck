"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { pending, flush } from "@/lib/queue";

/** Shows what's waiting, and flushes it the moment the server is reachable again. */
export function QueueFlusher() {
  const [n, setN] = useState(0);
  const router = useRouter();

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (!alive) return;
      const sent = await flush().catch(() => 0);
      const left = (await pending().catch(() => [])).length;
      if (!alive) return;
      setN(left);
      if (sent) router.refresh();
    };
    void tick();
    const id = setInterval(tick, 20_000);
    window.addEventListener("online", tick);
    return () => { alive = false; clearInterval(id); window.removeEventListener("online", tick); };
  }, [router]);

  if (!n) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-warn/40 bg-warn-soft px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-center">
      <p className="font-mono text-[11px] text-warn">
        {n} {n === 1 ? "entry" : "entries"} waiting on this phone — they save when you&rsquo;re online and signed in.{" "}
        <a href="/login?next=/" className="underline">Sign in</a>
      </p>
    </div>
  );
}
