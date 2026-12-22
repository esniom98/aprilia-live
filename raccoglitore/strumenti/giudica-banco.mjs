// Chiede al giudice (Claude) i casi dubbi del banco di prova del raggruppamento e salva le risposte in
// test/fixture/raggruppa-banco-giudizi.json. Così la misura (strumenti/misura-raggruppamento.mjs) dice quanto il giudice
// migliora il raggruppamento, anche senza internet. Serve la chiave ANTHROPIC_API_KEY.
//   node strumenti/giudica-banco.mjs                 → casi dubbi con le regole di oggi
//   node strumenti/giudica-banco.mjs --senza-toppe   → anche quelli senza le regole aggiunte a mano (prova di resistenza)
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { raggruppa, decidiDubbi } from '../src/raggruppa.mjs';
import { creaGiudice } from '../src/giudice.mjs';
import { misura } from '../src/misura-raggruppamento.mjs';
import { impronteSalvate } from '../src/collegamenti.mjs';
import { leggiTesti } from '../src/lettura.mjs';

const leggi = async (u) => JSON.parse(await readFile(new URL(u, import.meta.url), 'utf8'));
const ranking = await leggi('../../dati/config/ranking.json');
const banco = await leggi('../test/fixture/raggruppa-banco-di-prova.json');
const impronte = impronteSalvate((await leggi('../test/fixture/raggruppa-banco-impronte.json')).impronte);
// il giudice legge il testo vero: si scarica adesso dai giornali (nel repository ci sono solo le impronte)
const letti = new Map();
await leggiTesti(banco.articoli, letti, { adesso: Date.parse('2026-12-19T00:00:00Z'), giorni: 60, massimo: 1000, perSito: 1000 });
const testi = new Map([...letti].filter(([, v]) => v.testo).map(([id, v]) => [id, v.testo]));
console.log(`Testi letti per il giudice: ${testi.size}`);
const fileGiudizi = new URL('../test/fixture/raggruppa-banco-giudizi.json', import.meta.url);
const giudizi = new Map(existsSync(fileGiudizi) ? Object.entries((await leggi('../test/fixture/raggruppa-banco-giudizi.json')).giudizi) : []);
const configurazioni = [ranking];
if (process.argv.includes('--senza-toppe')) {
  const s = structuredClone(ranking);
  Object.assign(s.raggruppamento, { alias: [], modiDiDire: [], sogliaContenuto: 0, indizi: { ...s.raggruppamento.indizi, minimo: 0 }, protagonista: { ...s.raggruppamento.protagonista, categorie: [] } });
  configurazioni.push(s);
}
for (const c of configurazioni) c.raggruppamento.giudice = { ...(c.raggruppamento.giudice ?? {}), massimoPerGiro: 1000 };
const giudice = await creaGiudice({ raggruppamento: { giudice: { ...ranking.raggruppamento.giudice, attivo: true } } }, { log: console.log });
if (!giudice) { console.log('Giudice spento: manca la chiave ANTHROPIC_API_KEY (o raggruppamento.giudice.attivo è false).'); process.exit(1); }
giudice.regole.massimoPerGiro = 1000;
giudice.regole.massimoAlGiorno = Infinity;
const tempi = banco.articoli.map((a) => Date.parse(a.data));
let domande = 0;
for (const cfg of configurazioni) {
  // tutto il banco e ogni 2 ore (come nell'app): i casi dubbi cambiano man mano che arrivano gli articoli
  const momenti = [Infinity];
  for (let t = Math.min(...tempi) + 2 * 3600e3; t <= Math.max(...tempi) + 2 * 3600e3; t += 2 * 3600e3) momenti.push(t);
  for (const t of momenti) {
    const qui = banco.articoli.filter((a) => Date.parse(a.data) <= t && Date.parse(a.data) > t - 7 * 24 * 3600e3);
    if (qui.length < 2) continue;
    domande += await decidiDubbi(qui, cfg, { testi, impronte, giudizi, giudice, adesso: Date.parse('2026-12-18T12:00:00Z') });
  }
}
await writeFile(fileGiudizi, JSON.stringify({
  _aiuto: `Risposte del giudice (${giudice.regole.modello}) sui casi dubbi del banco di prova del raggruppamento (strumenti/giudica-banco.mjs).`,
  giudizi: Object.fromEntries([...giudizi].sort(([x], [y]) => x.localeCompare(y)))
}, null, 1) + '\n');
const giusta = new Map(banco.articoli.map((a) => [a.id, a.storia]));
let giuste = 0, sbagliate = 0;
for (const [k, g] of giudizi) {
  const [x, y] = k.split('|');
  const vero = giusta.get(x) === giusta.get(y);
  const unisce = g.stesso && g.sicurezza === 'alta';
  if (unisce === vero) giuste++; else { sbagliate++; console.log(`DIVERSO DAL BANCO (${vero ? 'stesso fatto' : 'fatti diversi'}): ${g.titoli?.join(' || ')} → ${g.motivo}`); }
}
console.log(`Domande nuove: ${domande}. Risposte in tutto: ${giudizi.size}: ${giuste} uguali al banco di prova, ${sbagliate} diverse.`);
const m = misura(raggruppa(banco.articoli, ranking, { impronte, giudizi }), banco.articoli, banco.dubbi);
console.log(`Con il giudice: ${m.storieMiste.length} storie con fatti diversi, ${m.fattiSpezzati.length} fatti spezzati.`);
