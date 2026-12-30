import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adessoAprilia, eFestivo, statoFarmacia, testoOrari, testoChiusura, filtraFarmacie, raggruppa, linkChiama, linkMappa, nomeMaps, farmacieValide, stagione } from '../js/farmacie.js';

const dati = JSON.parse(readFileSync(new URL('../../dati/farmacie.json', import.meta.url), 'utf8')); // il file vero
const per = (id) => dati.farmacie.find((f) => f.id === id);
// Date di Aprilia (ora italiana) trasformate in istanti: dicembre e gennaio sono UTC+1, aprile-ottobre UTC+2
const alle = (data, hhmm, utc = '+01:00') => new Date(`${data}T${hhmm}:00${utc}`);

test('il file delle farmacie è valido e completo', () => {
  assert.ok(farmacieValide(dati));
  assert.equal(dati.farmacie.length, 19);
  assert.equal(new Set(dati.farmacie.map((f) => f.id)).size, 19, 'id tutti diversi');
  for (const f of dati.farmacie) {
    assert.ok(['citta', 'frazioni'].includes(f.zona), f.id);
    if (f.indirizzoSicuro) assert.ok(f.indirizzo, `${f.id}: indirizzo sicuro ma vuoto`);
    if (f.telefono) assert.ok(f.telefonoFonte, `${f.id}: un telefono mostrato deve avere la fonte`);
    for (const stag of Object.values(f.orari ?? {})) for (const [da, a] of stag) assert.ok(da < a, `${f.id}: fascia ${da}-${a}`);
  }
});

test('mai un numero o una mappa senza conferma', () => {
  assert.equal(linkChiama(per('palmieri-dr-max-lauri')), 'tel:0692012035');
  assert.equal(linkChiama(per('nencini')), 'tel:0692708549', 'numero confermato da due elenchi');
  assert.equal(linkChiama(per('lupo')), null, 'numeri in contrasto tra i siti: non si mostra');
  assert.equal(linkChiama({ telefono: '12ab' }), null);
  assert.match(linkMappa(per('nencini')), /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Farmacia%20Nencini%2C%20Via%20degli%20Aranci%2015%2C%20Aprilia%20LT$/);
  assert.equal(decodeURIComponent(linkMappa(per('palmieri-dr-max-lauri')).split('query=')[1]), 'Farmacia Dr Max, Via dei Lauri 110, Aprilia LT', 'Maps cerca il nome della farmacia');
  assert.equal(nomeMaps({ nome: 'Farmacia Agroverde (comunale)' }), 'Farmacia Agroverde');
  assert.equal(nomeMaps({ nome: 'Farma Aprilia' }), 'Farma Aprilia');
  assert.equal(nomeMaps({ nome: 'Farmacia Lupo · Campoverde' }), 'Farmacia Lupo');
  assert.equal(nomeMaps({ nome: 'Dr Max · via Ponchielli', cercaMaps: 'Dr Max Ponchielli' }), 'Dr Max Ponchielli');
  assert.match(linkMappa(per('farma-aprilia')), /Via%20Inghilterra%20108/, 'indirizzo confermato da due elenchi');
  assert.equal(linkMappa(per('toscanini') && { ...per('toscanini'), indirizzoSicuro: false }), null, 'indirizzo incerto: niente mappa');
  assert.equal(linkChiama(per('san-michele')), 'tel:069258162');
});

test('ora di Aprilia anche se il telefono ha un altro fuso', () => {
  // 23:30 UTC del 15/12 sono le 00:30 del 16/12 in Italia
  assert.deepEqual(adessoAprilia(new Date('2026-12-15T23:30:00Z')), { y: 2026, m: 12, d: 16, minuti: 30 });
  assert.deepEqual(adessoAprilia(new Date('2026-07-01T22:30:00Z')), { y: 2026, m: 7, d: 2, minuti: 30 }); // ora legale
});

