import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync, crc32 } from 'node:zlib';
import { orarioCotral, orarioTreni, fermataCotral, nomeProprio, controlla, dimezzato, aggiornaRete, serveControllareRete, FONTI } from '../src/extraurbani.mjs';

// zip senza compressione, fatto qui
function zip(file) {
  const locali = [], centrali = [];
  let pos = 0;
  for (const [nome, testo] of Object.entries(file)) {
    const d = Buffer.from(testo), n = Buffer.from(nome), l = Buffer.alloc(30), c = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt32LE(crc32(d), 14); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(pos, 42);
    locali.push(l, n, d); centrali.push(c, n); pos += 30 + n.length + d.length;
  }
  const centrale = Buffer.concat(centrali), fine = Buffer.alloc(22), quanti = Object.keys(file).length;
  fine.writeUInt32LE(0x06054b50, 0); fine.writeUInt16LE(quanti, 8); fine.writeUInt16LE(quanti, 10); fine.writeUInt32LE(centrale.length, 12); fine.writeUInt32LE(pos, 16);
  return Buffer.concat([...locali, centrale, fine]);
}
const csv = (testa, righe) => [testa, ...righe].map((r) => r.map((x) => `"${x}"`).join(',')).join('\n') + '\n';
const settimana = (id, giorni, da, a) => [id, ...giorni.split(''), da, a];
const GTFS = {
  'stops.txt': csv(['stop_id', 'stop_name', 'stop_lat', 'stop_lon'], [
    ['f1', 'APRILIA | Stazione FS # f1', 41.59168, 12.64119], ['f2', 'APRILIA | Stazione FS # f2', 41.5916, 12.64123], ['f3', 'APRILIA | Via Verdi # f3', 41.5927, 12.6556],
    ['f4', 'LATINA | Terminal Bus # f4', 41.46, 12.9], ['f5', 'CISTERNA | Via Appia # f5', 41.55, 12.8], ['f6', 'ROMA | Saxa Rubra # f6', 42, 12.5], ['f7', 'CAPENA # f7', 42.1, 12.5]]),
  // due settimane uguali: stesso orario, calendari diversi
  'calendar.txt': csv(['service_id', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'start_date', 'end_date'], [settimana('A', '1111100', '20261221', '20261227'), settimana('B', '1111100', '20261228', '20270103')]),
  'trips.txt': csv(['route_id', 'service_id', 'trip_id'], [['R', 'A', '1'], ['R', 'B', '2'], ['R', 'A', '3'], ['R', 'A', '4']]),
  'stop_times.txt': csv(['trip_id', 'arrival_time', 'departure_time', 'stop_id', 'stop_sequence'], [
    ...['1', '2'].flatMap((t) => [[t, '08:00:00', '08:00:00', 'f1', 1], [t, '08:05:31', '08:05:31', 'f3', 2], [t, '08:20:00', '08:20:00', 'f5', 3], [t, '08:40:00', '08:40:00', 'f4', 4]]),
    ['3', '09:00:00', '09:00:00', 'f4', 1], ['3', '09:40:00', '09:40:00', 'f2', 2],
    ['4', '09:00:00', '09:00:00', 'f6', 1], ['4', '09:40:00', '09:40:00', 'f7', 2]])
};

test('Cotral: solo le corse di Aprilia, quelle uguali unite, destinazioni trovate da sole', () => {
  const o = orarioCotral(zip(GTFS), { da: '2026-12-22', a: '2027-01-26' });
  assert.equal(o.corse.length, 2, 'la corsa Roma-Capena non c\'è, quella ripetuta nelle due settimane è una sola');
  assert.equal(o.a, '2027-01-03', 'vale fin dove arrivano i dati');
  const andata = o.corse.find((c) => c[3] === 480), servizi = (d) => o.giorni[d].includes(andata[1]);
  assert.deepEqual([servizi('2026-12-23'), servizi('2026-12-29'), servizi('2026-12-26')], [true, true, false]);
  assert.equal(o.capolinea[andata[4]], 'Terminal Bus (Latina)');
  assert.equal(o.fermate.filter((f) => f[1] === 'Stazione FS').length, 1, 'i due lati della strada sono una fermata');
  assert.equal(o.pali.length, 5, 'ma due pali');
  assert.deepEqual(o.mete.map((m) => [m.nome, m.capolinea, m.fermate.map((i) => o.fermate[i][0])]), [['Cisterna di Latina', false, ['cotral-via-appia-cisterna']], ['Latina', true, ['cotral-terminal-bus-latina']]]);
});

