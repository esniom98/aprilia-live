// Prove del raggruppamento sul BANCO DI PROVA: 432 articoli veri dal 10 al 22/12/2026 con la storia giusta decisa a mano
// (fixture/raggruppa-banco-di-prova.json). Misura gli errori nelle due direzioni: fatti diversi uniti e stesso fatto spezzato.
// Per vedere gli errori uno per uno: node strumenti/misura-raggruppamento.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { raggruppa } from '../src/raggruppa.mjs';
import { misura } from '../src/misura-raggruppamento.mjs';
import { impronteSalvate } from '../src/collegamenti.mjs';

const ranking = JSON.parse(await readFile(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8'));
const banco = JSON.parse(await readFile(new URL('./fixture/raggruppa-banco-di-prova.json', import.meta.url), 'utf8'));
const elenco = (m) => [...m.storieMiste.map((s) => `UNITI: ${s.map((f) => f.storia).join(' + ')}`), ...m.fattiSpezzati.map((f) => `SPEZZATO: ${f.storia}`)].join('\n');

test('banco di prova: nessuna storia unisce fatti diversi', () => {
  const m = misura(raggruppa(banco.articoli, ranking), banco.articoli, banco.dubbi);
  assert.equal(m.storieMiste.length, 0, elenco(m));
});

// dal 18/12 i numeri tutti diversi nei titoli bloccano le unioni per soli "titoli simili" (13 chili della Finanza e 46enne
// della Pontina): resta separato anche il pezzo statistico sull'arbitro Mariani ("18 vittorie in 28 incontri")
// con il testo letto degli articoli (come fa il raccoglitore): senza testo la moglie aggredita a Campoverde resterebbe in 3 storie
test('banco di prova: al massimo 3 fatti spezzati (narcos ai Castelli, statistiche di Mariani, "ladri nei magazzini della solidarietà")', async () => {
  const impronte = impronteSalvate(JSON.parse(await readFile(new URL('./fixture/raggruppa-banco-impronte.json', import.meta.url), 'utf8')).impronte);
  const m = misura(raggruppa(banco.articoli, ranking, { impronte }), banco.articoli, banco.dubbi);
  assert.ok(m.fattiSpezzati.length <= 3, elenco(m));
  assert.ok(m.coppieMancate <= 42, `${m.coppieMancate} coppie mancanti`);
});

test('banco di prova nel tempo: ogni 6 ore, con gli articoli usciti fino a quel momento, nessuna unione sbagliata', () => {
  // gli errori possono comparire solo in certi momenti (es. il presepe e la panchina rossa di Carroceto il 15/12 pomeriggio)
  const tempi = banco.articoli.map((a) => Date.parse(a.data));
  for (let t = Math.min(...tempi) + 6 * 3600e3; t <= Math.max(...tempi) + 6 * 3600e3; t += 6 * 3600e3) {
    const qui = banco.articoli.filter((a) => Date.parse(a.data) <= t && Date.parse(a.data) > t - 7 * 24 * 3600e3);
    const contesto = banco.articoli.filter((a) => Date.parse(a.data) <= t);
    const m = misura(raggruppa(qui, ranking, { contesto }), qui, banco.dubbi);
    assert.equal(m.storieMiste.length, 0, `${new Date(t).toISOString()}\n${elenco(m)}`);
  }
});

test('le storie non dipendono dall\'ordine in cui arrivano gli articoli', () => {
  const chiavi = (lista) => raggruppa(lista, ranking).map((g) => g.articoli.map((a) => a.id).sort().join('|')).sort();
  const dritto = chiavi(banco.articoli);
  assert.deepEqual(chiavi([...banco.articoli].reverse()), dritto);
  // mescolati in modo fisso
  const mescolati = banco.articoli.map((a, i) => [(i * 7919) % 223, a]).sort((x, y) => x[0] - y[0]).map(([, a]) => a);
  assert.deepEqual(chiavi(mescolati), dritto);
});

test('caso vero del 18/12: i 13 chili di hashish della Finanza non si uniscono alla 46enne della Pontina', () => {
  const storie = raggruppa(banco.articoli, ranking);
  const di = (pezzo) => storie.findIndex((s) => s.articoli.some((a) => a.titolo.includes(pezzo)));
  assert.notEqual(di('oltre 13 chili di hashish e due arresti'), di('Fermata sulla Pontina con hashish e 8mila euro'));
  assert.equal(di('Sequestro di hashish ad Aprilia: oltre 13 kg'), di('Spaccio ad Aprilia, due arresti della Finanza'));
});

test('casi veri: meteo di giorni diversi, avvisi diversi dello stesso Comune, presepe e panchina di Carroceto restano separati', () => {
  const art = (pezzo) => { const a = banco.articoli.find((x) => x.titolo.includes(pezzo)); assert.ok(a, pezzo); return a; };
  const separati = (...pezzi) => raggruppa(pezzi.map(art), ranking).length === pezzi.length;
  assert.ok(separati('Meteo Aprilia, 15 dicembre', 'Meteo Aprilia, 16 dicembre', 'Meteo Aprilia, 17 dicembre', 'Meteo Aprilia, 18 dicembre'));
  assert.ok(separati('Avviso all\'utenza del IV Settore Urbanistica', 'Avviso relativo alla attivazione del nuovo portale'));
  assert.ok(separati('Si rinnova la magia del Presepe del CdQ Carroceto', 'Violenza sulle donne, ad Aprilia una panchina rossa nel parco Carroceto'));
  assert.ok(separati('Tabellino partita Montello Calcio vs Città di Aprilia', 'Tabellino partita Campus Aprilia vs Futsal Altipiani'));
});

test('misura: conta gli errori nelle due direzioni e ignora i dubbi', () => {
  const arts = [{ id: 'a', storia: 'x' }, { id: 'b', storia: 'x' }, { id: 'c', storia: 'y' }, { id: 'd', storia: 'z' }];
  const m = misura([{ articoli: [arts[0]] }, { articoli: [arts[1], arts[2]] }, { articoli: [arts[3]] }], arts);
  assert.equal(m.coppieSbagliate, 1); // b con c
  assert.equal(m.coppieMancate, 1); // a con b
  assert.equal(m.storieMiste.length, 1);
  assert.equal(m.fattiSpezzati.length, 1);
  const conDubbio = misura([{ articoli: [arts[0], arts[1], arts[2]] }, { articoli: [arts[3]] }], arts, [['a', 'c']]);
  assert.equal(conDubbio.coppieSbagliate, 0);
  assert.equal(conDubbio.storieMiste.length, 0);
});
