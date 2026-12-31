import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { leggiCarattere, viaSvg } from '../js/pdf.js';
import { pdfRifiuti, mesiPronti, nomeFileRifiuti, CODICE_RIFIUTI_DI } from '../js/pdf-rifiuti.js';
import { giorniDelMese } from '../js/pdf-turni.js';
import { GLIFI } from '../js/rifiuti.js';
import { INDIRIZZO_APP } from '../js/config.js';

const leggi = (via) => readFileSync(new URL(via, import.meta.url));
const caratteri = { medio: leggiCarattere(leggi('../font/manrope-medio.ttf')), forte: leggiCarattere(leggi('../font/manrope-forte.ttf')) };
const SETTIMANA = ['-', 'O', 'PM', 'V', 'SR', 'O', 'C'];
const datiDi = (mesi, cambi = {}) => ({ zone: { 4: { giorni: { ...Object.fromEntries(mesi.flatMap((m) => giorniDelMese(`${m}-01`)).map((d) => [d, SETTIMANA[new Date(`${d}T12:00:00Z`).getUTCDay()]])), ...cambi } } } });
async function testi(giorno, dati) {
  const pdf = Buffer.from(await pdfRifiuti(giorno, { dati, zona: 4, caratteri })), t = pdf.toString('latin1'), da = t.indexOf('stream\n', t.indexOf('\n4 0 obj')) + 7;
  return [...inflateSync(pdf.subarray(da, t.indexOf('\nendstream', da))).toString('latin1').matchAll(/<([0-9a-f]*)> Tj/g)].map((m) => Buffer.from(m[1], 'hex').toString('latin1'));
}

test('il foglio del mese ha zona, tutti i giorni, le feste e i giorni cambiati', async () => {
  const righe = await testi('2027-01-10', datiDi(['2027-01'], { '2027-01-01': '-', '2027-01-06': '-', '2027-01-07': 'V' }));
  assert.ok(['Gennaio 2027', 'Zona 4', 'Capodanno', 'Epifania', 'Giorno cambiato'].every((x) => righe.includes(x)));
  for (let d = 1; d <= 31; d++) assert.ok(righe.includes(String(d)), `giorno ${d}`);
  assert.equal(righe.filter((x) => x === 'Nessuna raccolta').length, 7); // 5 domeniche e 2 feste
  assert.equal(righe.filter((x) => x === 'Vetro').length, 4); // tre mercoledì e il giovedì cambiato
  assert.ok(!righe.join('').includes('?'), 'nessuna lettera che il carattere non conosce');
});

test('si propongono solo i mesi con tutti i giorni', () => {
  const id = (dati, oggi) => mesiPronti(dati, 4, oggi).map((x) => [x.id, x.quando]);
  assert.deepEqual(id(datiDi(['2026-12', '2027-01']), '2026-12-31'), [['mese', 'Dicembre 2026'], ['mese-dopo', 'Gennaio 2027']]);
  assert.deepEqual(id(datiDi(['2027-01']), '2026-12-31'), [['mese-dopo', 'Gennaio 2027']]);
  assert.deepEqual(id(datiDi(['2027-02']), '2027-02-10'), [['mese', 'Febbraio 2027']]);
  assert.deepEqual(mesiPronti(datiDi(['2027-02']), 1, '2027-02-10'), []);
});

test('nome del file e codice da inquadrare', () => {
  assert.equal(nomeFileRifiuti(4, '2027-01-10'), 'raccolta-differenziata-aprilia-zona-4-gennaio-2027.pdf');
  assert.equal(CODICE_RIFIUTI_DI, `${INDIRIZZO_APP}rifiuti`, 'il codice da inquadrare va rifatto (pdf-rifiuti.js)');
});

test('i simboli della scheda diventano linee del PDF', () => {
  assert.equal(viaSvg('M1 2h3v-1l1 1z'), '1 2 m 4 2 l 4 1 l 5 2 l h');
  for (const [tipo, d] of Object.entries(GLIFI)) assert.ok(!viaSvg(d).includes('NaN'), tipo);
});

test('il sito ha i fogli di ogni zona già pronti per l\'app Android, con lo stesso nome che chiede l\'app', async () => {
  const { genera } = await import('../../sito/genera.mjs');
  const { mkdtemp, readFile, rm } = await import('node:fs/promises');
  const rifiuti = JSON.parse(leggi('../../dati/rifiuti.json')), cartella = await mkdtemp('/tmp/sito-pdf-'), fine = Object.keys(rifiuti.zone[1].giorni).at(-1);
  await genera(cartella, new Date(`${fine}T10:00:00Z`), {});
  for (const zona of [1, 6]) for (const x of mesiPronti(rifiuti, zona, fine)) assert.equal((await readFile(`${cartella}/pdf/${nomeFileRifiuti(zona, x.giorno)}`)).subarray(0, 5).toString(), '%PDF-');
  assert.ok(mesiPronti(rifiuti, 1, fine).length > 0);
  await rm(cartella, { recursive: true });
});
