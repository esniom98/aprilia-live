// Scarica il meteo di Aprilia e lo salva in dati/meteo.json. Se qualcosa va storto NON tocca il file
// (resta il meteo precedente, che l'app smette di mostrare da sola quando diventa troppo vecchio) e non blocca il giro delle notizie.
import { writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { scaricaMeteo } from './meteo.mjs';

const FILE = fileURLToPath(new URL('../../dati/meteo.json', import.meta.url));

try {
  const meteo = await scaricaMeteo();
  await writeFile(`${FILE}.tmp`, JSON.stringify(meteo) + '\n');
  await rename(`${FILE}.tmp`, FILE);
  console.log(`Meteo salvato: ${meteo.adesso.temp}° ad Aprilia (${meteo.oraLocale}).`);
} catch (e) {
  console.log(`Meteo non aggiornato: ${e.message}`);
}
