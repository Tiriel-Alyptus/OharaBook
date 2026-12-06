/*
 * Service worker d'OharaBook : lecture hors ligne.
 * - Fichiers statiques (JS, CSS, images) : cache d'abord, mis en cache au passage.
 * - Pages : réseau d'abord ; sans réseau, la copie gardée lors du
 *   téléchargement d'un arc (caches « ohara-arc-* », voir src/lib/offline.ts).
 * Les requêtes de navigation interne de Next (RSC) échouent sans réseau :
 * Next recharge alors la page entière, qui est servie ici depuis le cache.
 */
const STATIC_CACHE = "ohara-static-v1";
const STATIC_PATHS = ["/_next/static/", "/_next/image", "/placeholders/", "/icons/"];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (STATIC_PATHS.some((p) => url.pathname.startsWith(p))) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, url));
  }
});

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request, url) {
  try {
    return await fetch(request);
  } catch {
    const hit = await caches.match(url.pathname);
    if (hit) return hit;
    return new Response(
      `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
      <title>Hors ligne</title><body style="background:#0a0a0a;color:#fff;font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center">
      <div><p style="font-size:1.5rem;font-weight:900">Pas de connexion</p>
      <p style="color:#9ca3af">Cette page n'a pas été téléchargée. Les arcs enregistrés pour la lecture hors ligne restent disponibles.</p></div>`,
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }
}
