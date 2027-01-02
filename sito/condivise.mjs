// Le notizie condivise: per ogni notizia dell'archivio (30 giorni) un indirizzo, /n/<id>, che apre subito l'articolo, e un'immagine per l'anteprima nelle chat:
// la foto del giornale o, senza foto, il titolo in grande; sopra, l'etichetta "Articolo di" con icona e nome del giornale e, più piccolo, "condiviso con Aprilia Live".
// Il giornale è più in vista di noi apposta: nessuno deve pensare che Aprilia Live sia una testata.
// Le chat leggono la pagina per l'anteprima ma non eseguono lo script; chi tocca il link arriva dritto sul sito del giornale.
// Il rinvio è con lo script e non con una risposta 301 o un meta refresh: quelli alcune chat li seguono e mostrerebbero l'anteprima del giornale.
// Nell'app Android l'articolo si apre in una finestra sopra: sotto, al posto di questa pagina, si mettono le Notizie.
// Uso, dopo genera.mjs: node sito/condivise.mjs. Le immagini già fatte e le icone dei giornali stanno in .cache/condivise e non si rifanno.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { urlSicuro, titoloLeggibile } from '../app/js/logica.js';
import { sicuro } from './pagine.mjs';
import { INDIRIZZO_CONTEGGIO } from '../app/js/config.js';
import { FINTI } from '../app/js/presenze.js';

const DOMINIO = 'https://aprilialive.it';
const RADICE = fileURLToPath(new URL('..', import.meta.url));
const FILE = (nome) => join(RADICE, 'sito', 'condivise', nome);
const DISEGNO = 2; // da aumentare se cambia l'aspetto delle immagini: così si rifanno tutte
const LARGA = 1200, ALTA = 630, ICONA = 88;

/** Le notizie da pubblicare: quelle dell'archivio, con titolo e foto della scheda se è ancora nell'app. Quelle nascoste dal pannello no. */
export function notizieCondivise({ archivio, notizie, correzioni }) {
  const schede = new Map((notizie?.storie ?? []).map((s) => [s.id, s]));
  return (archivio?.articoli ?? []).map((a) => ({ ...a, ...schede.get(a.id) }))
    .filter((x) => /^[a-z0-9]+$/.test(x.id) && x.titolo && urlSicuro(x.link) && !correzioni?.notizie?.[x.id]?.nascondi && !correzioni?.notizie?.[x.id]?.nascondiStoria)
    .map((x) => ({ id: x.id, titolo: titoloLeggibile(x), fonte: x.fonte, fonteId: /^[a-z0-9]+$/.test(x.fonteId) ? x.fonteId : '', link: urlSicuro(x.link),
      foto: x.immagineRotta ? [] : [x.immagine, ...(x.altreFoto ?? [])].map((f) => f && urlSicuro(f)).filter(Boolean).slice(0, 3) }));
}

/** Chi tocca il link non passa dall'app: l'apertura si conta qui, con le stesse regole di app/js/conta.js (statistiche spente, "non seguirmi", pannello, programmi). */
const CONTA = INDIRIZZO_CONTEGGIO && `try {
  var n = navigator, scelte = JSON.parse(localStorage.getItem('al_impostazioni')) || {};
  if (scelte.conteggio !== false && localStorage.getItem('al_pannello') !== 'true' && n.sendBeacon && !n.globalPrivacyControl && n.doNotTrack !== '1' && !n.webdriver && !${FINTI}.test(n.userAgent))
    n.sendBeacon('${INDIRIZZO_CONTEGGIO}', JSON.stringify({ condivisa: location.pathname.split('/')[2].replace('.html', '') }));
} catch (e) { /* senza memoria non si sa la scelta: non si conta */ }`;

