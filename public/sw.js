/* bitecheck service worker.
 *
 * Phones lose signal. Two jobs: keep the shell openable offline, and never let
 * a navigation failure look like data loss — the write queue in IndexedDB owns
 * durability.
 *
 * Only real pages are cached: a redirect (to /login when signed out) or an
 * error page must never be stored as "/" and shown offline. */

const SHELL = "bitecheck-shell-v1";
const PRECACHE = ["/", "/body", "/trends", "/recipes", "/manifest.webmanifest"];

const cacheable = res => res && res.ok && !res.redirected && res.type === "basic";

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(SHELL)
      .then(c => Promise.all(PRECACHE.map(u =>
        fetch(u).then(res => cacheable(res) ? c.put(u, res) : null).catch(() => null))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== SHELL).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;                       // writes go through the queue
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;               // never serve stale food data

  // Static build output is content-hashed — cache first, it can't go stale.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(hit => hit ?? fetch(request).then(res => {
        if (cacheable(res)) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(request, copy)); }
        return res;
      })),
    );
    return;
  }

  // Pages: network first so the day's log is fresh, cache as the fallback.
  event.respondWith(
    fetch(request)
      .then(res => {
        if (cacheable(res)) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(request, copy)); }
        return res;
      })
      .catch(() => caches.match(request).then(hit => hit ?? caches.match("/"))),
  );
});
