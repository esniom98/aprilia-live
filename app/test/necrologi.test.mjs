import test from 'node:test';
import assert from 'node:assert/strict';
import { annunciDi, necrologiValidi, elencoPerGiorno, tuttiRecenti, titoloGiorno, giornoDecesso, giornoBreve, luogoDiviso, funeraleIniziato, rigaFunerale, rigaMorte, riassuntoNecrologi } from '../js/necrologi.js';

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

test('titoli dei giorni e riga del decesso', () => {
  assert.deepEqual(titoloGiorno('2026-12-21', '2026-12-21'), ['Oggi', 'lunedì 21 dicembre']);
  assert.deepEqual(titoloGiorno('2026-12-22', '2026-12-21'), ['Domani', 'martedì 22 dicembre']);
  assert.deepEqual(titoloGiorno('2026-12-24', '2026-12-21'), ['Giovedì', '24 dicembre']);
  assert.equal(rigaMorte(dati.annunci[0], '2026-12-21'), 'Decesso ieri, 20 dicembre');
  assert.equal(rigaMorte(dati.annunci[2], '2026-12-21'), 'Decesso il 18 dicembre');
});

test('riga del funerale: in arrivo, già svolto o da confermare', () => {
  const [a, b, c] = dati.annunci;
  assert.equal(rigaFunerale(a, '2026-12-21'), 'Funerale domani alle 10:30');
  assert.equal(rigaFunerale(b, '2026-12-21', 9 * 60), 'Funerale oggi alle 15:00');
  assert.equal(rigaFunerale(b, '2026-12-22'), 'Funerale già svolto');
  assert.equal(rigaFunerale(c, '2026-12-21'), 'Funerale da confermare');
  assert.equal(rigaFunerale(a, '2026-12-19'), 'Funerale martedì 22 dicembre alle 10:30');
});

test('giorno del decesso, chiesa e zona divise, funerale iniziato', () => {
  assert.deepEqual(giornoDecesso('2026-12-21', '2026-12-21'), ['Oggi', 'lunedì 21 dicembre']);
  assert.deepEqual(giornoDecesso('2026-12-20', '2026-12-21'), ['Ieri', 'domenica 20 dicembre']);
  assert.deepEqual(giornoDecesso('2026-12-19', '2026-12-21'), ['Sabato', '19 dicembre']);
  assert.deepEqual(luogoDiviso('Chiesa Spirito Santo (Via Francia)'), ['Chiesa Spirito Santo', 'Via Francia']);
  assert.deepEqual(luogoDiviso('Chiesa di Prova'), ['Chiesa di Prova', null]);
  assert.deepEqual(luogoDiviso(null), [null, null]);
  const f = { data: '2026-12-21', ora: '15:00' };
  assert.equal(funeraleIniziato(f, '2026-12-21', 14 * 60 + 59), false);
  assert.equal(funeraleIniziato(f, '2026-12-21', 15 * 60), true);
});

test('nome corto del giorno per i tasti', () => {
  assert.equal(giornoBreve('2026-12-21', '2026-12-21'), 'Oggi');
  assert.equal(giornoBreve('2026-12-22', '2026-12-21'), 'Domani');
  assert.equal(giornoBreve('2026-12-26', '2026-12-21'), 'Sab 26');
});

test('riassunto per il menù', () => {
  assert.deepEqual(riassuntoNecrologi(dati, '2026-12-21'), { oggi: 1, prossime: 2, totale: 4 });
});

test('elenco per giorno: ultimi 3 giorni, funerali per giorno, da confermare e già svolti', () => {
  const r = elencoPerGiorno(dati, '2026-12-21');
  const ids = (l) => l.map((a) => a.id);
  assert.deepEqual(r.recenti.map((g) => [g.data, ids(g.annunci)]), [['2026-12-20', ['a']], ['2026-12-19', ['b']]]);
  assert.deepEqual(r.funerali.map((g) => [g.data, ids(g.annunci)]), [['2026-12-21', ['b']], ['2026-12-22', ['a']]]);
  assert.deepEqual(ids(r.daConfermare), ['c']);
  assert.deepEqual(ids(r.svolti), ['f']);
  assert.deepEqual(ids(tuttiRecenti(dati, '2026-12-21')), ['a', 'b', 'c', 'f']);
});

test('un funerale finito oggi passa subito tra i già svolti, in cima, anche se il decesso è recente', () => {
  const ids = (l) => l.map((a) => a.id);
  const prima = elencoPerGiorno(dati, '2026-12-21', 17 * 60); // Anna: decesso il 19, funerale oggi alle 15:00
  assert.deepEqual(prima.funerali.map((g) => ids(g.annunci)), [['b'], ['a']]);
  assert.deepEqual(ids(prima.svolti), ['f']);
  const dopo = elencoPerGiorno(dati, '2026-12-21', 17 * 60 + 1);
  assert.deepEqual(dopo.funerali.map((g) => ids(g.annunci)), [['a']]);
  assert.deepEqual(ids(dopo.svolti), ['b', 'f']);
  assert.ok(dopo.recenti.some((g) => ids(g.annunci).includes('b')), 'resta anche tra i recenti');
  assert.deepEqual(ids(dopo.daConfermare), ['c']);
});

test('i già svolti sono in ordine di funerale, non di decesso', () => {
  const tardi = { ...dati.annunci[5], id: 'g', nome: 'Funerale Tardivo', decesso: { data: '2026-12-08', luogo: null }, link: L('g'), funerale: { data: '2026-12-20', ora: '15:00', luogo: 'X' } };
  assert.deepEqual(elencoPerGiorno({ ...dati, annunci: [...dati.annunci, tardi] }, '2026-12-21').svolti.map((a) => a.id), ['g', 'f']);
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

test('annuncio di Carosi: senza data del decesso vale il giorno dell\'annuncio, e lo si dice', () => {
  const carosi = { id: 'carosi-x', nome: 'Lucia Prova', eta: null, decesso: null, pubblicato: '2026-12-20', link: 'https://carosifuneralservices.it/blogs/necrologi/lucia-prova', funerale: { data: '2026-12-21', ora: '15:30', luogo: null } };
  const d = { ...dati, annunci: [carosi, { ...carosi, id: 'senza-data', pubblicato: undefined }, { ...carosi, id: 'link-strano', link: 'https://carosifuneralservices.it/products/x' }] };
  const r = elencoPerGiorno(d, '2026-12-21');
  assert.deepEqual(r.recenti.map((g) => [g.data, g.annunci.map((a) => a.id)]), [['2026-12-20', ['carosi-x']]]);
  assert.equal(r.funerali.length, 1);
  assert.equal(rigaMorte(carosi, '2026-12-21'), 'Annuncio di ieri, 20 dicembre');
  assert.equal(rigaMorte(carosi, '2026-12-23'), 'Annuncio del 20 dicembre');
});

test('annuncio di Fantini Zanettini: accettato solo se il link è quello di un annuncio', () => {
  const a = { id: 'fantini-x', nome: 'Lucia Prova', eta: 80, decesso: { data: '2026-12-20', luogo: null }, link: 'https://fantinizanettini.it/perdite-recenti/leggi/lucia-prova-20122026', funerale: null };
  const r = tuttiRecenti({ ...dati, annunci: [a, { ...a, id: 'altro', link: 'https://fantinizanettini.it/contatti' }] }, '2026-12-21');
  assert.deepEqual(r.map((x) => x.id), ['fantini-x']);
});
