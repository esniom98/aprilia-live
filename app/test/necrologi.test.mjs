import test from 'node:test';
import assert from 'node:assert/strict';
import { annunciDi, necrologiValidi, perGiornoDecesso, perGiornoFunerale, titoloGiorno, rigaFunerale, riassuntoNecrologi } from '../js/necrologi.js';

const L = (id) => `https://www.aprilianews.it/servizi/necrologi/${id}/`;
const dati = {
  aggiornato: '2026-12-21T10:00:00Z',
  annunci: [
    { id: 'a', nome: 'Mario Prova', eta: 84, decesso: { data: '2026-12-20', luogo: 'Aprilia (LT)' }, link: L('a'), funerale: { data: '2026-12-22', ora: '10:30', luogo: 'Chiesa di Prova' } },
    { id: 'b', nome: 'Anna Finta', eta: 71, decesso: { data: '2026-12-19', luogo: 'Roma' }, link: L('b'), funerale: { data: '2026-12-21', ora: '15:00', luogo: null } },
    { id: 'c', nome: 'Carlo Senza', eta: null, decesso: { data: '2026-12-18', luogo: null }, link: L('c'), funerale: null },
    { id: 'd', nome: 'Vecchio Prova', eta: 90, decesso: { data: '2026-11-01', luogo: 'Aprilia' }, link: L('d'), funerale: null },
    { id: 'e', nome: 'Link Strano', eta: 70, decesso: { data: '2026-12-20', luogo: 'Aprilia' }, link: 'https://altro.example/e/', funerale: null },
    { id: 'f', nome: 'Esequie Passate', eta: 60, decesso: { data: '2026-12-10', luogo: 'Aprilia' }, link: L('f'), funerale: { data: '2026-12-12', ora: '09:00', luogo: 'X' } }
  ]
};

test('prossime esequie in ordine di data, altri per decesso più recente; vecchi e link sbagliati esclusi', () => {
  const r = annunciDi(dati, '2026-12-21');
  assert.deepEqual(r.prossime.map((a) => a.id), ['b', 'a']);
  assert.deepEqual(r.altri.map((a) => a.id), ['c', 'f']);
});

test('file non valido: niente annunci', () => {
  assert.equal(necrologiValidi(null), false);
  assert.deepEqual(annunciDi({}, '2026-12-21'), { prossime: [], altri: [] });
});

test('titoli dei giorni', () => {
  assert.deepEqual(titoloGiorno('2026-12-21', '2026-12-21'), ['Oggi', 'lunedì 21 dicembre']);
  assert.deepEqual(titoloGiorno('2026-12-20', '2026-12-21'), ['Ieri', 'domenica 20 dicembre']);
  assert.deepEqual(titoloGiorno('2026-12-22', '2026-12-21'), ['Domani', 'martedì 22 dicembre']);
  assert.deepEqual(titoloGiorno('2026-12-19', '2026-12-21'), ['Sabato', '19 dicembre']);
});

test('riga del funerale: in arrivo, già svolto o da confermare', () => {
  const [a, b, c] = dati.annunci;
  assert.equal(rigaFunerale(a, '2026-12-21'), 'Funerale domani alle 10:30');
  assert.equal(rigaFunerale(b, '2026-12-21', 9 * 60), 'Funerale oggi alle 15:00');
  assert.equal(rigaFunerale(b, '2026-12-22'), 'Funerale già svolto');
  assert.equal(rigaFunerale(c, '2026-12-21'), 'Funerale da confermare');
  assert.equal(rigaFunerale(a, '2026-12-19'), 'Funerale martedì 22 dicembre alle 10:30');
});

test('riassunto per il menù', () => {
  assert.deepEqual(riassuntoNecrologi(dati, '2026-12-21'), { oggi: 1, prossime: 2, totale: 4 });
});

test('ultimi scomparsi per giorno di decesso, funerali per giorno di funerale', () => {
  const ids = (g) => g.map((x) => [x.data, x.annunci.map((a) => a.id)]);
  assert.deepEqual(ids(perGiornoDecesso(dati, '2026-12-21')), [['2026-12-20', ['a']], ['2026-12-19', ['b']], ['2026-12-18', ['c']], ['2026-12-10', ['f']]]);
  assert.deepEqual(ids(perGiornoFunerale(dati, '2026-12-21')), [['2026-12-21', ['b']], ['2026-12-22', ['a']]]);
});

test('le esequie restano prossime fino a 2 ore dopo l\'ora scritta, poi passano tra quelle già svolte', async () => {
  const { esequieFinite } = await import('../js/necrologi.js');
  const f = { data: '2026-12-21', ora: '10:30' };
  assert.equal(esequieFinite(f, '2026-12-21', 10 * 60), false);
  assert.equal(esequieFinite(f, '2026-12-21', 12 * 60 + 30), false, 'a 2 ore esatte è ancora in prima posizione');
  assert.equal(esequieFinite(f, '2026-12-21', 12 * 60 + 31), true);
  assert.equal(esequieFinite(f, '2026-12-21', null), false, 'senza ora conta solo il giorno');
  assert.equal(esequieFinite({ data: '2026-12-22', ora: '09:00' }, '2026-12-21', 23 * 60), false);
  assert.equal(esequieFinite({ data: '2026-12-20', ora: '23:00' }, '2026-12-21', 0), true);
  const r = annunciDi(dati, '2026-12-21', 17 * 60 + 1); // Anna: esequie di oggi alle 15:00, finite alle 17:01
  assert.deepEqual(r.prossime.map((a) => a.id), ['a']);
  assert.ok(r.altri.some((a) => a.id === 'b'));
});
