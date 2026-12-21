import test from 'node:test';
import assert from 'node:assert/strict';
import { annunciDi, necrologiValidi, quandoEsequie, testoEsequie, rigaDecesso, riassuntoNecrologi } from '../js/necrologi.js';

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

test('testi delle esequie', () => {
  assert.equal(quandoEsequie('2026-12-21', '2026-12-21'), 'Oggi');
  assert.equal(quandoEsequie('2026-12-22', '2026-12-21'), 'Domani');
  assert.equal(quandoEsequie('2026-12-24', '2026-12-21'), 'Giovedì 24 dicembre');
  assert.equal(testoEsequie({ data: '2026-12-21', ora: '15:00' }, '2026-12-21'), 'Oggi · ore 15:00');
});

test('riga del decesso salta le parti mancanti', () => {
  assert.equal(rigaDecesso(dati.annunci[0]), '84 anni · decesso il 20 dicembre · Aprilia');
  assert.equal(rigaDecesso(dati.annunci[2]), 'decesso il 18 dicembre');
});

test('riassunto per il menù', () => {
  assert.deepEqual(riassuntoNecrologi(dati, '2026-12-21'), { oggi: 1, prossime: 2, totale: 4 });
});

test('ordine per decesso: un solo elenco, il più recente per primo', async () => {
  const { annunciPerDecesso } = await import('../js/necrologi.js');
  assert.deepEqual(annunciPerDecesso(dati, '2026-12-21').map((a) => a.id), ['a', 'b', 'c', 'f']);
});

test('ricorrenze: divise per tipo, voci non valide escluse, gruppi vuoti nascosti', async () => {
  const { ricorrenzeDi } = await import('../js/necrologi.js');
  const r = ricorrenzeDi({ ricorrenze: [
    { id: 'm1', nome: 'Mensi Prova', tipo: 'mensile', link: L('m1') },
    { id: 'o1', nome: 'Otta Prova', tipo: 'ottavario', link: L('o1') },
    { id: 'x', nome: 'Strano', tipo: 'boh', link: L('x') },
    { id: 'y', nome: 'Link Strano', tipo: 'annuale', link: 'https://altro.example/y/' }
  ] });
  assert.deepEqual(r.map((g) => [g.tipo, g.voci.length]), [['ottavario', 1], ['mensile', 1]]);
  assert.deepEqual(ricorrenzeDi({}), []);
});