/** La pagina del link condiviso: rimanda all'articolo, e senza JavaScript ha il collegamento. Fuori da Google: la pagina giusta è quella del giornale. */
export function paginaNotizia(x, immagine) {
  const url = `${DOMINIO}/n/${x.id}`, da = `Articolo di ${x.fonte}, condiviso con l'app Aprilia Live`;
  const meta = { 'og:type': 'website', 'og:site_name': 'Aprilia Live', 'og:locale': 'it_IT', 'og:title': x.titolo, 'og:description': da, 'og:url': url, 'og:image': DOMINIO + immagine, 'og:image:width': LARGA, 'og:image:height': ALTA };
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0E1A33">
<title>${sicuro(x.titolo)} - Aprilia Live</title>
<meta name="description" content="${sicuro(da)}">
${Object.entries(meta).map(([k, v]) => `<meta property="${k}" content="${sicuro(v)}">`).join('\n')}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icone/favicon.png">
<style>body { font: 18px/1.5 system-ui, sans-serif; background: #0E1A33; color: #EEF3FF; padding: 24px; } a { color: #C6F432; }</style>
</head>
<body>
<p>${sicuro(x.titolo)}</p>
<p><a href="${sicuro(x.link)}">Leggi l'articolo su ${sicuro(x.fonte)}</a></p>
<script>
${CONTA}
location.replace(document.querySelector('a').href);
if (/ApriliaLive\\//.test(navigator.userAgent)) setTimeout(() => location.replace('/notizie'), 800);
</script>
</body>
</html>
`;
}

const impronta = (x, icona) => createHash('sha256').update(JSON.stringify([DISEGNO, x.fonte, Boolean(icona), x.foto, x.foto.length ? '' : x.titolo])).digest('hex').slice(0, 12);

async function scaricaFile(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { accept: 'image/avif,image/webp,image/*,text/html;q=0.8', 'user-agent': 'Mozilla/5.0 (compatible; AprilialiveBot/1.0; +https://aprilialive.it)' } });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Gli indirizzi dove un sito può avere la sua icona, dalla più grande: quelli scritti nella pagina, poi quelli soliti. */
export function indirizziIcona(html, sito) {
  const attributo = (tag, nome) => tag.match(new RegExp(`\\s${nome}\\s*=\\s*["']([^"']+)`, 'i'))?.[1] ?? '';
  const scritti = (html.match(/<link\b[^>]*>/gi) ?? []).filter((t) => /(^|[\s-])icon(\s|$)/i.test(attributo(t, 'rel')))
    .map((t) => ({ href: attributo(t, 'href').replace(/&amp;/g, '&'), lato: parseInt(attributo(t, 'sizes'), 10) || (/apple/i.test(attributo(t, 'rel')) ? 180 : 0) }))
    .sort((a, b) => b.lato - a.lato).map((x) => x.href);
  return [...new Set([...scritti, '/apple-touch-icon.png', '/favicon.ico'].map((x) => { try { return urlSicuro(new URL(x, sito).href); } catch { return null; } }).filter(Boolean))].slice(0, 6);
}

/** L'icona pronta per l'etichetta bianca. Le icone chiare, che lì non si vedrebbero, vanno su un quadratino blu; quelle troppo piccole no. */
export async function preparaIcona(sharp, dati) {
  let file = dati;
  if (dati.length > 22 && dati.readUInt32LE(0) === 0x10000) { // .ico: si legge solo se dentro c'è un PNG
    const inizio = dati.indexOf(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    if (inizio < 0) throw new Error('icona .ico senza PNG');
    file = dati.subarray(inizio);
  }
  const { width = 0, height = 0, format } = await sharp(file).metadata();
  if (format !== 'svg' && Math.max(width, height) < 48) throw new Error('icona troppo piccola');
  const quadra = (lato) => sharp(file, format === 'svg' ? { density: 300 } : {}).resize(lato, lato, { fit: 'contain', background: '#ffffff00' }).png().toBuffer();
  const grande = await quadra(ICONA), { channels } = await sharp(await sharp(grande).flatten({ background: '#ffffff' }).toBuffer()).stats();
  const chiara = channels.slice(0, 3).every((c) => c.mean > 244);
  const angoli = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ICONA}" height="${ICONA}"><rect width="100%" height="100%" rx="16"/></svg>`);
  const pezzi = [{ input: chiara ? await quadra(ICONA - 20) : grande, gravity: 'centre' }, { input: angoli, blend: 'dest-in' }];
  return sharp({ create: { width: ICONA, height: ICONA, channels: 4, background: chiara ? '#0E1A33' : '#ffffff00' } }).composite(pezzi).png().toBuffer();
}

/** Le icone dei giornali, { fonteId: immagine }: dalla copia locale o, se manca, dal loro sito. Dove non si trova resta il nome, e si riprova al giro dopo. */
async function iconeGiornali(sharp, voci, cartella, pronte, scarica) {
  const siti = new Map(voci.filter((x) => x.fonteId).map((x) => [x.fonteId, new URL(x.link).origin])), icone = {};
  await Promise.all([...siti].map(async ([id, sito]) => {
    const nome = `icona-${id}.png`;
    if (pronte.has(nome)) { icone[id] = await readFile(join(cartella, nome)); return; }
    const html = await scarica(sito).then(String, () => '');
    for (const url of indirizziIcona(html, sito)) {
      try { icone[id] = await preparaIcona(sharp, await scarica(url)); await writeFile(join(cartella, nome), icone[id]); return; } catch { /* si prova la prossima */ }
    }
    console.log(`Icona non trovata: ${id}`);
  }));
  return icone;
}

const scritta = (sharp, testo, colore, altro) => sharp({ text: { text: `<span foreground="${colore}">${sicuro(testo)}</span>`, font: 'Manrope Titoli', fontfile: FILE('titoli.ttf'), rgba: true, ...altro } }).png().toBuffer({ resolveWithObject: true });

/** Foto del giornale a tutta immagine. */
export async function immagineConFoto(sharp, foto, giornale) {
  const { width = 0, height = 0 } = await sharp(foto).metadata();
  if (width < 200 || height < 120) throw new Error('foto troppo piccola');
  const dritta = await sharp(foto).rotate().flatten({ background: '#ffffff' }).toBuffer({ resolveWithObject: true });
  if (dritta.info.width / dritta.info.height >= 1.2) {
    // si taglia più in basso che in alto: le teste stanno quasi sempre nella parte alta della foto
    const { data, info } = await sharp(dritta.data).resize(LARGA, ALTA, { fit: 'outside' }).toBuffer({ resolveWithObject: true });
    const taglio = { left: Math.floor((info.width - LARGA) / 2), top: Math.floor((info.height - ALTA) * 0.25), width: LARGA, height: ALTA };
    return componi(sharp, [{ input: await sharp(data).extract(taglio).toBuffer(), left: 0, top: 0 }], giornale);
  }
  // foto in piedi o quadrata: tagliandola si perderebbero teste e scritte, quindi si vede intera su uno sfondo sfocato
  const sfondo = await sharp(dritta.data).resize(LARGA, ALTA, { fit: 'cover' }).blur(30).modulate({ brightness: 0.6 }).toBuffer();
  const intera = await sharp(dritta.data).resize({ height: ALTA }).toBuffer({ resolveWithObject: true });
  return componi(sharp, [{ input: sfondo, left: 0, top: 0 }, { input: intera.data, left: Math.round((LARGA - intera.info.width) / 2), top: 0 }], giornale);
}

export async function immagineSenzaFoto(sharp, titolo, giornale) {
  const testo = await scritta(sharp, titolo, 'white', { width: 1000, height: 320, align: 'centre' });
  const cielo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${LARGA}" height="${ALTA}"><linearGradient id="g" x2=".4" y2="1"><stop stop-color="#2F62DB"/><stop offset="1" stop-color="#132A6C"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  return componi(sharp, [{ input: cielo, left: 0, top: 0 }], giornale, [{ input: testo.data, left: Math.round((LARGA - testo.info.width) / 2), top: Math.round((ALTA - 160 - testo.info.height) / 2) }]);
}

/** L'etichetta bianca in basso a sinistra: icona del giornale, "Articolo di" e il suo nome, che si stringe se è lungo per non toccare la nostra firma. */
async function etichetta(sharp, { fonte, icona }) {
  const alta = 122, sinistra = 44, sopra = ALTA - 36 - alta, testo = sinistra + (icona ? 22 + ICONA + 20 : 30);
  let nome = await scritta(sharp, fonte, '#0E1A33', { font: 'Manrope Titoli 56', dpi: 72 });
  const massima = 650 - testo;
  if (nome.info.width > massima) nome = await sharp(nome.data).resize({ width: massima }).toBuffer({ resolveWithObject: true });
  const larga = testo - sinistra + Math.max(nome.info.width, 150) + 30;
  const fondo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${larga}" height="${alta}"><rect width="100%" height="100%" rx="22" fill="#fff"/></svg>`);
  return [{ input: fondo, left: sinistra, top: sopra }, icona && { input: icona, left: sinistra + 22, top: sopra + 17 },
    { input: FILE('articolo.png'), left: testo, top: sopra + 11 }, { input: nome.data, left: testo, top: sopra + 77 - Math.round(nome.info.height / 2) }].filter(Boolean);
}

const componi = async (sharp, sfondo, giornale, davanti = []) => sharp({ create: { width: LARGA, height: ALTA, channels: 3, background: '#0E1A33' } })
  .composite([...sfondo, { input: FILE('sopra.png'), left: 0, top: 0 }, ...davanti, ...await etichetta(sharp, giornale)]).jpeg({ quality: 80, mozjpeg: true }).toBuffer();

/** Il nome dell'immagine nella copia locale, fatta adesso se manca. Una foto che non si scarica si riprova al giro dopo: intanto c'è il titolo. */
async function immagineDi(sharp, x, icona, cartella, pronte, scarica) {
  const nome = `${x.id}-${impronta(x, icona)}.jpg`, giornale = { fonte: x.fonte, icona };
  if (pronte.has(nome)) return { nome };
  for (const url of x.foto) {
    try { await writeFile(join(cartella, nome), await immagineConFoto(sharp, await scarica(url), giornale)); return { nome, nuova: true }; } catch { /* si prova la prossima */ }
  }
  const titolo = x.foto.length ? `${x.id}-titolo-${impronta({ ...x, foto: [] }, icona)}.jpg` : nome;
  if (pronte.has(titolo)) return { nome: titolo };
  await writeFile(join(cartella, titolo), await immagineSenzaFoto(sharp, x.titolo, giornale));
  return { nome: titolo, nuova: true };
}

export async function generaCondivise(uscita, dati, { sharp, cartella, scarica = scaricaFile }) {
  const voci = notizieCondivise(dati), usate = new Set();
  await mkdir(join(uscita, 'n'), { recursive: true });
  await mkdir(cartella, { recursive: true });
  const pronte = new Set(await readdir(cartella)), fila = [...voci];
  const icone = sharp ? await iconeGiornali(sharp, voci, cartella, pronte, scarica) : {};
  for (const id of Object.keys(icone)) usate.add(`icona-${id}.png`);
  let nuove = 0;
  const lavora = async () => {
    for (let x = fila.shift(); x; x = fila.shift()) {
      let immagine = '/icone/link/notizie.jpg'; // se qualcosa va storto la pagina c'è lo stesso
      try {
        const f = await immagineDi(sharp, x, icone[x.fonteId], cartella, pronte, scarica);
        usate.add(f.nome);
        nuove += f.nuova ? 1 : 0;
        await copyFile(join(cartella, f.nome), join(uscita, 'n', f.nome));
        immagine = `/n/${f.nome}`;
      } catch (e) { console.log(`Immagine non riuscita per ${x.id}: ${e.message}`); }
      await writeFile(join(uscita, 'n', `${x.id}.html`), paginaNotizia(x, immagine));
    }
  };
  await Promise.all(Array.from({ length: 8 }, lavora));
  for (const nome of pronte) if (!usate.has(nome)) await rm(join(cartella, nome), { force: true });
  return { pagine: voci.length, nuove };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const leggi = async (nome) => JSON.parse(await readFile(join(RADICE, 'dati', `${nome}.json`), 'utf8'));
  const dati = { archivio: await leggi('archivio'), notizie: await leggi('notizie'), correzioni: await leggi('config/correzioni') };
  const sharp = await import('sharp').then((m) => m.default, (e) => { console.log(`Senza sharp le immagini sono quelle generali: ${e.message}`); return null; });
  const { pagine, nuove } = await generaCondivise(join(RADICE, '_sito'), dati, { sharp, cartella: join(RADICE, '.cache', 'condivise') });
  console.log(`Notizie da condividere: ${pagine}, immagini nuove: ${nuove}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `nuove=${nuove}\n`);
}
