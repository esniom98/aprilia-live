// Prepara il sito per il dominio: l'app più una pagina vera per ogni servizio, la mappa del sito e robots.txt.
// Uso: node sito/genera.mjs (scrive nella cartella _sito, che non va nel repository)
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { titoloCompleto, PAGINE } from '../app/js/indirizzi.js';
import { tutteLePagine, sicuro } from './pagine.mjs';
import { paginaComputer } from './computer.mjs';
import { anteprima } from './anteprime.mjs';
import { pdfTurni, nomeFile, mesiPronti } from '../app/js/pdf-turni.js';
import { pdfRifiuti, nomeFileRifiuti, mesiPronti as mesiRifiuti } from '../app/js/pdf-rifiuti.js';
import { leggiCarattere } from '../app/js/pdf.js';
import { ZONE } from '../app/js/rifiuti.js';
import { oggiAprilia, spostaGiorni, calendarioValido } from '../app/js/farmacie.js';

export const DOMINIO = 'https://aprilialive.it';
const RADICE = fileURLToPath(new URL('..', import.meta.url));
// I dati che l'app legge (gli altri file di dati/ servono solo al raccoglitore)
const DATI = ['notizie', 'versione', 'meteo', 'farmacie', 'turno', 'calendario-turni', 'rifiuti', 'cosa-butto', 'necrologi', 'numeri', 'carburanti', 'bus', 'cotral', 'treni', 'elezioni', 'elezioni-notizie'];
const STATO_MAPPA = 'mappa-stato.json'; // pubblicato con il sito: per ogni pagina l'impronta del testo e quando è cambiato
const NOMI_BREVI = { menu: 'Aprilia Live', home: 'Notizie', farmacie: 'Farmacie', bus: 'Trasporti', rifiuti: 'Rifiuti', oggi: 'Meteo', numeri: 'Numeri utili', carburanti: 'Carburanti' };
const VIE_MENU = ['menu', 'home', 'farmacie', 'bus', 'rifiuti', 'oggi', 'numeri', 'carburanti', 'fonti', 'contatti', 'privacy'];

const cambia = (testo, cerca, nuovo) => {
  if (testo.split(cerca).length !== 2) throw new Error(`index.html è cambiato: non trovo una volta sola ${cerca}`);
  return testo.replace(cerca, () => nuovo);
};

// I dati strutturati (schema.org): nome e logo del sito nella pagina iniziale (l'indirizzo non si mette tra i nomi, così Google non lo preferisce ad "Aprilia Live"), il percorso ("Aprilia Live > Rifiuti > Zona 1") nelle altre.
const nomeBreve = (x) => x.breve ?? NOMI_BREVI[x.vista] ?? x.titolo;
function datiStrutturati(pagina, tutte) {
  const home = `${DOMINIO}/`;
  if (pagina.vista === 'menu') return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': `${home}#sito`, name: 'Aprilia Live', alternateName: ['ApriliaLive'], url: home, inLanguage: 'it', publisher: { '@id': `${home}#chi` } },
    { '@type': 'Organization', '@id': `${home}#chi`, name: 'Aprilia Live', url: home, logo: `${DOMINIO}/icone/icona-512.png`, description: PAGINE.menu.descrizione }] };
  const sezione = tutte.find((x) => x.vista === pagina.vista); // la prima pagina di una sezione è quella principale (/rifiuti, /notizie)
  const passi = [tutte.find((x) => x.vista === 'menu'), sezione, sezione.via !== pagina.via && pagina].filter(Boolean);
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: passi.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: nomeBreve(x), item: DOMINIO + x.via })) };
}

/** favicon.ico è un contenitore con dentro il PNG dell'icona: si fa da app/icone/favicon.png, così cambiando l'icona cambia da solo (se in app/ c'è già un favicon.ico fatto a mano, resta quello). */
export function icoDaPng(png) {
  const testa = Buffer.alloc(22);
  testa.writeUInt16LE(1, 2); testa.writeUInt16LE(1, 4); // tipo icona, una immagine
  testa[6] = png.readUInt32BE(16) % 256; testa[7] = png.readUInt32BE(20) % 256; // larghezza e altezza (0 = 256)
  testa.writeUInt16LE(1, 10); testa.writeUInt16LE(32, 12); testa.writeUInt32LE(png.length, 14); testa.writeUInt32LE(22, 18);
  return Buffer.concat([testa, png]);
}

