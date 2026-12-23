import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { busValidi, unisciReti, orarioDel, comuniDi, cercaFermate, nomeChiaro, cercaPosti, tra, ora, distanza, avvisiBus, metaDi, latoFermata, METE, GRUPPI_METE } from '../js/bus.js';
import { viaggiDel, cercaViaggi, modiPerArrivare, fermateVicine, passaggiDa, giorniSenzaBus, minutiAPiedi } from '../js/viaggio.js';
import { inquadra, pixel } from '../js/mappa.js';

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
const FILE = { aggiornato: '2026-12-21T06:00:00Z', orari: [ORARIO] };
const BUS = unisciReti({ urbani: FILE });
// Cotral e treni, stessa forma: dalla stazione si va a Roma in due modi
const COTRAL = { aggiornato: '2026-12-21T06:00:00Z', orari: [{
  da: '2026-12-20', a: '2027-01-20', giorni: { '2026-12-21': ['1'], '2026-12-25': ['1'] }, linee: [{ id: 'Cotral', colore: '#B3261E' }],
  fermate: [['cotral-1', 'Stazione FS', 41.5921, 12.6417], ['cotral-2', 'Roma Laurentina', 41.827, 12.481]],
  percorsi: [[0, 0, 1, 50]], capolinea: ['Roma Laurentina'], corse: [['Cotral', '1', 0, 8 * 60 + 10, 0]], mete: [{ nome: 'Roma', capolinea: true, corse: 1, fermate: [1] }]
}] };
const TRENI = { aggiornato: '2026-12-21T06:00:00Z', orari: [{
  da: '2026-12-20', a: '2027-02-20', giorni: { '2026-12-21': ['1'] }, linee: [{ id: 'Treno', colore: '#0B7F4F' }],
  fermate: [['treno-aprilia', 'Stazione di Aprilia', 41.592, 12.6416], ['treno-termini', 'Roma Termini', 41.901, 12.501], ['treno-nettuno', 'Nettuno', 41.459, 12.661]],
  percorsi: [[0, 0, 1, 38]], capolinea: ['Roma Termini'], corse: [['Treno', '1', 0, 8 * 60 + 25, 0]], mete: [{ nome: 'Roma', capolinea: true, corse: 1, fermate: [1] }, { nome: 'Nettuno', capolinea: true, corse: 5, fermate: [2] }]
}] };
const TUTTO = unisciReti({ urbani: FILE, cotral: COTRAL, treni: TRENI });
const VERI = Object.fromEntries(['bus', 'cotral', 'treni'].map((n) => [n, JSON.parse(readFileSync(new URL(`../../dati/${n}.json`, import.meta.url), 'utf8'))]));
// Ore italiane d'inverno = UTC + 1
const alle = (data, hhmm) => new Date(`${data}T${hhmm}:00+01:00`);

