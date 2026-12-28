// Aggiorna dati/carburanti.json (prezzi dei distributori di Aprilia). Se qualcosa va storto NON tocca il file:
// l'app smette da sola di mostrare i prezzi dopo tre giorni. Non blocca il giro delle notizie.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { scarica, serveAggiornare } from './carburanti.mjs';

const percorso = (x) => fileURLToPath(new URL(`../../dati/${x}`, import.meta.url));
const FILE = percorso('carburanti.json');
const leggi = (f) => readFile(f, 'utf8').then(JSON.parse).catch(() => null);

try {
  const attuale = await leggi(FILE);
  const correzioni = (await leggi(percorso('config/carburanti.json')))?.distributori ?? {};
  if (!serveAggiornare(attuale, correzioni)) {
    console.log('Carburanti già controllati da poco: non rileggo i file.');
  } else {
    const dati = await scarica({ correzioni });
    await writeFile(`${FILE}.tmp`, JSON.stringify(dati) + '\n');
    await rename(`${FILE}.tmp`, FILE);
    console.log(`Carburanti salvati: ${dati.distributori.length} distributori, prezzi del ${dati.estrazione}.`);
  }
} catch (e) {
  console.log(`Carburanti non aggiornati: ${e.message}`);
}
