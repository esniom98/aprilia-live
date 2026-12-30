import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { leggiCarattere } from '../js/pdf.js';
import { pdfTurni, nomeSettimana, settimanaBreve, giorniDelMese, nomeFile, CODICE_DI } from '../js/pdf-turni.js';
import { nomeFesta } from '../js/farmacie.js';
import { INDIRIZZO_APP } from '../js/config.js';

const leggi = (via) => readFileSync(new URL(via, import.meta.url));
const elenco = JSON.parse(leggi('../../dati/farmacie.json')).farmacie; // il file vero
const caratteri = { medio: leggiCarattere(leggi('../font/manrope-medio.ttf')), forte: leggiCarattere(leggi('../font/manrope-forte.ttf')) };
const citta = elenco.filter((f) => f.zona === 'citta' && f.telefono);
const calendarioDi = (mese) => ({ letto: '2026-12-29', fonte: { nome: 'Asl Latina' }, giorni: Object.fromEntries(giorniDelMese(`${mese}-01`).map((iso, i) => [iso, [citta[i % citta.length].id]])) });
const crea = async (tipo, giorno, calendario) => Buffer.from(await pdfTurni(tipo, giorno, { calendario, turno: null, elenco, caratteri }));

/** Tutto il testo della pagina, un pezzo per riga. */
function testi(pdf) {
  const t = pdf.toString('latin1'), da = t.indexOf('stream\n', t.indexOf('\n4 0 obj')) + 7;
  return [...inflateSync(pdf.subarray(da, t.indexOf('\nendstream', da))).toString('latin1').matchAll(/<([0-9a-f]*)> Tj/g)].map((m) => Buffer.from(m[1], 'hex').toString('latin1'));
}

test('il file è un PDF scritto bene: ogni oggetto sta dove dice l\'indice', async () => {
  const t = (await crea('mese', '2026-12-29', calendarioDi('2026-12'))).toString('latin1');
  assert.ok(t.startsWith('%PDF-1.4') && t.endsWith('%%EOF\n'));
  const indice = Number(t.match(/startxref\n(\d+)/)[1]);
  assert.equal(t.slice(indice, indice + 4), 'xref');
  const posti = [...t.slice(indice).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  assert.ok(posti.length > 12);
  posti.forEach((p, i) => assert.ok(t.startsWith(`${i + 1} 0 obj\n`, p), `oggetto ${i + 1}`));
});

test('il mese ha tutti i giorni, le feste e i telefoni da toccare', async () => {
  const pdf = await crea('mese', '2026-12-10', calendarioDi('2026-12')), righe = testi(pdf);
  assert.ok(righe.includes('Dicembre 2026') && righe.includes('Natale') && righe.includes('Immacolata'));
  for (let d = 1; d <= 31; d++) assert.ok(righe.includes(String(d)), `giorno ${d}`);
  assert.equal(pdf.toString('latin1').split('(tel:0').length - 1, 31);
  assert.ok(righe.includes('Possono esserci errori: telefona sempre prima di andare.'));
  assert.ok(!/\d:\d\d|24 ore/.test(righe.join(' ')), 'nessun orario: non ne siamo sicuri');
  assert.ok(!righe.join('').includes('?'), 'nessuna lettera che il carattere non conosce');
});

test('la settimana a cavallo d\'anno: i giorni senza turno lo dicono', async () => {
  const righe = testi(await crea('settimana', '2026-12-29', calendarioDi('2026-12')));
  assert.ok(righe.includes('Dal 29 dicembre 2026 al 4 gennaio 2027') && righe.includes('Capodanno'));
  assert.equal(righe.filter((r) => r === 'Turno non ancora pubblicato').length, 4);
});

test('ogni mese si disegna, anche con sei settimane o ventotto giorni', async () => {
  for (const mese of ['2027-02', '2027-05', '2027-08', '2028-02']) assert.ok((await crea('mese', `${mese}-01`, calendarioDi(mese))).length > 10000, mese);
});

test('nomi e date in parole', () => {
  assert.equal(nomeSettimana('2026-12-21'), 'Dal 21 al 27 dicembre 2026');
  assert.equal(nomeSettimana('2027-01-28'), 'Dal 28 gennaio al 3 febbraio 2027');
  assert.equal(settimanaBreve('2026-12-29'), '29 dic – 4 gen');
  assert.equal(nomeFile('mese', '2027-01-05'), 'farmacie-di-turno-aprilia-gennaio-2027.pdf');
  assert.equal(nomeFesta('2027-03-28'), 'Pasqua'); assert.equal(nomeFesta('2027-03-29'), 'Pasquetta'); assert.equal(nomeFesta('2027-03-30'), '');
  assert.equal(nomeFesta('2027-09-29'), 'San Michele'); assert.equal(nomeFesta('2027-10-04'), 'San Francesco'); assert.equal(nomeFesta('2027-12-26'), 'Santo Stefano');
  assert.equal(CODICE_DI, `${INDIRIZZO_APP}farmacie`, 'il codice da inquadrare va rifatto (pdf-turni.js)');
});

test('fogli da proporre: il mese prossimo solo quando ha tutti i giorni', async () => {
  const { fogliPronti, giorniDelMese } = await import('../js/pdf-turni.js');
  const mese = (iso) => Object.fromEntries(giorniDelMese(iso).map((g) => [g, ['savo']]));
  const pieno = { giorni: { ...mese('2026-12-01'), ...mese('2027-01-01') } };
  assert.deepEqual(fogliPronti(pieno, '2026-12-31').map((x) => [x.id, x.giorno, x.quando]), [['settimana', '2026-12-31', '31 dic – 6 gen'], ['mese', '2026-12-31', 'Dicembre 2026'], ['mese-dopo', '2027-01-01', 'Gennaio 2027']]);
  delete pieno.giorni['2027-01-31'];
  assert.deepEqual(fogliPronti(pieno, '2026-12-31').map((x) => x.id), ['settimana', 'mese']);
  assert.deepEqual(fogliPronti(pieno, '2027-01-02').map((x) => x.id), ['settimana', 'mese']);
});

test('il sito ha i PDF già pronti per l\'app Android, con lo stesso nome che chiede l\'app', async () => {
  const { genera } = await import('../../sito/genera.mjs');
  const { fogliPronti, nomeFile } = await import('../js/pdf-turni.js');
  const { mkdtemp, readFile, rm } = await import('node:fs/promises');
  const calendario = JSON.parse(await readFile(new URL('../../dati/calendario-turni.json', import.meta.url), 'utf8'));
  const cartella = await mkdtemp('/tmp/sito-pdf-');
  await genera(cartella, new Date('2026-12-30T10:00:00Z'), {});
  for (const giorno of ['2026-12-30', '2026-12-31']) for (const x of fogliPronti(calendario, giorno)) assert.equal((await readFile(`${cartella}/pdf/${nomeFile(x.tipo, x.giorno)}`)).subarray(0, 5).toString(), '%PDF-');
  await rm(cartella, { recursive: true });
});
