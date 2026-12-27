/*
 * SafeGolf golfbilskjerm – lagring på nettbrettet (service worker).
 *
 * Mål: spare mobildata. 3D-modellene av hullene, bilder, fonter og appens egne filer lastes ned én gang
 * (helst på Wi-Fi ved klubbhuset) og hentes deretter fra nettbrettet. Ute på banen går mobildata da bare
 * til det som endrer seg: posisjoner, status, meldinger – og kamerabilder når noen åpner kameraet.
 *
 * Oppdatere en 3D-modell eller andre lagrede filer: øk VERSION, så hentes alt på nytt neste gang.
 */
const VERSION = "v2";
const STATIC = `safegolf-static-${VERSION}`;
const PAGES = `safegolf-pages-${VERSION}`;

/** Filer som ikke endrer seg mellom versjoner: hentes fra nettbrettet først. */
const CACHE_FIRST = [/^\/courses\//, /^\/shop\//, /^\/fonts\//, /^\/brand\//, /^\/icons\//, /^\/_next\/static\//];
/** Film strømmes med delvise svar og lagres ikke. */
const SKIP = /\.(mp4|webm|mov)$/i;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("safegolf-") && !k.endsWith(`-${VERSION}`)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

/** 3D-modellen åpnes med tilstand i adressen (?spillere=…). Det er samme fil, så spørringen ses bort fra. */
const cacheKey = (url) => (url.pathname.endsWith(".html") ? url.origin + url.pathname : url.href);

async function cacheFirst(request) {
  const url = new URL(request.url);
  const cache = await caches.open(STATIC);
  const hit = await cache.match(cacheKey(url));
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.status === 200) await cache.put(cacheKey(url), response.clone());
  return response;
}

/** Selve siden: nettet først (så nye versjoner kommer inn), nettbrettets kopi når det ikke er dekning. */
async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (e) {
    const hit = (await cache.match(request)) ?? (await cache.match("/"));
    if (hit) return hit;
    throw e;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || SKIP.test(url.pathname) || request.headers.has("range")) return;
  if (CACHE_FIRST.some((re) => re.test(url.pathname))) event.respondWith(cacheFirst(request));
  else if (request.mode === "navigate") event.respondWith(networkFirst(request));
});

/** Henter en fil til lageret. For 3D-modeller (.html) hentes også skriptene modellen bruker. */
async function precache(path) {
  const url = new URL(path, self.location.origin);
  if (url.origin !== self.location.origin || SKIP.test(url.pathname)) return;
  const cache = await caches.open(STATIC);
  if (await cache.match(cacheKey(url))) return;
  const response = await fetch(url.href);
  if (!response.ok) return;
  await cache.put(cacheKey(url), response.clone());
  if (url.pathname.endsWith(".html")) {
    const html = await response.text();
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => new URL(m[1], url).pathname);
    await Promise.all(scripts.map((s) => precache(s).catch(() => {})));
  }
}

/** Henter en side og filene den trenger, så appen kan bytte side og starte på nytt uten dekning. */
async function precachePage(path) {
  const url = new URL(path, self.location.origin);
  if (url.origin !== self.location.origin) return;
  const response = await fetch(url.href);
  if (!response.ok) return;
  await (await caches.open(PAGES)).put(url.href, response.clone());
  const files = new Set([...(await response.text()).matchAll(/\/_next\/static\/[^"'\\ )]+/g)].map((m) => m[0]));
  await Promise.all([...files].map((f) => precache(f).catch(() => {})));
}

// Appen sender listen over banens filer (3D-modeller, bilder) når den starter.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "safegolf:precache" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      const results = await Promise.allSettled([...data.urls.map((u) => precache(u)), ...(Array.isArray(data.pages) ? data.pages : []).map((p) => precachePage(p))]);
      const failed = results.filter((r) => r.status === "rejected").length;
      event.source?.postMessage({ type: "safegolf:precached", total: data.urls.length, failed });
    })(),
  );
});
