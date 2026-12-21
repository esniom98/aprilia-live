import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busValidi, orarioDel, prossimiBus, cercaFermate, fermateVicine, scegliFermata, giorniLinee, lineeDel, versiDella, quadroOrario, tra, ora, distanza, avvisiBus, lineeDellaFermata, validiFino, viaggi, metaDi, metePer, altraPartenza, aPiedi, METE, GRUPPI_METE } from '../js/bus.js';

// Un orario piccolo come quello di dati/bus.json: fermate, percorsi (fermata, minuti dalla partenza), corse [linea, calendario, percorso, partenza, verso]
const ORARIO = {
  da: '2026-12-20', a: '2027-01-31',
  giorni: { '2026-12-20': ['30'], '2026-12-21': ['10'], '2026-12-22': ['10'], '2026-12-24': ['42'], '2026-12-25': [], '2026-12-26': ['20'], '2026-12-27': ['30'] },
  servizi: { 10: 'Feriale scolastico', 20: 'Sabato scolastico', 30: 'Festivo', 42: 'Orario ridotto (24 e 31 dicembre)' },
  linee: [
    { id: 'AP1', nome: 'Circolare Stazione FS', descrizione: 'Cimitero', colore: '#D9434E' },
    { id: 'AP4', nome: 'Villa Silvana ⇄ Stazione FS', descrizione: 'Centro', colore: '#1E7FE0' },
    { id: 'AP7B', nome: 'Villa Silvana ⇄ Campoleone', descrizione: '', colore: '#00838F' }
  ],
  fermate: [
    ['villa-silvana', 'Casa di Cura Villa Silvana', 41.6, 12.64],
    ['via-inghilterra', 'Via Inghilterra', 41.598, 12.641],
    ['via-giacomo-matteotti', 'Via Giacomo Matteotti', 41.59185, 12.64528],
    ['stazione-fs', 'Stazione FS', 41.59196, 12.64163],
    ['via-cattaneo-cimitero', 'Via Cattaneo (cimitero)', 41.5982, 12.65768],
    ['stazione-fs-campoleone', 'Stazione FS Campoleone', 41.64295, 12.64841]
  ],
  percorsi: [
    [0, 0, 1, 3, 2, 12, 3, 15], // AP4 verso la stazione
    [3, 0, 2, 3, 1, 12, 0, 15], // AP4 verso Villa Silvana
    [3, 0, 4, 8, 3, 20], // AP1 circolare
    [0, 0, 2, 10, 5, 25] // AP7B
  ],
  capolinea: ['Stazione FS Aprilia', 'Casa di Cura Villa Silvana', 'Stazione FS Campoleone'],
  corse: [
    ['AP1', '10', 2, 23 * 60 + 50, 0],
    ['AP4', '10', 0, 7 * 60 + 50, 0], ['AP4', '10', 0, 8 * 60 + 41, 0], ['AP4', '10', 0, 9 * 60 + 51, 0],
    ['AP4', '10', 1, 8 * 60 + 5, 1], ['AP4', '10', 1, 8 * 60 + 5, 1], // corsa doppia nel GTFS
    ['AP4', '30', 0, 9 * 60 + 30, 0],
    ['AP7B', '10', 3, 8 * 60 + 20, 2]
  ]
};
const BUS = { aggiornato: '2026-12-21T06:00:00Z', orari: [ORARIO] };
// Ore italiane d'inverno = UTC + 1
const alle = (data, hhmm) => new Date(`${data}T${hhmm}:00+01:00`);

test('file valido e orario del giorno', () => {
  assert.ok(busValidi(BUS));
  assert.ok(!busValidi({ orari: [] }));
  assert.ok(!busValidi(null));
  assert.equal(orarioDel(BUS, '2026-12-21'), ORARIO);
  assert.equal(orarioDel(BUS, '2027-02-01'), null, 'oltre la fine: niente orari');
  assert.equal(validiFino(BUS), '2027-01-31');
});

test('prossimi bus da una fermata: ordine, attesa, arrivo, niente corse doppie', () => {
  const p = prossimiBus(BUS, 'via-giacomo-matteotti', alle('2026-12-21', '07:55'));
  assert.deepEqual(p.map((x) => `${x.linea} ${x.ora} ${x.verso}`), [
    'AP4 08:02 Stazione FS Aprilia', 'AP4 08:08 Casa di Cura Villa Silvana', 'AP7B 08:30 Stazione FS Campoleone', 'AP4 08:53 Stazione FS Aprilia', 'AP4 10:03 Stazione FS Aprilia'
  ]);
  assert.equal(p[0].attesa, 7);
  assert.equal(p[0].arrivo, '08:05');
  assert.equal(p[0].colore, '#1E7FE0');
});

