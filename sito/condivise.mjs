// Le notizie condivise: per ogni notizia dell'archivio (30 giorni) un indirizzo, /n/<id>, che apre subito l'articolo, e un'immagine per l'anteprima nelle chat:
// la foto del giornale con sotto la fascia "Condivisa con Aprilia LIVE" o, senza foto, il titolo in grande.
// Le chat leggono la pagina per l'anteprima ma non eseguono lo script; chi tocca il link arriva dritto sul sito del giornale.
// Il rinvio è con lo script e non con una risposta 301 o un meta refresh: quelli alcune chat li seguono e mostrerebbero l'anteprima del giornale.
// Nell'app Android l'articolo si apre in una finestra sopra: sotto, al posto di questa pagina, si mettono le Notizie.
// Prima di aprire l'articolo si conta che il link è stato aperto e da quale sito, come fa app/js/conta.js: niente per i programmi, per i dispositivi dell'admin e se le statistiche sono spente.
// Uso, dopo genera.mjs: node sito/condivise.mjs. Le immagini già fatte stanno in .cache/condivise e non si rifanno.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { urlSicuro, titoloLeggibile } from '../app/js/logica.js';
import { INDIRIZZO_CONTEGGIO } from '../app/js/config.js';
import { ePersona } from '../app/js/presenze.js';
import { sicuro } from './pagine.mjs';

const DOMINIO = 'https://aprilialive.it';
const RADICE = fileURLToPath(new URL('..', import.meta.url));
const FILE = (nome) => join(RADICE, 'sito', 'condivise', nome);
const DISEGNO = 1; // da aumentare se cambia l'aspetto delle immagini: così si rifanno tutte
const LARGA = 1200, ALTA = 630, FASCIA = 110;

/** Le notizie da pubblicare: quelle dell'archivio, con titolo e foto della scheda se è ancora nell'app. Quelle nascoste dal pannello no. */
export function notizieCondivise({ archivio, notizie, correzioni }) {
  const schede = new Map((notizie?.storie ?? []).map((s) => [s.id, s]));
  return (archivio?.articoli ?? []).map((a) => ({ ...a, ...schede.get(a.id) }))
    .filter((x) => /^[a-z0-9]+$/.test(x.id) && x.titolo && urlSicuro(x.link) && !correzioni?.notizie?.[x.id]?.nascondi && !correzioni?.notizie?.[x.id]?.nascondiStoria)
    .map((x) => ({ id: x.id, titolo: titoloLeggibile(x), fonte: x.fonte, link: urlSicuro(x.link),
      foto: x.immagineRotta ? [] : [x.immagine, ...(x.altreFoto ?? [])].map((f) => f && urlSicuro(f)).filter(Boolean).slice(0, 3) }));
}

