// Misura le categorie sul banco di prova (notizie vere con la categoria giusta decisa a mano).
//   node strumenti/misura-categorie.mjs          → riassunto ed elenco degli errori
//   node strumenti/misura-categorie.mjs --json   → solo i numeri
import { readFile } from 'node:fs/promises';
import { misuraCategorie, misuraNelTempo } from '../src/misura-categorie.mjs';
import { ammessa, soloComeFonte } from '../src/omonimie.mjs';
import { luogoPrincipale } from '../src/rilevanza.mjs';

const leggi = async (f) => JSON.parse(await readFile(new URL(f, import.meta.url), 'utf8'));
const config = await leggi('../../dati/config/categorie.json');
const ranking = await leggi('../../dati/config/ranking.json');
const rilevanza = await leggi('../../dati/config/rilevanza.json');
const banco = await leggi('../test/fixture/categorie-banco-di-prova.json');
const luoghi = [...(rilevanza.luogo?.citta ?? []), ...(rilevanza.luogo?.altriComuni ?? [])];
const filtro = await leggi('../../dati/config/filtro-aprilia.json');
const ambiti = new Map((await leggi('../../dati/config/siti.json')).map((s) => [s.id, s.ambito ?? 'provincia']));
// come nel raccoglitore: le notizie su altri comuni (es. "Nettuno, il mutuo...") non arrivano mai nell'app.
// Restano nel banco (servono a provare le regole su più testi), ma la misura principale è sulle notizie che l'app mostra
const nellApp = banco.articoli.filter((a) => ammessa(a, ambiti.get(a.fonteId) ?? 'provincia', filtro, rilevanza.luogo, luogoPrincipale) || soloComeFonte(a, filtro, rilevanza.luogo, luogoPrincipale));
const app = misuraCategorie(nellApp, config, { luoghi, ranking, rilevanza });

const m = misuraCategorie(banco.articoli, config, { luoghi, ranking, rilevanza });
const t = misuraNelTempo(banco.articoli, config, { luoghi });
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ nellApp: { articoli: app.articoli, erroriArticoli: app.erroriArticoli.length, storie: app.storie, erroriStorie: app.erroriStorie.length }, articoli: m.articoli, erroriArticoli: m.erroriArticoli.length, storie: m.storie, erroriStorie: m.erroriStorie.length, storieConCategorieMiste: m.storieConCategorieMiste.length, momenti: t.momenti, sbagliatiNelTempo: t.sbagliati.length }));
} else {
  console.log(`Notizie che l'app mostra (solo Aprilia, filtro di oggi): ${app.articoli} articoli, sbagliati ${app.erroriArticoli.length}; ${app.storie} storie, sbagliate ${app.erroriStorie.length}.`);
  for (const e of app.erroriStorie) console.log(`  - [${e.attesa} → ${e.data}] ${e.fonte}: ${e.titolo}`);
  console.log(`\nTutto il banco, comprese le notizie di altri comuni che l'app scarta:`);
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
