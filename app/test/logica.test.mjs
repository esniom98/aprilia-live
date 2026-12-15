import test from 'node:test';
import assert from 'node:assert/strict';
import { urlSicuro, fotoDaProvare, tempoFa, scegliStorie, ordineSchede, confrontaVersioni, serveAggiornamento } from '../js/logica.js';

const storie = [
  { id: '1', titolo: 'Incidente sulla Pontina', sottotitolo: 'Un ferito', categoria: 'cronaca', localita: 'aprilia' },
  { id: '2', titolo: 'Blitz a Roma', sottotitolo: '', categoria: 'cronaca', localita: 'altro' },
  { id: '3', titolo: 'Sagra della salsiccia', sottotitolo: 'Weekend di festa', categoria: 'eventi', localita: 'non-indicata' }
];

test('solo indirizzi https', () => {
  assert.equal(urlSicuro('https://a.it/x'), 'https://a.it/x');
  assert.equal(urlSicuro('http://a.it'), null);
  assert.equal(urlSicuro('javascript:alert(1)'), null);
  assert.equal(urlSicuro('non un url'), null);
});

test('foto: prima quella della notizia, poi quelle degli altri articoli del gruppo, senza doppioni', () => {
  assert.deepEqual(fotoDaProvare({ immagine: 'https://a.it/1.jpg', altreFoto: ['https://b.it/2.jpg', 'https://a.it/1.jpg'] }), ['https://a.it/1.jpg', 'https://b.it/2.jpg']);
  assert.deepEqual(fotoDaProvare({ immagine: null }), []);
  assert.deepEqual(fotoDaProvare({ immagine: 'https://a.it/1.jpg' }), ['https://a.it/1.jpg']); // notizie.json vecchio, senza altreFoto
});

test('tempo fa in italiano', () => {
  const ora = Date.parse('2026-12-14T12:00:00Z');
  assert.equal(tempoFa('2026-12-14T11:59:40Z', ora), 'adesso');
  assert.equal(tempoFa('2026-12-14T11:48:00Z', ora), '12 min fa');
  assert.equal(tempoFa('2026-12-14T11:00:00Z', ora), '1 ora fa');
  assert.equal(tempoFa('2026-12-14T09:00:00Z', ora), '3 ore fa');
  assert.equal(tempoFa('2026-12-13T10:00:00Z', ora), 'ieri');
  assert.equal(tempoFa('2026-12-10T12:00:00Z', ora), '4 giorni fa');
});

test('scelta storie: categoria, altri comuni, ricerca senza accenti', () => {
  assert.deepEqual(scegliStorie(storie).map((s) => s.id), ['1', '3']);
  assert.deepEqual(scegliStorie(storie, { nascondiAltriComuni: false }).map((s) => s.id), ['1', '2', '3']);
  assert.deepEqual(scegliStorie(storie, { categoria: 'eventi' }).map((s) => s.id), ['3']);
  assert.deepEqual(scegliStorie(storie, { ricerca: 'weekend FESTA' }).map((s) => s.id), ['3']);
  assert.deepEqual(scegliStorie(storie, { ricerca: 'pontina ferito' }).map((s) => s.id), ['1']);
  assert.deepEqual(scegliStorie(storie, { ricerca: 'inesistente' }), []);
});

test('ordine delle schede: preferite prima, niente categorie vuote', () => {
  const cat = { ordine: ['cronaca', 'politica', 'sport', 'eventi'] };
  assert.deepEqual(ordineSchede(cat, ['eventi'], storie), ['top', 'eventi', 'cronaca']);
  assert.deepEqual(ordineSchede(cat, [], storie), ['top', 'cronaca', 'eventi']);
});

test('versioni e finestra di aggiornamento', () => {
  assert.ok(confrontaVersioni('1.2.10', '1.3.0') < 0);
  assert.ok(confrontaVersioni('1.10.0', '1.9.9') > 0);
  assert.equal(confrontaVersioni('1.0', '1.0.0'), 0);
  assert.equal(serveAggiornamento('0.1.0', { versione: '0.2.0' }), true);
  assert.equal(serveAggiornamento('0.2.0', { versione: '0.2.0' }), false);
  assert.equal(serveAggiornamento('0.3.0', { versione: '0.2.0' }), false);
  assert.equal(serveAggiornamento('0.1.0', null), false);
});

import { tiraAggiorna, oraAggiornamento, datiFermi, limitaScheda } from '../js/logica.js';

test('tirare verso il basso: resistenza, tetto e soglia', () => {
  assert.deepEqual(tiraAggiorna(0), { spostamento: 0, pronta: false, avanzamento: 0 });
  assert.equal(tiraAggiorna(-50).spostamento, 0); // verso l'alto non succede nulla
  assert.equal(tiraAggiorna(100).pronta, false); // 50 px: ancora poco
  assert.equal(tiraAggiorna(130).pronta, true); // 65 px: basta
  assert.equal(tiraAggiorna(1000).spostamento, 90); // non va oltre il massimo
});

