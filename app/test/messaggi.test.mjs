// Messaggi dell'admin: quando si vedono e quante volte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { daMostrare, messaggioValido, urlImmagine, VOLTE, risposteDi, percentuali, scrittaChiudi } from '../js/messaggi.js';

const ORA = Date.parse('2027-01-05T12:00:00Z'), H = 3600e3;
const m = (altro) => ({ id: 'a', titolo: 'Titolo', testo: 'Testo', volte: 'una', fino: '2027-01-10T07:00:00.000Z', ...altro });
const letto = (fa, altro) => ({ id: 'a', quando: ORA - fa, basta: false, ...altro });

test('messaggio nuovo si vede, scaduto o scritto male no', () => {
  assert.equal(daMostrare(m(), null, ORA, true), true);
  assert.equal(daMostrare(m({ id: 'b' }), letto(H, { basta: true }), ORA, true), true, 'basta vale solo per quel messaggio');
  for (const male of [null, {}, m({ fino: '2027-01-05T11:00:00Z' }), m({ fino: 'x' }), m({ titolo: ' ' }), m({ volte: 'constructor' }), m({ volte: undefined }), m({ id: 3 })]) assert.equal(daMostrare(male, null, ORA, true), false);
});
test('una volta sola: dopo "Ho capito" non torna', () => assert.equal(daMostrare(m(), letto(48 * H), ORA, true), false));
test('una volta al giorno: cambia a mezzanotte di Roma', () => {
  const g = m({ volte: 'giorno' });
  assert.equal(daMostrare(g, letto(5 * H), ORA, true), false);
  assert.equal(daMostrare(g, letto(24 * H), ORA, true), true);
  const mezzanotte = Date.parse('2027-01-05T23:00:00Z');
  assert.equal(daMostrare(g, letto(0, { quando: mezzanotte - 6e4 }), mezzanotte + 6e4, false), true);
});
test('a ogni apertura: subito se l\'app riparte, dopo un\'ora se era rimasta aperta', () => {
  const s = m({ volte: 'sempre' });
  assert.equal(daMostrare(s, letto(6e4), ORA, true), true);
  assert.equal(daMostrare(s, letto(6e4), ORA, false), false);
  assert.equal(daMostrare(s, letto(2 * H), ORA, false), true);
});
test('"Non mostrare più" ferma quelli che si ripetono', () => { for (const volte of Object.keys(VOLTE)) assert.equal(daMostrare(m({ volte }), letto(72 * H, { basta: true }), ORA, true), false); });
test('immagini solo dalla nostra cartella', () => {
  assert.match(urlImmagine('abc1.jpg'), /^https:\/\/raw\.githubusercontent\.com\/.*\/dati\/messaggi\/abc1\.jpg$/);
  for (const x of ['../x.jpg', 'https://x.it/a.jpg', 'a.svg', null]) assert.equal(urlImmagine(x), null);
});
test('dati/messaggi.json è scritto bene', () => {
  const f = JSON.parse(readFileSync(new URL('../../dati/messaggi.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(f.passati));
  if (f.attivo) assert.ok(messaggioValido(f.attivo, 0));
});
test('sondaggio: da due a cinque risposte, percentuali senza dividere per zero', () => {
  assert.deepEqual(risposteDi({ sondaggio: { risposte: ['a', 'b'] } }), ['a', 'b']);
  for (const male of [null, {}, { sondaggio: null }, { sondaggio: { risposte: ['a'] } }, { sondaggio: { risposte: ['a', ' '] } }, { sondaggio: { risposte: Array(6).fill('a') } }, { sondaggio: { risposte: 'ab' } }]) assert.equal(risposteDi(male), null);
  assert.deepEqual(percentuali([0, 0]), [0, 0]);
  assert.deepEqual(percentuali([2, 1, 1]), [50, 25, 25]);
});
test('il tasto per chiudere: le parole del pannello, altrimenti quelle di sempre', () => {
  const sondaggio = { risposte: ['a', 'b'] };
  assert.deepEqual([m(), m({ chiudi: ' ' }), m({ chiudi: 3 }), m({ sondaggio }), m({ sondaggio, chiudi: 'Ok' }), m({ chiudi: 'Grazie' })].map(scrittaChiudi), ['Ho capito', 'Ho capito', 'Ho capito', 'Chiudi', 'Ok', 'Grazie']);
});