test('file valido e orario del giorno', () => {
  assert.ok(busValidi(FILE));
  assert.ok(!busValidi({ orari: [] }));
  assert.ok(!busValidi(null));
  assert.deepEqual(orarioDel(BUS, '2026-12-21').fermate, ORARIO.fermate);
  assert.equal(orarioDel(undefined, '2026-12-21'), null);
  assert.equal(unisciReti({ urbani: null, cotral: { orari: [] } }), null, 'nessun file buono');
  assert.equal(orarioDel(BUS, '2027-02-01'), null, 'oltre la fine: niente orari');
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

test('mete: ogni gruppo esiste, id unici e ogni posto ha almeno una fermata negli orari veri', () => {
  const note = new Set(Object.values(VERI).flatMap((f) => f.orari.flatMap((o) => o.fermate.map((x) => x[0]))));
  assert.equal(new Set(METE.map((m) => m.id)).size, METE.length);
  for (const m of METE) {
    assert.ok(GRUPPI_METE.some((g) => g.id === m.gruppo), m.id);
    assert.ok(m.fermate.some((f) => note.has(f)), m.id); // una fermata tolta dalle fonti non deve fermare la pubblicazione
  }
});

test('ricerca: fermate per parole, posti prima delle fermate', () => {
  assert.deepEqual(cercaFermate(orarioDel(BUS, '2026-12-21'), 'matteotti').map((f) => f.id), ['via-giacomo-matteotti']);
  assert.deepEqual(cercaFermate(orarioDel(BUS, '2026-12-21'), 'via Matteoti'), []); // parola sbagliata: niente
  assert.deepEqual(cercaPosti(orarioDel(BUS, '2026-12-21'), 'stazione').map((p) => p.id).slice(0, 2), ['stazione', 'campoleone']);
  assert.deepEqual(cercaPosti(orarioDel(BUS, '2026-12-21'), 'matteotti'), [{ id: 'fermata:via-giacomo-matteotti', nome: 'Via Giacomo Matteotti' }]);
  assert.equal(metaDi(orarioDel(BUS, '2026-12-21'), 'fermata:via-inghilterra').nome, 'Via Inghilterra');
  assert.equal(metaDi(orarioDel(BUS, '2026-12-21'), 'comune'), null, 'non c\'è in questo orario');
});

const punto = (id) => { const f = ORARIO.fermate.find((x) => x[0] === id); return [{ lat: f[2], lon: f[3] }]; };
const breve = (v) => v.tratti.map((t) => `${t.linea} ${t.da.id} ${ora(t.parte)} > ${t.a.id} ${ora(t.arriva)}`).join(' + ');

test('viaggio diretto: verso giusto, orari di salita e discesa, niente corse doppie', () => {
  const r = viaggiDel(BUS, '2026-12-21', punto('villa-silvana'), punto('stazione-fs'), 7 * 60);
  assert.equal(breve(r[0]), 'AP4 villa-silvana 07:50 > stazione-fs 08:05');
  assert.deepEqual([r[0].tratti[0].fermate, r[0].tratti[0].prima], [3, 'Via Giacomo Matteotti']);
  assert.equal(r[0].piedi1 + r[0].piedi2, 0);
  const t = viaggiDel(BUS, '2026-12-21', punto('stazione-fs'), punto('villa-silvana'));
  assert.deepEqual(t.filter((v) => v.tratti.length === 1).map((v) => ora(v.tratti[0].parte)), ['08:05'], 'corsa doppia nel GTFS: una sola');
  assert.deepEqual(viaggiDel(BUS, '2026-12-25', punto('villa-silvana'), punto('stazione-fs')), [], 'Natale');
});

test('viaggio con un cambio: tempo per cambiare e fermata giusta', () => {
  // dalla stazione a Campoleone: AP4 fino a Villa Silvana sarebbe tardi; a Matteotti alle 08:08 e poi AP7B alle 08:30
  const r = viaggiDel(BUS, '2026-12-21', [{ lat: 41.592, lon: 12.63 }], punto('stazione-fs-campoleone'));
  assert.ok(r.length);
  for (const v of r) for (let k = 1; k < v.tratti.length; k++) assert.ok(v.tratti[k].parte - v.tratti[k - 1].arriva >= 4);
  assert.equal(r[0].tratti.at(-1).a.id, 'stazione-fs-campoleone');
});

test('a piedi: si parte in tempo per arrivare alla fermata', () => {
  assert.equal(minutiAPiedi(10), 0);
  assert.equal(minutiAPiedi(300), 5);
  const casa = [{ lat: 41.6025, lon: 12.64 }]; // circa 280 metri da Villa Silvana
  const r = viaggiDel(BUS, '2026-12-21', casa, punto('stazione-fs'), 7 * 60 + 48);
  assert.ok(r[0].piedi1 >= 4);
  assert.equal(ora(r[0].tratti[0].parte), '08:20', 'quello delle 07:50 non si fa in tempo a prenderlo');
  assert.equal(r[0].esci, 8 * 60 + 20 - r[0].piedi1);
});

test('cerca viaggi: oggi, dopo mezzanotte, il primo giorno con bus, vicino a piedi', () => {
  const vs = punto('villa-silvana'), st = punto('stazione-fs');
  assert.equal(cercaViaggi(BUS, vs, st, alle('2026-12-21', '08:00')).viaggi.length, 2);
  const sera = cercaViaggi(BUS, vs, st, alle('2026-12-21', '22:00'));
  assert.deepEqual([sera.giorno, sera.traGiorni, ora(sera.viaggi[0].tratti[0].parte)], ['2026-12-22', 1, '07:50']);
  const natale = cercaViaggi(BUS, vs, st, alle('2026-12-25', '09:00'));
  assert.deepEqual([natale.giorno, natale.traGiorni], ['2026-12-27', 2]);
  // la corsa AP1 delle 23:50 torna alla stazione alle 00:10 del giorno dopo
  const notte = cercaViaggi(BUS, punto('via-cattaneo-cimitero'), st, alle('2026-12-21', '23:55'));
  assert.equal(notte.viaggi[0].tratti[0].arriva, 24 * 60 + 10);
  // da Matteotti alla stazione sono circa 300 metri: a piedi
  assert.ok(cercaViaggi(BUS, punto('via-giacomo-matteotti'), st, alle('2026-12-21', '07:55')).piedi <= 6);
});

test('tre reti insieme: comuni fuori Aprilia, modi per arrivare, reti che mancano', () => {
  const o = orarioDel(TUTTO, '2026-12-21');
  assert.deepEqual([o.fermate.length, o.reti.at(-1), o.corse.length], [11, 'treni', 9]);
  assert.deepEqual(comuniDi(o), [{ id: 'comune:nettuno', nome: 'Nettuno' }, { id: 'comune:roma', nome: 'Roma' }]);
  const roma = metaDi(o, 'comune:roma');
  assert.deepEqual([roma.arrivi, roma.fermate], [true, ['cotral-2', 'treno-termini']]);
  assert.equal(cercaPosti(o, 'roma')[0].id, 'comune:roma');
  const arrivi = roma.fermate.map((id) => { const f = o.fermate.find((x) => x[0] === id); return { id, nome: f[1], lat: f[2], lon: f[3] }; });
  const modi = modiPerArrivare(TUTTO, punto('villa-silvana'), arrivi, alle('2026-12-21', '07:40'));
  assert.deepEqual(modi.map((m) => [m.arrivo.id, breve(m.viaggio)]), [
    ['cotral-2', 'AP4 villa-silvana 07:50 > stazione-fs 08:05 + Cotral cotral-1 08:10 > cotral-2 09:00'],
    ['treno-termini', 'Treno treno-aprilia 08:25 > treno-termini 09:03']]);
  assert.deepEqual(modi[0].viaggio.tratti.map((t) => t.rete), ['urbani', 'cotral']);
  assert.equal(nomeChiaro(o, 'Laurentina (Metro B) (Roma)'), 'Roma, Laurentina (Metro B)');
  assert.equal(nomeChiaro(o, 'Via Cattaneo (Cimitero)'), 'Via Cattaneo (Cimitero)');
  assert.deepEqual(['Via Toscanini Via Cagliari', 'Via Carano via Retarola', 'Via Toscanini 37', 'Viale Europa', 'Stazione FS', 'Stazione Campoleone'].map((n) => nomeChiaro(o, n)), ['Via Toscanini, angolo Via Cagliari', 'Via Carano, angolo Via Retarola', 'Via Toscanini 37', 'Viale Europa', 'Stazione di Aprilia', 'Stazione di Campoleone']);
  assert.deepEqual(cercaFermate(o, 'stazione').map((f) => f.qui), [true, true, true]);
  assert.equal(cercaFermate(o, 'termini')[0].qui, false, 'a Roma non si conoscono tutte le corse');
  assert.deepEqual(giorniSenzaBus(TUTTO, alle('2026-12-22', '10:00')), ['2026-12-25'], 'il 25 passa Cotral, ma i bus urbani no');
  assert.equal(orarioDel(unisciReti({ urbani: FILE, treni: { orari: [] } }), '2026-12-21').fermate.length, 6, 'file rovinato: si va avanti con gli altri');
});

test('fermate vicine e cosa passa: bus urbani, Cotral e treni nello stesso posto', () => {
  const o = orarioDel(TUTTO, '2026-12-21');
  const [f] = fermateVicine(o, '2026-12-21', { lat: 41.592, lon: 12.6416 }, 3);
  assert.deepEqual(f.linee.map((l) => l.id), ['AP1', 'AP4', 'Cotral', 'Treno']);
  assert.deepEqual(passaggiDa(o, '2026-12-21', f.indici).map((v) => [v.linea, v.verso, v.orari.map(ora)]), [
    ['AP4', 'Casa di Cura Villa Silvana', ['08:05']], ['Cotral', 'Roma Laurentina', ['08:10']], ['Treno', 'Roma Termini', ['08:25']], ['AP1', 'Stazione FS Aprilia', ['23:50']]]);
});

test('mappa: inquadra tutti i punti nel riquadro', () => {
  const punti = [{ lat: 41.592, lon: 12.6416 }, { lat: 41.6, lon: 12.66 }];
  const { zoom, centro } = inquadra(punti, 358, 180);
  const c = pixel(centro, zoom);
  for (const p of punti) { const q = pixel(p, zoom); assert.ok(Math.abs(q.x - c.x) <= 135 && Math.abs(q.y - c.y) <= 46); }
  assert.equal(inquadra([punti[0]], 358, 180).zoom, 17);
  assert.ok(inquadra([punti[0], { lat: 41.901, lon: 12.501 }], 358, 180).zoom < 12);
});

test('giorni senza bus: feste vicine', () => {
  assert.deepEqual(giorniSenzaBus(BUS, alle('2026-12-22', '10:00')), ['2026-12-25']);
  assert.deepEqual(giorniSenzaBus(BUS, alle('2026-12-26', '10:00')), []);
});

test('dati veri: tra i posti più cercati c\'è quasi sempre un viaggio', () => {
  const b = unisciReti({ urbani: VERI.bus });
  const o = VERI.bus.orari.at(-1);
  const data = Object.keys(o.giorni).find((g) => o.giorni[g].includes('10') || o.giorni[g].includes('11'));
  if (!data) return; // nessun giorno feriale normale nell'orario di oggi
  const posti = METE.filter((m) => m.gruppo === 'principali').map((m) => ({ id: m.id, punti: m.punto ? [{ lat: m.punto[0], lon: m.punto[1], raggio: m.raggio }] : m.fermate.map((f) => o.fermate.find((x) => x[0] === f)).filter(Boolean).map((f) => ({ lat: f[2], lon: f[3] })) })).filter((p) => p.punti.length);
  const coppie = posti.flatMap((da) => posti.filter((a) => a !== da).map((a) => [da, a]));
  const senza = coppie.filter(([da, a]) => !viaggiDel(b, data, da.punti, a.punti).length);
  assert.ok(senza.length <= coppie.length * 0.1, senza.map(([da, a]) => `${da.id} > ${a.id}`).join(', ')); // un orario nuovo può togliere qualche viaggio: non deve fermare la pubblicazione
});

test('da che lato aspettare: verso la prossima strada, mai al capolinea o con un palo usato nei due sensi', () => {
  const o = {
    fermate: [['a', 'Stazione FS', 41.59, 12.64], ['b', 'Via Toscanini 8', 41.59, 12.645], ['c', 'Via Toscanini via Cagliari', 41.59, 12.65], ['d', 'Via Inghilterra via Lione', 41.59, 12.655], ['e', 'Camilleri', 41.59, 12.66], ['f', 'Viale Europa', 41.59, 12.665]],
    percorsi: [[0, 0, 1, 2, 2, 4, 3, 6, 4, 8, 5, 10], [5, 0, 4, 2, 3, 4, 2, 6, 1, 8, 0, 10]],
    pali: [[41.59, 12.64], [41.5901, 12.645], [41.5901, 12.65], [41.5901, 12.655], [41.59, 12.66], [41.59, 12.665], [41.5899, 12.645], [41.5899, 12.65], [41.5899, 12.655]],
    paliPercorsi: [[0, 1, 2, 3, 4, 5], [5, 4, 8, 7, 6, 0]]
  };
  const andata = { percorso: o.percorsi[0], pali: o.paliPercorsi[0] }, ritorno = { percorso: o.percorsi[1], pali: o.paliPercorsi[1] };
  assert.equal(latoFermata(o, andata, 0), null, 'capolinea di partenza');
  assert.equal(latoFermata(o, andata, 1), 'Via Inghilterra', 'la fermata dopo è sulla stessa strada: si dice quella dopo ancora');
  assert.equal(latoFermata(o, andata, 4), null, 'un palo solo per i due sensi: non si dice niente');
  assert.equal(latoFermata(o, ritorno, 3), 'Stazione FS');
  assert.equal(latoFermata(o, { percorso: o.percorsi[0], pali: null }, 1), null, 'file degli orari senza pali');
});

test('viaggi con i pali: posizione del lato giusto', () => {
  const o = { ...ORARIO, pali: ORARIO.fermate.map((f) => [f[2] + 0.0001, f[3]]), paliPercorsi: ORARIO.percorsi.map((p) => p.filter((_, k) => k % 2 === 0)) };
  const [v] = viaggiDel(unisciReti({ urbani: { orari: [o] } }), '2026-12-21', punto('villa-silvana'), punto('stazione-fs'), 7 * 60);
  assert.deepEqual([v.tratti[0].da.lat, v.tratti[0].da.capolinea, v.piedi1], [ORARIO.fermate[0][2] + 0.0001, true, 0]);
  assert.equal(viaggiDel(BUS, '2026-12-21', punto('villa-silvana'), punto('stazione-fs'), 7 * 60)[0].tratti[0].da.lato, null, 'senza pali tutto funziona come prima');
});
