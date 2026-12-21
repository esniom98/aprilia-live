import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leggiElenco, leggiEsequie, recenti, costruisciNecrologi, serveAggiornare } from '../src/necrologi.mjs';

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
  assert.equal(serveAggiornare({ aggiornato: '2026-12-21T11:00:00Z'}, ora), false);
  assert.equal(serveAggiornare({ aggiornato: '2026-12-21T09:00:00Z'}, ora), true);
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

const archivio = readFileSync(new URL('./fixture/necrologi-archivio.html', import.meta.url), 'utf8');
const completo = readFileSync(new URL('./fixture/necrologi-dettaglio-completo.html', import.meta.url), 'utf8');

test('legge nomi e link dall\'archivio e i dati dalla pagina di un annuncio', async () => {
  const { leggiArchivio, leggiDettaglio } = await import('../src/necrologi.mjs');
  assert.deepEqual(leggiArchivio(archivio).map((v) => v.id), ['luigi-nuovo-prova', 'antico-prova']);
  const a = leggiDettaglio(completo, { id: 'luigi-nuovo-prova', link: 'https://www.aprilianews.it/servizi/necrologi/luigi-nuovo-prova/' });
  assert.deepEqual([a.nome, a.eta, a.decesso, a.funerale], ['Luigi Nuovo (Prova)', 77, { data: '2026-12-12', luogo: 'Aprilia (LT)' }, null]);
  assert.equal(leggiDettaglio('<html>boh</html>', { id: 'x', link: 'y' }), null);
});

test('archivio: aggiunge gli annunci recenti, ricorda i vecchi come scartati, limita le richieste', async () => {
  const chiamate = [];
  const vecchio = completo.replace('Luigi Nuovo (Prova)', 'Antico Prova').replace('12/12/2026', '01/03/2025');
  const fetchFn = async (url) => {
    chiamate.push(url);
    const corpo = url.endsWith('robots.txt') ? '' : url.endsWith('necrologi-archivio/') ? archivio : url.includes('archivio/page/') ? '<html></html>'
      : url.endsWith('/luigi-nuovo-prova/') ? completo : url.endsWith('/antico-prova/') ? vecchio : url.includes('/page/') ? elenco : url.endsWith('/necrologi/') ? elenco : dettaglio;
    return { ok: true, status: 200, text: async () => corpo };
  };
  const r = await costruisciNecrologi({ oggi: '2026-12-21', fetchFn, attesa: 0 });
  assert.ok(r.annunci.some((a) => a.id === 'luigi-nuovo-prova' && a.eta === 77));
  assert.deepEqual(r.scartati, ['antico-prova']);
  const prima = chiamate.length;
  chiamate.length = 0;
  await costruisciNecrologi({ oggi: '2026-12-21', fetchFn, attesa: 0, attuale: r });
  assert.ok(!chiamate.some((u) => u.includes('antico-prova') || u.includes('luigi-nuovo-prova')), 'già letti o scartati: non si rileggono');
  assert.ok(prima > 0);
  const molti = await costruisciNecrologi({ oggi: '2026-12-21', fetchFn, attesa: 0, maxNuovi: 0 });
  assert.ok(!molti.annunci.some((a) => a.id === 'luigi-nuovo-prova'), 'con maxNuovi 0 non legge nuove pagine');
});
