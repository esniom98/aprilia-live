import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leggiRicorrenze, leggiElenco, leggiEsequie, recenti, costruisciNecrologi, serveAggiornare } from '../src/necrologi.mjs';

const elenco = readFileSync(new URL('./fixture/necrologi-elenco.html', import.meta.url), 'utf8');
const dettaglio = readFileSync(new URL('./fixture/necrologi-dettaglio.html', import.meta.url), 'utf8');

test('legge nome, età, decesso e link dall\'elenco', () => {
  const v = leggiElenco(elenco);
  assert.equal(v.length, 3);
  assert.deepEqual(v[0], { id: 'mario-rossi-prova', nome: 'Mario Rossi (Prova)', eta: 84, decesso: { data: '2026-12-20', luogo: 'Aprilia' }, link: 'https://www.aprilianews.it/servizi/necrologi/mario-rossi-prova/' });
  assert.equal(v[1].nome, 'Dott.ssa Anna Bianchi');
  assert.equal(v[1].decesso.luogo, 'Campoleone Lanuvio');
});

test('pagina diversa dal solito: nessun annuncio', () => assert.deepEqual(leggiElenco('<html>boh</html>'), []));

test('tiene solo gli ultimi 30 giorni', () => {
  const r = recenti(leggiElenco(elenco), '2026-12-21');
  assert.deepEqual(r.map((a) => a.id), ['mario-rossi-prova', 'anna-bianchi-prova']);
  assert.deepEqual(recenti(leggiElenco(elenco), '2027-01-05').map((a) => a.id), ['mario-rossi-prova']);
});

test('legge le esequie con giorno, ora e luogo', () => {
  assert.deepEqual(leggiEsequie(dettaglio, '2026-12-20'), { data: '2026-12-21', ora: '10:30', luogo: 'Chiesa Spirito Santo (Via Prova)' });
});

test('esequie dubbie: niente dato', () => {
  assert.equal(leggiEsequie(dettaglio.replace('lunedì', 'martedì'), '2026-12-20'), null, 'giorno della settimana che non torna');
  assert.equal(leggiEsequie(dettaglio, '2026-11-01'), null, 'troppo lontano dal decesso');
  assert.equal(leggiEsequie('<p>niente</p>', '2026-12-20'), null);
  assert.equal(leggiEsequie(dettaglio.replace('alle ore 10:30', 'domattina'), '2026-12-20'), null);
});

test('anno dopo: decesso a fine dicembre, esequie a gennaio', () => {
  const h = dettaglio.replace('lunedì 21 Dicembre', 'sabato 2 Gennaio');
  assert.equal(leggiEsequie(h, '2026-12-30').data, '2027-01-02');
});

test('costruisce il file senza rileggere gli annunci già noti', async () => {
  const chiamate = [];
  const fetchFn = async (url) => {
    chiamate.push(url);
    const corpo = url.endsWith('robots.txt') ? 'User-agent: *\nDisallow: /wp-admin/' : url.includes('/page/') ? '<html></html>' : url === 'https://www.aprilianews.it/servizi/necrologi/' ? elenco : dettaglio;
    return { ok: true, status: 200, text: async () => corpo };
  };
  const attuale = { annunci: [{ id: 'anna-bianchi-prova', funerale: null }] };
  const r = await costruisciNecrologi({ oggi: '2026-12-21', adesso: new Date('2026-12-21T10:00:00Z'), attuale, fetchFn, attesa: 0 });
  assert.equal(r.fonte.nome, 'Aprilia News');
  assert.equal(r.annunci.length, 2);
  assert.equal(r.annunci[0].funerale.ora, '10:30');
  assert.equal(r.annunci[1].funerale, null);
  assert.ok(!chiamate.some((u) => u.includes('anna-bianchi')), 'annuncio già noto: non rileggo la pagina');
});

test('robots.txt che vieta: errore, niente lettura', async () => {
  const fetchFn = async () => ({ ok: true, status: 200, text: async () => 'User-agent: *\nDisallow: /' });
  await assert.rejects(costruisciNecrologi({ oggi: '2026-12-21', fetchFn, attesa: 0 }), /robots/);
});

test('rilegge solo se l\'ultimo controllo ha più di 2 ore', () => {
  const ora = Date.parse('2026-12-21T12:00:00Z');
  assert.equal(serveAggiornare(null, ora), true);
  assert.equal(serveAggiornare({ aggiornato: '2026-12-21T11:00:00Z', ricorrenze: [] }, ora), false);
  assert.equal(serveAggiornare({ aggiornato: '2026-12-21T11:00:00Z' }, ora), true, 'file senza ricorrenze: una volta sola');
  assert.equal(serveAggiornare({ aggiornato: '2026-12-21T09:00:00Z', ricorrenze: [] }, ora), true);
});

test('tiene gli annunci già salvati ancora validi e non insiste se la pagina 2 ripete la 1', async () => {
  const chiamate = [];
  const fetchFn = async (url) => {
    chiamate.push(url);
    const corpo = url.endsWith('robots.txt') ? '' : url.includes('necrologi/page/') || url.endsWith('/necrologi/') ? elenco : dettaglio;
    return { ok: true, status: 200, text: async () => corpo };
  };
  const salvato = { id: 'gia-salvato', nome: 'Già Salvato', eta: 80, decesso: { data: '2026-12-10', luogo: 'Aprilia' }, link: 'https://www.aprilianews.it/servizi/necrologi/gia-salvato/', funerale: null };
  const r = await costruisciNecrologi({ oggi: '2026-12-21', attuale: { annunci: [salvato] }, fetchFn, attesa: 0 });
  assert.deepEqual(r.annunci.map((a) => a.id), ['mario-rossi-prova', 'gia-salvato', 'anna-bianchi-prova']);
  assert.equal(chiamate.filter((u) => u.includes('/page/')).length, 1, 'una sola pagina 2, poi si ferma');
});

test('legge ottavari, mensili e annuali dalla sezione Ricorrenze', () => {
  const r = leggiRicorrenze(elenco);
  assert.deepEqual(r.map((x) => [x.tipo, x.nome, x.id]), [['ottavario', 'Otta Prova', 'otta-prova'], ['mensile', 'Mensi Prova (Detto)', 'mensi-prova'], ['mensile', 'Mensa Finta', 'mensa-finta'], ['annuale', 'Anni Prova', 'anni-prova']]);
  assert.equal(r[0].link, 'https://www.aprilianews.it/servizi/necrologi/otta-prova/');
});

test('senza sezione Ricorrenze o con titolo sconosciuto: nessuna ricorrenza', () => {
  assert.deepEqual(leggiRicorrenze('<html>boh</html>'), []);
  assert.deepEqual(leggiRicorrenze(elenco.replace(/Ottavari:|Mensili:|Annuali:/g, 'Altro:').replace(/RICORRENZE (OTTAVARI|MENSILI)/g, 'RICORRENZE X')), []);
});
