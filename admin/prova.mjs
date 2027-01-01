// Apre il pannello sul computer, con i dati del progetto e senza toccarli: node prova.mjs [porta] [--esempio] [--accesso]
// Con --accesso si entra davvero, con prova@esempio.it e la password password-di-prova. Le email non partono: si leggono qui nel terminale.
// Con --esempio i conteggi sono inventati, per vedere come sono fatte Installazioni e Utilizzo.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { rispondi } from './server/pannello.mjs';
import { coppieDaUnire } from '../raccoglitore/src/raggruppa.mjs';
import { prepara } from './prepara.mjs';
import { githubFinto, databaseFinto, numeriDiEsempio, scadenzeDiEsempio } from './test/finti.mjs';

const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
// Con --esempio si calcolano adesso anche le notizie da unire, come fa il raccoglitore.
const leggi = async (f) => JSON.parse(await readFile(new URL(`../dati/${f}.json`, import.meta.url), 'utf8'));
const esempio = process.argv.includes('--esempio') ? { 'dati/stato.json': JSON.stringify({ ...await leggi('stato'), daUnire: coppieDaUnire((await leggi('notizie')).storie, (await leggi('archivio')).articoli, await leggi('config/ranking')) }) } : {};
const cartella = await prepara(), github = githubFinto(esempio), CONTEGGI = databaseFinto();
if (process.argv.includes('--esempio')) { await numeriDiEsempio(CONTEGGI, Date.now()); await scadenzeDiEsempio(CONTEGGI, Date.now()); }
const env = { CONTEGGI, ADMIN_EMAIL: 'prova@esempio.it', ADMIN_PASSWORD: 'password-di-prova', GITHUB_REPO: 'prova/prova', GITHUB_TOKEN: 'finto', POSTA: { send: async (m) => console.log(`Email di prova: ${m.subject}\n${m.text}`) }, PAGINE: { async fetch(r) {
  const via = new URL(r.url).pathname, file = via === '/' ? '/index.html' : extname(via) ? via : `${via}.html`;
  try { return new Response(await readFile(join(cartella, file)), { headers: { 'content-type': TIPI[extname(file)] ?? 'application/octet-stream' } }); } catch { return new Response('Non trovato', { status: 404 }); }
} } };

const server = createServer(async (q, s) => {
  const pezzi = []; for await (const p of q) pezzi.push(p);
  const r = await rispondi(new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, ...(pezzi.length && { body: Buffer.concat(pezzi) }) }), env, { fetchFn: github.fetchFn, ...(!process.argv.includes('--accesso') && { entra: async () => 'prova' }) }).catch((e) => Response.json({ errore: e.message }, { status: 502 }));
  s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
});
server.listen(Number(process.argv[2]) || 8787, () => console.log(`Pannello di prova: http://localhost:${server.address().port}`));
