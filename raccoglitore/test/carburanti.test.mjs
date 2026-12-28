import test from 'node:test';
import assert from 'node:assert/strict';
import { costruisci, leggiCsv, pulisciVia, serveAggiornare, impronta } from '../src/carburanti.mjs';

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

test('si riscarica solo se serve', () => {
  const ora = Date.parse('2026-12-28T10:00:00Z');
  const file = { distributori: [], estrazione: '2026-12-27', correzioni: impronta({}), controllato: '2026-12-28T08:00:00Z' };
  assert.equal(serveAggiornare(file, {}, ora), false);
  assert.equal(serveAggiornare(file, { 1: { nascosto: true } }, ora), true);
  assert.equal(serveAggiornare({ ...file, estrazione: '2026-12-25' }, {}, ora), true);
  assert.equal(serveAggiornare(null, {}, ora), true);
});
