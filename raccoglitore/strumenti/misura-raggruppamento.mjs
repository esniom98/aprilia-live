// Misura il raggruppamento sul banco di prova (notizie vere con la storia giusta decisa a mano):
// quante storie uniscono fatti diversi e quanti fatti restano spezzati in più storie.
//   node strumenti/misura-raggruppamento.mjs          → riassunto ed elenco degli errori
//   node strumenti/misura-raggruppamento.mjs --json   → solo i numeri
//   --senza-testi      → senza il testo degli articoli (solo titolo e sottotitolo, come prima del 18/12)
//   --senza-lettura    → senza la terza fase (collegamenti letti nel testo e giudice): il raggruppamento di prima
//   --senza-toppe      → senza le regole aggiunte a mano per casi singoli (alias, indizi, contenuto, protagonista):
//                        misura quanto il sistema regge da solo sui casi nuovi
// Impronte del testo degli articoli: test/fixture/raggruppa-banco-impronte.json. Risposte del giudice (se ci sono): test/fixture/raggruppa-banco-giudizi.json
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { raggruppa } from '../src/raggruppa.mjs';
import { misura } from '../src/misura-raggruppamento.mjs';
import { impronteSalvate } from '../src/collegamenti.mjs';

const ranking = JSON.parse(await readFile(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8'));
const banco = JSON.parse(await readFile(new URL('../test/fixture/raggruppa-banco-di-prova.json', import.meta.url), 'utf8'));
const opz = (n) => process.argv.includes(n);
const r = ranking.raggruppamento ?? (ranking.raggruppamento = {});
if (opz('--senza-lettura')) r.collegamenti = { ...(r.collegamenti ?? {}), attivo: false };
if (opz('--senza-toppe')) Object.assign(r, { alias: [], modiDiDire: [], sogliaContenuto: 0, indizi: { ...(r.indizi ?? {}), minimo: 0 }, protagonista: { ...(r.protagonista ?? {}), categorie: [] } });
const fileImpronte = new URL('../test/fixture/raggruppa-banco-impronte.json', import.meta.url);
const fileGiudizi = new URL('../test/fixture/raggruppa-banco-giudizi.json', import.meta.url);
const impronte = !opz('--senza-testi') && existsSync(fileImpronte) ? impronteSalvate(JSON.parse(await readFile(fileImpronte, 'utf8')).impronte) : new Map();
const giudizi = new Map(existsSync(fileGiudizi) && !opz('--senza-giudice') ? Object.entries(JSON.parse(await readFile(fileGiudizi, 'utf8')).giudizi) : []);
const lettura = { impronte, giudizi };
const t0 = performance.now();
const dubbi = [];
const storie = raggruppa(banco.articoli, ranking, { ...lettura, dubbi });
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
  const contesto = banco.articoli.filter((a) => Date.parse(a.data) <= t); // come l'archivio: serve a contare i nomi rari
  momenti++;
  const mm = misura(raggruppa(qui, ranking, { ...lettura, contesto }), qui, banco.dubbi);
  for (const s of mm.storieMiste) { const k = s.map((f) => f.storia).sort().join(' + '); if (!momentiSbagliati.has(k)) momentiSbagliati.set(k, s); }
  for (const f of mm.fattiSpezzati) if (!momentiSpezzati.has(f.storia)) momentiSpezzati.set(f.storia, f);
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ storieApp: m.storieApp, storieGiuste: m.storieGiuste, storieMiste: m.storieMiste.length, fattiSpezzati: m.fattiSpezzati.length, coppieSbagliate: m.coppieSbagliate, coppieMancate: m.coppieMancate, momenti, unioniSbagliateNelTempo: momentiSbagliati.size, spezzatiNelTempo: momentiSpezzati.size, testi: impronte.size, giudizi: giudizi.size, dubbiSenzaGiudizio: dubbi.length, ms }));
} else {
  console.log(`Banco di prova: ${m.articoli} articoli, ${m.storieGiuste} fatti diversi. L'algoritmo fa ${m.storieApp} storie (${ms} ms).`);
  console.log(`- Storie che uniscono fatti diversi: ${m.storieMiste.length} (${m.coppieSbagliate} coppie di articoli sbagliate)`);
  console.log(`- Fatti spezzati in più storie: ${m.fattiSpezzati.length} (${m.coppieMancate} coppie di articoli che mancano, su ${m.coppieGiuste})`);
  console.log(`Articoli con il testo letto: ${impronte.size}. Risposte del giudice: ${giudizi.size}. Casi dubbi ancora senza risposta: ${dubbi.length}.`);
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