/** La pagina completa, partendo da app/index.html. computer: la pagina per computer già disegnata (computer.mjs). */
export function paginaHtml(modello, pagina, tutte, scritte = {}, computer = '') {
  const titolo = titoloCompleto(pagina.titolo), url = DOMINIO + pagina.via, descrizione = pagina.descrizione ?? PAGINE.menu.descrizione;
  const link = anteprima(pagina) ?? { titolo, descrizione, immagine: '/icone/condividi.png' };
  const vecchi = [/<title>.*<\/title>/, /<meta name="description" content="[^"]*">/].map((r) => modello.match(r)?.[0] ?? '(titolo o descrizione)');
  const testa = [
    '<base href="/">', '<meta name="al-pagine" content="vere">',
    Object.keys(scritte).length && `<meta name="al-titoli" content="${sicuro(JSON.stringify(Object.fromEntries(Object.entries(scritte).map(([v, x]) => [v, x.titolo]))))}">`,
    pagina.google ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">',
    ...Object.entries({ 'og:type': 'website', 'og:site_name': 'Aprilia Live', 'og:locale': 'it_IT', 'og:title': link.titolo, 'og:description': link.descrizione, 'og:url': url, 'og:image': DOMINIO + link.immagine, 'og:image:width': '1200', 'og:image:height': '630' }).map(([k, v]) => `<meta property="${k}" content="${sicuro(v)}">`),
    '<meta name="twitter:card" content="summary_large_image">',
    pagina.google && `<script type="application/ld+json">${JSON.stringify(datiStrutturati(pagina, tutte)).replace(/</g, '\\u003c')}</script>`,
    '<style>.testo-pagina { max-width: 760px; margin: 0 auto; padding: 24px 18px; line-height: 1.5; } .testo-pagina a { color: inherit; }</style>'
  ].filter(Boolean).join('\n');
  const menu = VIE_MENU.map((v) => tutte.find((x) => x.vista === v)).map((x) => `<a href="${x.via}">${sicuro(nomeBreve(x))}</a>`).join(' · ');
  // app/index.html, per l'indirizzo di riserva su GitHub, indica come pagina principale il dominio: qui ogni pagina ha la sua
  const senza = cambia(modello, `<link rel="canonical" href="${DOMINIO}/">\n`, '');
  let html = cambia(senza, '<meta charset="utf-8">', `<meta charset="utf-8">\n${testa}`);
  html = cambia(html, vecchi[0], `<title>${sicuro(titolo)}</title>`);
  html = cambia(html, vecchi[1], `<meta name="description" content="${sicuro(descrizione)}">`);
  return cambia(html, 'tabindex="-1"></main>', `tabindex="-1"><div class="testo-pagina"><h1>${sicuro(pagina.titolo)}</h1>${pagina.testo}<nav>${menu}</nav></div></main>${computer}`);
}

// Impronta di quello che si legge nella pagina. Le voci degli elenchi si mettono in ordine: se le stesse notizie cambiano solo posto, la pagina non è "nuova".
const impronta = (x) => createHash('sha256').update([x.titolo, x.descrizione, ...x.testo.split(/(?=<li>)|(?<=<\/li>)/).sort()].join('\n')).digest('hex').slice(0, 16);

/**
 * Quando è cambiata davvero ogni pagina: { via: { impronta, data } }. Google usa la data della mappa (lastmod) solo se è sempre vera.
 * prima: lo stato dell'ultima pubblicazione; {} se non c'è ancora; null se non si è riusciti a leggerlo: allora la data resta vuota finché la pagina non cambia.
 */
export function dateDellePagine(pagine, prima, quando) {
  const adesso = `${quando.toISOString().slice(0, 19)}Z`;
  return Object.fromEntries(pagine.filter((x) => x.google).map((x) => {
    const firma = impronta(x), vecchia = prima?.[x.via];
    return [x.via, { impronta: firma, data: vecchia?.impronta === firma ? vecchia.data : prima ? adesso : null }];
  }));
}

