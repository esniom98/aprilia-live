// Foto delle notizie. Quattro lavori, tutti con poche richieste per giro e rispettando robots.txt:
// (Le foto scritte nei feed si leggono in rss.mjs; normalizzaImmagine porta http → https e completa gli indirizzi.)
// 1. trovaFotoMancanti: per le notizie recenti senza foto si apre la pagina dell'articolo e si legge l'immagine
//    di anteprima (og:image), la stessa che usano WhatsApp e Facebook per l'anteprima di un link.
//    Se la pagina offre la stessa foto in misure più piccole (srcset di WordPress), si prende quella adatta
//    al telefono (circa 800 punti di larghezza) invece dell'originale da diversi MB.
// 2. controllaFoto: per le notizie nuove si controlla che l'indirizzo della foto funzioni (dicendo chi siamo,
//    come fa l'app). Se il sito risponde "non esiste" (404/410) o manda una pagina invece di una foto,
//    la foto si toglie e si cerca quella della pagina dell'articolo. Con un "vietato" (401, 403)
//    la foto si toglie e non se ne cerca un'altra: il sito non vuole che si usi fuori dalle sue pagine.
// 3. togliPubblicita: i banner pubblicitari presi per foto (anche nelle notizie già in archivio) si tolgono
//    e si cerca la foto della pagina dell'articolo.
// 4. alleggerisciFoto: se la foto pesa troppo e il sito è fatto con WordPress, si prende la stessa foto nella misura
//    da telefono che il sito ha già pronta (es. 74 KB invece di 703 KB).
import { vietato, leggiRobots, USER_AGENT } from './robots.mjs';
import { decodifica, ePubblicita, normalizzaImmagine } from './rss.mjs';

export { USER_AGENT };
const SITO = 'https://aprilialive.it/'; // le foto si chiedono dicendo chi siamo, come fa l'app: così un giornale può bloccarle
const LARGHEZZA_IDEALE = 800;
const TENTATIVI_MASSIMI = 3;

// nome del file senza estensione e senza le aggiunte di WordPress per le misure (-1024x683, -scaled, -rotated, -e1712345678)
function nomeBase(url) {
  try {
    const ultimo = decodeURIComponent(new URL(url).pathname.split('/').pop() || '');
    return ultimo.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/(-\d+x\d+|-scaled|-rotated|-e\d{9,})+$/g, '');
  } catch { return ''; }
}

/**
 * Cerca nella pagina la stessa foto in una misura più adatta al telefono (attributo srcset delle immagini).
 * Prende la più piccola larga almeno `larghezza` punti; se sono tutte più piccole, la più grande. null se non c'è.
 */
export function versioneLeggera(html, urlImmagine, urlPagina, larghezza = LARGHEZZA_IDEALE) {
  const base = nomeBase(urlImmagine);
  if (!base) return null;
  for (const m of html.matchAll(/\b(?:data-)?srcset=["']([^"']+)["']/gi)) {
    const voci = decodifica(m[1]).split(/,\s+/).map((v) => {
      const [u, misura] = v.trim().split(/\s+/);
      const w = Number((misura || '').match(/^(\d+)w$/)?.[1]);
      return { url: normalizzaImmagine(u, urlPagina), w };
    }).filter((v) => v.url && v.w && nomeBase(v.url) === base);
    if (!voci.length) continue;
    voci.sort((a, b) => a.w - b.w);
    return (voci.find((v) => v.w >= larghezza) ?? voci[voci.length - 1]).url;
  }
  return null;
}

/** Legge l'immagine di anteprima da una pagina HTML (og:image, twitter:image, image_src), nella misura adatta al telefono. */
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
    let u;
    try { u = new URL(decodifica(c.trim()), urlPagina); } catch { continue; }
    if (u.protocol !== 'https:') continue; // da una pagina si accetta solo https (l'http qui di solito è un'immagine rotta)
    if (ePubblicita(u.href)) continue;
    return versioneLeggera(html, u.href, urlPagina) ?? u.href;
  }
  return null;
}

async function scarica(fetchFn, url) {
  const r = await fetchFn(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(10000), redirect: 'follow' });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return r.text();
}

// robots.txt letto una volta per sito e per giro
function controlloRobots(fetchFn) {
  const robots = new Map();
  return async (url) => {
    const u = new URL(url);
    if (!robots.has(u.origin)) {
      robots.set(u.origin, await leggiRobots(fetchFn, u.origin));
    }
    return !vietato(robots.get(u.origin), u.pathname);
  };
}

