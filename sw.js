/* Service worker: rede primeiro, cache como reserva (o app abre sem internet dentro do shopping). */
const CACHE = "gallomapa-v27";
const ASSETS = ["./", "index.html", "core.js", "camera.js", "regiao.js", "regiao-dados.js", "qr.js", "extras.js", "fuse.min.js", "config.js", "lojas-data.js", "fonts/archivo-latin.woff2", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {})); self.skipWaiting(); });
/* os dois mapas moram no mesmo endereço (github.io): só apaga versões antigas deste */
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("gallomapa-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin !== location.origin) return;
  /* sinal fraco no shopping: espera a rede até 3 s; depois disso usa o que está guardado (e a rede segue atualizando o cache) */
  const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : null));
  const net = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; });
  e.respondWith(new Promise(resolve => {
    let done = false; const fin = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => fromCache().then(fin), 3000);
    net.then(r => { clearTimeout(t); fin(r); }).catch(() => { clearTimeout(t); fromCache().then(r => { if (r) fin(r); else if (!done) { done = true; resolve(Response.error()); } }); });
  }));
});
