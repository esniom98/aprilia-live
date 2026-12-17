// Misura il raggruppamento sul banco di prova (notizie vere con la storia giusta decisa a mano):
// quante storie uniscono fatti diversi e quanti fatti restano spezzati in più storie.
//   node strumenti/misura-raggruppamento.mjs          → riassunto ed elenco degli errori
//   node strumenti/misura-raggruppamento.mjs --json   → solo i numeri
import { readFile } from 'node:fs/promises';
import { raggruppa } from '../src/raggruppa.mjs';
import { misura } from '../src/misura-raggruppamento.mjs';

const ranking = JSON.parse(await readFile(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8'));
const banco = JSON.parse(await readFile(new URL('../test/fixture/raggruppa-banco-di-prova.json', import.meta.url), 'utf8'));
const t0 = performance.now();
const storie = raggruppa(banco.articoli, ranking);
const ms = Math.round(performance.now() - t0);
const m = misura(storie, banco.articoli, banco.dubbi);
// come nell'app: ogni 2 ore si raggruppano solo gli articoli usciti fino a quel momento (ultimi 7 giorni).
// Un errore che compare anche in un solo momento si vede nell'app per un po' (es. la 46enne unita ai controlli il 17/12)
const tempi = banco.articoli.map((a) => Date.parse(a.data));
const momentiSbagliati = new Map(), momentiSpezzati = new Map();
let momenti = 0;
for (let t = Math.min(...tempi) + 2 * 3600e3; t <= Math.max(...tempi) + 2 * 3600e3; t += 2 * 3600e3) {
  const qui = banco.articoli.filter((a) => Date.parse(a.data) <= t && Date.parse(a.data) > t - 7 * 24 * 3600e3);
  if (qui.length < 2) continue;
  momenti++;
  const mm = misura(raggruppa(qui, ranking), qui, banco.dubbi);
  for (const s of mm.storieMiste) { const k = s.map((f) => f.storia).sort().join(' + '); if (!momentiSbagliati.has(k)) momentiSbagliati.set(k, s); }
  for (const f of mm.fattiSpezzati) if (!momentiSpezzati.has(f.storia)) momentiSpezzati.set(f.storia, f);
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ storieApp: m.storieApp, storieGiuste: m.storieGiuste, storieMiste: m.storieMiste.length, fattiSpezzati: m.fattiSpezzati.length, coppieSbagliate: m.coppieSbagliate, coppieMancate: m.coppieMancate, momenti, unioniSbagliateNelTempo: momentiSbagliati.size, spezzatiNelTempo: momentiSpezzati.size, ms }));
} else {
  console.log(`Banco di prova: ${m.articoli} articoli, ${m.storieGiuste} fatti diversi. L'algoritmo fa ${m.storieApp} storie (${ms} ms).`);
  console.log(`- Storie che uniscono fatti diversi: ${m.storieMiste.length} (${m.coppieSbagliate} coppie di articoli sbagliate)`);
  console.log(`- Fatti spezzati in più storie: ${m.fattiSpezzati.length} (${m.coppieMancate} coppie di articoli che mancano, su ${m.coppieGiuste})`);
  console.log(`Nel tempo (${momenti} momenti, ogni 2 ore, come li vede l'app): ${momentiSbagliati.size} unioni sbagliate diverse, ${momentiSpezzati.size} fatti spezzati diversi (anche solo per qualche ora).`);
  for (const s of m.storieMiste) {
    console.log('\nUNITI PER ERRORE:');
    for (const f of s) console.log(`  [${f.storia}] ${f.titoli.slice(0, 3).join(' | ')}${f.titoli.length > 3 ? ` (+${f.titoli.length - 3})` : ''}`);
  }
  for (const f of m.fattiSpezzati) {
    console.log(`\nSPEZZATO [${f.storia}]:`);
    for (const p of f.pezzi) console.log(`  - ${p.slice(0, 3).join(' | ')}${p.length > 3 ? ` (+${p.length - 3})` : ''}`);
  }
  const soloNelTempo = [...momentiSbagliati.entries()].filter(([k]) => !m.storieMiste.some((s) => s.map((f) => f.storia).sort().join(' + ') === k));
  for (const [, s] of soloNelTempo) {
    console.log('\nUNITI PER ERRORE (solo in certi momenti):');
    for (const f of s) console.log(`  [${f.storia}] ${f.titoli.slice(0, 2).join(' | ')}${f.titoli.length > 2 ? ` (+${f.titoli.length - 2})` : ''}`);
  }
  const spezzatiNelTempo = [...momentiSpezzati.values()].filter((f) => !m.fattiSpezzati.some((g) => g.storia === f.storia));
  for (const f of spezzatiNelTempo) {
    console.log(`\nSPEZZATO (solo in certi momenti) [${f.storia}]:`);
    for (const p of f.pezzi) console.log(`  - ${p.slice(0, 2).join(' | ')}${p.length > 2 ? ` (+${p.length - 2})` : ''}`);
  }
}
