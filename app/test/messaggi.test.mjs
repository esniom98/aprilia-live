// Messaggi dell'admin: quando si vedono e quante volte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paginaNostra } from '../js/indirizzi.js';
import { readFileSync } from 'node:fs';
import { daMostrare, messaggioValido, urlImmagine, VOLTE, risposteDi, percentuali, scrittaChiudi, aggiorna, linkEmail, leggiEmail } from '../js/messaggi.js';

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
test('in programma: a partire dalla sua ora prende il posto di quello di prima', () => {
  const f = { attivo: m({ id: 'a' }), passati: [m({ id: 'z' })], programma: [m({ id: 'c', dal: '2027-01-09T08:00:00Z' }), m({ id: 'b', dal: '2027-01-07T08:00:00Z' })] };
  const a = (t) => { const x = aggiorna(f, Date.parse(t)); return [x.attivo.id, x.programma.map((y) => y.id).join(), x.passati.map((y) => y.id).join()]; };
  assert.deepEqual(a('2027-01-07T07:59:59Z'), ['a', 'b,c', 'z']);
  assert.deepEqual(a('2027-01-07T08:00:00Z'), ['b', 'c', 'a,z']);
  assert.deepEqual(a('2027-01-09T08:00:00Z'), ['c', '', 'b,a,z']);
  assert.deepEqual([aggiorna(null, 0).attivo, aggiorna({ attivo: null }, 0).programma], [null, []]);
});
test('il tasto di un messaggio apre nell\'app solo le nostre pagine', () => {
  assert.deepEqual(['https://aprilialive.it/rifiuti', 'https://aprilialive.it/numeri-utili', 'https://aprilialive.it/', 'https://aprilialive.it/n/abc', 'https://aprilialive.it/app', 'https://altro.it/rifiuti', 'x'].map(paginaNostra), ['rifiuti', 'numeri', 'menu', null, null, null, null]);
});
test('messaggio modificato da rivedere: torna una volta, non a chi ha detto basta o ha votato', () => {
  for (const volte of Object.keys(VOLTE)) {
    const n = m({ volte, edizione: 1 });
    assert.equal(daMostrare(n, letto(6e4), ORA, false), true, volte);
    assert.equal(daMostrare(n, letto(6e4, { basta: true }), ORA, true), false, volte);
    assert.equal(daMostrare(n, letto(6e4, { edizione: 1 }), ORA, false), false, volte);
  }
  assert.equal(daMostrare(m({ edizione: 2 }), letto(H, { edizione: 1 }), ORA, false), true);
  assert.equal(daMostrare(m({ edizione: 1, fino: '2027-01-05T11:00:00Z' }), letto(H), ORA, true), false, 'scaduto');
});

test('tasto per scrivere un\'email: un indirizzo solo e l\'oggetto, il resto si scarta', () => {
  const link = linkEmail(' info@aprilialive.it ', 'Orari & turni: è giusto? 1+1');
  assert.deepEqual(leggiEmail(link), { email: 'info@aprilialive.it', oggetto: 'Orari & turni: è giusto? 1+1' });
  assert.equal(linkEmail('info@aprilialive.it'), 'mailto:info@aprilialive.it');
  assert.deepEqual(leggiEmail('mailto:a@b.it?bcc=c@d.it&body=x&subject=Ciao%20a%20te'), { email: 'a@b.it', oggetto: 'Ciao a te' });
  for (const male of ['', 'info', 'a@b', 'a@b.it,c@d.it', 'a b@c.it', null]) assert.equal(linkEmail(male), null, String(male));
  for (const male of ['https://aprilialive.it/', 'mailto:', 'mailto:%', 'mailto:a@b.it,c@d.it', 'javascript:alert(1)', null]) assert.equal(leggiEmail(male), null, String(male));
});
