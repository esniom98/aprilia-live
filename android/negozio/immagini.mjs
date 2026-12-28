// Immagini per la pagina del Play Store: 6 schermate (1080x1920) e la copertina (1024x500), fatte dall'app vera.
// Uso, dalla cartella del progetto: node sito/genera.mjs && node android/negozio/immagini.mjs CARTELLA
// Serve Playwright. Niente foto dei giornali e niente necrologi: nella pubblicità di uno store non si usano immagini o nomi di altri.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const SITO = fileURLToPath(new URL('../../_sito', import.meta.url));
const uscita = process.argv[2];
if (!uscita) throw new Error('Manca la cartella dove scrivere le immagini');

const SCHERMATE = [
  { file: '1-menu', via: '/', titolo: 'Tutta Aprilia in un\'app' },
  { file: '2-farmacie', via: '/farmacie', titolo: 'La farmacia di turno, subito' },
  { file: '3-rifiuti', via: '/rifiuti/zona-1', titolo: 'Cosa esporre stasera' },
  { file: '4-trasporti', via: '/trasporti', titolo: 'Bus, Cotral e treni' },
  { file: '5-meteo', via: '/meteo', titolo: 'Il meteo ora per ora' },
  { file: '6-carburanti', via: '/carburanti', titolo: 'Il pieno dove costa meno' }
];
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

// Nella schermata del menù si vedono solo notizie di eventi, cultura e sport: niente cronaca nera nella vetrina.
async function leggi(via) {
  const file = via === '/' ? 'index.html' : extname(via) ? via : `${via}.html`;
  const dati = await readFile(join(SITO, file));
  if (via !== '/dati/notizie.json') return [dati, extname(file)];
  const notizie = JSON.parse(dati);
  const serene = notizie.storie.filter((s) => ['eventi', 'cultura', 'sport'].includes(s.categoria));
  return [JSON.stringify({ ...notizie, ultimora: null, storie: serene }), '.json'];
}
const server = createServer(async (domanda, risposta) => {
  try {
    const [corpo, tipo] = await leggi(new URL(domanda.url, 'http://x').pathname);
    risposta.writeHead(200, { 'content-type': TIPI[tipo] ?? 'application/octet-stream' }).end(corpo);
  } catch { risposta.writeHead(404).end(); }
}).listen(0);
await new Promise((ok) => server.once('listening', ok));
const base = `http://localhost:${server.address().port}`;

const carattere = (await readFile(join(SITO, 'font/manrope.woff2'))).toString('base64');
const STILE = `@font-face { font-family: Manrope; src: url(data:font/woff2;base64,${carattere}); font-weight: 200 800; }
* { box-sizing: border-box; margin: 0; } body { font-family: Manrope; color: #fff; background: linear-gradient(170deg, #2C6BD1, #0E1A33 62%); overflow: hidden; }
.live { background: #C6F432; color: #0E1A33; border-radius: .22em; padding: 0 .24em; font-weight: 800; }`;

await mkdir(uscita, { recursive: true });
const browser = await chromium.launch();
const telefono = await browser.newContext({ viewport: { width: 360, height: 620 }, deviceScaleFactor: 2.5, locale: 'it-IT', timezoneId: 'Europe/Rome', isMobile: true, hasTouch: true, serviceWorkers: 'block', permissions: ['geolocation'], geolocation: { latitude: 41.5945, longitude: 12.6535 } });
// Solo file nostri e mappe: fuori restano le foto dei giornali, i conteggi e la copia dei dati su GitHub
await telefono.route((u) => u.origin !== base && !u.hostname.endsWith('tile.openstreetmap.org'), (r) => r.abort());
const tela = await browser.newContext({ viewport: { width: 1080, height: 1920 } });

for (const s of SCHERMATE) {
  const p = await telefono.newPage();
  await p.goto(base + s.via);
  await p.waitForTimeout(2500);
  const foto = (await p.screenshot()).toString('base64');
  await p.close();
  const t = await tela.newPage();
  await t.setContent(`<style>${STILE} h1 { height: 330px; padding: 40px 70px 0; display: grid; place-content: center; text-align: center; font-size: 82px; line-height: 1.08; font-weight: 800; letter-spacing: -.02em; }
    img { display: block; width: 900px; margin: 0 auto; border-radius: 56px; border: 10px solid #06101F; box-shadow: 0 30px 80px #0009; }</style><h1>${s.titolo}</h1><img src="data:image/png;base64,${foto}">`);
  await t.evaluate(() => document.fonts.load('800 82px Manrope'));
  await writeFile(join(uscita, `${s.file}.png`), await t.screenshot());
  await t.close();
}

const c = await browser.newPage({ viewport: { width: 1024, height: 500 } });
await c.setContent(`<style>${STILE} body { height: 500px; display: grid; place-content: center; justify-items: center; gap: 26px; text-align: center; }
  h1 { font-size: 118px; line-height: 1; font-weight: 800; letter-spacing: -.03em; } p { font-size: 38px; font-weight: 600; } small { font-size: 27px; opacity: .85; }</style>
  <h1>Aprilia <span class="live">LIVE</span></h1><p>Tutto sulla città di Aprilia</p><small>Notizie · Farmacie · Rifiuti · Trasporti · Meteo</small>`);
await c.evaluate(() => document.fonts.load('800 82px Manrope'));
await writeFile(join(uscita, 'copertina.png'), await c.screenshot());
await browser.close();
server.close();