const eGoogle = (link) => /^https:\/\/news\.google\.com\//.test(link);

/**
 * Cerca le foto mancanti dalle pagine degli articoli. Modifica gli articoli (campo immagine).
 * - solo articoli recenti (ultimi `giorni`), dal più nuovo, al massimo `massimo` per giro
 * - se la pagina si legge, la prova è fatta (`immagineProvata`); se il sito non risponde si riprova
 *   nei giri successivi, al massimo 3 volte (`immagineTentativi`)
 * - i link di Google Notizie si saltano (la pagina è di Google, non dell'articolo)
 */
export async function trovaFotoMancanti(articoli, { fetchFn, adesso, massimo = 8, giorni = 3 } = {}) {
  const limite = adesso - giorni * 24 * 3600e3;
  const candidati = articoli
    .filter((a) => !a.immagine && !a.immagineProvata && new Date(a.data).getTime() >= limite && !eGoogle(a.link))
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, massimo);
  const permesso = controlloRobots(fetchFn);
  let trovate = 0;
  for (const a of candidati) {
    try {
      if (!(await permesso(a.link))) { a.immagineProvata = true; continue; }
      const immagine = immagineDaPagina(await scarica(fetchFn, a.link), a.link);
      a.immagineProvata = true;
      if (immagine && immagine !== a.immagineRotta) { a.immagine = immagine; trovate++; }
    } catch {
      // pagina non raggiungibile: si riprova al giro dopo, ma non all'infinito
      a.immagineTentativi = (a.immagineTentativi ?? 0) + 1;
      if (a.immagineTentativi >= TENTATIVI_MASSIMI) a.immagineProvata = true;
    }
  }
  return { provati: candidati.length, trovate };
}

/**
 * Toglie i banner pubblicitari presi per foto. L'indirizzo resta in `immagineRotta` (così non si riprende) e
 * trovaFotoMancanti prova la pagina dell'articolo. Se non trova niente restano le foto delle altre fonti o il segnaposto.
 */
export function togliPubblicita(articoli) {
  let tolte = 0;
  for (const a of articoli) {
    if (!ePubblicita(a.immagine)) continue;
    a.immagineRotta = a.immagine;
    a.immagineMotivo = 'pubblicità';
    a.immagine = null;
    a.immagineProvata = false;
    delete a.immagineVerificata;
    delete a.immagineTentativi;
    delete a.immagineControlli;
    tolte++;
  }
  return tolte;
}

/**
 * Esito del controllo di una foto: 'ok', 'rotta' (non esiste o non è una foto) o 'dubbio' (vietato, errore del server, rete).
 * Prima una richiesta HEAD (solo le intestazioni, niente foto scaricata); se il sito non la accetta, una GET dei primi byte.
 */
export async function provaFoto(fetchFn, url) {
  const chiedi = (metodo) => fetchFn(url, {
    method: metodo,
    headers: { 'user-agent': USER_AGENT, referer: SITO, accept: 'image/avif,image/webp,image/*,*/*;q=0.8', ...(metodo === 'GET' ? { range: 'bytes=0-2047' } : {}) },
    signal: AbortSignal.timeout(10000),
    redirect: 'follow'
  });
  let r;
  try {
    r = await chiedi('HEAD');
    if ([405, 501].includes(r.status) || (r.status === 403 && !r.headers?.get?.('content-type'))) r = await chiedi('GET');
  } catch {
    return { esito: 'dubbio', motivo: 'rete' };
  }
  try { await r.body?.cancel?.(); } catch { /* niente da chiudere */ }
  if ([404, 410].includes(r.status)) return { esito: 'rotta', motivo: `risposta ${r.status}` };
  if ([401, 403].includes(r.status)) return { esito: 'vietata', motivo: `risposta ${r.status}` };
  if (!r.ok) return { esito: 'dubbio', motivo: `risposta ${r.status}` };
  const tipo = r.headers?.get?.('content-type') ?? '';
  if (tipo && !/^image\//i.test(tipo) && !/octet-stream/i.test(tipo)) return { esito: 'rotta', motivo: `non è una foto (${tipo.split(';')[0]})` };
  return { esito: 'ok', peso: Number(r.headers?.get?.('content-length')) || null };
}

/**
 * Controlla, una volta sola, le foto delle notizie nuove (ultimi `giorni`, al massimo `massimo` per giro).
 * Le foto rotte si tolgono (resta l'indirizzo in `immagineRotta`) e si potrà cercare quella della pagina.
 */
export async function controllaFoto(articoli, { fetchFn, adesso, massimo = 15, giorni = 2 } = {}) {
  const limite = adesso - giorni * 24 * 3600e3;
  const candidati = articoli
    .filter((a) => a.immagine && a.immagineVerificata == null && new Date(a.data).getTime() >= limite)
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, massimo);
  // la stessa foto usata da più articoli si controlla una volta
  const esiti = new Map();
  let rotte = 0;
  for (const a of candidati) {
    if (!esiti.has(a.immagine)) esiti.set(a.immagine, await provaFoto(fetchFn, a.immagine));
    const { esito, motivo } = esiti.get(a.immagine);
    if (esito === 'dubbio') {
      // si riprova al giro dopo, al massimo 3 volte; poi la foto resta com'è (sul telefono l'app ha le riserve)
      a.immagineControlli = (a.immagineControlli ?? 0) + 1;
      if (a.immagineControlli >= TENTATIVI_MASSIMI) { a.immagineVerificata = 'incerta'; a.immagineMotivo = motivo; }
      continue;
    }
    a.immagineVerificata = esito === 'ok';
    if (esito === 'rotta' || esito === 'vietata') {
      a.immagineRotta = a.immagine;
      a.immagineMotivo = motivo;
      a.immagine = null;
      a.immagineProvata = esito === 'vietata'; // rotta: trovaFotoMancanti prova la pagina dell'articolo; vietata: il sito non vuole, non si cerca altro
      rotte++;
    }
  }
  return { controllate: candidati.length, rotte };
}

