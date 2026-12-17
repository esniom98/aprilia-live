// Misura le categorie sul banco di prova (notizie vere con la categoria giusta decisa a mano).
//   node strumenti/misura-categorie.mjs          → riassunto ed elenco degli errori
//   node strumenti/misura-categorie.mjs --json   → solo i numeri
import { readFile } from 'node:fs/promises';
import { misuraCategorie, misuraNelTempo } from '../src/misura-categorie.mjs';

const leggi = async (f) => JSON.parse(await readFile(new URL(f, import.meta.url), 'utf8'));
const config = await leggi('../../dati/config/categorie.json');
const ranking = await leggi('../../dati/config/ranking.json');
const rilevanza = await leggi('../../dati/config/rilevanza.json');
const banco = await leggi('../test/fixture/categorie-banco-di-prova.json');
const luoghi = [...(rilevanza.luogo?.citta ?? []), ...(rilevanza.luogo?.altriComuni ?? [])];

const m = misuraCategorie(banco.articoli, config, { luoghi, ranking, rilevanza });
const t = misuraNelTempo(banco.articoli, config, { luoghi });
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ articoli: m.articoli, erroriArticoli: m.erroriArticoli.length, storie: m.storie, erroriStorie: m.erroriStorie.length, storieConCategorieMiste: m.storieConCategorieMiste.length, momenti: t.momenti, sbagliatiNelTempo: t.sbagliati.length }));
} else {
  console.log(`Banco di prova: ${m.articoli} articoli. Sbagliati: ${m.erroriArticoli.length}.`);
  console.log(`Storie nell'app: ${m.storie}. Con la categoria sbagliata: ${m.erroriStorie.length}.`);
  console.log(`Storie che uniscono notizie di categorie diverse: ${m.storieConCategorieMiste.length}.`);
  console.log(`Nel tempo (${t.momenti} momenti, ogni 2 ore): articoli sbagliati almeno una volta: ${t.sbagliati.length}.`);
  console.log('\nPer categoria (giusti / articoli):');
  for (const [id, v] of Object.entries(m.perCategoria)) console.log(`  ${id}: ${v.giusti}/${v.articoli}`);
  console.log('\nARTICOLI SBAGLIATI:');
  for (const e of m.erroriArticoli) console.log(`- [${e.attesa} → ${e.data}, ${e.certezza}] ${e.fonte}: ${e.titolo}\n    ${e.motivo}`);
  console.log('\nSTORIE SBAGLIATE:');
  for (const e of m.erroriStorie) console.log(`- [${e.attesa} → ${e.data}${e.dubbia ? ', dubbia' : ''}] (${e.fonti} fonti) ${e.fonte}: ${e.titolo}`);
  for (const g of m.storieConCategorieMiste) console.log(`\nSTORIA CON CATEGORIE MISTE:\n  ${g.join('\n  ')}`);
  const soloNelTempo = t.sbagliati.filter((x) => !m.erroriArticoli.some((e) => e.titolo === x.titolo && e.fonte === x.fonte));
  console.log('\nSBAGLIATI SOLO IN CERTI MOMENTI:');
  for (const e of soloNelTempo) console.log(`- [${e.attesa} → ${e.data}] ${e.fonte}: ${e.titolo}\n    ${e.motivo}`);
}
