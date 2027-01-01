// Aggiorna dati/necrologi.json (annunci degli ultimi 30 giorni, da Aprilia News, Fantini Zanettini e Carosi). Se qualcosa va storto NON tocca il file
// (l'app tiene i dati già salvati e nasconde da sola quelli oltre i 30 giorni). Non blocca il giro delle notizie.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serveAggiornare, dataItalia } from './necrologi.mjs';
import { costruisciTutti } from './necrologi-unione.mjs';

const FILE = fileURLToPath(new URL('../../dati/necrologi.json', import.meta.url));

try {
  const attuale = await readFile(FILE, 'utf8').then(JSON.parse).catch(() => null);
  if (!serveAggiornare(attuale)) {
    console.log('Necrologi già controllati da poco: non rileggo le pagine.');
  } else {
    const dati = await costruisciTutti({ oggi: dataItalia(), attuale });
    await writeFile(`${FILE}.tmp`, JSON.stringify(dati) + '\n');
    await rename(`${FILE}.tmp`, FILE);
    console.log(`Necrologi salvati: ${dati.annunci.length} annunci, ${dati.annunci.filter((a) => a.funerale).length} con esequie.`);
  }
} catch (e) {
  console.log(`Necrologi non aggiornati: ${e.message}`);
}
