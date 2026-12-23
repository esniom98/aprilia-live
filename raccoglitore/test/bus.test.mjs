import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, crc32 } from 'node:zlib';
import { leggiCsv, leggiZip, calendari, nomeCapolinea, nomeFermata, raggruppaFermate, scegliZip, orarioAprilia, unisci, serveControllare, periodoGtfs, nomeServizio } from '../src/bus.mjs';

// zip minimo fatto qui (un file compresso e uno no), per provare il lettore senza librerie
function zip(file) {
  const locali = [], centrali = [];
  let pos = 0;
  for (const [i, [nome, testo]] of Object.entries(file).entries()) {
    const dati = Buffer.from(testo), n = Buffer.from(nome);
    const metodo = i % 2 ? 0 : 8;
    const c = metodo ? deflateRawSync(dati) : dati;
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(metodo, 8); l.writeUInt32LE(crc32(dati), 14); l.writeUInt32LE(c.length, 18); l.writeUInt32LE(dati.length, 22); l.writeUInt16LE(n.length, 26);
    const ce = Buffer.alloc(46); ce.writeUInt32LE(0x02014b50, 0); ce.writeUInt16LE(metodo, 10); ce.writeUInt32LE(crc32(dati), 16); ce.writeUInt32LE(c.length, 20); ce.writeUInt32LE(dati.length, 24); ce.writeUInt16LE(n.length, 28); ce.writeUInt32LE(pos, 42);
    locali.push(l, n, c); centrali.push(ce, n);
    pos += 30 + n.length + c.length;
  }
  const centrale = Buffer.concat(centrali);
  const fine = Buffer.alloc(22); fine.writeUInt32LE(0x06054b50, 0); fine.writeUInt16LE(Object.keys(file).length, 8); fine.writeUInt16LE(Object.keys(file).length, 10); fine.writeUInt32LE(centrale.length, 12); fine.writeUInt32LE(pos, 16);
  return Buffer.concat([...locali, centrale, fine]);
}

// un GTFS piccolo: AP4 (due versi), AP1 circolare, AP2 e una linea di Anzio da ignorare
const GTFS = {
  'routes.txt': '\uFEFF"route_id","agency_id","route_short_name","route_long_name"\n"R4","A","AP4","Linea 4 Aprilia"\n"R1","A","AP1CIRC","Linea 1 Aprilia Circolare"\n"R2","A","AP2","Linea 2 Aprilia"\n"RA","A","AN1","Linea 1 Anzio"\n',
  'calendar.txt': '"service_id","monday","tuesday","wednesday","thursday","friday","saturday","sunday","start_date","end_date"\n"udr10_10","0","0","0","0","0","0","0","20261222","20270131"\n"udr10_30","0","0","0","0","0","0","0","20261222","20270131"\n',
  'calendar_dates.txt': '"service_id","date","exception_type"\n"udr10_10","20261222","1"\n"udr10_10","20261223","1"\n"udr10_30","20261227","1"\n',
  'stops.txt': '"stop_id","stop_name","stop_lat","stop_lon"\n' + [
    ['S1', 'Casa di Cura Villa Silvana (Aprilia)', 41.6, 12.64], ['S2', 'APRILIA/via Inghilterra', 41.598, 12.641], ['S3', 'APRILIA/via Giacomo Matteotti', 41.59185, 12.64528],
    ['S3b', 'APRILIA/via Giacomo Matteotti', 41.5919, 12.6454], ['S4', 'APRILIA/stazione FS', 41.59196, 12.64163], ['S5', 'Stazione FS Aprilia', 41.5932, 12.6405],
    ['S6', 'APRILIA/via Cattaneo (cimitero)', 41.5982, 12.65768], ['S7', 'Cimitero (Aprilia)', 41.5992, 12.6583], ['S8', 'ANZIO/piazza', 41.45, 12.62]
  ].map((r) => r.map((x) => `"${x}"`).join(',')).join('\n') + '\n',
  'trips.txt': '"route_id","service_id","trip_id","trip_headsign"\n' + [
    ['R4', 'udr10_10', 'T1', 'STAZIONE FS APRILIA'], ['R4', 'udr10_10', 'T2', 'STAZIONE FS APRILIA'], ['R4', 'udr10_10', 'T3', 'CASA DI CURA VILLA SILVANA (APRILIA)'],
    ['R4', 'udr10_30', 'T4', 'STAZIONE FS APRILIA'], ['R1', 'udr10_10', 'T5', 'STAZIONE FS APRILIA'], ['R2', 'udr10_10', 'T6', 'CIMITERO (APRILIA)'], ['RA', 'udr10_10', 'T9', 'ANZIO']
  ].map((r) => r.map((x) => `"${x}"`).join(',')).join('\n') + '\n',
  'stop_times.txt': '"trip_id","arrival_time","departure_time","stop_id","stop_sequence"\n' + [
    ...[['T1', '07:50'], ['T2', '08:41'], ['T4', '09:30']].flatMap(([t, h]) => {
      const m = Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
      const o = (x) => `${String(Math.floor((m + x) / 60)).padStart(2, '0')}:${String((m + x) % 60).padStart(2, '0')}:00`;
      return [[t, o(0), o(0), 'S1', 1], [t, o(3), o(3), 'S2', 2], [t, o(12), o(12), 'S3', 3], [t, o(14), o(14), 'S4', 4], [t, o(15), o(15), 'S5', 5]];
    }),
    ['T3', '08:10:00', '08:10:00', 'S5', 1], ['T3', '08:12:00', '08:12:00', 'S3b', 2], ['T3', '08:25:00', '08:25:00', 'S1', 3],
    ['T5', '23:50:00', '23:50:00', 'S4', 1], ['T5', '23:58:00', '23:58:00', 'S6', 2], ['T5', '24:10:00', '24:10:00', 'S4', 3],
    ['T6', '09:00:00', '09:00:00', 'S4', 1], ['T6', '09:05:00', '09:05:00', 'S3', 2], ['T6', '09:15:00', '09:15:00', 'S7', 3],
    ['T9', '09:00:00', '09:00:00', 'S8', 1], ['T9', '09:05:00', '09:05:00', 'S3', 2]
  ].map((r) => r.map((x) => `"${x}"`).join(',')).join('\n') + '\n'
};