test('mercoledì pomeriggio: Nencini aperta fino alle 19:30', () => {
  assert.deepEqual(statoFarmacia(per('nencini'), alle('2026-12-16', '17:34')), { tipo: 'aperta', testo: 'Aperta fino alle 19:30' });
});

test('mercoledì mattina Nencini è chiusa (mezza giornata) e riapre alle 16:00', () => {
  assert.deepEqual(statoFarmacia(per('nencini'), alle('2026-12-16', '10:00')), { tipo: 'chiusa', testo: 'Chiusa · riapre alle 16:00' });
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-16', '10:00')).tipo, 'aperta'); // Asole chiude il sabato, non il mercoledì
});

test('pausa pranzo, sera e dopo la chiusura', () => {
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-16', '14:00')).testo, 'Chiusa · riapre alle 16:00');
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-16', '20:40')).testo, 'Chiusa · riapre domani alle 8:30');
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-16', '19:30')).tipo, 'chiusa', 'alle 19:30 precise ha già chiuso');
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-16', '08:30')).tipo, 'aperta');
});

test('sabato pomeriggio chiuso: riapre lunedì, saltando la domenica', () => {
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-19', '10:00')).tipo, 'aperta');
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-19', '17:00')).testo, 'Chiusa · riapre lunedì alle 8:30');
});

test('domenica e feste: nessuna farmacia è "aperta", solo quella di turno', () => {
  for (const data of ['2026-12-20', '2026-12-25', '2026-12-08', '2026-04-06' /* lunedì dell'Angelo */, '2026-08-15']) {
    assert.ok(eFestivo({ y: +data.slice(0, 4), m: +data.slice(5, 7), d: +data.slice(8) }), data);
    assert.equal(statoFarmacia(per('asole'), alle(data, '11:00', data.startsWith('2026-12') ? '+01:00' : '+02:00')).tipo, 'festivo', data);
  }
  assert.ok(eFestivo({ y: 2027, m: 9, d: 29 }), 'San Michele, patrono di Aprilia');
  assert.equal(statoFarmacia(per('asole'), alle('2026-09-29', '10:00', '+02:00')).tipo, 'festivo');
  assert.ok(!eFestivo({ y: 2026, m: 12, d: 16 }));
  assert.ok(!eFestivo({ y: 2026, m: 4, d: 7 }));
});

test('orario estivo da aprile a settembre', () => {
  assert.equal(stagione({ m: 3 }), 'inverno'); assert.equal(stagione({ m: 4 }), 'estate'); assert.equal(stagione({ m: 9 }), 'estate'); assert.equal(stagione({ m: 10 }), 'inverno');
  assert.equal(statoFarmacia(per('asole'), alle('2026-06-10', '19:45', '+02:00')).testo, 'Aperta fino alle 20:00');
  assert.equal(statoFarmacia(per('asole'), alle('2026-06-10', '16:10', '+02:00')).testo, 'Chiusa · riapre alle 16:30');
  assert.equal(testoOrari(per('asole'), alle('2026-12-16', '12:00')), '8:30–13:00 · 16:00–19:30');
  assert.equal(testoOrari(per('asole'), alle('2026-06-10', '12:00', '+02:00')), '8:30–13:00 · 16:30–20:00');
});

test('ferie delle farmacie rurali', () => {
  assert.deepEqual(statoFarmacia(per('lupo'), alle('2026-08-12', '10:00', '+02:00')), { tipo: 'ferie', testo: 'In ferie fino al 23/8' });
  assert.equal(statoFarmacia(per('lupo'), alle('2026-08-24', '10:00', '+02:00')).tipo, 'aperta');
  assert.equal(statoFarmacia(per('lupo'), alle('2026-08-22', '19:30', '+02:00')).testo, 'In ferie fino al 23/8');
});

test('Lilium: il sabato ha un orario diverso', () => {
  assert.equal(statoFarmacia(per('lilium'), alle('2026-12-19', '09:00')).testo, 'Chiusa · riapre alle 9:30');
  assert.equal(statoFarmacia(per('lilium'), alle('2026-12-19', '10:00')).testo, 'Aperta fino alle 13:00');
});

