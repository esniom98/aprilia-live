// Fa funzionare l'app anche senza rete: tiene una copia dei file dell'app e delle ultime notizie.
const VERSIONE = 'aprilia-live-0.1.2';
const FILE = ['./', 'index.html', 'css/stile.css', 'js/main.js', 'js/viste.js', 'js/dom.js', 'js/logica.js', 'js/memoria.js', 'js/dati.js', 'js/aggiornamento.js', 'js/installa.js', 'js/tira.js', 'js/config.js', 'manifest.webmanifest', 'icone/icona.svg', 'icone/icona-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((nomi) => Promise.all(nomi.filter((n) => n !== VERSIONE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const richiesta = e.request;
  if (richiesta.method !== 'GET') return;
  const url = new URL(richiesta.url);
  const eDato = /\/dati\/(notizie|versione)\.json$/.test(url.pathname);
  if (eDato) return; // notizie e versione: sempre dalla rete (la copia la tiene l'app)
  if (url.origin !== location.origin) return; // immagini e siti esterni: li gestisce il browser
  // file dell'app: prima la copia, intanto si aggiorna in silenzio
  e.respondWith(
    caches.match(richiesta).then((copia) => {
      const rete = fetch(richiesta).then((r) => { if (r.ok) caches.open(VERSIONE).then((c) => c.put(richiesta, r.clone())); return r; }).catch(() => copia);
      return copia ?? rete;
    })
  );
});
