// Legge il testo degli articoli del banco di prova del raggruppamento (pagine dei giornali, rispettando robots.txt)
// e ne salva l'IMPRONTA (parole in ordine alfabetico, non il testo: il repository è pubblico) in
// test/fixture/raggruppa-banco-impronte.json, così prove e misure funzionano anche senza internet.
//   node strumenti/leggi-testi-banco.mjs     → legge solo gli articoli che non hanno ancora l'impronta
// Serve una rete che raggiunga i giornali (es. GitHub Actions: workflow "Leggi testi del banco di prova").
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { leggiTesti } from '../src/lettura.mjs';
import { improntaDi, improntaCorta } from '../src/collegamenti.mjs';

const fileBanco = new URL('../test/fixture/raggruppa-banco-di-prova.json', import.meta.url);
const fileImpronte = new URL('../test/fixture/raggruppa-banco-impronte.json', import.meta.url);
const banco = JSON.parse(await readFile(fileBanco, 'utf8'));
const prima = existsSync(fileImpronte) ? JSON.parse(await readFile(fileImpronte, 'utf8')).impronte ?? {} : {};
const daLeggere = banco.articoli.filter((a) => !prima[a.id]);
const testi = new Map();
const adesso = Math.max(...banco.articoli.map((a) => Date.parse(a.data))) + 3600e3;
for (let giro = 0; giro < 3; giro++) {
  const r = await leggiTesti(daLeggere, testi, { adesso, giorni: 60, massimo: 1000, perSito: 1000 });
  console.log(`giro ${giro + 1}: provate ${r.provate}, lette ${r.lette}`);
  if (!r.provate) break;
}
const impronte = { ...prima };
for (const a of daLeggere) if (testi.get(a.id)?.testo) impronte[a.id] = improntaCorta(improntaDi(testi.get(a.id).testo));
const ordinate = Object.fromEntries(Object.entries(impronte).sort(([x], [y]) => x.localeCompare(y)));
await writeFile(fileImpronte, JSON.stringify({
  _aiuto: 'Impronte del testo degli articoli del banco di prova del raggruppamento (strumenti/leggi-testi-banco.mjs): per ogni articolo tre elenchi in ordine alfabetico, cioè le parole scritte in minuscolo, le parole con la maiuscola in mezzo alla frase e i numeri. Servono a confrontare gli articoli senza pubblicare il testo dei giornali. Gli articoli che mancano (Google Notizie, siti che non si leggono) si confrontano solo con titolo e sottotitolo.',
  impronte: ordinate
}).replace(/\],"/g, '],\n"') + '\n');
console.log(`Impronte: ${Object.keys(ordinate).length} su ${banco.articoli.length} articoli`);
