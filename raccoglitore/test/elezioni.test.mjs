import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { candidatiCitati, classifica, costruisciElezioni } from '../src/elezioni.mjs';

const dati = JSON.parse(await readFile(new URL('../../dati/elezioni.json', import.meta.url), 'utf8'));
const art = (titolo, extra = {}) => ({ titolo, link: `https://esempio.it/${encodeURIComponent(titolo)}`, fonte: 'Prova', data: '2026-12-20T10:00:00.000Z', ...extra });

test('il candidato si riconosce ad Aprilia, non negli omonimi', () => {
  assert.deepEqual(candidatiCitati(art('Aprilia, Zingaretti sulle palestre'), dati.candidati), ['zingaretti']);
  assert.deepEqual(candidatiCitati(art('Nicola Zingaretti ad Aprilia per un convegno'), dati.candidati), []);
  assert.deepEqual(candidatiCitati(art('Zingaretti al Parlamento europeo'), dati.candidati), []);
});
test('notizia sul candidato, sul voto, o niente', () => {
  assert.equal(classifica(art('Aprilia Coraggiosa chiede la definizione agevolata'), dati).nuovo, false);
  assert.equal(classifica(art('Aprilia, le elezioni comunali slittano'), dati).nuovo, false);
  assert.equal(classifica(art('Aprilia, incidente sulla Pontina'), dati), null);
  assert.equal(classifica(art('Anzio, Rossi si candida a sindaco'), dati), null);
});
test('un nome nuovo è solo una segnalazione; chi ha dato solo la disponibilità no', () => {
  assert.equal(classifica(art('Aprilia, Mario Rossi si candida a sindaco'), dati).nuovo, true);
  assert.equal(classifica(art('Aprilia, Matteo Ferrera pronto: si candida?'), dati).nuovo, false);
  const r = costruisciElezioni([art('Aprilia, Mario Rossi si candida a sindaco')], dati);
  assert.equal(r.segnalazioni.length, 1);
  assert.equal(r.notizie.length, 0);
});
test('le notizie salvate restano, lo stesso fatto si tiene una volta, il nome confermato non è più segnalato', () => {
  const a = art('Aprilia Coraggiosa chiede la definizione agevolata dei tributi');
  const b = art('Definizione agevolata dei tributi, Aprilia Coraggiosa chiede il regolamento', { fonte: 'Altra' });
  const primo = costruisciElezioni([a, b, art('Aprilia, Mario Rossi si candida a sindaco')], dati);
  assert.equal(primo.notizie.length, 1);
  const conRossi = { ...dati, candidati: [...dati.candidati, { id: 'rossi', nome: 'Mario Rossi', cerca: ['mario rossi'] }] };
  const dopo = costruisciElezioni([], conRossi, primo);
  assert.equal(dopo.segnalazioni.length, 0);
  assert.equal(dopo.notizie.length, 2);
  assert.ok(dopo.notizie.some((n) => n.candidati.includes('rossi')));
});
