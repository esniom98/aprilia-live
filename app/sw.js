// Fa funzionare l'app anche senza rete. Regola importante: con la rete si prende SEMPRE la versione
// aggiornata dei file (mai una copia vecchia mischiata con file nuovi); la copia serve solo offline.
const VERSIONE = 'aprilia-live-0.49.0';
const FILE = ['./', 'index.html', 'css/stile.css', 'css/pc.css', 'font/manrope.woff2', 'js/main.js', 'js/viste.js', 'js/viste-impostazioni.js', 'js/dom.js', 'js/logica.js', 'js/indirizzi.js', 'js/memoria.js', 'js/dati.js', 'js/aggiornamento.js', 'js/novita.js', 'js/messaggi.js', 'js/viste-messaggi.js', 'js/installa.js', 'js/viste-installa.js', 'js/viste-condividi.js', 'js/tira.js', 'js/indietro.js', 'js/scorri.js', 'js/stili.js', 'js/condividi.js', 'js/conta.js', 'js/presenze.js', 'js/pagine-info.js', 'js/viste-info.js', 'js/meteo.js', 'js/farmacie.js', 'js/viste-farmacie.js', 'js/viste-farmacie-parti.js', 'js/viste-farmacie-mappa.js', 'js/rifiuti.js', 'js/viste-rifiuti.js', 'js/viste-rifiuti-butto.js', 'js/viste-menu.js', 'js/barra.js', 'js/elezioni.js', 'js/viste-elezioni.js', 'js/viste-barra.js', 'js/necrologi.js', 'js/viste-necrologi.js', 'js/numeri.js', 'js/viste-numeri.js', 'js/carburanti.js', 'js/viste-carburanti.js', 'js/bus.js', 'js/viaggio.js', 'js/mappa.js', 'js/viste-bus.js', 'js/ricerca.js', 'js/pc.js', 'js/pc-stato.js', 'js/sito.js', 'js/pc-pezzi.js', 'js/pc-home.js', 'js/pc-servizi.js', 'js/pc-farmacie.js', 'js/pdf.js', 'js/pdf-turni.js', 'js/pdf-rifiuti.js', 'js/consegna.js', 'js/anteprima.js', 'js/pc-bus.js', 'icone/qr.svg', 'icone/pdf.svg', 'js/config.js', 'manifest.webmanifest', 'icone/icona.svg', 'icone/sezioni/notizie.webp', 'icone/sezioni/meteo.webp', 'icone/sezioni/farmacie.webp', 'icone/sezioni/rifiuti.webp', 'icone/sezioni/bus.webp', 'icone/sezioni/necrologi.webp', 'icone/sezioni/numeri.webp', 'icone/sezioni/carburanti.webp', 'icone/icona-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => Promise.all(FILE.map((f) => c.add(new Request(f, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((nomi) => Promise.all(nomi.filter((n) => n !== VERSIONE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const richiesta = e.request;
  if (richiesta.method !== 'GET') return;
  const url = new URL(richiesta.url);
  if (/\.(apk|pdf)$/.test(url.pathname)) return; // il file dell'app Android e i PDF dei turni non si tengono in copia
  if (url.origin !== location.origin) return; // immagini e siti esterni: li gestisce il browser
  if (/\/dati\/(notizie|versione|meteo|farmacie|turno|calendario-turni|rifiuti|necrologi|numeri|bus|cotral|treni|elezioni|elezioni-notizie|cosa-butto|novita|carburanti)\.json$/.test(url.pathname)) return; // notizie, meteo e versione: dalla rete (la copia la tiene l'app)
  e.respondWith(
    fetch(richiesta, { cache: 'no-cache' }) // chiede al sito se il file è cambiato (rapido se non lo è)
      .then((r) => { if (r.ok) { const copia = r.clone(); caches.open(VERSIONE).then((c) => c.put(richiesta, copia)); } return r; })
      .catch(() => caches.match(richiesta).then((c) => c ?? caches.match('index.html')))
  );
});