test('Cotral: file rotto = errore, mai un orario a metà', () => {
  assert.throws(() => orarioCotral(zip({ ...GTFS, 'stop_times.txt': GTFS['stop_times.txt'].replace('departure_time', 'partenza') }), { da: '2026-12-22', a: '2027-01-26' }), /colonne diverse/);
  assert.throws(() => orarioCotral(zip({ ...GTFS, 'stop_times.txt': GTFS['stop_times.txt'].replaceAll('08:20:00', '07:20:00') }), { da: '2026-12-22', a: '2027-01-26' }), /non in ordine/);
  assert.throws(() => orarioCotral(zip({ ...GTFS, 'stops.txt': GTFS['stops.txt'].replaceAll('APRILIA', 'ANZIO') }), { da: '2026-12-22', a: '2027-01-26' }), /nessuna fermata/);
  assert.deepEqual(fermataCotral('APRILIA | Via Carano (Spaccasassi) # f13473'), { comune: 'APRILIA', nome: 'Via Carano (Spaccasassi)' });
  assert.equal(fermataCotral('Aprilia via Foscolo # f12570').comune, 'APRILIA');
  assert.equal(nomeProprio('CAMPO DI CARNE'), 'Campo di Carne');
});

const netex = ({ fermate = ['1', '2', '3'], ore = [['06:25:00', 0], ['06:40:00', 0], ['07:03:00', 0]] } = {}) => gzipSync(`<x>
<SiteFrame id="s"><stopPlaces>
${[['1', 'APRILIA', 12.639, 41.592], ['2', 'CAMPOLEONE', 12.648, 41.642], ['3', 'ROMA TERMINI', 12.502, 41.9], ['4', 'MILANO', 9.2, 45.4]].map(([id, n, lon, lat]) => `<StopPlace id="IT::StopPlace:T:${id}" version="1">
<Name>${n}</Name>
<Longitude>${lon}</Longitude>
<Latitude>${lat}</Latitude>
<Name>banchina</Name>`).join('\n')}
<ServiceCalendarFrame id="c"><operatingPeriods><UicOperatingPeriod id="P1" version="1">
<FromDate>2026-12-22T00:00:00</FromDate>
<ToDate>2026-12-26T23:59:59</ToDate>
<ValidDayBits>11101</ValidDayBits>
</UicOperatingPeriod></operatingPeriods><DayTypeAssignment id="a">
<OperatingPeriodRef ref="P1" version="1"/>
<DayTypeRef version="1" ref="D1"/>
<ServiceFrame id="f"><ServiceJourneyPattern id="J1" version="1">
${fermate.map((f) => `<ScheduledStopPointRef ref="IT::S:T:${f}" version="1"/>`).join('\n')}
</ServiceJourneyPattern><ServiceJourneyPattern id="J2" version="1">
<ScheduledStopPointRef ref="IT::S:T:4" version="1"/>
</ServiceJourneyPattern>
<TimetableFrame id="t"><vehicleJourneys>
${['J2', 'J1'].map((j) => `<ServiceJourney id="V${j}" version="1">
<TransportMode>rail</TransportMode>
<DepartureTime>06:25:00</DepartureTime>
<DayTypeRef ref="D1" version="1"/>
<ServiceJourneyPatternRef ref="${j}" version="1"/>
${ore.map(([t, g]) => `<passingTimes><TimetabledPassingTime id="x">
<ArrivalTime>${t}</ArrivalTime>
<ArrivalDayOffset>${g}</ArrivalDayOffset>
<DepartureTime>${t}</DepartureTime>
<DepartureDayOffset>${g}</DepartureDayOffset>`).join('\n')}`).join('\n')}
</x>`);