test('CSV con virgolette, BOM e virgole dentro i campi', () => {
  const r = leggiCsv('\uFEFF"a","b"\r\n"1","x, y"\r\n"2","di ""sopra"""\r\n');
  assert.deepEqual(r, [{ a: '1', b: 'x, y' }, { a: '2', b: 'di "sopra"' }]);
});

test('zip: file compressi e non compressi', () => {
  const f = leggiZip(zip({ 'a.txt': 'ciao '.repeat(50), 'b.txt': 'mondo' }));
  assert.equal(f['a.txt'].toString(), 'ciao '.repeat(50));
  assert.equal(f['b.txt'].toString(), 'mondo');
  assert.throws(() => leggiZip(Buffer.from('non sono uno zip, solo testo qualunque')), /zip/);
});

test('calendari: con i giorni a 0 valgono solo le date di calendar_dates; i giorni della settimana con le eccezioni', () => {
  const c = calendari(leggiCsv(GTFS['calendar.txt']), leggiCsv(GTFS['calendar_dates.txt']));
  assert.equal(c.inizio, '2026-12-22');
  assert.deepEqual([...c.attivi('2026-12-22')], ['udr10_10']);
  assert.deepEqual([...c.attivi('2026-12-25')], []);
  const v = calendari([{ service_id: 'x_10', monday: '1', tuesday: '1', wednesday: '1', thursday: '1', friday: '1', saturday: '0', sunday: '0', start_date: '20261207', end_date: '20270608' }], [{ service_id: 'x_10', date: '20261208', exception_type: '2' }]);
  assert.equal(v.attivi('2026-12-07').size, 1);
  assert.equal(v.attivi('2026-12-08').size, 0); // festa: corse tolte
  assert.equal(v.attivi('2026-12-12').size, 0); // sabato
  assert.equal(nomeServizio('udr10_30'), 'Festivo');
  assert.equal(nomeServizio('altro_7', [0]), 'Festivo');
});

test('nomi di capolinea e fermate leggibili', () => {
  assert.equal(nomeCapolinea('CASA DI CURA VILLA SILVANA (APRILIA)'), 'Casa di Cura Villa Silvana');
  assert.equal(nomeCapolinea('VIA TAORMINA (COMUNE DI ARDEA)'), 'Via Taormina (Ardea)');
  assert.equal(nomeCapolinea('STAZIONE FS APRILIA'), 'Stazione FS Aprilia');
  assert.equal(nomeFermata('APRILIA/via Giacomo Matteotti'), 'Via Giacomo Matteotti');
  assert.equal(nomeFermata('ARDEA/Tor San Lorenzo'), 'Tor San Lorenzo (Ardea)');
  assert.equal(nomeFermata('TOR S. LORENZO/via Campo di Carne'), 'Via Campo di Carne (Tor S. Lorenzo)');
});

test('fermate dello stesso posto unite: i due lati della strada e il capolinea vicino', () => {
  const { gruppi, diGtfs } = raggruppaFermate(leggiCsv(GTFS['stops.txt']));
  assert.equal(diGtfs.get('S3'), diGtfs.get('S3b'));
  assert.equal(diGtfs.get('S4'), diGtfs.get('S5'), 'Stazione FS Aprilia va con APRILIA/stazione FS');
  assert.equal(diGtfs.get('S6'), diGtfs.get('S7'), 'Cimitero va con via Cattaneo (cimitero)');
  assert.notEqual(diGtfs.get('S1'), diGtfs.get('S2'));
  assert.equal(gruppi[diGtfs.get('S3')].id, 'via-giacomo-matteotti');
});