test('farmacie con dati incerti: mai "aperta" o "chiusa"', () => {
  for (const id of ['dr-max-ponchielli', 'del-campo', 'toscanini']) assert.equal(statoFarmacia(per(id), alle('2026-12-16', '10:00')), null, id);
  assert.equal(testoOrari(per('toscanini')), 'Orari da controllare');
});

test('anno nuovo senza calendario nuovo: fino a prorogaFino si dice "di solito", poi niente', () => {
  const d = { validoAnno: 2026, prorogaFino: '2027-02-28' };
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-30', '10:00'), d).testo, 'Aperta fino alle 13:00');
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-31', '23:00'), d).testo, 'Chiusa'); // niente promesse sicure sull'anno nuovo
  assert.equal(statoFarmacia(per('asole'), alle('2027-01-01', '10:00'), d).tipo, 'festivo');
  assert.deepEqual(statoFarmacia(per('asole'), alle('2027-01-04', '10:00'), d), { tipo: 'aperta', testo: 'Di solito aperta fino alle 13:00' });
  assert.equal(statoFarmacia(per('asole'), alle('2027-01-04', '14:00'), d).testo, 'Di solito chiusa · riapre alle 16:00');
  assert.equal(statoFarmacia(per('asole'), alle('2027-03-01', '10:00'), d), null);
  assert.equal(statoFarmacia(per('asole'), alle('2028-01-04', '10:00'), d), null);
  assert.equal(raggruppa(dati.farmacie, alle('2027-01-04', '10:00'), dati).incerte.length, raggruppa(dati.farmacie, alle('2026-12-16', '10:00'), dati).incerte.length);
});

test('fuori dall\'anno dei dati (2026) non si dice nulla', () => {
  assert.equal(statoFarmacia(per('asole'), alle('2027-01-12', '10:00')), null);
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-31', '23:00')).tipo, 'chiusa'); // 31/12 è ancora 2026
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-31', '23:00')).testo, 'Chiusa'); // la prossima apertura è nel 2027: non si dice
});

test('chiusure scritte in italiano', () => {
  assert.equal(testoChiusura(per('nencini')), 'Chiusa il mercoledì mattina');
  assert.equal(testoChiusura(per('asole')), 'Chiusa il sabato pomeriggio');
  assert.equal(testoChiusura(per('fiorillo')), 'Chiusa il giovedì pomeriggio');
  assert.equal(testoChiusura(per('toscanini')), null);
});

test('filtri: zona, nome, via, frazione, accenti', () => {
  assert.equal(filtraFarmacie(dati.farmacie, { zona: 'frazioni' }).length, 8);
  assert.equal(filtraFarmacie(dati.farmacie, { zona: 'citta' }).length, 11);
  assert.deepEqual(filtraFarmacie(dati.farmacie, { cerca: 'asole' }).map((f) => f.id), ['asole']);
  assert.deepEqual(filtraFarmacie(dati.farmacie, { cerca: 'campoverde' }).map((f) => f.id), ['lupo']);
  assert.ok(filtraFarmacie(dati.farmacie, { cerca: 'via carroceto' }).some((f) => f.id === 'gianni'));
  assert.equal(filtraFarmacie(dati.farmacie, { cerca: 'zzz' }).length, 0);
});

test('gruppi: aperte, chiuse, incerte', () => {
  const pom = raggruppa(dati.farmacie, alle('2026-12-16', '17:34'));
  assert.ok(pom.aperte.length >= 10);
  assert.ok(pom.incerte.some(({ f }) => f.id === 'toscanini'));
  const sera = raggruppa(dati.farmacie, alle('2026-12-16', '20:40'));
  assert.equal(sera.aperte.length, 0);
});

