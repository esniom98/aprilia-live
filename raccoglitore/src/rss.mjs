// Lettura semplice di feed RSS e Atom, senza librerie esterne.
import { createHash } from 'node:crypto';

const ENTITA = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', agrave: 'à', egrave: 'è', eacute: 'é', igrave: 'ì', ograve: 'ò', ugrave: 'ù' };

/** Vero se la pagina o il testo parlano di noi: c'è il nostro indirizzo, scritto o come collegamento. Serve al pannello ("Chi ti linka"). */
export const citaNoi = (html) => /(^|[^a-z0-9-])aprilialive\.it(?![a-z0-9-])/i.test(html ?? '');

export function decodifica(testo = '') {
  return testo
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITA[n.toLowerCase()] ?? m);
}

function senzaCdata(s = '') {
  const m = s.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return m ? m[1] : decodifica(s);
}

export function senzaHtml(html = '') {
  return decodifica(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

// Testo "rotto" da una doppia codifica (UTF-8 letto come Latin-1/Windows-1252): "parità" diventa "paritÃ ",
// "è" diventa "Ã¨", "’" diventa "â€™". Succede in alcune notizie di Sfera Magazine. Se il testo ha questi segni
// si prova a rimetterlo a posto; se la prova non riesce (caratteri che non tornano) resta com'era.
const CP1252 = { 0x20ac: 0x80, 0x201a: 0x82, 0x192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x2c6: 0x88, 0x2030: 0x89, 0x160: 0x8a, 0x2039: 0x8b, 0x152: 0x8c, 0x17d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x2dc: 0x98, 0x2122: 0x99, 0x161: 0x9a, 0x203a: 0x9b, 0x153: 0x9c, 0x17e: 0x9e, 0x178: 0x9f };
const CONT = `[\\u0080-\\u00bf${Object.keys(CP1252).map((n) => String.fromCodePoint(Number(n))).join('')}]`;
const ROTTO = new RegExp(`[\\u00c2-\\u00df]${CONT}|[\\u00e0-\\u00ef]${CONT}{2}`, 'g');
const byteDi = (c) => { const n = c.codePointAt(0); return n <= 0xff ? n : CP1252[n]; };
export function riparaCodifica(testo = '') {
  if (!/[ÃÂ]|â€/.test(testo)) return testo;
  // "à" rotta è "Ã" + spazio speciale, che la pulizia degli spazi ha già trasformato in spazio normale
  return testo.replace(/Ã (?=\S)/g, 'Ã\u00a0 ').replace(ROTTO, (pezzo) => {
    const buono = Buffer.from([...pezzo].map(byteDi)).toString('utf8');
    return buono.length === 1 && buono !== '\ufffd' ? buono : pezzo;
  });
}

// Alcuni siti mettono all'inizio del riassunto il titolo (e il motto del sito, es. Sfera Magazine:
// "Titolo News di Aprilia in tempo reale Testo..."). Si tolgono il titolo iniziale e le frasi indicate in
// siti.json ("togliDalSottotitolo"), così nell'app si vede solo il testo vero.
export function pulisciSottotitolo(sottotitolo = '', titolo = '', togli = []) {
  let s = sottotitolo.trim();
  const t = titolo.trim();
  if (t && s.toLowerCase().startsWith(t.toLowerCase())) {
    const resto = s.slice(t.length).replace(/^[\s.:–—-]+/, '');
    if (resto.length >= 25) s = resto; // se dopo il titolo resta poco ("Una...") si lascia com'era
  }
  for (const frase of togli) {
    if (frase && s.toLowerCase().startsWith(frase.toLowerCase())) s = s.slice(frase.length).replace(/^[\s.:–—-]+/, '');
  }
  return s.trim();
}

function tag(blocco, nome) {
  const re = new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</${nome}>`, 'i');
  const m = blocco.match(re);
  return m ? m[1] : '';
}

function tutti(blocco, nome) {
  const re = new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</${nome}>`, 'gi');
  return [...blocco.matchAll(re)].map((m) => m[1]);
}

function attributo(blocco, nome, attr) {
  const re = new RegExp(`<${nome}\\s[^>]*?${attr}\\s*=\\s*["']([^"']+)["'][^>]*>`, 'i');
  const m = blocco.match(re);
  return m ? decodifica(m[1]) : '';
}

// Foto della notizia dal feed: media:content, media:thumbnail, enclosure, poi le <img> del testo.
// Nelle <img> si guardano anche data-src / data-lazy-src (siti che caricano le foto "pigre": in src c'è un segnaposto)
// e si saltano faccine, contatori e immagini da 1 pixel. Gli indirizzi http diventano https (l'app mostra solo https),
// quelli relativi diventano completi.
const NON_FOTO = /(s\.w\.org\/images\/core\/emoji|gravatar\.com|feeds\.feedburner|pixel|spacer|blank\.gif|\/emoji\/)/i;

/** Indirizzo della foto pronto per l'app: sempre https e completo. null se non valido o se non è una foto vera. */
export function normalizzaImmagine(url, base) {
  if (!url) return null;
  try {
    const testo = decodifica(String(url).trim());
    if (/^data:/i.test(testo)) return null;
    const u = new URL(testo, base);
    if (u.protocol === 'http:') u.protocol = 'https:';
    return u.protocol === 'https:' && !NON_FOTO.test(u.href) ? u.href : null;
  } catch {
    return null;
  }
}

// Banner pubblicitari: alcuni siti (es. Luna Notizie) li infilano nel testo dell'articolo, prima della foto vera.
// Si riconoscono dal nome del file (parole intere: "sicurezza-pubblica" non c'entra), dalle misure tipiche dei
// banner stretti o dal server che distribuisce la pubblicità.
const PAROLE_PUBBLICITA = /(?:^|[^a-z])(?:banner|banners|adv|advert|advertising|advertisement|sponsor|sponsored|sponsorizzato|pubblicita|pubblicitario|pubblicitaria)(?:[^a-z]|$)/;
// logo del giornale messo al posto della foto (es. Gazzettino del Golfo: Logo_Gazzettino_A.png): solo se il nome comincia con "logo"
const LOGO = /^logo(?:[^a-z]|$)/;
const MISURE_BANNER = /(?:^|\D)(?:728x90|970x90|970x250|468x60|320x50|320x100|160x600|300x600)(?:\D|$)/;
const SERVER_PUBBLICITA = /(?:^|\.)(?:doubleclick\.net|googlesyndication\.com|adform\.net|criteo\.(?:com|net))$/;

/** Vero se l'indirizzo è quello di un banner pubblicitario (o del logo del giornale) e non della foto di una notizia. */
export function ePubblicita(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    if (SERVER_PUBBLICITA.test(u.hostname)) return true;
    let nome = u.pathname.split('/').pop() ?? '';
    try { nome = decodeURIComponent(nome); } catch { /* nome scritto male: si usa com'è */ }
    nome = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return PAROLE_PUBBLICITA.test(nome) || LOGO.test(nome) || MISURE_BANNER.test(nome);
  } catch {
    return false;
  }
}