test('treni: solo quelli di Aprilia, un bit per ogni giorno, anche dopo mezzanotte', async () => {
  const o = await orarioTreni(netex(), { da: '2026-12-22', a: '2027-02-20' });
  assert.equal(o.corse.length, 1);
  assert.deepEqual(Object.entries(o.giorni).map(([d, s]) => [d.slice(8), s.length]), [['22', 1], ['23', 1], ['24', 1], ['25', 0], ['26', 1]]);
  assert.deepEqual([o.corse[0][0], o.corse[0][3], o.percorsi[0]], ['Treno', 385, [0, 0, 1, 15, 2, 38]]);
  assert.deepEqual(o.fermate.map((f) => f.slice(0, 2)), [['treno-aprilia', 'Stazione Aprilia'], ['treno-campoleone', 'Stazione Campoleone'], ['treno-roma-termini', 'Stazione Roma Termini']]);
  assert.deepEqual(o.mete.map((m) => m.nome), ['Roma']);
  const notte = await orarioTreni(netex({ ore: [['23:58:00', 0], ['00:05:00', 1], ['00:31:00', 1]] }), { da: '2026-12-22', a: '2027-02-20' });
  assert.deepEqual(notte.percorsi[0], [0, 0, 1, 7, 2, 33]);
  await assert.rejects(orarioTreni(netex({ fermate: ['1', '3'] }), { da: '2026-12-22', a: '2027-02-20' }), /fermate e orari diversi/);
  await assert.rejects(orarioTreni(gzipSync('<html>manutenzione</html>'), { da: '2026-12-22', a: '2027-02-20' }), /cambiato forma/);
});

const finto = (n) => ({ da: '2026-12-22', a: '2027-01-20', giorni: Object.fromEntries(['22', '23', '24', '25', '26', '27', '28', '29', '30'].map((d) => [`2026-12-${d}`, ['0']])), corse: Array.from({ length: n }, (_, k) => ['Cotral', '0', 0, k, 0]) });

test('un giro: fonte ufficiale, poi riserva; se non va niente restano gli orari di prima', async () => {
  const oggi = '2026-12-23', adesso = '2026-12-23T10:00:00Z', prima = { aggiornato: 'ieri', controllo: { ok: true }, orari: [finto(400)] };
  const [ufficiale, riserva] = FONTI.cotral.indirizzi;
  const ok = await aggiornaRete('cotral', prima, { oggi, adesso, scarica: async (u) => u, leggi: async () => finto(500) });
  assert.deepEqual([ok.orari[0].corse.length, ok.controllo.origine, ok.controllo.ok], [500, ufficiale, true]);
  const giu = await aggiornaRete('cotral', prima, { oggi, adesso, scarica: async (u) => { if (u === ufficiale) throw new Error('risposta 503'); return u; }, leggi: async () => finto(500) });
  assert.equal(giu.controllo.origine, riserva);
  const niente = await aggiornaRete('cotral', prima, { oggi, adesso, scarica: async () => { throw new Error('giù'); }, leggi: async () => finto(500) });
  assert.deepEqual([niente.orari, niente.aggiornato, niente.controllo.ok], [prima.orari, 'ieri', false]);
});

test('corse dimezzate: si aspetta due giorni, poi ci si adatta', async () => {
  const oggi = '2026-12-23', prima = { aggiornato: 'ieri', controllo: { ok: true }, orari: [finto(1000)] };
  assert.ok(dimezzato(finto(400), finto(1000), oggi));
  assert.ok(!dimezzato(finto(600), finto(1000), oggi));
  const giro = (attuale, adesso) => aggiornaRete('cotral', attuale, { oggi, adesso, scarica: async (u) => u, leggi: async () => finto(400) });
  const uno = await giro(prima, '2026-12-23T10:00:00Z');
  assert.deepEqual([uno.orari[0].corse.length, uno.controllo.dubbioDal], [1000, '2026-12-23T10:00:00Z']);
  const due = await giro(uno, '2026-12-24T10:00:00Z');
  assert.equal(due.orari[0].corse.length, 1000);
  assert.equal((await giro(due, '2026-12-25T11:00:00Z')).orari[0].corse.length, 400);
});

test('controlli: poche corse o giorno non coperto; ogni quanto si ricontrolla', () => {
  assert.throws(() => controlla(finto(10), { oggi: '2026-12-23', minimo: 60 }), /solo 10 corse/);
  assert.throws(() => controlla(finto(100), { oggi: '2027-03-01', minimo: 60 }), /non vale oggi/);
  const t = Date.parse('2026-12-23T10:00:00Z'), file = (ok, ore) => ({ controllo: { ok, ultimoControllo: new Date(t - ore * 3600_000).toISOString() } });
  assert.deepEqual([serveControllareRete(null, t), serveControllareRete(file(true, 3), t), serveControllareRete(file(true, 6), t), serveControllareRete(file(false, 1), t)], [true, false, true, true]);
});
