// Lettura semplice di feed RSS e Atom, senza librerie esterne.
import { createHash } from 'node:crypto';

const ENTITA = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', agrave: 'à', egrave: 'è', eacute: 'é', igrave: 'ì', ograve: 'ò', ugrave: 'ù' };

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

function trovaImmagine(blocco, contenuto, link) {
  const media = [
    attributo(blocco, 'media:content', 'url'),
    attributo(blocco, 'media:thumbnail', 'url'),
    (blocco.match(/<enclosure\s[^>]*type=["']image[^>]*>/i) || [''])[0].match(/url=["']([^"']+)["']/i)?.[1] ?? ''
  ];
  for (const u of media) {
    const buono = normalizzaImmagine(u, link);
    if (buono) return buono;
  }
  for (const m of contenuto.matchAll(/<img\b[^>]*>/gi)) {
    const t = m[0];
    if (/\b(?:width|height)=["']?1["'\s>/]/i.test(t)) continue;
    const valore = (nome) => t.match(new RegExp(`\\s${nome}=["']([^"']+)["']`, 'i'))?.[1];
    const buono = normalizzaImmagine(valore('data-lazy-src') ?? valore('data-src') ?? valore('src'), link);
    if (buono) return buono;
  }
  return null;
}

function troncaTesto(testo, max) {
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

export function leggiFeed(xml) {
  const blocchi = [...tutti(xml, 'item'), ...tutti(xml, 'entry')];
  const notizie = [];
  for (const b of blocchi) {
    const titolo = senzaHtml(senzaCdata(tag(b, 'title')));
    let link = senzaCdata(tag(b, 'link')).trim() || attributo(b, 'link', 'href');
    if (!link) link = senzaCdata(tag(b, 'guid')).trim();
    link = senzaTracciamento(link);
    if (!titolo || !/^https?:\/\//i.test(link)) continue;
    const contenuto = senzaCdata(tag(b, 'content:encoded') || tag(b, 'content') || '');
    const descrizione = senzaCdata(tag(b, 'description') || tag(b, 'summary') || '');
    const sottotitolo = troncaTesto(senzaHtml(descrizione || contenuto).replace(/\s*(Leggi (tutto|di più)|Continua a leggere|The post .*|\[(…|\.\.\.)\])$/i, ''), 180);
    const dataTesto = senzaCdata(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'));
    const data = new Date(dataTesto);
    const categorie = [...tutti(b, 'category')].map((c) => senzaHtml(senzaCdata(c)).toLowerCase()).filter(Boolean);
    notizie.push({
      id: idDaLink(link),
      titolo,
      sottotitolo,
      link,
      immagine: trovaImmagine(b, contenuto + descrizione, link),
      data: Number.isNaN(data.getTime()) ? null : data.toISOString(),
      sezioniSito: categorie
    });
  }
  return notizie;
}