/** La mappa del sito. Una pagina rimasta senza dati (es. una categoria senza notizie) non si propone. */
export const mappaDelSito = (pagine, date = {}) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pagine.filter((x) => x.google && x.testo).map((x) => `<url><loc>${DOMINIO}${x.via}</loc>${date[x.via]?.data ? `<lastmod>${date[x.via].data}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;

/** Lo stato pubblicato l'ultima volta (vedi dateDellePagine). Un errore non ferma mai la pubblicazione. */
export async function statoPubblicato(scarica = fetch) {
  for (let giro = 0; giro < 3; giro++) {
    try {
      const r = await scarica(`${DOMINIO}/${STATO_MAPPA}`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (r.status === 404) return {};
      const stato = r.ok && await r.json();
      if (stato && typeof stato === 'object' && !Array.isArray(stato)) return stato;
    } catch { /* si riprova */ }
  }
  return null;
}

/** I PDF del mese già pronti, in /pdf (turni delle farmacie e raccolta differenziata di ogni zona): servono all'app Android, che scarica solo file con un indirizzo. Anche per i due giorni dopo, se la pubblicazione salta. */
async function scriviPdf(uscita, dati, quando) {
  const calendario = dati['calendario-turni'], rifiuti = dati.rifiuti, giorni = [0, 1, 2].map((n) => spostaGiorni(oggiAprilia(quando), n));
  const caratteri = Object.fromEntries(await Promise.all(['medio', 'forte'].map(async (peso) => [peso, leggiCarattere(await readFile(join(RADICE, 'app', 'font', `manrope-${peso}.ttf`)))])));
  const fogli = new Map(); // nome del file -> come si fa
  if (calendarioValido(calendario)) for (const { giorno } of giorni.flatMap((g) => mesiPronti(calendario, g))) fogli.set(nomeFile(giorno), () => pdfTurni(giorno, { calendario, turno: dati.turno, elenco: dati.farmacie.farmacie, caratteri }));
  for (const { n: zona } of ZONE) for (const { giorno } of giorni.flatMap((g) => mesiRifiuti(rifiuti, zona, g))) fogli.set(nomeFileRifiuti(zona, giorno), () => pdfRifiuti(giorno, { dati: rifiuti, zona, caratteri }));
  await mkdir(join(uscita, 'pdf'), { recursive: true });
  for (const [nome, crea] of fogli) await writeFile(join(uscita, 'pdf', nome), await crea());
}

export async function genera(uscita, quando = new Date(), prima = null) {
  await rm(uscita, { recursive: true, force: true });
  await mkdir(join(uscita, 'dati'), { recursive: true });
  for (const nome of await readdir(join(RADICE, 'app'))) if (!['test', 'package.json', 'index.html'].includes(nome)) await cp(join(RADICE, 'app', nome), join(uscita, nome), { recursive: true });
  const dati = {};
  for (const nome of DATI) {
    const testo = await readFile(join(RADICE, 'dati', `${nome}.json`), 'utf8');
    dati[nome] = JSON.parse(testo);
    await writeFile(join(uscita, 'dati', `${nome}.json`), testo);
  }
  await scriviPdf(uscita, dati, quando).catch((e) => console.log(`::warning::PDF del mese non scritti: ${e.message}`));
  const modello = await readFile(join(RADICE, 'app', 'index.html'), 'utf8');
  const scritte = JSON.parse(await readFile(join(RADICE, 'dati', 'config', 'pagine-google.json'), 'utf8')).pagine;
  const pagine = tutteLePagine(dati, quando, scritte);
  for (const x of pagine) {
    const file = join(uscita, x.via === '/' ? 'index.html' : `${x.via.slice(1)}.html`); // farmacie.html si apre come /farmacie
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, paginaHtml(modello, x, pagine, scritte, paginaComputer(dati, x.via)));
  }
  await writeFile(join(uscita, '404.html'), `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Pagina non trovata - Aprilia Live</title><body style="font-family:system-ui,sans-serif;background:#0E1A33;color:#fff;display:grid;place-content:center;min-height:90vh;text-align:center;padding:20px"><h1>Questa pagina non c'è</h1><p><a href="/" style="color:#C6F432">Vai ad Aprilia Live</a></p></body></html>\n`);
  if (!existsSync(join(uscita, 'favicon.ico'))) await writeFile(join(uscita, 'favicon.ico'), icoDaPng(await readFile(join(RADICE, 'app', 'icone', 'favicon.png'))));
  await writeFile(join(uscita, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${DOMINIO}/sitemap.xml\n`);
  await writeFile(join(uscita, '_redirects'), '/scarica /app/ 302\n/scarica/* /app/:splat 302\n/download /app/ 302\n'); // l'indirizzo di prima: non si toglie mai, è nei link già mandati, nei codici stampati e nelle app installate
  const date = dateDellePagine(pagine, prima, quando);
  await writeFile(join(uscita, 'sitemap.xml'), mappaDelSito(pagine, date));
  await writeFile(join(uscita, STATO_MAPPA), `${JSON.stringify(date)}\n`);
  return pagine;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const prima = await statoPubblicato();
  if (!prima) console.log('Non riesco a leggere le date dell\'ultima pubblicazione: le pagine non cambiate restano senza data.');
  const pagine = await genera(join(RADICE, '_sito'), new Date(), prima);
  console.log(`Pagine scritte: ${pagine.length}, di cui per Google: ${pagine.filter((x) => x.google).length}`);
}