test('farmacia di turno: oggi, stanotte e domani', async () => {
  const { turniAdesso, orarioTurno } = await import('../js/farmacie.js');
  const turno = { data: '2026-12-16', turni: [{ nome: 'ASOLE', id: 'asole', turno: '8:30 fino a domani' }],
    domani: { data: '2026-12-17', turni: [{ nome: 'SAVO', id: 'savo', turno: '8:30-24:00' }, { nome: 'ASOLE', id: 'asole', turno: '0:00-13:00 15:00-19:30' }, { nome: 'Sconosciuta', id: null, turno: '' }] } };
  const sera = turniAdesso(turno, dati.farmacie, new Date('2026-12-16T20:40:00Z')); // 21:40 ad Aprilia
  assert.equal(sera.ora.length, 1);
  assert.equal(sera.ora[0].f.id, 'asole');
  assert.equal(sera.titolo, 'OGGI E STANOTTE');
  assert.equal(sera.domani.length, 2, 'Asole è già di turno stanotte: il suo 0:00-13:00 di domani non è un turno nuovo');
  assert.equal(sera.domani[1].f, null, 'una farmacia non in elenco si mostra solo con il nome');
  assert.equal(sera.etichettaDomani, 'Domani');
  // dopo la mezzanotte: resta la farmacia della notte, sotto c'è quella di oggi
  const notte = turniAdesso(turno, dati.farmacie, new Date('2026-12-16T23:30:00Z')); // 0:30 del 17
  assert.equal(notte.ora[0].f.id, 'asole');
  assert.match(notte.titolo, /STANOTTE, FINO ALLE 8:30/);
  assert.equal(notte.etichettaDomani, 'Oggi');
  assert.equal(notte.domani[0].f.id, 'savo');
  // dalle 8:30 il file di ieri non vale più
  assert.deepEqual(turniAdesso(turno, dati.farmacie, new Date('2026-12-17T07:40:00Z')).ora, []); // 8:40
  assert.deepEqual(turniAdesso(turno, dati.farmacie, new Date('2026-12-18T10:00:00Z')).ora, [], 'file vecchio: niente');
  assert.deepEqual(turniAdesso(null, dati.farmacie, new Date()).ora, []);
  assert.deepEqual(turniAdesso({ data: '2026-12-16', turni: [] }, dati.farmacie, new Date('2026-12-16T17:00:00Z')).ora, []);
  // il 17: il sito elenca Savo "8:30 fino a domani" e Asole negli orari di apertura (0:00-13:00 15:00-19:30)
  const g17 = { data: '2026-12-17', turni: [{ nome: 'ASOLE', id: 'asole', turno: '0:00-13:00 15:00-19:30' }, { nome: 'SAVO', id: 'savo', turno: '8:30 fino a domani' }], domani: null };
  const giorno = turniAdesso(g17, dati.farmacie, new Date('2026-12-17T10:00:00Z')); // 11:00
  assert.equal(giorno.ora.length, 1);
  assert.equal(giorno.ora[0].f.id, 'savo', 'di giorno in cima la farmacia che copre anche la notte');
  assert.equal(giorno.titolo, 'OGGI E STANOTTE');
  assert.deepEqual(giorno.anche, [], 'la farmacia della notte finita non si ripete di giorno');
  const alba = turniAdesso(g17, dati.farmacie, new Date('2026-12-17T06:15:00Z')); // 7:15: è ancora di turno quella della notte
  assert.equal(alba.ora[0].f.id, 'asole');
  assert.match(alba.titolo, /STANOTTE, FINO ALLE 8:30/);
  assert.equal(alba.anche[0].f.id, 'savo');
  assert.match(alba.etichettaAnche, /DALLE 8:30/);
  // 22/12, dati veri: sotto la farmacia di turno c'è una riga sola, il prossimo cambio
  const g22 = { data: '2026-12-22', turni: [{ nome: 'DR MAX', id: 'dr-max-ponchielli', turno: '0:00-13:00 15:30-19:30' }, { nome: 'NENCINI', id: 'nencini', turno: '8:30 fino a domani' }],
    domani: { data: '2026-12-23', turni: [{ nome: 'NENCINI', id: 'nencini', turno: '0:00-13:00 15:00-20:00' }, { nome: 'DR MAX STADIO', id: 'palmieri-dr-max-lauri', turno: '8:00-24:00' }] } };
  const mattina = turniAdesso(g22, dati.farmacie, new Date('2026-12-22T06:52:00Z')); // 7:52
  assert.equal(mattina.ora[0].f.id, 'dr-max-ponchielli');
  assert.deepEqual([...mattina.anche, ...mattina.domani].map((t) => t.f.id), ['nencini'], 'prima delle 8:30 solo chi entra stamattina');
  const dopo = turniAdesso(g22, dati.farmacie, new Date('2026-12-22T07:30:00Z')); // 8:30
  assert.equal(dopo.ora[0].f.id, 'nencini');
  assert.deepEqual([...dopo.anche, ...dopo.domani].map((t) => t.f.id), ['palmieri-dr-max-lauri'], 'dopo le 8:30 solo chi entra domani');
  // un turno di giorno vero (non la coda della notte) resta; nei festivi resta anche "0:00-..."
  const inPiu = { ...g22, domani: null, turni: [{ nome: 'ASOLE', id: 'asole', turno: '8:30-24:00' }, g22.turni[1]] };
  assert.equal(turniAdesso(inPiu, dati.farmacie, new Date('2026-12-22T10:00:00Z')).anche[0].f.id, 'asole');
  assert.equal(turniAdesso({ ...g22, data: '2026-12-25', domani: null }, dati.farmacie, new Date('2026-12-25T10:00:00Z')).anche[0].f.id, 'dr-max-ponchielli');
  // senza "domani" (pagina non letta): solo oggi
  assert.deepEqual(turniAdesso({ ...turno, domani: null }, dati.farmacie, new Date('2026-12-16T17:00:00Z')).domani, []);
  assert.equal(orarioTurno('8:30-24:00'), 'dalle 8:30 a mezzanotte');
  assert.equal(orarioTurno('0:00-13:00 15:00-19:30'), 'fino alle 13:00 e 15:00–19:30');
  assert.equal(orarioTurno('8:30 fino a domani'), 'dalle 8:30, tutta la notte');
  assert.equal(orarioTurno(''), '');
  const { quandoTurno } = await import('../js/farmacie.js');
  assert.equal(quandoTurno(sera, sera.ora[0]), 'Ora a chiamata: telefona prima di andare');
  assert.equal(quandoTurno(notte, notte.ora[0]), 'Di notte a chiamata, fino alle 8:30: telefona prima');
  assert.equal(quandoTurno(giorno, giorno.ora[0]), 'Aperta fino alle 13:00, poi a chiamata');
  assert.equal(quandoTurno(sera, null), '');
});

