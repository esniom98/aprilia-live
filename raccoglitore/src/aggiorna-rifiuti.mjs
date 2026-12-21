// Aggiorna dati/rifiuti.json (giorni di raccolta differenziata delle 6 zone di Aprilia).
// Se qualcosa va storto i giorni già salvati NON si toccano (l'app li usa finché la data li copre, poi nasconde la scheda);
// si scrive solo l'errore in "controllo", così si vede. Non blocca il giro delle notizie. Esce con errore solo se il controllo è fallito,
// così GitHub può avvisare.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { scaricaCalendari, unisci, serveControllare } from './rifiuti.mjs';
import { dataItalia } from './turni.mjs';

const FILE = fileURLToPath(new URL('../../dati/rifiuti.json', import.meta.url));
const forza = process.argv.includes('--forza');

const attuale = await readFile(FILE, 'utf8').then(JSON.parse).catch(() => null);
const oggi = dataItalia();
if (!forza && !serveControllare(attuale, oggi)) {
  console.log('Calendario dei rifiuti già controllato da poco: non rileggo i PDF.');
} else {
  let nuovi = {};
  let errore = null;
  try {
    const r = await scaricaCalendari();
    nuovi = r.nuovi;
    if (r.errori.length) errore = r.errori.join(' · ');
  } catch (e) {
    errore = e.message;
  }
  const file = unisci(attuale, nuovi, { oggi, errore });
  await writeFile(`${FILE}.tmp`, JSON.stringify(file) + '\n');
  await rename(`${FILE}.tmp`, FILE);
  const zone = Object.keys(file.zone).length;
  console.log(`Rifiuti: ${Object.keys(nuovi).length} zone lette bene, ${zone} zone nel file${errore ? `. Problema: ${errore}` : '.'}`);
  if (errore) process.exitCode = 1;
}
