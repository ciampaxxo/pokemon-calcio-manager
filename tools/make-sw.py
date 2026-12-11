"""Scrive sw.js: il service worker che rende il gioco giocabile offline.
La versione della cache è l'impronta dei file: cambia da sola a ogni modifica, così il telefono scarica
la versione nuova. Va rilanciato dopo ogni modifica ai file del gioco:  python3 tools/make-sw.py"""
import hashlib, os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = ['./', 'index.html', 'manifest.webmanifest']
for d in ('css', 'js', 'data', 'icons'):
    for dp, _, fs in os.walk(os.path.join(ROOT, d)):
        for f in sorted(fs): files.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/'))
h = hashlib.sha256()
for f in files[1:]: h.update(open(os.path.join(ROOT, f), 'rb').read())
ver = h.hexdigest()[:12]
sw = f"""// Generato da tools/make-sw.py: non modificarlo a mano.
// Prima la rete per la pagina e il codice (così gli aggiornamenti arrivano), la cache per immagini e dati; offline tutto dalla cache.
const CACHE = 'pcm-{ver}';
const FILES = {json.dumps(files, indent=0)};
self.addEventListener('install', e => {{
  // cache: 'reload' scavalca la cache HTTP del browser, che potrebbe ridare i file della versione precedente
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {{ cache: 'reload' }})))).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pcm-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // i caratteri di Google: dalla cache se ci sono, altrimenti dalla rete e poi in cache
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {{
    e.respondWith(caches.open(CACHE + '-font').then(c => c.match(req).then(r => r || fetch(req).then(res => {{ c.put(req, res.clone()); return res; }}))));
    return;
  }}
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {{
    e.respondWith(fetch(req).catch(() => caches.match('index.html')));
    return;
  }}
  // il codice (js, css) prima dalla rete: così un aggiornamento si vede subito e non si mescolano versioni
  if (/\\.(js|css)$/.test(url.pathname)) {{
    e.respondWith(fetch(req, {{ cache: 'no-cache' }}).then(res => {{ if (res.ok) {{ const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }} return res; }}).catch(() => caches.match(req, {{ ignoreSearch: true }})));
    return;
  }}
  e.respondWith(caches.match(req, {{ ignoreSearch: true }}).then(r => r || fetch(req)));
}});
"""
open(os.path.join(ROOT, 'sw.js'), 'w').write(sw)
print('sw.js', ver, len(files), 'file')
