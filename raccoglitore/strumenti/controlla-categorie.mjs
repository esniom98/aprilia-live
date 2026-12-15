// Controllo delle categorie e dei raggruppamenti sulle notizie vere dell'archivio.
// Rifà la categoria di ogni articolo con le regole attuali e mostra: categoria di prima e di adesso, quanto è sicura
// e perché; poi le storie (articoli raggruppati), gli articoli che non compaiono in nessuna storia
// le storie che il controllo prima della pubblicazione giudica dubbie, e i possibili doppioni (articoli simili rimasti in storie diverse: da guardare a mano).
// Uso: node strumenti/controlla-categorie.mjs [archivio.json] [file-di-uscita.md]
// Senza archivio usa dati/archivio.json. Senza file di uscita stampa sullo schermo. Non scrive niente in dati/.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { categorizzaTutti } from '../src/categorie.mjs';
import { costruisciStorie } from '../src/classifica.mjs';
import { possibiliDoppioni } from '../src/raggruppa.mjs';
import { elencoDubbie, controlliDaGuardare } from '../src/coerenza.mjs';
import { suggerisciSezioni, casiDaImparare } from '../src/impara.mjs';

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const leggi = async (f) => JSON.parse(await readFile(path.isAbsolute(f) ? f : path.join(radice, 'dati', f), 'utf8'));
const [fileArchivio = 'archivio.json', uscita] = process.argv.slice(2);
const categorie = await leggi('config/categorie.json');
const ranking = await leggi('config/ranking.json');
const rilevanzaCfg = await leggi('config/rilevanza.json');
const correzioni = await leggi('config/correzioni.json');
const { articoli: originali } = await leggi(fileArchivio);

const prima = new Map(originali.map((a) => [a.id, a.categoria]));
// si parte "da zero": senza la categoria già salvata
const articoli = categorizzaTutti(originali.map(({ categoria, categoriaCertezza, categoriaMotivo, ...a }) => a), categorie,
  { luoghi: [...(rilevanzaCfg.luogo?.citta ?? []), ...(rilevanzaCfg.luogo?.altriComuni ?? [])] });
const ora = (t) => new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const righe = ['# Controllo categorie', '', `Articoli: ${articoli.length}. Regole: dati/config/categorie.json.`, '', '## Categorie cambiate', ''];
const cambiate = articoli.filter((a) => prima.get(a.id) && prima.get(a.id) !== a.categoria);
for (const a of cambiate) righe.push(`- ${ora(a.data)} · ${a.fonte} — **${prima.get(a.id)} → ${a.categoria}** (${a.categoriaCertezza}) — ${a.titolo}  \n  _${a.categoriaMotivo}_`);
if (!cambiate.length) righe.push('Nessuna.');
righe.push('', '## Categorie poco sicure (da guardare)', '');
const incerte = articoli.filter((a) => ['debole', 'predefinita'].includes(a.categoriaCertezza));
for (const a of incerte) righe.push(`- ${a.fonte} — **${a.categoria}** (${a.categoriaCertezza}) — ${a.titolo}  \n  _${a.categoriaMotivo}_`);
if (!incerte.length) righe.push('Nessuna.');

const adesso = Math.max(...articoli.map((a) => new Date(a.data).getTime())) + 3600e3;
const storie = costruisciStorie(articoli, correzioni, ranking, adesso, rilevanzaCfg, categorie);
righe.push('', '## Controllo prima della pubblicazione (categorie dubbie, messe in Annunci utili)', '');
for (const d of elencoDubbie(storie)) righe.push(`- ${d.fonte} — **${d.scartata} → ${d.messaIn}** — ${d.titolo}  \n  _${d.motivo}_`);
if (!elencoDubbie(storie).length) righe.push('Nessuna.');
const daGuardare = controlliDaGuardare(articoli, categorie);
righe.push('', '## Categorie quasi alla pari (da guardare)', '');
for (const m of daGuardare.margineStretto) righe.push(`- ${m.fonte} — **${m.categoria}** — ${m.titolo}  \n  _${m.punti}_`);
if (!daGuardare.margineStretto.length) righe.push('Nessuna.');
righe.push('', '## Sezioni dei siti sconosciute (nelle notizie con categoria debole)', '');
for (const x of daGuardare.sezioniSconosciute) righe.push(`- "${x.sezione}" (${x.volte} volte)`);
if (!daGuardare.sezioniSconosciute.length) righe.push('Nessuna.');
const luoghiCfg = [...(rilevanzaCfg.luogo?.citta ?? []), ...(rilevanzaCfg.luogo?.altriComuni ?? [])];
righe.push('', '## Suggerimenti: sezioni dei siti da collegare (da approvare)', '');
const sugg = suggerisciSezioni(articoli, categorie, { luoghi: luoghiCfg });
for (const x of sugg) righe.push(`- "${x.sezione}" → **${x.categoria}** (${x.concordi} notizie su ${x.notizie}), es. ${x.esempi[0]}`);
if (!sugg.length) righe.push('Nessuno.');
righe.push('', '## Suggerimenti: correzioni dell\'admin da imparare', '');
const casi = casiDaImparare(articoli, correzioni, categorie, { luoghi: luoghiCfg });
for (const x of casi) righe.push(`- ${x.caso.fonte} — **${x.calcolata} → ${x.caso.attesa}** — ${x.caso.titolo}  \n  _parole proposte: ${x.paroleProposte.join(', ') || 'nessuna'}_`);
if (!casi.length) righe.push('Nessuna.');
righe.push('', '## Storie con più articoli', '');
for (const s of storie.filter((x) => x.altreFonti.length)) {
  righe.push(`- **${s.categoria}** — ${s.titolo} (${s.fonte})`);
  for (const x of s.altreFonti) righe.push(`  - ${x.fonte}: ${x.titolo}`);
}
const visti = new Set(storie.flatMap((s) => [s.link, ...s.altreFonti.map((x) => x.link)]));
const persi = articoli.filter((a) => !visti.has(a.link));
righe.push('', '## Articoli assorbiti (stessa testata, stessa storia)', '');
for (const a of persi) righe.push(`- ${a.fonte} — ${a.titolo}`);
if (!persi.length) righe.push('Nessuno.');
righe.push('', '## Possibili doppioni (simili ma in storie diverse: da guardare)', '');
const doppioni = possibiliDoppioni(articoli, ranking);
for (const d of doppioni) righe.push(`- titoli ${d.titoli} · contenuto ${d.contenuto}${d.bloccata ? ' · separati apposta (nomi diversi)' : ''}  \n  ${d.a.fonte}: ${d.a.titolo}  \n  ${d.b.fonte}: ${d.b.titolo}`);
if (!doppioni.length) righe.push('Nessuno.');

const testo = righe.join('\n') + '\n';
if (uscita) await writeFile(uscita, testo);
else process.stdout.write(testo);
