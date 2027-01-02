import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { numeriValidi, gruppiDi, statoVoce, corrisponde, linkChiama, linkMappa, BISOGNI, bisogniDi, settimanaDi } from '../js/numeri.js';

const dati = JSON.parse(readFileSync(new URL('../../dati/numeri.json', import.meta.url), 'utf8'));
const voce = (id) => dati.gruppi.flatMap((g) => g.voci).find((v) => v.id === id);
// ore italiane di dicembre = UTC+1
const quando = (iso) => new Date(`${iso}+01:00`);

test('il file dei numeri è valido e ogni numero ha fonte e data del controllo', () => {
  assert.equal(numeriValidi(dati), true);
  assert.equal(dati.emergenza.numero, '112');
  const tutte = gruppiDi(dati).flatMap((g) => g.voci);
  assert.ok(tutte.length >= 8);
  for (const v of tutte) {
    assert.ok(/^https:\/\//.test(v.fonte ?? ''), `${v.id}: manca la fonte`);
    assert.match(v.controllato ?? '', /^\d{4}-\d{2}-\d{2}$/, `${v.id}: manca la data del controllo`);
    if (v.telefono) assert.match(v.telefono, /^\d{3,12}$/, `${v.id}: telefono non valido`);
  }
});

test('solo numeri di Aprilia: nessun 118, 115, 113 come voce (tutto passa dal 112)', () => {
  const numeri = gruppiDi(dati).flatMap((g) => g.voci).map((v) => v.telefono);
  for (const n of ['118', '115', '113', '1522', '114']) assert.ok(!numeri.includes(n), `${n} non dovrebbe esserci`);
});

test('file non valido o voci rotte: niente', () => {
  assert.equal(numeriValidi(null), false);
  assert.equal(numeriValidi({ gruppi: [], controllato: '2026-12-21' }), false);
  assert.equal(numeriValidi({ ...dati, emergenza: { telefono: 'abc' } }), false);
  assert.deepEqual(gruppiDi({}), []);
  const rotto = { ...dati, gruppi: [{ id: 'x', nome: 'X', voci: [{ nome: 'Senza numero' }, { nome: 'Cifre strane', numero: 'a', telefono: '12a' }] }] };
  assert.deepEqual(gruppiDi(rotto), []);
});

test('collegamenti: chiama solo con le cifre, mappa solo con indirizzo', () => {
  assert.equal(linkChiama('0692018201'), 'tel:0692018201');
  assert.equal(linkChiama('06 920'), null);
  assert.equal(linkChiama(undefined), null);
  assert.equal(linkMappa(null), null);
  assert.equal(linkMappa({ nome: 'Polizia Locale' }), null, 'senza indirizzo niente mappa');
  assert.match(linkMappa({ nome: 'Polizia Locale', indirizzo: 'Viale Europa 7' }), /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Polizia%20Locale%2C%20Viale%20Europa%207%2C%20Aprilia%20LT$/);
  assert.match(linkMappa({ nome: 'Comune', cercaMaps: 'Comune di Aprilia', indirizzo: 'Piazza Roma 1' }), /query=Comune%20di%20Aprilia%2C%20Piazza%20Roma%201%2C%20Aprilia%20LT$/);
});

test('Polizia Locale: aperta, chiusa e prossima apertura (orari del sito del Comune)', () => {
  const p = voce('polizia-locale');
  assert.deepEqual(statoVoce(p, quando('2026-12-21T10:00:00')), { tipo: 'aperto', testo: 'Aperto adesso · fino alle 12:00' }); // lunedì
  assert.deepEqual(statoVoce(p, quando('2026-12-21T16:25:00')), { tipo: 'chiuso', testo: 'Chiuso · riapre domani alle 9:00' }); // lunedì pomeriggio
  assert.deepEqual(statoVoce(p, quando('2026-12-22T14:00:00')), { tipo: 'chiuso', testo: 'Chiuso · riapre alle 15:30' }); // martedì, pausa
  assert.deepEqual(statoVoce(p, quando('2026-12-22T16:00:00')), { tipo: 'aperto', testo: 'Aperto adesso · fino alle 18:30' });
  assert.deepEqual(statoVoce(p, quando('2026-12-19T12:30:00')), { tipo: 'chiuso', testo: 'Chiuso · riapre lunedì alle 9:00' }); // sabato dopo le 12
});

test('giorni festivi: nessuno stato (gli orari ordinari non valgono)', () => {
  const p = voce('polizia-locale');
  assert.equal(statoVoce(p, quando('2026-12-25T10:00:00')), null); // Natale
  assert.equal(statoVoce(p, quando('2026-12-20T10:00:00')), null); // domenica
  // il giorno dopo un festivo: si salta il festivo
  assert.equal(statoVoce(p, quando('2026-12-24T19:00:00')).testo, 'Chiuso · riapre lunedì alle 9:00'); // giovedì 24 dopo le 18:30: il 25 e il 26 sono feste e il 27 è domenica
});

test('Ecocentro: sabato con pausa; Guardia medica e luce sempre attive; voci senza orari senza stato', () => {
  const e = voce('ecocentro');
  assert.equal(statoVoce(e, quando('2026-12-19T13:30:00')).testo, 'Chiuso · riapre alle 14:00'); // sabato
  assert.equal(statoVoce(e, quando('2026-12-19T15:00:00')).testo, 'Aperto adesso · fino alle 16:30');
  assert.equal(statoVoce(voce('guardia-medica'), quando('2026-12-25T03:00:00')).testo, 'Attiva 24 ore su 24');
  assert.equal(statoVoce(voce('luce'), quando('2026-12-25T03:00:00')).tipo, 'aperto');
  assert.equal(statoVoce(voce('comune'), quando('2026-12-21T10:00:00')), null); // orari del Comune non pubblicati: niente stato
});

test('ricerca: parole di tutti i giorni, senza maiuscole e accenti', () => {
  assert.equal(corrisponde(voce('guardia-medica'), 'medico'), true);
  assert.equal(corrisponde(voce('guardia-medica'), 'MEDICO notte'), true);
  assert.equal(corrisponde(voce('gas'), 'perdita'), true);
  assert.equal(corrisponde(voce('luce'), 'elettricità'), true);
  assert.equal(corrisponde(voce('luce'), 'elettricita'), true);
  assert.equal(corrisponde(voce('comune'), '92018201'), true); // anche il numero senza spazi
  assert.equal(corrisponde(voce('polizia-locale'), '92018407'), true); // il numero alternativo
  assert.equal(corrisponde(voce('luce'), 'medico'), false);
  assert.equal(corrisponde(dati.emergenza, '118'), true); // chi cerca 118 trova il 112
  assert.equal(corrisponde(voce('luce'), '   '), true);
});

test('"Cosa ti serve?": ogni tasto porta a voci che esistono; senza voci il tasto sparisce', () => {
  const voci = [...gruppiDi(dati).flatMap((g) => g.voci), { id: 'farmacia', nome: 'Farmacia di turno' }];
  assert.deepEqual(bisogniDi(voci).map((b) => b.voci.length), BISOGNI.map((b) => b.voci.length));
  assert.ok(!bisogniDi(voci.filter((v) => v.id !== 'farmacia')).some((b) => b.id === 'farmacia'));
  assert.deepEqual(bisogniDi([]), []);
  assert.equal(new Set(voci.map((v) => v.id)).size, voci.length, 'due voci con lo stesso id');
});

test('orari della settimana: giorni uguali insieme, domenica solo se aperto', () => {
  assert.deepEqual(settimanaDi(voce('carta-identita')), [['lunedì, mercoledì, venerdì', '8:30-13:00'], ['martedì, giovedì', '8:30-13:00 e 15:30-17:00'], ['sabato', 'chiuso']]);
  assert.deepEqual(settimanaDi(voce('luce')), []);
});

test('numeri nuovi: si trovano con le parole di tutti i giorni; email e prenotazione scritte bene', () => {
  const trova = (q) => gruppiDi(dati).flatMap((g) => g.voci).filter((v) => corrisponde(v, q)).map((v) => v.id);
  for (const [q, id] of [['lampione', 'lampioni'], ['acqua', 'acqua'], ['carta identita', 'carta-identita'], ['mensa', 'scuola'], ['libri', 'biblioteca'], ['violenza', 'antiviolenza'], ['analisi', 'visite'], ['matrimonio', 'stato-civile'], ['tassa rifiuti', 'tari'], ['imu', 'tributi'], ['lavoro', 'centro-impiego'], ['assistente sociale', 'segretariato-sociale'], ['asl', 'casa-comunita'], ['ambulanza', 'croce-rossa'], ['sangue', 'avis'], ['pullman', 'cotral'], ['anziani', 'anziani-campoverde']]) assert.ok(trova(q).includes(id), q);
  assert.deepEqual(trova('tari'), ['tari']); // non "sanitari" o "volontari"
  assert.ok(trova("carta d'identità").includes('carta-identita'));
  for (const v of gruppiDi(dati).flatMap((g) => g.voci)) {
    if (v.email) assert.match(v.email, /^[a-z.]+@comune\.aprilia\.lt\.it$/);
    if (v.prenota) assert.match(v.prenota, /^https:\/\/www\.comune\.aprilia\.lt\.it\//);
  }
});