test('ora dell\'ultimo aggiornamento in ora italiana', () => {
  const adesso = Date.parse('2026-12-14T11:00:00Z'); // 12:00 a Roma
  assert.equal(oraAggiornamento('2026-12-14T10:45:00Z', adesso), '11:45');
  assert.equal(oraAggiornamento('2026-12-13T22:50:00Z', adesso), 'ieri 23:50');
  assert.match(oraAggiornamento('2026-12-10T08:10:00Z', adesso), /^10 dic 09:10$/);
  assert.equal(oraAggiornamento('non una data', adesso), '');
});

import { categoriaVicina, decidiScorrimento } from '../js/logica.js';

test('categoria vicina: avanti, indietro, ai bordi resta ferma', () => {
  const o = ['top', 'cronaca', 'sport'];
  assert.equal(categoriaVicina(o, 'top', 1), 'cronaca');
  assert.equal(categoriaVicina(o, 'sport', -1), 'cronaca');
  assert.equal(categoriaVicina(o, 'top', -1), 'top');
  assert.equal(categoriaVicina(o, 'sport', 1), 'sport');
  assert.equal(categoriaVicina(o, 'scomparsa', 1), 'top');
});

test('scorrimento laterale: si cambia con un terzo di schermo o con un colpo veloce', () => {
  const larghezza = 390;
  assert.equal(decidiScorrimento({ dx: -140, velocita: 0, larghezza }), 1); // oltre un terzo, dito a sinistra: successiva
  assert.equal(decidiScorrimento({ dx: 140, velocita: 0, larghezza }), -1); // dito a destra: precedente
  assert.equal(decidiScorrimento({ dx: -80, velocita: -0.1, larghezza }), 0); // corto e lento: torna al suo posto
  assert.equal(decidiScorrimento({ dx: -80, velocita: -0.6, larghezza }), 1); // corto ma veloce: cambia
  assert.equal(decidiScorrimento({ dx: -80, velocita: 0.6, larghezza }), 0); // il dito è tornato indietro: resta
  assert.equal(decidiScorrimento({ dx: -15, velocita: -2, larghezza }), 0); // quasi fermo: è solo un tocco
});

test('datiFermi: avvisa solo se i dati hanno più di 45 minuti', () => {
  const adesso = Date.parse('2026-12-14T11:00:00Z');
  assert.equal(datiFermi('2026-12-14T10:30:00Z', adesso), false);
  assert.equal(datiFermi('2026-12-14T10:10:00Z', adesso), true);
  assert.equal(datiFermi(null, adesso), false);
});

test('dati/versione.json è un JSON valido con versione e messaggio', async () => {
  const { readFileSync } = await import('node:fs');
  const v = JSON.parse(readFileSync(new URL('../../dati/versione.json', import.meta.url), 'utf8'));
  assert.match(v.versione, /^\d+\.\d+\.\d+$/);
  assert.ok(v.messaggio);
});

test('limitaScheda: Top = 10 più importanti (ordine punteggio), altre schede = 20 più recenti', () => {
  const storie = Array.from({ length: 30 }, (_, i) => ({ id: i, data: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString() }));
  const top = limitaScheda(storie, 'top', { top: 10, altre: 20 });
  assert.deepEqual(top.map((s) => s.id), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const cron = limitaScheda(storie, 'cronaca', { top: 10, altre: 20 });
  assert.equal(cron.length, 20);
  assert.equal(cron[0].id, 29); // la più recente per prima
  assert.equal(limitaScheda(storie, 'top').length, 10); // senza configurazione valgono 10 e 20
  assert.equal(limitaScheda(storie, 'sport').length, 20);
});

import { datiPiuVecchi } from '../js/logica.js';

test('datiPiuVecchi: la copia di riserva vecchia non sostituisce le notizie più nuove', () => {
  const nuove = { aggiornato: '2026-12-15T06:32:25Z' };
  const riserva = { aggiornato: '2026-12-14T18:26:00Z' };
  assert.equal(datiPiuVecchi(nuove, riserva), true); // si tengono quelle delle 07:32
  assert.equal(datiPiuVecchi(riserva, nuove), false); // arrivano dati più nuovi: si usano
  assert.equal(datiPiuVecchi(nuove, { ...nuove }), false); // stesso giro: va bene
  assert.equal(datiPiuVecchi({ aggiornato: null }, riserva), false); // primo avvio, niente in memoria
  assert.equal(datiPiuVecchi(null, riserva), false);
});
