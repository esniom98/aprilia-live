// Copia di sicurezza: tutto il progetto con la sua cronologia (un file "bundle" di git) in un archivio privato su Cloudflare, fuori da GitHub.
// Salva:    node sicurezza/copia.mjs salva file.bundle
// Elenco:   node sicurezza/copia.mjs elenco
// Riprende: node sicurezza/copia.mjs riprendi NUMERO file.bundle   (poi: git clone -b main file.bundle cartella)
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { apriArchivio, daAmbiente } from './cloudflare.mjs';

export const ARCHIVIO = 'aprilia-live-copie';
const PEZZO = 900_000; // lettere per riga: una riga di D1 arriva a 2 MB
const SPAZIO = 400e6; // l'archivio gratuito arriva a 500 MB
const MINIMO = 3; // queste restano sempre, anche se lo spazio stringe
const GIORNO = 864e5;
const impronta = (dati) => createHash('sha256').update(dati).digest('hex');

const TABELLE = [
  'CREATE TABLE IF NOT EXISTS copie (id INTEGER PRIMARY KEY, progetto TEXT NOT NULL, pezzi INTEGER NOT NULL, byte INTEGER NOT NULL, impronta TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS pezzi (copia INTEGER NOT NULL, numero INTEGER NOT NULL, testo TEXT NOT NULL, PRIMARY KEY (copia, numero)) WITHOUT ROWID'
];

/** Quali copie si tengono: l'ultima di ognuno degli ultimi 7 giorni, 4 settimane e 6 mesi, finché c'è spazio. copie: [{ id, byte }], id = millisecondi. */
export function daTenere(copie, adesso, spazio = SPAZIO) {
  const recenti = [...copie].sort((a, b) => b.id - a.id), tenute = new Map();
  for (const [ogni, quante] of [[GIORNO, 7], [7 * GIORNO, 4], [30 * GIORNO, 6]]) {
    const visti = new Set();
    for (const c of recenti) {
      const periodo = Math.floor(c.id / ogni);
      if (Math.floor(adesso / ogni) - periodo < quante && !visti.has(periodo)) { visti.add(periodo); tenute.set(c.id, c); }
    }
  }
  recenti.slice(0, MINIMO).forEach((c) => tenute.set(c.id, c));
  let usato = 0;
  return [...tenute.values()].sort((a, b) => b.id - a.id).filter((c, i) => (usato += (c.byte * 4) / 3) <= spazio || i < MINIMO).map((c) => c.id);
}

export async function riprendi(chiedi, id) {
  const [copia] = await chiedi('SELECT pezzi, impronta FROM copie WHERE id = ?', [id]);
  if (!copia) throw new Error('Questa copia non c\'è');
  let testo = '';
  for (let n = 0; n < copia.pezzi; n++) testo += (await chiedi('SELECT testo FROM pezzi WHERE copia = ? AND numero = ?', [id, n]))[0]?.testo ?? '';
  const dati = Buffer.from(testo, 'base64');
  if (impronta(dati) !== copia.impronta) throw new Error('La copia è rovinata: non è uguale all\'originale');
  return dati;
}

/** Salva, rilegge tutto per controllo e solo dopo toglie le copie vecchie dello stesso progetto. */
export async function salva(chiedi, dati, progetto, adesso) {
  for (const t of TABELLE) await chiedi(t);
  const testo = dati.toString('base64'), pezzi = Math.ceil(testo.length / PEZZO);
  for (let n = 0; n < pezzi; n++) await chiedi('INSERT INTO pezzi (copia, numero, testo) VALUES (?, ?, ?)', [adesso, n, testo.slice(n * PEZZO, (n + 1) * PEZZO)]);
  await chiedi('INSERT INTO copie (id, progetto, pezzi, byte, impronta) VALUES (?, ?, ?, ?, ?)', [adesso, progetto, pezzi, dati.length, impronta(dati)]);
  try { await riprendi(chiedi, adesso); } catch (e) { await chiedi('DELETE FROM copie WHERE id = ?', [adesso]); throw e; }
  const tutte = await chiedi('SELECT id, byte FROM copie WHERE progetto = ?', [progetto]), tenute = daTenere(tutte, adesso);
  for (const { id } of tutte) if (!tenute.includes(id)) await chiedi('DELETE FROM copie WHERE id = ?', [id]);
  // via anche i pezzi rimasti da un salvataggio interrotto; quelli di oggi no, potrebbero essere di un salvataggio in corso
  await chiedi('DELETE FROM pezzi WHERE copia NOT IN (SELECT id FROM copie) AND copia < ?', [adesso - GIORNO / 2]);
  return { pezzi, tenute: tenute.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cosa, primo, secondo] = process.argv.slice(2), accesso = daAmbiente(process.env);
  if (!accesso) throw new Error('Servono CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID');
  const chiedi = await apriArchivio(ARCHIVIO, { ...accesso, crea: cosa === 'salva' });
  if (cosa === 'salva') {
    const dati = await readFile(primo), esito = await salva(chiedi, dati, process.env.GITHUB_REPOSITORY ?? 'aprilia-live', Date.now());
    console.log(`Copia salvata e riletta: ${(dati.length / 1e6).toFixed(1)} MB in ${esito.pezzi} pezzi. Copie conservate: ${esito.tenute}`);
  } else if (cosa === 'elenco') {
    for (const c of await chiedi('SELECT id, progetto, byte FROM copie ORDER BY id')) console.log(c.id, new Date(c.id).toISOString(), c.progetto, `${(c.byte / 1e6).toFixed(1)} MB`);
  } else if (cosa === 'riprendi') {
    await writeFile(secondo, await riprendi(chiedi, Number(primo)));
    console.log(`Copia scritta in ${secondo}`);
  } else throw new Error('Scrivi: salva FILE, elenco, oppure riprendi NUMERO FILE');
}