test('orari di oggi dal sito: valgono solo oggi, e se non tornano con quelli Asl si chiede conferma', async () => {
  const { conOrariDiOggi } = await import('../js/farmacie.js');
  const turno = { data: '2026-12-28', orari: { ratuis: [['8:30', '13:00'], ['15:30', '19:30']], asole: [['8:30', '13:00'], ['15:00', '19:30']], toscanini: [] } };
  const d = conOrariDiOggi(dati, turno);
  const lunedi = alle('2026-12-28', '10:00');
  assert.deepEqual(statoFarmacia(per('ratuis'), lunedi, d), { tipo: 'aperta', testo: 'Aperta fino alle 13:00', conferma: true });
  assert.deepEqual(statoFarmacia(per('asole'), lunedi, d), { tipo: 'aperta', testo: 'Aperta fino alle 13:00', conferma: false });
  assert.equal(statoFarmacia(per('asole'), alle('2026-12-28', '14:00'), d).testo, 'Chiusa · riapre alle 15:00');
  assert.equal(testoOrari(per('asole'), lunedi, d), 'Oggi 8:30–13:00 · 15:00–19:30');
  assert.equal(testoOrari(per('toscanini'), lunedi, d), 'Oggi chiusa');
  assert.equal(statoFarmacia(per('ratuis'), alle('2026-12-29', '10:00'), d).conferma, undefined, 'il giorno dopo gli orari vecchi non valgono');
});

