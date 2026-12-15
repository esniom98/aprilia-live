// Confronto "prima e dopo" della Top: rifà la homepage in alcuni momenti dei giorni passati,
// usando le notizie dell'archivio, e mostra la Top col vecchio metodo (solo punteggio) e col nuovo (varietà).
// Uso: node strumenti/confronta-top.mjs [file-di-uscita.md]
// Senza file di uscita stampa sullo schermo. Non scrive niente in dati/.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { costruisciStorie } from '../src/classifica.mjs';
import { scegliTop } from '../src/top.mjs';

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const leggi = async (f) => JSON.parse(await readFile(path.join(radice, 'dati', f), 'utf8'));
const ranking = await leggi('config/ranking.json');
const rilevanzaCfg = await leggi('config/rilevanza.json');
const correzioni = await leggi('config/correzioni.json');
const { articoli } = await leggi('archivio.json');

const ORA = 3600e3;
const posti = ranking.limiti?.top ?? 10;
const ora = (t) => new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// momenti: ogni giorno alle 9 e alle 20 (ora italiana), da quando l'archivio ha almeno un giorno di notizie
const tempi = articoli.map((a) => new Date(a.data).getTime());
const inizio = Math.min(...tempi) + 24 * ORA;
const fine = Math.max(...tempi);
const momenti = [];
for (let g = new Date(new Date(inizio).toISOString().slice(0, 10) + 'T00:00:00Z').getTime(); g <= fine + 24 * ORA; g += 24 * ORA) {
  for (const h of [8, 19]) { const t = g + h * ORA; if (t >= inizio && t <= fine + ORA) momenti.push(t); } // 8 e 19 UTC = 9 e 20 in Italia (inverno)
}

const riga = (s, i, motivo) => `${i + 1}. **${s.categoria}** · ${s.fonte} · ${s.punteggio} — ${s.titolo}${motivo ? `  \n   _${motivo}_` : ''}`;
const righe = [`# Top in homepage: prima e dopo la varietà`, '', `Notizie dell'archivio: ${articoli.length}. Regole: dati/config/ranking.json (sezione "top").`, ''];
let totPrima = 0;
let totDopo = 0;
for (const t of momenti) {
  const visibili = articoli.filter((a) => new Date(a.data).getTime() <= t && new Date(a.data).getTime() >= t - ranking.giorniInFeed * 24 * ORA);
  const storie = costruisciStorie(visibili, correzioni, ranking, t, rilevanzaCfg).filter((s) => s.localita !== 'altro');
  const prima = storie.slice(0, posti);
  const { scelte: dopo, motivi } = scegliTop(storie, { posti, ...ranking.top });
  const categorie = (l) => new Set(l.map((s) => s.categoria)).size;
  totPrima += categorie(prima);
  totDopo += categorie(dopo);
  const nuove = dopo.filter((s) => !prima.includes(s));
  const uscite = prima.filter((s) => !dopo.includes(s));
  righe.push(`## ${ora(t)}`, '', `Categorie diverse: prima ${categorie(prima)}, dopo ${categorie(dopo)}. Notizie in Top: prima ${prima.length}, dopo ${dopo.length}.`, '');
  righe.push('**Prima (solo punteggio)**', '', ...prima.map((s, i) => riga(s, i)), '');
  righe.push('**Dopo (con varietà)**', '', ...dopo.map((s, i) => riga(s, i, motivi[s.id])), '');
  if (nuove.length || uscite.length) {
    righe.push(`Entrate: ${nuove.map((s) => `“${s.titolo}”`).join(', ') || 'nessuna'}.`, '');
    righe.push(`Uscite: ${uscite.map((s) => `“${s.titolo}” (${motivi[s.id] ?? 'superata da altre'})`).join(', ') || 'nessuna'}.`, '');
  }
}
righe.splice(4, 0, `Media categorie diverse in Top: prima ${(totPrima / momenti.length).toFixed(1)}, dopo ${(totDopo / momenti.length).toFixed(1)} (su ${momenti.length} momenti).`, '');

const testo = righe.join('\n');
if (process.argv[2]) await writeFile(process.argv[2], testo);
else console.log(testo);