test('al capolinea dove la corsa finisce non si sale', () => {
  const p = prossimiBus(BUS, 'villa-silvana', alle('2026-12-21', '08:00'));
  assert.ok(p.every((x) => x.verso !== 'Casa di Cura Villa Silvana'));
});

test('corse dopo la mezzanotte e giorno dopo', () => {
  // AP1 parte alle 23:50 dalla stazione, passa dal cimitero alle 23:58 e torna alle 00:10
  const p = prossimiBus(BUS, 'via-cattaneo-cimitero', alle('2026-12-21', '23:55'));
  assert.equal(p[0].ora, '23:58');
  assert.equal(p[0].arrivo, '00:10');
  // di sera tardi si vedono già le corse della mattina dopo
  const s = prossimiBus(BUS, 'via-giacomo-matteotti', alle('2026-12-21', '22:00'), 2);
  assert.equal(s[0].ora, '08:02');
  assert.ok(s[0].domani);
  // Natale: niente bus, e il giorno dopo è sabato con un calendario senza corse di queste linee
  assert.deepEqual(prossimiBus(BUS, 'via-giacomo-matteotti', alle('2026-12-25', '09:00')), []);
});

test('ricerca e fermate vicine', () => {
  assert.deepEqual(cercaFermate(ORARIO, 'matteotti').map((f) => f.id), ['via-giacomo-matteotti']);
  assert.deepEqual(cercaFermate(ORARIO, 'via Matteoti'), []); // parola sbagliata: niente
  assert.deepEqual(cercaFermate(ORARIO, 'stazione').map((f) => f.id), ['stazione-fs', 'stazione-fs-campoleone']);
  assert.deepEqual(cercaFermate(ORARIO, 'cimitero').map((f) => f.id), ['via-cattaneo-cimitero']);
  const v = fermateVicine(ORARIO, { lat: 41.5918, lon: 12.645 }, 2);
  assert.equal(v[0].id, 'via-giacomo-matteotti');
  assert.ok(v[0].metri < 50);
  assert.deepEqual(fermateVicine(ORARIO, { lat: 41.9, lon: 12.5 }), [], 'da Roma nessuna fermata vicina');
  assert.deepEqual(lineeDellaFermata(ORARIO, 'via-giacomo-matteotti'), ['AP4', 'AP7B']);
});

test('fermate salvate: la scelta va in cima, al massimo tre', () => {
  assert.deepEqual(scegliFermata(['a', 'b', 'c'], 'c'), ['c', 'a', 'b']);
  assert.deepEqual(scegliFermata(['a', 'b', 'c'], 'd'), ['d', 'a', 'b']);
  assert.deepEqual(scegliFermata(undefined, 'a'), ['a']);
});

test('linee e giorni: oggi, sabato e domenica con il loro calendario', () => {
  const g = giorniLinee(BUS, alle('2026-12-22', '10:00'));
  assert.deepEqual(g.map((x) => [x.etichetta, x.data, x.servizio]), [['Oggi', '2026-12-22', 'Feriale scolastico'], ['Sabato', '2026-12-26', 'Sabato scolastico'], ['Domenica', '2026-12-27', 'Festivo']]);
  const l = lineeDel(BUS, '2026-12-21');
  assert.deepEqual(l.map((x) => [x.id, x.corse]), [['AP1', 1], ['AP4', 5], ['AP7B', 1]]);
  assert.deepEqual(lineeDel(BUS, '2026-12-27').map((x) => x.corse), [0, 1, 0]);
  assert.deepEqual(versiDella(BUS, '2026-12-21', 'AP4').map((v) => v.verso), ['Stazione FS Aprilia', 'Casa di Cura Villa Silvana']);
});

test('quadro orario: fermate in ordine, orari per corsa, prossima corsa', () => {
  const q = quadroOrario(BUS, '2026-12-21', 'AP4', 'Stazione FS Aprilia', { tutte: true, quando: alle('2026-12-21', '08:30') });
  assert.deepEqual(q.fermate.map((f) => f.id), ['villa-silvana', 'via-inghilterra', 'via-giacomo-matteotti', 'stazione-fs']);
  assert.deepEqual(q.corse.map((c) => c.orari.map(ora)), [['07:50', '07:53', '08:02', '08:05'], ['08:41', '08:44', '08:53', '08:56'], ['09:51', '09:54', '10:03', '10:06']]);
  assert.equal(q.prossima, 1);
  const tardi = quadroOrario(BUS, '2026-12-21', 'AP4', 'Stazione FS Aprilia', { quando: alle('2026-12-21', '22:00') });
  assert.equal(tardi.prossima, tardi.corse.length, 'tutte già partite');
  // domenica: una corsa sola, stesse fermate
  assert.equal(quadroOrario(BUS, '2026-12-27', 'AP4', 'Stazione FS Aprilia').corse.length, 1);
});

