// Conteggio anonimo: cosa si manda e quando.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= { addEventListener() {} };
const { novitaDi, nomeTestata, storiaDi, arrivaDa } = await import('../js/conta.js');
const { pezziDi } = await import('../js/pagine-info.js');
const { INDIRIZZO_CONTEGGIO } = await import('../js/config.js');

const alle = (t) => Date.parse(t);
test('ogni persona si conta una volta al giorno, alla settimana e al mese', () => {
  assert.deepEqual(novitaDi(null, alle('2026-12-24T10:00:00Z')), { oggi: true, settimana: true, mese: true, nuova: true });
  assert.deepEqual(novitaDi('2026-12-24', alle('2026-12-24T22:30:00Z')), { oggi: false, settimana: false, mese: false, nuova: false });
  assert.deepEqual(novitaDi('2026-12-24', alle('2026-12-24T23:30:00Z')), { oggi: true, settimana: false, mese: false, nuova: false }); // in Italia è già il 25
  assert.deepEqual(novitaDi('2026-12-27', alle('2026-12-28T10:00:00Z')), { oggi: true, settimana: true, mese: false, nuova: false }); // lunedì
  assert.deepEqual(novitaDi('2026-12-31', alle('2027-01-01T10:00:00Z')), { oggi: true, settimana: false, mese: true, nuova: false });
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