/** La pagina del link condiviso: rimanda all'articolo, e senza JavaScript ha il collegamento. Fuori da Google: la pagina giusta è quella del giornale. */
export function paginaNotizia(x, immagine) {
  const url = `${DOMINIO}/n/${x.id}`, da = `Da ${x.fonte} · Condivisa con Aprilia Live`;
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
<script>${INDIRIZZO_CONTEGGIO && `
try {
  if (JSON.parse(localStorage.getItem('al_impostazioni'))?.conteggio !== false && !JSON.parse(localStorage.getItem('al_pannello')) && (${ePersona})() && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
    let da = '';
    try { const u = new URL(document.referrer); da = (u.protocol === 'android-app:' ? 'app:' : '') + u.hostname; } catch {}
    navigator.sendBeacon('${INDIRIZZO_CONTEGGIO}', JSON.stringify({ condivisa: '${x.id}', da }));
  }
} catch {}`}
location.replace(document.querySelector('a').href);
if (/ApriliaLive\\//.test(navigator.userAgent)) setTimeout(() => location.replace('/notizie'), 800);
</script>
</body>
</html>
`;
}

const impronta = (x) => createHash('sha256').update(JSON.stringify([DISEGNO, x.foto, x.foto.length ? '' : x.titolo])).digest('hex').slice(0, 12);

async function scaricaFoto(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { accept: 'image/avif,image/webp,image/*', 'user-agent': 'Mozilla/5.0 (compatible; AprilialiveBot/1.0; +https://aprilialive.it)' } });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Foto del giornale e, sotto, la fascia: la scritta non copre mai la foto. */
export async function immagineConFoto(sharp, foto) {
  const { width = 0, height = 0 } = await sharp(foto).metadata();
  if (width < 200 || height < 120) throw new Error('foto troppo piccola');
  const dritta = await sharp(foto).rotate().flatten({ background: '#ffffff' }).toBuffer({ resolveWithObject: true }), alta = ALTA - FASCIA;
  if (dritta.info.width / dritta.info.height >= 1.2) {
    // si taglia più in basso che in alto: le teste stanno quasi sempre nella parte alta della foto
    const { data, info } = await sharp(dritta.data).resize(LARGA, alta, { fit: 'outside' }).toBuffer({ resolveWithObject: true });
    const taglio = { left: Math.floor((info.width - LARGA) / 2), top: Math.floor((info.height - alta) * 0.25), width: LARGA, height: alta };
    return componi(sharp, [{ input: await sharp(data).extract(taglio).toBuffer(), left: 0, top: 0 }]);
  }
  // foto in piedi o quadrata: tagliandola si perderebbero teste e scritte, quindi si vede intera su uno sfondo sfocato
  const sfondo = await sharp(dritta.data).resize(LARGA, alta, { fit: 'cover' }).blur(30).modulate({ brightness: 0.6 }).toBuffer();
  const intera = await sharp(dritta.data).resize({ height: alta }).toBuffer({ resolveWithObject: true });
  return componi(sharp, [{ input: sfondo, left: 0, top: 0 }, { input: intera.data, left: Math.round((LARGA - intera.info.width) / 2), top: 0 }]);
}

export async function immagineSenzaFoto(sharp, titolo) {
  const testo = await sharp({ text: { text: `<span foreground="white">${sicuro(titolo)}</span>`, font: 'Manrope Titoli', fontfile: FILE('titoli.ttf'), rgba: true, width: 960, height: 360, align: 'centre' } }).png().toBuffer({ resolveWithObject: true });
  const cielo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${LARGA}" height="${ALTA}"><linearGradient id="g" x2=".4" y2="1"><stop stop-color="#2F62DB"/><stop offset="1" stop-color="#132A6C"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  return componi(sharp, [{ input: cielo, left: 0, top: 0 }, { input: testo.data, left: Math.round((LARGA - testo.info.width) / 2), top: Math.round((ALTA - FASCIA - testo.info.height) / 2) }]);
}

const componi = (sharp, pezzi) => sharp({ create: { width: LARGA, height: ALTA, channels: 3, background: '#0E1A33' } })
  .composite([...pezzi, { input: FILE('fascia.png'), left: 0, top: ALTA - FASCIA }]).jpeg({ quality: 80, mozjpeg: true }).toBuffer();

/** Il nome dell'immagine nella copia locale, fatta adesso se manca. Una foto che non si scarica si riprova al giro dopo: intanto c'è il titolo. */
async function immagineDi(sharp, x, cartella, pronte, scarica) {
  const nome = `${x.id}-${impronta(x)}.jpg`;
  if (pronte.has(nome)) return { nome };
  for (const url of x.foto) {
    try { await writeFile(join(cartella, nome), await immagineConFoto(sharp, await scarica(url))); return { nome, nuova: true }; } catch { /* si prova la prossima */ }
  }
  const titolo = x.foto.length ? `${x.id}-titolo-${impronta({ ...x, foto: [] })}.jpg` : nome;
  if (pronte.has(titolo)) return { nome: titolo };
  await writeFile(join(cartella, titolo), await immagineSenzaFoto(sharp, x.titolo));
  return { nome: titolo, nuova: true };
}

export async function generaCondivise(uscita, dati, { sharp, cartella, scarica = scaricaFoto }) {
  const voci = notizieCondivise(dati), usate = new Set();
  await mkdir(join(uscita, 'n'), { recursive: true });
  await mkdir(cartella, { recursive: true });
  const pronte = new Set(await readdir(cartella)), fila = [...voci];
  let nuove = 0;
  const lavora = async () => {
    for (let x = fila.shift(); x; x = fila.shift()) {
      let immagine = '/icone/link/notizie.jpg'; // se qualcosa va storto la pagina c'è lo stesso
      try {
        const f = await immagineDi(sharp, x, cartella, pronte, scarica);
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
