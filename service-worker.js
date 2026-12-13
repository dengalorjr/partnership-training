const CACHE_NAME = "connect-platform-v5";
const APP_SHELL = ["./", "./index.html", "./exam-builder.html", "./manifest.json", "./css/style.css", "./css/platform.css",
  "./js/exam-manager.js", "./js/translations.js", "./js/scoring.js", "./js/whatsapp.js", "./js/image-generator.js", "./js/app.js",
  "./data/exams-index.json", "./assets/community-network.svg",
  "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/icon-maskable-192.png", "./assets/icons/icon-maskable-512.png", "./assets/icons/apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    try { // precache every exam listed in the index
      const idx = await (await fetch("./data/exams-index.json", { cache: "no-cache" })).json();
      await Promise.all((idx.exams || []).map(e => cache.add("./data/exams/" + e.file).catch(() => {})));
    } catch (e) {}
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const req = event.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== self.location.origin) return;
  const save = res => { if (res && res.status === 200) { const c = res.clone(); caches.open(CACHE_NAME).then(k => k.put(req, c)); } return res; };
  if (url.pathname.includes("/data/")) { // exams: network first so edits appear quickly, cache when offline
    event.respondWith(fetch(req).then(save).catch(() => caches.match(req)));
    return;
  }
  event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(save).catch(() => caches.match("./index.html"))));
});
