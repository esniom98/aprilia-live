// Conteggio anonimo: cosa si manda e quando.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= { addEventListener() {} };
const { nomeTestata, storiaDi } = await import('../js/conta.js');
const { pezziDi } = await import('../js/pagine-info.js');
const { INDIRIZZO_CONTEGGIO } = await import('../js/config.js');

const { apertura, momento, ePersona } = await import('../js/presenze.js');

const alle = (t) => Date.parse(t);
test('ogni dispositivo si conta una volta al giorno e dice quando era stato contato prima', () => {
  const uno = apertura(null, 'iphone', alle('2026-12-24T10:00:00Z'));
  assert.deepEqual(uno.segnale, { presenza: '2026-12-24', tipo: 'iphone', prima: null, nuovo: true });
  assert.equal(apertura(uno.ricorda, 'iphone', alle('2026-12-24T22:30:00Z')), null);
  assert.deepEqual(apertura(uno.ricorda, 'iphone', alle('2026-12-24T23:30:00Z')).segnale, { presenza: '2026-12-25', tipo: 'iphone', prima: { giorno: '2026-12-24', tipo: 'iphone' }, tornato: true }); // in Italia è già il 25
});
test('chi ha l\'app non conta anche come sito, quando app e browser hanno la stessa memoria', () => {
  const sito = apertura(null, 'sito-telefono', alle('2026-12-24T10:00:00Z')), app = apertura(sito.ricorda, 'android', alle('2026-12-24T11:00:00Z'));
  assert.deepEqual(app.segnale, { presenza: '2026-12-24', tipo: 'android', prima: { giorno: '2026-12-24', tipo: 'sito-telefono' }, nuovo: true }, 'si sposta');
  assert.equal(apertura(app.ricorda, 'sito-telefono', alle('2026-12-24T12:00:00Z')), null);
  const dopo = apertura(app.ricorda, 'sito-telefono', alle('2026-12-28T12:00:00Z'));
  assert.equal(dopo.segnale.tipo, 'android');
  assert.equal(apertura(dopo.ricorda, 'sito-telefono', alle('2027-01-28T12:00:00Z')).segnale.tipo, 'sito-telefono', 'dopo un mese senza app torna sito');
});
test('il ritorno si dice una volta sola, e chi c\'era già prima non risulta nuovo', () => {
  const passa = (m, g) => apertura(m, 'apk', alle(`2026-12-${g}T10:00:00Z`)), due = passa(passa(null, 24).ricorda, 27);
  assert.equal(due.segnale.tornato, true);
  assert.equal(passa(due.ricorda, 28).segnale.tornato, undefined);
  const vecchio = passa({ giorno: '2026-12-20', tipo: 'apk' }, 24); assert.deepEqual([vecchio.segnale.nuovo, vecchio.segnale.tornato], [undefined, undefined]);
});
test('chi c\'è adesso: un segnale al minuto, con quello di prima', () => {
  const uno = momento(null, 'apk', 600e3); assert.deepEqual(uno.segnale, { adesso: 10, tipo: 'apk', prima: null });
  assert.equal(momento(uno.ricorda, 'apk', 659e3), null);
  assert.deepEqual(momento(uno.ricorda, 'apk', 660e3).segnale, { adesso: 11, tipo: 'apk', prima: { minuto: 10, tipo: 'apk' } });
});
test('telefoni finti, prove automatiche e motori di ricerca non sono persone', () => {
  const ua = (userAgent, webdriver = false) => ePersona({ userAgent, webdriver });
  for (const no of ['Mozilla/5.0 (Linux; Android 14; sdk_gphone64_x86_64 Build/UE1A; wv) Chrome/113 ApriliaLive/4', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'HeadlessChrome/140', 'facebookexternalhit crawler']) assert.equal(ua(no), false, no);
  assert.equal(ua('Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) Chrome/140 ApriliaLive/4', true), false);
  for (const si of ['Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) Chrome/140 ApriliaLive/4', 'Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 50) Chrome/140', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)']) assert.equal(ua(si), true, si);
});
test('di un articolo aperto si contano il giornale e la notizia', () => {
  const storie = [{ id: 's1', link: 'a', fonte: 'Uno', altreFonti: [{ link: 'b', fonte: 'Due' }] }];
  assert.deepEqual(['a', 'b', 'c'].map((l) => nomeTestata(l, storie)), ['Uno', 'Due', null]);
  assert.deepEqual(['a', 'b', 'c'].map((l) => storiaDi(l, storie)), ['s1', 's1', null]);
});
test('un articolo aperto parte subito, una volta sola, anche se non è più nell\'elenco o se l\'elenco deve ancora arrivare', async () => {
  const inviati = [], prima = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'iPhone', sendBeacon: (_, corpo) => inviati.push(JSON.parse(corpo)) } });
  globalThis.matchMedia ??= () => ({ matches: false });
  const { seguiScelta, contaArticolo, contaPrimaDeiDati } = await import('../js/conta.js'), storie = [{ id: 's1', link: 'a', fonte: 'Uno' }];
  try {
    seguiScelta(true, 'home');
    contaArticolo('a', storie); contaArticolo('vecchia', storie, { id: 's9', fonte: 'Due' });
    contaArticolo('a', []); assert.equal(inviati.length, 2); contaPrimaDeiDati(storie); contaPrimaDeiDati(storie);
    assert.deepEqual(inviati.map((x) => [x.aperture, x.giornali, x.articoli]), [[1, { Uno: 1 }, { s1: 1 }], [0, { Due: 1 }, { s9: 1 }], [0, { Uno: 1 }, { s1: 1 }]]);
    seguiScelta(false); contaArticolo('a', storie); assert.equal(inviati.length, 3, 'chi le ha spente non manda niente');
  } finally { Object.defineProperty(globalThis, 'navigator', prima); }
});
test('il conteggio va solo al nostro server, e se è acceso l\'informativa lo descrive', () => {
  assert.ok(['', 'https://conta.aprilialive.it/'].includes(INDIRIZZO_CONTEGGIO));
  assert.equal(/Il conteggio comprende/.test(JSON.stringify(pezziDi('privacy'))), !!INDIRIZZO_CONTEGGIO);
});