test('orario delle linee AP: solo Aprilia, giorni, capolinea, corse oltre mezzanotte', () => {
  const o = orarioAprilia(GTFS, { da: '2026-12-21', a: '2026-12-28', config: { ordine: ['AP1', 'AP2', 'AP4'], linee: { AP4: { colore: '#1E7FE0', nome: 'Villa Silvana ⇄ Stazione FS' } } }, minimoCorse: 1 });
  assert.deepEqual(o.linee.map((l) => l.id), ['AP1', 'AP2', 'AP4']);
  assert.equal(o.linee[2].colore, '#1E7FE0');
  assert.equal(o.linee[0].colore, '#5B6B86', 'linea senza configurazione: grigia');
  assert.equal(o.paliPercorsi.length, o.percorsi.length);
  o.percorsi.forEach((p, i) => assert.equal(o.paliPercorsi[i].length * 2, p.length, 'un palo per ogni fermata del percorso'));
  assert.ok(o.paliPercorsi.flat().every((x) => Array.isArray(o.pali[x]) && o.pali[x].every(Number.isFinite)));
  assert.deepEqual(o.giorni['2026-12-22'], ['10']);
  assert.deepEqual(o.giorni['2026-12-25'], []);
  assert.deepEqual(o.giorni['2026-12-27'], ['30']);
  assert.equal(o.servizi['30'], 'Festivo');
  assert.ok(!o.corse.some((c) => c[0] === 'AN1'));
  const ap4 = o.corse.filter((c) => c[0] === 'AP4');
  assert.equal(ap4.length, 4);
  assert.deepEqual(ap4.map((c) => c[3]), [470, 490, 521, 570]);
  // la corsa che arriva in stazione: le due fermate della stazione diventano una (vale il primo orario)
  const p = o.percorsi[ap4[0][2]];
  assert.equal(p.length / 2, 4);
  assert.equal(o.fermate[p.at(-2)][1], 'Stazione FS');
  assert.equal(o.capolinea[ap4[0][4]], 'Stazione FS Aprilia');
  assert.equal(o.capolinea[ap4[1][4]], 'Casa di Cura Villa Silvana');
  // AP1 circolare: parte alle 23:50 e torna alle 24:10 (si tiene come minuti oltre la mezzanotte)
  const ap1 = o.corse.find((c) => c[0] === 'AP1');
  assert.equal(ap1[3], 23 * 60 + 50);
  assert.equal(o.percorsi[ap1[2]].at(-1), 20);
});

test('orario rifiutato se mancano i dati o le linee', () => {
  assert.throws(() => orarioAprilia({ ...GTFS, 'stops.txt': undefined }, { da: '2026-12-22', a: '2026-12-23' }), /stops/);
  assert.throws(() => orarioAprilia({ ...GTFS, 'routes.txt': '"route_id","route_short_name"\n"x","AN1"\n' }, { da: '2026-12-22', a: '2026-12-23' }), /linee AP/);
  assert.throws(() => orarioAprilia(GTFS, { da: '2027-03-01', a: '2027-03-05' }), /nessuna corsa/);
});

test('quale zip vale: data di avvio più recente, a pari data quello caricato dopo', () => {
  const zip = [
    { nome: 'vecchio', inizio: '2026-11-30', fine: '2027-06-08' },
    { nome: 'b', inizio: '2026-12-07', fine: '2027-06-08', caricato: '2026-12-04' },
    { nome: 'c', inizio: '2026-12-07', fine: '2027-06-08', caricato: '2026-12-08' },
    { nome: 'nuovo', inizio: '2026-12-22', fine: '2027-01-31' }
  ];
  const s = scegliZip(zip, '2026-12-21');
  assert.deepEqual(s.map((z) => [z.nome, z.da, z.a]), [['c', '2026-12-20', '2026-12-21'], ['nuovo', '2026-12-22', '2027-01-31']]);
  assert.deepEqual(scegliZip(zip, '2027-03-01').map((z) => z.nome), [], 'oltre la fine dell\'ultimo zip non vale niente');
  assert.equal(periodoGtfs(GTFS).inizio, '2026-12-22');
});

test('file dell\'app: con un errore restano gli orari di prima, finché coprono i giorni', () => {
  const prima = { aggiornato: '2026-12-20T10:00:00Z', orari: [{ da: '2026-12-20', a: '2027-01-31', corse: [] }, { da: '2026-11-01', a: '2026-12-10', corse: [] }] };
  const f = unisci(prima, [], { oggi: '2026-12-21', errore: 'rete', adesso: '2026-12-21T10:00:00Z' });
  assert.equal(f.orari.length, 1);
  assert.equal(f.aggiornato, prima.aggiornato);
  assert.equal(f.controllo.ok, false);
  const g = unisci(prima, [{ da: '2026-12-22', a: '2027-01-31' }], { oggi: '2026-12-21', adesso: '2026-12-21T10:00:00Z' });
  assert.equal(g.orari[0].da, '2026-12-22');
  assert.equal(g.aggiornato, '2026-12-21T10:00:00Z');
  assert.ok(serveControllare(null));
  assert.ok(!serveControllare({ controllo: { ultimoControllo: '2026-12-21T10:00:00Z' } }, Date.parse('2026-12-21T10:30:00Z')));
});