const PESO_MASSIMO = 200 * 1024;
const LARGHEZZA_MINIMA = 700; // sotto, sulla scheda grande la foto si vedrebbe sgranata

/** Tra le misure pronte di una foto (elenco pubblico dei media di WordPress) la più piccola larga almeno 700 punti e più leggera dell'originale. */
export function misuraLeggera(media, urlFoto, peso = Infinity) {
  const voce = (Array.isArray(media) ? media : []).find((m) => m?.source_url === urlFoto);
  return Object.values(voce?.media_details?.sizes ?? {})
    .filter((m) => m.width >= LARGHEZZA_MINIMA && m.source_url !== urlFoto && /^https:\/\//.test(m.source_url ?? '') && m.filesize > 0 && m.filesize < peso)
    .sort((a, b) => a.width - b.width)[0]?.source_url ?? null;
}

/**
 * Sostituisce le foto pesanti (oltre 200 KB) delle notizie recenti con la misura da telefono dello stesso sito.
 * Ogni foto si prova una volta (`immaginePesata`), al massimo `massimo` per giro; se qualcosa non va resta l'originale.
 */
export async function alleggerisciFoto(articoli, { fetchFn, adesso, massimo = 10, giorni = 3 } = {}) {
  const limite = adesso - giorni * 24 * 3600e3;
  const candidati = articoli
    .filter((a) => a.immagine && a.immaginePesata !== a.immagine && /^https:\/\/[^?]+\/wp-content\/uploads\//.test(a.immagine) && new Date(a.data).getTime() >= limite)
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, massimo);
  const permesso = controlloRobots(fetchFn);
  const esiti = new Map();
  let alleggerite = 0;
  for (const a of candidati) {
    const originale = a.immagine;
    if (!esiti.has(originale)) {
      let leggera = null;
      try {
        const { esito, peso } = await provaFoto(fetchFn, originale);
        const elenco = new URL(`${originale.split('/wp-content/')[0]}/wp-json/wp/v2/media`);
        if (esito === 'ok' && peso > PESO_MASSIMO && await permesso(elenco.href)) {
          const nome = decodeURIComponent(originale.split('/').pop()).replace(/\.[a-z0-9]+$/i, '').replace(/-scaled$/, '');
          elenco.search = new URLSearchParams({ search: nome, per_page: '5', _fields: 'source_url,media_details' });
          leggera = misuraLeggera(JSON.parse(await scarica(fetchFn, elenco.href)), originale, peso);
        }
      } catch { /* sito senza elenco pubblico o che non risponde: resta l'originale */ }
      esiti.set(originale, leggera);
    }
    const leggera = esiti.get(originale);
    if (leggera) { a.immagine = leggera; alleggerite++; }
    a.immaginePesata = a.immagine;
  }
  return { provate: candidati.length, alleggerite };
}
