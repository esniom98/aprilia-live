// Aggiorna dati/elezioni-notizie.json dalle notizie raccolte. Se qualcosa va storto NON tocca il file.
// Scrive solo quando cambia qualcosa, così non si fa un salvataggio a ogni giro.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { costruisciElezioni } from './elezioni.mjs';

const file = (nome) => fileURLToPath(new URL(`../../dati/${nome}`, import.meta.url));
const leggi = (nome) => readFile(file(nome), 'utf8').then(JSON.parse);

try {
  const dati = await leggi('elezioni.json');
  const archivio = await leggi('archivio.json');
  const prima = await leggi('elezioni-notizie.json').catch(() => null);
  const ora = costruisciElezioni(archivio.articoli, dati, prima);
  if (prima && JSON.stringify([prima.notizie, prima.segnalazioni]) === JSON.stringify([ora.notizie, ora.segnalazioni])) {
    console.log('Elezioni: nessuna novità.');
  } else {
    const uscita = file('elezioni-notizie.json');
    await writeFile(`${uscita}.tmp`, JSON.stringify({ aggiornato: new Date().toISOString(), ...ora }) + '\n');
    await rename(`${uscita}.tmp`, uscita);
    console.log(`Elezioni: ${ora.notizie.length} notizie, ${ora.segnalazioni.length} possibili nuovi candidati.`);
  }
} catch (e) {
  console.log(`Elezioni non aggiornate: ${e.message}`);
}