test('testi brevi: attesa, ora, distanza', () => {
  assert.equal(tra(0), 'adesso');
  assert.equal(tra(7), 'tra 7 min');
  assert.equal(tra(65), 'tra 1 h 5 min');
  assert.equal(tra(120), 'tra 2 h');
  assert.equal(tra(400), '');
  assert.equal(ora(24 * 60 + 10), '00:10');
  assert.equal(distanza(347), '350 m');
  assert.equal(distanza(1234), '1,2 km');
});

test('avvisi dalle notizie: solo scioperi e deviazioni dei bus degli ultimi 3 giorni', () => {
  const adesso = new Date('2026-12-21T10:00:00Z');
  const storie = [
    { titolo: 'Sciopero dei bus Cotral venerdì 9 gennaio', link: 'https://x/1', data: '2026-12-20T10:00:00Z' },
    { titolo: 'Sciopero dei medici di base', link: 'https://x/2', data: '2026-12-20T10:00:00Z' },
    { titolo: 'Linea AP4, deviazione per lavori in via Toscanini', link: 'https://x/3', data: '2026-12-21T08:00:00Z' },
    { titolo: 'Sciopero del trasporto pubblico', link: 'https://x/4', data: '2026-12-10T10:00:00Z' },
    { titolo: 'Nuovo bus elettrico in città', link: 'https://x/5', data: '2026-12-21T09:00:00Z' }
  ];
  assert.deepEqual(avvisiBus(storie, adesso).map((a) => a.link), ['https://x/3', 'https://x/1']);
});

test('dove vuoi andare: solo bus diretti, nel verso giusto, con dove si sale e dove si scende', () => {
  const r = viaggi(BUS, 'via-giacomo-matteotti', ['stazione-fs'], alle('2026-12-21', '07:55'));
  assert.deepEqual(r.map((x) => `${x.linea} ${ora(x.parte)}-${ora(x.arriva)}`).slice(0, 3), ['AP4 08:02-08:05', 'AP4 08:53-08:56', 'AP4 10:03-10:06']);
  assert.equal(r[0].attesa, 7);
  assert.equal(r[0].a.nome, 'Stazione FS');
  // verso la stazione di Campoleone solo l'AP7B; dalla stazione non si torna indietro su se stessi
  assert.equal(viaggi(BUS, 'via-giacomo-matteotti', ['stazione-fs-campoleone'], alle('2026-12-21', '07:55'))[0].linea, 'AP7B');
  assert.deepEqual(viaggi(BUS, 'stazione-fs-campoleone', ['stazione-fs'], alle('2026-12-21', '07:55')), []);
  // la sera si vedono i bus di domani
  const s = viaggi(BUS, 'via-giacomo-matteotti', ['stazione-fs'], alle('2026-12-21', '22:00'));
  assert.ok(s[0].domani);
});

test('mete: ogni gruppo esiste, id unici e tutte le fermate scritte ci sono in dati/bus.json', () => {
  const b = JSON.parse(readFileSync(new URL('../../dati/bus.json', import.meta.url), 'utf8'));
  const note = new Set(b.orari.flatMap((o) => o.fermate.map((f) => f[0])));
  assert.equal(new Set(METE.map((m) => m.id)).size, METE.length);
  for (const m of METE) {
    assert.ok(GRUPPI_METE.some((g) => g.id === m.gruppo), m.id);
    for (const f of m.fermate) assert.ok(note.has(f), `${m.id}: ${f}`);
  }
});

test('mete: posti conosciuti, fermata qualsiasi, bus da una fermata vicina, a piedi', () => {
  const o = orarioDel(BUS, '2026-12-21');
  assert.equal(metaDi(o, 'stazione').nome, 'Stazione di Aprilia');
  assert.equal(metaDi(o, 'fermata:via-inghilterra').nome, 'Via Inghilterra');
  assert.equal(metaDi(o, 'comune'), null, 'non c\'è in questo orario');
  assert.ok(!metePer(o, 'stazione-fs').some((m) => m.id === 'stazione'), 'non si propone il posto in cui si è');
  // dalla fermata Stazione FS non c'è un diretto per Campoleone: si propone quella vicina (Matteotti, circa 300 m)
  const alt = altraPartenza(BUS, o, 'stazione-fs', ['stazione-fs-campoleone'], alle('2026-12-21', '07:55'));
  assert.equal(alt.fermata.id, 'via-giacomo-matteotti');
  assert.equal(alt.viaggi[0].linea, 'AP7B');
  assert.ok(aPiedi(o, 'via-giacomo-matteotti', ['stazione-fs']).minuti >= 4);
  assert.equal(aPiedi(o, 'via-giacomo-matteotti', ['stazione-fs-campoleone']), null);
});