/** Le foto valide scritte nel testo dell'articolo, in ordine. */
function immaginiNelTesto(contenuto, link) {
  const foto = [];
  for (const m of contenuto.matchAll(/<img\b[^>]*>/gi)) {
    const t = m[0];
    if (/\b(?:width|height)=["']?1["'\s>/]/i.test(t)) continue;
    const valore = (nome) => t.match(new RegExp(`\\s${nome}=["']([^"']+)["']`, 'i'))?.[1];
    const buono = normalizzaImmagine(valore('data-lazy-src') ?? valore('data-src') ?? valore('src'), link);
    if (buono) foto.push(buono);
  }
  return foto;
}

// Un'immagine che sta nel testo di tante notizie dello stesso feed (almeno 3, e almeno un terzo) è un banner
// anche se il nome del file non lo dice.
function immaginiRipetute(fotoPerNotizia) {
  const volte = new Map();
  for (const foto of fotoPerNotizia) for (const u of new Set(foto)) volte.set(u, (volte.get(u) ?? 0) + 1);
  const minimo = Math.max(3, fotoPerNotizia.length / 3);
  return new Set([...volte].filter(([, n]) => n >= minimo).map(([u]) => u));
}

// Se la prima immagine del testo è pubblicità non si prende la successiva (può essere un altro banner):
// la notizia resta senza foto e trovaFotoMancanti (immagini.mjs) prende quella di anteprima della pagina.
function trovaImmagine(blocco, fotoTesto, ripetute, link) {
  const media = [
    attributo(blocco, 'media:content', 'url'),
    attributo(blocco, 'media:thumbnail', 'url'),
    (blocco.match(/<enclosure\s[^>]*type=["']image[^>]*>/i) || [''])[0].match(/url=["']([^"']+)["']/i)?.[1] ?? ''
  ];
  for (const u of media) {
    const buono = normalizzaImmagine(u, link);
    if (buono && !ePubblicita(buono)) return buono;
  }
  const prima = fotoTesto[0];
  return prima && !ePubblicita(prima) && !ripetute.has(prima) ? prima : null;
}

export function troncaTesto(testo, max) {
  if (testo.length <= max) return testo;
  const taglio = testo.slice(0, max);
  return taglio.replace(/\s+\S*$/, '') + '…';
}

export function idDaLink(link) {
  return createHash('sha1').update(link).digest('hex').slice(0, 12);
}

/** Trasforma il testo di un feed in una lista di notizie. */
// toglie dai link i parametri di tracciamento (utm_source ecc.): servono solo ai siti, non a noi
export function senzaTracciamento(link) {
  try {
    const u = new URL(link);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$)/i.test(k)) u.searchParams.delete(k);
    return u.toString();
  } catch { return link; }
}

export function leggiFeed(xml, { togli = [] } = {}) {
  const blocchi = [...tutti(xml, 'item'), ...tutti(xml, 'entry')];
  const notizie = [];
  const fotoPerNotizia = [];
  const blocchiLetti = [];
  for (const b of blocchi) {
    const titolo = riparaCodifica(senzaHtml(senzaCdata(tag(b, 'title'))));
    let link = senzaCdata(tag(b, 'link')).trim() || attributo(b, 'link', 'href');
    if (!link) link = senzaCdata(tag(b, 'guid')).trim();
    link = senzaTracciamento(link);
    if (!titolo || !/^https?:\/\//i.test(link)) continue;
    const contenuto = senzaCdata(tag(b, 'content:encoded') || tag(b, 'content') || '');
    const descrizione = senzaCdata(tag(b, 'description') || tag(b, 'summary') || '');
    const sottotitolo = troncaTesto(pulisciSottotitolo(riparaCodifica(senzaHtml(descrizione || contenuto)), titolo, togli).replace(/\s*(Leggi (tutto|di più)|Continua a leggere|The post .*|\[(…|\.\.\.)\])$/i, ''), 180);
    const dataTesto = senzaCdata(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'));
    const data = new Date(dataTesto);
    const categorie = [...tutti(b, 'category')].map((c) => senzaHtml(senzaCdata(c)).toLowerCase()).filter(Boolean);
    const fotoTesto = immaginiNelTesto(contenuto + descrizione, link);
    fotoPerNotizia.push(fotoTesto);
    blocchiLetti.push(b);
    notizie.push({
      id: idDaLink(link),
      titolo,
      sottotitolo,
      link,
      immagine: null, // si sceglie sotto, quando si sono lette tutte le notizie del feed
      data: Number.isNaN(data.getTime()) ? null : data.toISOString(),
      sezioniSito: categorie,
      // testo intero dal feed (content:encoded di WordPress), se c'è: serve al raggruppamento e va in dati/testi.json
      ...(contenuto && senzaHtml(contenuto).length >= 300 ? { _testo: senzaHtml(contenuto) } : {}),
      ...(citaNoi(contenuto) && { citaNoi: true })
    });
  }
  const ripetute = immaginiRipetute(fotoPerNotizia);
  notizie.forEach((n, i) => { n.immagine = trovaImmagine(blocchiLetti[i], fotoPerNotizia[i], ripetute, n.link); });
  return notizie;
}
