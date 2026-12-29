// LETTURA DEGLI ARTICOLI: il testo vero di ogni notizia (non solo titolo e sottotitolo), per capire se due notizie
// parlano dello stesso fatto (src/collegamenti.mjs). Si tengono solo le prime righe (bastano per chi, dove, quando, quanti).
//  - Se il feed del giornale ha già il testo intero (content:encoded di WordPress), si usa quello: nessuna richiesta in più.
//  - Altrimenti si apre la pagina dell'articolo (rispettando robots.txt), poche pagine per giro, e si legge il corpo
//    dell'articolo: prima "articleBody" dei dati strutturati (JSON-LD), poi i paragrafi dentro <article> o il contenitore
//    del testo (entry-content, td-post-content...), infine i paragrafi lunghi della pagina.
//  - I testi stanno in .cache/testi.json (mai nel repository, l'app non li scarica mai). Ogni notizia si prova al massimo 3 volte.
import { vietato, leggiRobots } from './robots.mjs';
import { citaNoi, decodifica, senzaHtml } from './rss.mjs';
import { USER_AGENT } from './immagini.mjs';

export const LUNGHEZZA_TESTO = 2500;
const TENTATIVI_MASSIMI = 3;

// frasi di servizio dei siti, che non sono il fatto
const RUMORE = /(cookie|privacy|iscriviti|newsletter|seguici|condividi su|leggi anche|tutti i diritti|riproduzione riservata|abbonati|pubblicità|clicca qui|whatsapp|telegram|facebook|instagram|redazione@|©)/i;

/** Pulisce un testo HTML e lo taglia a 'lunghezza' caratteri (a fine parola). */
export function pulisciTesto(html = '', lunghezza = LUNGHEZZA_TESTO) {
  const t = senzaHtml(String(html)).replace(/\s*(The post|L['’]articolo)\s[\s\S]*?(appeared first on|proviene da)[\s\S]*$/i, '').trim();
  if (t.length <= lunghezza) return t;
  const taglio = t.slice(0, lunghezza);
  return taglio.slice(0, Math.max(taglio.lastIndexOf(' '), lunghezza - 40)).trim();
}

function daJsonLd(html) {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let dati;
    try { dati = JSON.parse(m[1].trim()); } catch { continue; }
    const coda = [dati];
    while (coda.length) {
      const x = coda.shift();
      if (!x || typeof x !== 'object') continue;
      if (Array.isArray(x)) { coda.push(...x); continue; }
      if (typeof x.articleBody === 'string' && x.articleBody.length > 200) return x.articleBody;
      if (x['@graph']) coda.push(x['@graph']);
    }
  }
  return null;
}

const paragrafi = (html) => [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
  .map((m) => senzaHtml(m[1]))
  .filter((p) => p.length >= 40 && !RUMORE.test(p));

/** Il testo dell'articolo da una pagina HTML ('' se non si trova). */
export function testoDaPagina(html = '', lunghezza = LUNGHEZZA_TESTO) {
  const ld = daJsonLd(html);
  if (ld) return pulisciTesto(decodifica(ld), lunghezza);
  const pulito = html.replace(/<(script|style|noscript|nav|header|footer|aside|form)\b[\s\S]*?<\/\1>/gi, ' ');
  // contenitori tipici del testo (WordPress e temi più usati dai giornali locali)
  const contenitori = [
    /<article\b[\s\S]*?<\/article>/i,
    /<div[^>]+class=["'][^"']*(entry-content|post-content|td-post-content|article-body|articolo-testo|testo-articolo|single-content|the-content|story__text|article__body)[^"']*["'][\s\S]*$/i
  ];
  for (const re of contenitori) {
    const pezzo = pulito.match(re)?.[0];
    if (!pezzo) continue;
    const p = paragrafi(pezzo);
    if (p.join(' ').length >= 200) return pulisciTesto(p.join(' '), lunghezza);
  }
  return pulisciTesto(paragrafi(pulito).join(' '), lunghezza);
}

// il giornale si è riservato l'analisi automatica dei testi (art. 70-quater legge 633/1941) con il segnale standard TDM: non si legge
const RISERVA = /<meta\b(?=[^>]*name=["']tdm-reservation["'])(?=[^>]*content=["']1["'])[^>]*>/i;
async function scarica(fetchFn, url) {
  const r = await fetchFn(url, { headers: { 'user-agent': USER_AGENT, accept: 'text/html,*/*' }, signal: AbortSignal.timeout(12000), redirect: 'follow' });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  const html = await r.text();
  if (r.headers?.get?.('tdm-reservation')?.trim() === '1' || RISERVA.test(html)) throw new Error('analisi del testo riservata');
  return html;
}

const eGoogle = (link) => /^https:\/\/news\.google\.com\//.test(link ?? '');

/**
 * Legge il testo delle notizie recenti che non l'hanno ancora. Modifica 'testi' (Map id → { testo, da, tentativi }).
 * Segna 'citaNoi' sugli articoli che parlano di noi. Prima le più nuove, al massimo 'massimo' pagine per giro e 'perSito' per giornale. Rispetta robots.txt.
 */
export async function leggiTesti(articoli, testi, { fetchFn = fetch, adesso = Date.now(), massimo = 25, perSito = 6, giorni = 3 } = {}) {
  const limite = adesso - giorni * 24 * 3600e3;
  const daLeggere = articoli
    .filter((a) => !a.soloFonte && !eGoogle(a.link) && new Date(a.data).getTime() >= limite)
    .filter((a) => { const t = testi.get(a.id); return !t || (!t.testo && (t.tentativi ?? 0) < TENTATIVI_MASSIMI); })
    .sort((a, b) => new Date(b.data) - new Date(a.data));
  const robots = new Map();
  const contaSito = new Map();
  let lette = 0, provate = 0;
  for (const a of daLeggere) {
    if (provate >= massimo) break;
    let u;
    try { u = new URL(a.link); } catch { continue; }
    if ((contaSito.get(u.origin) ?? 0) >= perSito) continue;
    contaSito.set(u.origin, (contaSito.get(u.origin) ?? 0) + 1);
    provate++;
    const voce = testi.get(a.id) ?? { testo: '', tentativi: 0 };
    try {
      if (!robots.has(u.origin)) robots.set(u.origin, await leggiRobots(fetchFn, u.origin));
      if (robots.get(u.origin) === null) throw new Error('robots.txt non risponde');
      if (vietato(robots.get(u.origin), u.pathname)) { testi.set(a.id, { testo: '', da: 'vietato', tentativi: TENTATIVI_MASSIMI }); continue; }
      const html = await scarica(fetchFn, a.link), testo = testoDaPagina(html);
      if (citaNoi(html)) a.citaNoi = true;
      voce.tentativi = (voce.tentativi ?? 0) + 1;
      if (testo.length >= 150) { voce.testo = testo; voce.da = 'pagina'; lette++; }
    } catch {
      voce.tentativi = (voce.tentativi ?? 0) + 1;
    }
    testi.set(a.id, voce);
  }
  return { provate, lette };
}

/** Tiene in 'testi' solo le notizie della lista (di solito quelle degli ultimi giorni). */
export function potaTesti(testi, articoli) {
  const vivi = new Set(articoli.map((a) => a.id));
  for (const id of [...testi.keys()]) if (!vivi.has(id)) testi.delete(id);
  return testi;
}
