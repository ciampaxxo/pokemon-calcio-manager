// Generato da tools/make-sw.py: non modificarlo a mano.
// Prima la rete per la pagina e il codice (così gli aggiornamenti arrivano), la cache per immagini e dati; offline tutto dalla cache.
const CACHE = 'pcm-862dc77e27a6';
const FILES = [
"./",
"index.html",
"manifest.webmanifest",
"css/style.css",
"js/analysis.js",
"js/app.js",
"js/comps.js",
"js/data.js",
"js/deals.js",
"js/dealui.js",
"js/draft.js",
"js/draftui.js",
"js/draw.js",
"js/engine.js",
"js/facilities.js",
"js/live.js",
"js/market.js",
"js/natui.js",
"js/patchnotes.js",
"js/pitch.js",
"js/rng.js",
"js/screens.js",
"js/season.js",
"js/store.js",
"js/trophies.js",
"js/ui.js",
"js/world.js",
"data/pokemon.json",
"data/sprites.json",
"data/followers/atlas0.png",
"data/followers/atlas1.png",
"data/followers/atlas2.png",
"data/followers/atlas3.png",
"data/followers/atlas4.png",
"data/followers/atlas5.png",
"data/followers/shiny0.png",
"data/followers/shiny1.png",
"data/followers/shiny2.png",
"data/followers/shiny3.png",
"data/followers/shiny4.png",
"data/followers/shiny5.png",
"icons/apple-touch-icon.png",
"icons/favicon-64.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/maskable-512.png"
];
self.addEventListener('install', e => {
  // cache: 'reload' scavalca la cache HTTP del browser, che potrebbe ridare i file della versione precedente
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pcm-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // i caratteri di Google: dalla cache se ci sono, altrimenti dalla rete e poi in cache
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(CACHE + '-font').then(c => c.match(req).then(r => r || fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('index.html')));
    return;
  }
  // il codice (js, css) prima dalla rete: così un aggiornamento si vede subito e non si mescolano versioni
  if (/\.(js|css)$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
