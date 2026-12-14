// Foto delle notizie: molti feed non le mandano (Aprilia News, h24 notizie...).
// Per le notizie recenti senza foto si apre la pagina dell'articolo e si legge l'immagine di anteprima
// (og:image), la stessa che usano WhatsApp e Facebook per l'anteprima di un link.
// Rispetta robots.txt, fa poche richieste per giro e ci prova una sola volta per articolo.
import { vietato } from './robots.mjs';
import { decodifica } from './rss.mjs';

const USER_AGENT = 'AprilialiveBot/0.1 (+https://github.com/esniom98/aprilia-live)';

/** Legge l'immagine di anteprima da una pagina HTML (og:image, twitter:image, image_src). */
export function immagineDaPagina(html, urlPagina) {
  const trovaMeta = (chiave) => {
    for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
      const t = m[0];
      const nome = (t.match(/(?:property|name)=["']([^"']+)["']/i) || [])[1]?.toLowerCase();
      if (nome === chiave) return (t.match(/content=["']([^"']*)["']/i) || [])[1] ?? null;
    }
    return null;
  };
  const candidati = [trovaMeta('og:image:secure_url'), trovaMeta('og:image'), trovaMeta('twitter:image'), trovaMeta('twitter:image:src'),
    (html.match(/<link\b[^>]*rel=["']image_src["'][^>]*>/i) || [''])[0].match(/href=["']([^"']+)["']/i)?.[1] ?? null];
  for (const c of candidati) {
    if (!c) continue;
    try {
      const u = new URL(decodifica(c.trim()), urlPagina);
      if (u.protocol !== 'https:') continue;
      return u.href;
    } catch { /* indirizzo non valido */ }
  }
  return null;
}

async function scarica(fetchFn, url) {
  const r = await fetchFn(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(10000), redirect: 'follow' });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return r.text();
}

/**
 * Cerca le foto mancanti dalle pagine degli articoli. Modifica gli articoli (campo immagine).
 * - solo articoli recenti (ultimi `giorni`), dal più nuovo, al massimo `massimo` per giro
 * - ogni articolo si prova una volta sola (`immagineProvata`)
 * - i link di Google Notizie si saltano (la pagina è di Google, non dell'articolo)
 */
export async function trovaFotoMancanti(articoli, { fetchFn, adesso, massimo = 8, giorni = 3 } = {}) {
  const limite = adesso - giorni * 24 * 3600e3;
  const candidati = articoli
    .filter((a) => !a.immagine && !a.immagineProvata && new Date(a.data).getTime() >= limite && !/^https:\/\/news\.google\.com\//.test(a.link))
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, massimo);
  const robots = new Map();
  const permesso = async (url) => {
    const u = new URL(url);
    if (!robots.has(u.origin)) {
      try { robots.set(u.origin, await scarica(fetchFn, `${u.origin}/robots.txt`)); } catch { robots.set(u.origin, ''); }
    }
    return !vietato(robots.get(u.origin), u.pathname);
  };
  let trovate = 0;
  for (const a of candidati) {
    a.immagineProvata = true;
    try {
      if (!(await permesso(a.link))) continue;
      const immagine = immagineDaPagina(await scarica(fetchFn, a.link), a.link);
      if (immagine) { a.immagine = immagine; trovate++; }
    } catch { /* pagina non raggiungibile: si va avanti */ }
  }
  return { provati: candidati.length, trovate };
}
