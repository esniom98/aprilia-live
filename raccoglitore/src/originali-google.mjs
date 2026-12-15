// Notizie arrivate da Google Notizie: il feed di Google non ha foto e il link porta a una pagina di Google,
// non all'articolo. Qui si cerca l'articolo vero nel feed pubblico del giornale che l'ha scritto
// (lo stesso tipo di lettura che si fa per i siti scelti dall'admin), confrontando i titoli; se nel feed non c'è
// più (i feed hanno solo le ultime notizie), con la ricerca del sito in forma di feed.
// Se si trova: il link diventa quello dell'articolo vero (si apre direttamente il giornale) e si prende la sua foto.
// Niente interfacce interne di Google. Rispetta robots.txt, al massimo pochi giornali per giro,
// e ogni notizia si prova al massimo 3 volte.
import { leggiFeed } from './rss.mjs';
import { vietato } from './robots.mjs';
import { parole, similarita } from './testo.mjs';
import { USER_AGENT } from './immagini.mjs';

const TENTATIVI_MASSIMI = 3;

/** La notizia del feed con il titolo più simile e quanto è simile (da 0 a 1). */
export function piuSimile(titolo, notizieFeed) {
  const p = parole(titolo);
  let notizia = null;
  let punti = 0;
  for (const n of notizieFeed) {
    const s = similarita(p, parole(n.titolo));
    if (s > punti) { punti = s; notizia = n; }
  }
  return { notizia, punti };
}

/** La notizia del feed con il titolo più simile (almeno `soglia`), oppure null. */
export function trovaNelFeed(titolo, notizieFeed, soglia = 0.7) {
  const { notizia, punti } = piuSimile(titolo, notizieFeed);
  return punti >= soglia ? notizia : null;
}

async function scarica(fetchFn, url) {
  const r = await fetchFn(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*' },
    signal: AbortSignal.timeout(10000),
    redirect: 'follow'
  });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return r.text();
}

// Il feed del giornale: quello dichiarato nella home (<link rel="alternate">), altrimenti /feed/ (WordPress).
// Restituisce anche robots.txt, che serve per la ricerca.
export async function apriSito(fetchFn, origine) {
  let robots = '';
  try { robots = await scarica(fetchFn, `${origine}/robots.txt`); } catch { /* niente robots: si procede */ }
  const indirizzi = [];
  try {
    const home = await scarica(fetchFn, `${origine}/`);
    for (const m of home.matchAll(/<link\b[^>]*>/gi)) {
      const t = m[0];
      if (!/rel=["']alternate["']/i.test(t) || !/(rss|atom)\+xml/i.test(t) || /comments/i.test(t)) continue;
      const href = t.match(/href=["']([^"']+)["']/i)?.[1];
      if (href) indirizzi.push(new URL(href.replace(/&amp;/g, '&'), origine).href);
    }
  } catch { /* home non leggibile */ }
  indirizzi.push(`${origine}/feed/`);
  for (const feed of [...new Set(indirizzi)].slice(0, 3)) {
    if (new URL(feed).origin !== origine || vietato(robots, new URL(feed).pathname)) continue;
    try {
      const notizie = leggiFeed(await scarica(fetchFn, feed));
      if (notizie.length) return { robots, notizie };
    } catch { /* si prova il prossimo */ }
  }
  return { robots, notizie: null };
}

// Il feed dei giornali ha solo le ultime 10-20 notizie: quando Google Notizie porta un articolo di ieri spesso
// non c'è più. Allora si usa la ricerca del sito, in forma di feed (funzione standard di WordPress:
// /?s=parole&feed=rss2), con le prime parole lunghe del titolo. Una richiesta per notizia.
export function indirizzoRicerca(origine, titolo) {
  const chiave = (titolo.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((p) => p.length >= 4).slice(0, 5).join(' ');
  return chiave ? `${origine}/?s=${encodeURIComponent(chiave)}&feed=rss2` : null;
}

/**
 * Per le notizie recenti di Google Notizie (con `fonteUrl`, il sito del giornale) cerca l'articolo vero:
 * prima nel feed del giornale, poi con la ricerca del sito (al massimo `massimoRicerche` per giro).
 * Modifica gli articoli: `link` (quello vero), `linkGoogle` (quello di prima), `immagine` e `sottotitolo` se mancavano.
 */
export async function trovaOriginaliGoogle(articoli, { fetchFn, adesso, massimoSiti = 5, massimoRicerche = 8, giorni = 2 } = {}) {
  const limite = adesso - giorni * 24 * 3600e3;
  const candidati = articoli
    .filter((a) => a.fonteId === 'googlenews' && a.fonteUrl && !a.linkGoogle && (a.originaleTentativi ?? 0) < TENTATIVI_MASSIMI && new Date(a.data).getTime() >= limite)
    .sort((a, b) => new Date(b.data) - new Date(a.data));
  const perSito = new Map();
  for (const a of candidati) {
    let origine;
    try { origine = new URL(a.fonteUrl).origin.replace(/^http:/, 'https:'); } catch { continue; }
    if (!origine.startsWith('https://')) continue;
    if (!perSito.has(origine)) perSito.set(origine, []);
    perSito.get(origine).push(a);
  }
  let trovati = 0;
  let ricerche = 0;
  for (const [origine, lista] of [...perSito].slice(0, massimoSiti)) {
    const { robots, notizie } = await apriSito(fetchFn, origine).catch(() => ({ robots: '', notizie: null }));
    for (const a of lista) {
      a.originaleTentativi = (a.originaleTentativi ?? 0) + 1;
      let vero = notizie && trovaNelFeed(a.titolo, notizie);
      // la ricerca solo per i siti che hanno un feed (gli altri non sono WordPress o non vogliono essere letti)
      const cerca = notizie && !vero && ricerche < massimoRicerche && indirizzoRicerca(origine, a.titolo);
      if (cerca && !vietato(robots, new URL(cerca).pathname + new URL(cerca).search)) {
        ricerche++;
        try { vero = trovaNelFeed(a.titolo, leggiFeed(await scarica(fetchFn, cerca))); } catch { /* ricerca non disponibile */ }
      }
      if (!vero || new URL(vero.link).origin.replace(/^http:/, 'https:') !== origine) continue;
      a.linkGoogle = a.link;
      a.link = vero.link;
      if (!a.immagine && vero.immagine) a.immagine = vero.immagine;
      if (!a.sottotitolo && vero.sottotitolo) a.sottotitolo = vero.sottotitolo;
      trovati++;
    }
  }
  return { siti: Math.min(perSito.size, massimoSiti), trovati, ricerche };
}
