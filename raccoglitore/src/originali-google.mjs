// Notizie arrivate da Google Notizie: il feed di Google non ha foto e il link porta a una pagina di Google,
// non all'articolo. Qui si cerca l'articolo vero nel feed pubblico del giornale che l'ha scritto
// (lo stesso tipo di lettura che si fa per i siti scelti dall'admin), confrontando i titoli.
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
export async function leggiFeedDelSito(fetchFn, origine) {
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
      if (notizie.length) return notizie;
    } catch { /* si prova il prossimo */ }
  }
  return null;
}

/**
 * Per le notizie recenti di Google Notizie (con `fonteUrl`, il sito del giornale) cerca l'articolo vero.
 * Modifica gli articoli: `link` (quello vero), `linkGoogle` (quello di prima), `immagine` e `sottotitolo` se mancavano.
 */
export async function trovaOriginaliGoogle(articoli, { fetchFn, adesso, massimoSiti = 5, giorni = 2 } = {}) {
  const limite = adesso - giorni * 24 * 3600e3;
  const candidati = articoli
    .filter((a) => a.fonteId === 'googlenews' && a.fonteUrl && !a.linkGoogle && (a.originaleTentativi ?? 0) < TENTATIVI_MASSIMI && new Date(a.data).getTime() >= limite)
    .sort((a, b) => new Date(b.data) - new Date(a.data));
  const perSito = new Map();
  for (const a of candidati) {
    let origine;
    try { origine = new URL(a.fonteUrl).origin; } catch { continue; }
    if (!origine.startsWith('https://') && !origine.startsWith('http://')) continue;
    if (!perSito.has(origine)) perSito.set(origine, []);
    perSito.get(origine).push(a);
  }
  let trovati = 0;
  for (const [origine, lista] of [...perSito].slice(0, massimoSiti)) {
    const sicura = origine.replace(/^http:/, 'https:');
    const notizie = await leggiFeedDelSito(fetchFn, sicura).catch(() => null);
    for (const a of lista) {
      a.originaleTentativi = (a.originaleTentativi ?? 0) + 1;
      const vero = notizie && trovaNelFeed(a.titolo, notizie);
      if (!vero) continue;
      a.linkGoogle = a.link;
      a.link = vero.link;
      if (!a.immagine && vero.immagine) a.immagine = vero.immagine;
      if (!a.sottotitolo && vero.sottotitolo) a.sottotitolo = vero.sottotitolo;
      trovati++;
    }
  }
  return { siti: Math.min(perSito.size, massimoSiti), trovati };
}
