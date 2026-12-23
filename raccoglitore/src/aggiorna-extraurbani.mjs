// Aggiorna dati/cotral.json e dati/treni.json (bus Cotral e treni che passano da Aprilia). Vedi extraurbani.mjs.
// Ogni rete è per conto suo: se una fonte non risponde o cambia forma restano i suoi orari di prima (finché valgono) e l'altra si aggiorna lo stesso.
// --forza = controlla subito, anche se l'ultimo controllo è recente. --rete cotral | treni = una sola.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { aggiornaRete, orarioCotral, orarioTreni, serveControllareRete } from './extraurbani.mjs';
import { USER_AGENT } from './immagini.mjs';
import { dataItalia } from './turni.mjs';

const LETTORI = { cotral: orarioCotral, treni: orarioTreni };
const forza = process.argv.includes('--forza');
const sola = process.argv.includes('--rete') ? process.argv[process.argv.indexOf('--rete') + 1] : null;

async function scarica(url) {
  const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(180_000) });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

for (const [rete, leggi] of Object.entries(LETTORI)) {
  if (sola && sola !== rete) continue;
  const file = fileURLToPath(new URL(`../../dati/${rete}.json`, import.meta.url));
  const attuale = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
  if (!forza && !serveControllareRete(attuale)) { console.log(`${rete}: già controllato da poco.`); continue; }
  const nuovo = await aggiornaRete(rete, attuale, { oggi: dataItalia(), scarica, leggi });
  await writeFile(`${file}.tmp`, JSON.stringify(nuovo) + '\n');
  await rename(`${file}.tmp`, file);
  const o = nuovo.orari[0];
  console.log(`${rete}: ${o ? `${o.corse.length} corse, ${o.da}→${o.a}` : 'nessun orario'}${nuovo.controllo.errore ? `. Problema: ${nuovo.controllo.errore}` : '.'}`);
  if (nuovo.controllo.errore) process.exitCode = 1;
}
