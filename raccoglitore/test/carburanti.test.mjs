import test from 'node:test';
import assert from 'node:assert/strict';
import { costruisci, leggiCsv, pulisciVia, serveAggiornare, impronta, scarica } from '../src/carburanti.mjs';

const TESTA = 'Estrazione del 2026-12-27\n';
const impianti = TESTA + 'idImpianto|Gestore|Bandiera|Tipo Impianto|Nome Impianto|Indirizzo|Comune|Provincia|Latitudine|Longitudine\n'
  + Array.from({ length: 12 }, (_, i) => `${i + 1}|G|${i ? 'Api-Ip' : 'Pompe Bianche'}|Stradale|N|VIA ROMA ${i + 1}  04011|APRILIA|LT|41.59|12.65`).join('\n')
  + '\n99|G|Q8|Stradale|N|VIA X|LATINA|LT|41.4|12.9\n';
const riga = (id, tipo, prezzo, self = 1, data = '26/12/2026 09:00:00') => `${id}|${tipo}|${prezzo}|${self}|${data}`;
const prezzi = (...altri) => TESTA + 'idImpianto|descCarburante|prezzo|isSelf|dtComu\n'
  + [...Array.from({ length: 6 }, (_, i) => riga(i + 1, 'Benzina', (1.8 + i / 100).toFixed(3))), ...altri].join('\n');

test('solo Aprilia, self prima del servito, prezzi vecchi e impossibili scartati', () => {
  const d = costruisci(impianti, prezzi(riga(1, 'Benzina', '2.050', 0), riga(7, 'Benzina', '1.000'), riga(8, 'Benzina', '1.700', 1, '01/12/2026 09:00:00'), riga(9, 'GPL', '0.790', 0), riga(99, 'Benzina', '1.500'), riga(2, 'Blue Diesel', '2.400')));
  assert.equal(d.estrazione, '2026-12-27');
  assert.deepEqual(d.distributori.map((x) => x.id), ['1', '2', '3', '4', '5', '6', '9']);
  assert.deepEqual(d.distributori[0].prezzi.benzina, { prezzo: 1.8, self: true, servito: 2.05, data: '2026-12-26' });
  assert.equal(d.distributori[0].nome, 'Senza marchio');
  assert.equal(d.distributori[6].prezzi.gpl.self, false);
  assert.deepEqual(Object.keys(d.distributori[1].prezzi), ['benzina']);
});

test('le correzioni del pannello vincono; un file strano ferma tutto', () => {
  const d = costruisci(impianti, prezzi(), { correzioni: { 2: { nascosto: true }, 3: { nome: 'Nuovo', lat: 41.6, lon: 12.6 } } });
  assert.equal(d.distributori[1].nascosto, true);
  assert.equal(d.distributori[2].nome, 'Nuovo');
  assert.equal(d.distributori[2].lat, 41.6);
  assert.throws(() => costruisci('<html>', prezzi()));
  assert.equal(leggiCsv('boh'), null);
});

test('indirizzi ripuliti', () => {
  assert.equal(pulisciVia('VIA NETTUNENSE KM.22,820  04011'), 'Via Nettunense km 22,820');
  assert.equal(pulisciVia('VIA DEI CINQUE ARCHI SNC 04011'), 'Via dei Cinque Archi');
});

test('si rilegge ogni ora o quando il pannello cambia', () => {
  const ora = Date.parse('2026-12-28T10:00:00Z');
  const file = { distributori: [], correzioni: impronta({}), controllato: '2026-12-28T09:30:00Z' };
  assert.equal(serveAggiornare(file, {}, ora), false);
  assert.equal(serveAggiornare(file, { 1: { nascosto: true } }, ora), true);
  assert.equal(serveAggiornare({ ...file, controllato: '2026-12-28T09:00:00Z' }, {}, ora), true);
  assert.equal(serveAggiornare(null, {}, ora), true);
});

const vivo = (id, prezzo, insertDate, name = 'Benzina', isSelf = true) => ({ id, insertDate, fuels: [{ name, price: prezzo, isSelf }] });
const adesso = new Date('2026-12-28T18:00:00Z');

test('tempo reale: vince la lettura più recente, il resto rimane dal file', () => {
  const d = costruisci(impianti, prezzi(riga(1, 'GPL', '0.790')), { adesso, vivo: [
    vivo(1, 1.77, '2026-12-28T18:26:16+01:00'), vivo(2, 1.5, '2026-12-20T10:00:00+01:00'), vivo(9, 1.82, '2026-12-28T08:00:00+01:00'), vivo(99, 1.2, '2026-12-28T08:00:00+01:00'), vivo(3, 1.7, '2026-12-28T08:00:00+01:00', 'Blue Super')] });
  assert.ok(d.vivo);
  assert.deepEqual(d.distributori[0].prezzi.benzina, { prezzo: 1.77, self: true, data: '2026-12-28' });
  assert.equal(d.distributori[0].prezzi.gpl.prezzo, 0.79);
  assert.equal(d.distributori[1].prezzi.benzina.prezzo, 1.81); // la ricerca era più vecchia del file
  assert.equal(d.distributori.at(-1).prezzi.benzina.prezzo, 1.82); // nel file non c'era
});

test('se la ricerca non risponde restano i file', async () => {
  const avvisi = [];
  const fetchFn = async (url) => (String(url).includes('mise.gov.it/ospzApi') ? new Response('', { status: 503 })
    : new Response(String(url).includes('anagrafica') ? impianti : String(url).includes('prezzo') ? prezzi() : '', { status: String(url).endsWith('robots.txt') ? 404 : 200 }));
  const d = await scarica({ fetchFn, adesso, pausa: 0, avvisa: (m) => avvisi.push(m) });
  assert.equal(d.vivo, undefined);
  assert.equal(d.distributori.length, 6);
  assert.deepEqual(avvisi, ['HTTP 503']);
});
