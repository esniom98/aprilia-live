import test from 'node:test';
import assert from 'node:assert/strict';
import { meseDaCercare, serveFoglio, linkFoglio, leggiFoglio, aggiungiFoglio, scaricaFoglio } from '../src/turni-foglio.mjs';

const NOMI = [['FARMA APRILIA', 'Via Inghilterra, 108', 'farma-aprilia'], ['DR.MAX STADIO', 'Via Ponchielli, 29', 'dr-max-ponchielli'], ['DR.MAX VIA DEI LAURI', 'Via dei Lauri, 110', 'palmieri-dr-max-lauri'],
  ['NENCINI', 'Via degli Aranci, 15', 'nencini'], ['RATUIS/URZINO', 'Via Di Giacomo(Montarelli)', 'ratuis'], ['AGROVERDE FARMA', 'Via De Gasperi, 68', 'agroverde'], ['L\x92OROLOGIO', 'Via Rossellini,55', 'san-michele'],
  ['ASOLE', 'Piazza Benedetto Croce, 25', 'asole'], ['SAVO', 'Corso Giovanni XXIII, 33', 'savo'], ['APRILIA NORD', 'Via delle Margherite, 253', 'aprilia-nord']];
const SETT = ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'];
const riga = (n) => { const [nome, via] = NOMI[(n - 1) % 10]; return `${SETT[new Date(Date.UTC(2027, 1, n)).getUTCDay()]} ${n}\x07FARMACIA  ${nome}\x07${via}\x07\x07`; };
const righe = Array.from({ length: 28 }, (_, i) => riga(i + 1));
// come il foglio vero di febbraio 2026: le ultime righe del file sono in UTF-16
const file = (r = righe, titolo = 'FEBBRAIO 2027', coda = 1) => Buffer.concat([
  Buffer.from(`\0\0TURNI FARMACIE MESE DI\r${titolo}\rIL TURNO INIZIA ALLE 8.30\r\r${r.slice(0, r.length - coda).join('')}`, 'latin1'), Buffer.from(`${r.slice(r.length - coda).join('')}\r`, 'utf16le')]);

test('foglio del mese: tutti i giorni, con le due Dr Max distinte', () => {
  const g = leggiFoglio(file(), '2027-02');
  assert.equal(Object.keys(g).length, 28);
  NOMI.forEach(([, , id], i) => assert.deepEqual(g[`2027-02-${String(i + 1).padStart(2, '0')}`], [id]));
  assert.deepEqual(g['2027-02-28'], ['asole']);
});

test('foglio del mese: se qualcosa non torna non si prende niente', () => {
  const con = (n, f) => file(righe.map((r, i) => (i === n - 1 ? f(r) : r)));
  assert.throws(() => leggiFoglio(con(5, () => ''), '2027-02'), /mancano 1 giorni/);
  assert.throws(() => leggiFoglio(con(5, (r) => r.replace('VEN', 'SAB')), '2027-02'), /settimana sbagliato/);
  assert.throws(() => leggiFoglio(con(5, (r) => r + r), '2027-02'), /ripetuto/);
  assert.throws(() => leggiFoglio(con(5, (r) => r.replace('RATUIS/URZINO', 'NUOVA')), '2027-02'), /non riconosciuta/);
  assert.throws(() => leggiFoglio(con(2, (r) => r.replace('Ponchielli', 'dei Lauri')), '2027-02'), /non riconosciuta/);
  assert.throws(() => leggiFoglio(file(righe, 'FEBBRAIO 2026'), '2027-02'), /non è di febbraio 2027/);
  assert.throws(() => leggiFoglio(Buffer.from('<html>errore</html>'), '2027-02'), /non riconosciuto/);
});

test('foglio del mese: quando cercarlo', () => {
  const mese = (m, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${m}-${String(i + 1).padStart(2, '0')}`, ['savo']]));
  const gennaio = { giorni: mese('2027-01', 31) };
  assert.equal(meseDaCercare(gennaio, '2027-01-19'), null);
  assert.equal(meseDaCercare(gennaio, '2027-01-20'), '2027-02');
  assert.equal(meseDaCercare(gennaio, '2027-02-03'), '2027-02');
  assert.equal(meseDaCercare({ giorni: { ...gennaio.giorni, ...mese('2027-02', 28) } }, '2027-01-30'), null);
  assert.equal(meseDaCercare({ giorni: mese('2027-12', 31) }, '2027-12-29'), '2028-01');
  const ora = Date.parse('2027-01-30T12:00:00Z');
  assert.equal(serveFoglio({}, ora), true);
  assert.equal(serveFoglio({ foglioCercato: '2027-01-30T10:00:00Z' }, ora), false);
  assert.equal(serveFoglio({ foglioCercato: '2027-01-30T08:00:00Z' }, ora), true);
});

test('foglio del mese: si trova tra i file del sito e aggiunge solo i giorni che mancano', async () => {
  const su = 'https://www.aprilianews.it/wp-content/uploads/2027/01/';
  const elenco = [{ source_url: `${su}Febbraio-scuole-2027.doc` }, { source_url: `${su}FEBBRAIO-2027-1.doc` }, { source_url: `${su}Gennaio-2027.doc` }];
  assert.equal(linkFoglio(elenco, '2027-02'), `${su}FEBBRAIO-2027-1.doc`);
  assert.equal(linkFoglio([{ source_url: 'https://altro.example/wp-content/uploads/2027/01/Febbraio-2027.doc' }], '2027-02'), null);
  assert.equal(linkFoglio({ code: 'errore' }, '2027-02'), null);
  const fetchFn = async (u) => new Response(u.endsWith('robots.txt') ? '' : u.includes('wp-json') ? JSON.stringify(elenco) : file());
  const foglio = await scaricaFoglio('2027-02', { fetchFn });
  assert.equal(await scaricaFoglio('2027-03', { fetchFn }), null);
  const c = aggiungiFoglio({ fonte: 1, giorni: { '2027-01-31': ['savo'], '2027-02-01': ['asole'] } }, foglio);
  assert.deepEqual(c.giorni['2027-02-01'], ['asole'], 'vince farmaciediturno.org');
  assert.equal(Object.keys(c.giorni).length, 29);
  assert.equal(Object.keys(c.giorni)[0], '2027-01-31');
});
