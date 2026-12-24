// Ricerca unica, "Cosa butto?" e titoli leggibili (versione per computer).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paroleDi, cercaTutto, quanteRisposte } from '../js/ricerca.js';
import { cercaOggetto, cosaButtoValido } from '../js/rifiuti.js';
import { titoloLeggibile } from '../js/logica.js';

const leggi = (f) => JSON.parse(readFileSync(new URL(`../../dati/${f}.json`, import.meta.url), 'utf8'));
const cosaButto = leggi('cosa-butto');
const dati = { farmacie: leggi('farmacie').farmacie, numeri: leggi('numeri'), cosaButto, storie: [
  { id: '1', titolo: 'Festa in piazza Roma', categoria: 'eventi', data: '2026-12-24T08:00:00Z', fonte: 'x' }] };

test('le parole che non servono si tolgono', () => {
  assert.deepEqual(paroleDi('Dove trovo una farmacia di turno?'), ['farmacia', 'turno']);
  assert.deepEqual(paroleDi('come arrivo a Roma'), ['roma']);
});

test('ogni domanda porta per prima alla pagina giusta', () => {
  for (const [domanda, vista] of [['farmacia di turno', 'farmacie'], ['farm', 'farmacie'], ['treni per Roma', 'bus'], ['che tempo fa domani', 'oggi'], ['raccolta differenziata', 'rifiuti'], ['funerali di oggi', 'necrologi'], ['numeri di emergenza', 'numeri']]) {
    assert.equal(cercaTutto(dati, domanda).pagine[0], vista, domanda);
  }
});

test('trova la farmacia, il numero, l\'oggetto e la notizia', () => {
  assert.ok(cercaTutto(dati, 'farmacia lauri').farmacie.some((f) => /lauri/i.test(f.indirizzo)));
  assert.ok(cercaTutto(dati, 'guardia medica').numeri.length);
  assert.ok(cercaTutto(dati, 'pile').oggetti.length);
  assert.equal(cercaTutto(dati, 'piazza roma').notizie.length, 1);
});

test('domande vuote o senza senso, o dati mancanti: nessun errore', () => {
  for (const d of ['', ' ', 'a', 'di', null, 'xqzxqz']) assert.equal(quanteRisposte(cercaTutto(dati, d)), 0);
  assert.ok(cercaTutto({}, 'farmacia lauri').pagine.includes('farmacie'));
});

test('cosa-butto.json: voci complete, contenitori conosciuti, nessun doppione', () => {
  assert.ok(cosaButtoValido(cosaButto));
  assert.equal(new Set(cosaButto.voci.map((v) => v.nome.toLowerCase())).size, cosaButto.voci.length);
  for (const v of cosaButto.voci) for (const d of v.dove) assert.ok(['O', 'C', 'PM', 'V', 'SR'].includes(d) || d.length > 3, `${v.nome}: ${d}`);
});

test('un oggetto si trova anche al plurale e senza accenti', () => {
  assert.deepEqual(cercaOggetto(cosaButto, 'cartoni').map((v) => v.nome).sort(), cercaOggetto(cosaButto, 'cartone').map((v) => v.nome).sort());
  assert.ok(cercaOggetto(cosaButto, 'cartone della pizza').length);
  assert.deepEqual(cercaOggetto(null, 'pile'), []);
});

test('i titoli tutti in maiuscolo diventano normali, i nomi propri restano', () => {
  assert.equal(titoloLeggibile({ titolo: 'APRILIA, ARRESTATO MARIO ROSSI', sottotitolo: 'I carabinieri hanno fermato Mario Rossi in centro' }), 'Aprilia, arrestato Mario Rossi');
  assert.equal(titoloLeggibile({ titolo: 'La ASL di Latina apre oggi' }), 'La ASL di Latina apre oggi');
});