test('calendario: turno del giorno (turno.json vince), prossimo turno, giorno di una farmacia', async () => {
  const { turniDelGiorno, prossimoTurno, ultimoGiorno, giornoFarmacia, spostaGiorni, settimanaDi } = await import('../js/farmacie.js');
  const calendario = JSON.parse(readFileSync(new URL('../../dati/calendario-turni.json', import.meta.url), 'utf8'));
  const el = dati.farmacie, ids = (l) => l.map((f) => f.id);
  assert.deepEqual(ids(turniDelGiorno(calendario, null, '2026-12-29', el)), ['dr-max-ponchielli']);
  const turno = { data: '2026-12-29', turni: [{ id: 'savo', turno: '8:30 fino a domani' }, { id: 'asole', turno: '0:00-13:00 15:00-19:30' }] };
  assert.deepEqual(ids(turniDelGiorno(calendario, turno, '2026-12-29', el)), ['savo'], 'la coda della notte non conta');
  assert.equal(prossimoTurno(calendario, null, per('farma-aprilia'), '2026-12-28', el), '2026-12-30');
  assert.equal(prossimoTurno(calendario, null, per('lupo'), '2026-12-28', el), null);
  assert.equal(ultimoGiorno(calendario) >= '2026-12-31', true);
  assert.equal(spostaGiorni('2026-12-31', 1), '2027-01-01');
  assert.equal(settimanaDi('2026-12-28'), 1);
  const ctx = { dati: { ...dati, oggi: null }, calendario, turno: null, elenco: el, quando: alle('2026-12-28', '10:00') };
  assert.equal(giornoFarmacia(per('farma-aprilia'), '2026-12-30', ctx).stato, 'turno');
  assert.equal(giornoFarmacia(per('farma-aprilia'), '2027-01-01', ctx).stato, 'turno', 'a Capodanno è di turno Farma Aprilia');
  assert.equal(giornoFarmacia(per('savo'), '2027-01-01', ctx).stato, 'chiusa', 'festa e non di turno');
});

test('servizi, distanze e messaggi da condividere', async () => {
  const { conServizio, serviziDi, distanzaKm, testoDistanza, piuVicine, messaggioTurno, messaggioSettimana } = await import('../js/farmacie.js');
  assert.ok(conServizio(dati.farmacie, 'cuore').length >= 5);
  assert.deepEqual(serviziDi(per('nencini'), 'casa'), ['consegna a domicilio']);
  assert.deepEqual(serviziDi(per('toscanini'), 'cuore'), []);
  const centro = { lat: 41.5945, lon: 12.6505 };
  assert.ok(distanzaKm(centro, per('nencini')) < 0.5);
  assert.equal(distanzaKm(centro, per('toscanini')), null);
  assert.equal(testoDistanza(0.34, false), '350 m');
  assert.equal(testoDistanza(1.42, true), 'circa 1,4 km');
  assert.equal(piuVicine(dati.farmacie, centro).at(-1).lat, undefined);
  const t = messaggioTurno([per('san-michele')], '2026-12-28', 'https://aprilialive.it/');
  assert.match(t.text, /Lunedì 28 dicembre/);
  assert.match(t.text, /06 9258162/);
  assert.match(t.text, /https:\/\/aprilialive\.it\/farmacie/);
  const calendario = { giorni: { '2026-12-28': ['san-michele'], '2026-12-29': ['dr-max-ponchielli'] } };
  assert.match(messaggioSettimana(calendario, null, '2026-12-28', dati.farmacie, 'https://aprilialive.it/').text, /Lun 28: .*Via Rossellini 55\nMar 29: /);
});
