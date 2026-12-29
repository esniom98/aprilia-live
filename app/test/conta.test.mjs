// Conteggio anonimo: cosa si manda e quando.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= { addEventListener() {} };
const { nomeTestata, storiaDi, arrivaDa } = await import('../js/conta.js');
const { pezziDi } = await import('../js/pagine-info.js');
const { INDIRIZZO_CONTEGGIO } = await import('../js/config.js');

const { apertura, momento, ePersona } = await import('../js/presenze.js');

const alle = (t) => Date.parse(t);
test('ogni dispositivo si conta una volta al giorno e dice quando era stato contato prima', () => {
  const uno = apertura(null, 'iphone', alle('2026-12-24T10:00:00Z'));
  assert.deepEqual(uno.segnale, { presenza: '2026-12-24', tipo: 'iphone', prima: null });
  assert.equal(apertura(uno.ricorda, 'iphone', alle('2026-12-24T22:30:00Z')), null);
  assert.deepEqual(apertura(uno.ricorda, 'iphone', alle('2026-12-24T23:30:00Z')).segnale, { presenza: '2026-12-25', tipo: 'iphone', prima: { giorno: '2026-12-24', tipo: 'iphone' } }); // in Italia è già il 25
});
test('chi ha l\'app non conta anche come sito, quando app e browser hanno la stessa memoria', () => {
  const sito = apertura(null, 'sito-telefono', alle('2026-12-24T10:00:00Z')), app = apertura(sito.ricorda, 'android', alle('2026-12-24T11:00:00Z'));
  assert.deepEqual(app.segnale, { presenza: '2026-12-24', tipo: 'android', prima: { giorno: '2026-12-24', tipo: 'sito-telefono' } }, 'si sposta');
  assert.equal(apertura(app.ricorda, 'sito-telefono', alle('2026-12-24T12:00:00Z')), null);
  const dopo = apertura(app.ricorda, 'sito-telefono', alle('2026-12-28T12:00:00Z'));
  assert.equal(dopo.segnale.tipo, 'android');
  assert.equal(apertura(dopo.ricorda, 'sito-telefono', alle('2027-01-28T12:00:00Z')).segnale.tipo, 'sito-telefono', 'dopo un mese senza app torna sito');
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
test('il conteggio va solo al nostro server, e se è acceso l\'informativa lo descrive', () => {
  assert.ok(['', 'https://conta.aprilialive.it/'].includes(INDIRIZZO_CONTEGGIO));
  assert.equal(/Il conteggio comprende/.test(JSON.stringify(pezziDi('privacy'))), !!INDIRIZZO_CONTEGGIO);
});
test('da dove si arriva: solo il nome del sito o dell\'app, e niente se ci si muove dentro il nostro', () => {
  const da = (x) => arrivaDa(x, 'aprilialive.it');
  assert.deepEqual(['https://www.blog.it/pagina?nome=mario', 'android-app://com.whatsapp/', '', 'boh', 'https://aprilialive.it/meteo', 'https://www.aprilialive.it/', 'https://esniom98.github.io/x'].map(da), ['www.blog.it', 'app:com.whatsapp', 'sconosciuto', 'sconosciuto', null, null, null]);
});
