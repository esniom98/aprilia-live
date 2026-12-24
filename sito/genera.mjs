// Prepara il sito per il dominio: l'app più una pagina vera per ogni servizio, la mappa del sito e robots.txt.
// Uso: node sito/genera.mjs (scrive nella cartella _sito, che non va nel repository)
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { titoloCompleto, NOME_SITO, PAGINE } from '../app/js/indirizzi.js';
import { tutteLePagine, sicuro } from './pagine.mjs';

export const DOMINIO = 'https://aprilialive.it';
const RADICE = fileURLToPath(new URL('..', import.meta.url));
// I dati che l'app legge (gli altri file di dati/ servono solo al raccoglitore)
const DATI = ['notizie', 'versione', 'novita', 'meteo', 'farmacie', 'turno', 'rifiuti', 'cosa-butto', 'necrologi', 'numeri', 'bus', 'cotral', 'treni', 'elezioni', 'elezioni-notizie'];
const VIE_MENU = ['menu', 'home', 'farmacie', 'bus', 'rifiuti', 'oggi', 'numeri', 'fonti', 'contatti', 'privacy'];

const cambia = (testo, cerca, nuovo) => {
  if (testo.split(cerca).length !== 2) throw new Error(`index.html è cambiato: non trovo una volta sola ${cerca}`);
  return testo.replace(cerca, () => nuovo);
};

/** La pagina completa, partendo da app/index.html. */
export function paginaHtml(modello, pagina, tutte, scritte = {}) {
  const titolo = titoloCompleto(pagina.titolo), url = DOMINIO + pagina.via, descrizione = pagina.descrizione ?? PAGINE.menu.descrizione;
  const vecchi = [/<title>.*<\/title>/, /<meta name="description" content="[^"]*">/].map((r) => modello.match(r)?.[0] ?? '(titolo o descrizione)');
  const testa = [
    '<base href="/">', '<meta name="al-pagine" content="vere">',
    Object.keys(scritte).length && `<meta name="al-titoli" content="${sicuro(JSON.stringify(Object.fromEntries(Object.entries(scritte).map(([v, x]) => [v, x.titolo]))))}">`,
    pagina.google ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">',
    ...Object.entries({ 'og:type': 'website', 'og:site_name': 'Aprilia Live', 'og:locale': 'it_IT', 'og:title': titolo, 'og:description': descrizione, 'og:url': url, 'og:image': `${DOMINIO}/icone/condividi.png` }).map(([k, v]) => `<meta property="${k}" content="${sicuro(v)}">`),
    '<meta name="twitter:card" content="summary_large_image">',
    pagina.vista === 'menu' && `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Aprilia Live', alternateName: NOME_SITO, url: `${DOMINIO}/`, inLanguage: 'it' })}</script>`,
    '<style>.testo-pagina { max-width: 760px; margin: 0 auto; padding: 24px 18px; line-height: 1.5; } .testo-pagina a { color: inherit; }</style>'
  ].filter(Boolean).join('\n');
  const menu = VIE_MENU.map((v) => tutte.find((x) => x.vista === v)).map((x) => `<a href="${x.via}">${sicuro(x.vista === 'menu' ? 'Aprilia Live' : x.titolo)}</a>`).join(' · ');
  let html = cambia(modello, '<meta charset="utf-8">', `<meta charset="utf-8">\n${testa}`);
  html = cambia(html, vecchi[0], `<title>${sicuro(titolo)}</title>`);
  html = cambia(html, vecchi[1], `<meta name="description" content="${sicuro(descrizione)}">`);
  return cambia(html, 'tabindex="-1"></main>', `tabindex="-1"><div class="testo-pagina"><h1>${sicuro(pagina.titolo)}</h1>${pagina.testo}<nav>${menu}</nav></div></main>`);
}

export const mappaDelSito = (pagine, giorno) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pagine.filter((x) => x.google).map((x) => `<url><loc>${DOMINIO}${x.via}</loc><lastmod>${giorno}</lastmod></url>`).join('\n')}\n</urlset>\n`;

export async function genera(uscita, quando = new Date()) {
  await rm(uscita, { recursive: true, force: true });
  await mkdir(join(uscita, 'dati'), { recursive: true });
  for (const nome of await readdir(join(RADICE, 'app'))) if (!['test', 'package.json', 'index.html'].includes(nome)) await cp(join(RADICE, 'app', nome), join(uscita, nome), { recursive: true });
  const dati = {};
  for (const nome of DATI) {
    const testo = await readFile(join(RADICE, 'dati', `${nome}.json`), 'utf8');
    dati[nome] = JSON.parse(testo);
    await writeFile(join(uscita, 'dati', `${nome}.json`), testo);
  }
  const modello = await readFile(join(RADICE, 'app', 'index.html'), 'utf8');
  const scritte = JSON.parse(await readFile(join(RADICE, 'dati', 'config', 'pagine-google.json'), 'utf8')).pagine;
  const pagine = tutteLePagine(dati, quando, scritte);
  for (const x of pagine) {
    const file = join(uscita, x.via === '/' ? 'index.html' : `${x.via.slice(1)}.html`); // farmacie.html si apre come /farmacie
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, paginaHtml(modello, x, pagine, scritte));
  }
  await writeFile(join(uscita, '404.html'), `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Pagina non trovata - Aprilia Live</title><body style="font-family:system-ui,sans-serif;background:#0E1A33;color:#fff;display:grid;place-content:center;min-height:90vh;text-align:center;padding:20px"><h1>Questa pagina non c'è</h1><p><a href="/" style="color:#C6F432">Vai ad Aprilia Live</a></p></body></html>\n`);
  await writeFile(join(uscita, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${DOMINIO}/sitemap.xml\n`);
  await writeFile(join(uscita, 'sitemap.xml'), mappaDelSito(pagine, quando.toISOString().slice(0, 10)));
  return pagine;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pagine = await genera(join(RADICE, '_sito'));
  console.log(`Pagine scritte: ${pagine.length}, di cui per Google: ${pagine.filter((x) => x.google).length}`);
}
