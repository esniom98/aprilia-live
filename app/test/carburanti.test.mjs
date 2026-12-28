import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carburantiValidi, carburantiRecenti, classifica, piuVicini, fascia, risparmio, linkPortami, CENTRO } from '../js/carburanti.js';

const p = (prezzo, data = '2026-12-26') => ({ prezzo, self: true, data });
const d = { estrazione: '2026-12-27', distributori: [
  { id: '1', nome: 'B', indirizzo: 'x', lat: 41.6, lon: 12.65, prezzi: { benzina: p(1.85) } },
  { id: '2', nome: 'A', indirizzo: 'y', lat: 41.5, lon: 12.6, prezzi: { benzina: p(1.8), gpl: p(0.8) } },
  { id: '3', nome: 'C', indirizzo: 'z', nascosto: true, prezzi: { benzina: p(1.5) } },
  { id: '4', nome: 'D', indirizzo: 'w', prezzi: { benzina: p(1.9) } }] };

test('classifica dal più economico, senza i nascosti; i più vicini solo con la posizione', () => {
  assert.deepEqual(classifica(d, 'benzina').map((x) => x.id), ['2', '1', '4']);
  assert.deepEqual(classifica(d, 'gpl').map((x) => x.id), ['2']);
  assert.deepEqual(piuVicini(classifica(d, 'benzina', CENTRO)).map((x) => x.id), ['1', '2']);
});

test('fasce e risparmio', () => {
  const e = classifica(d, 'benzina');
  assert.deepEqual(e.map((x) => fascia(x.prezzo, e)), ['basso', 'medio', 'alto']);
  assert.equal(risparmio(1.8, e, 'benzina'), 5);
  assert.equal(risparmio(1.8, e, 'metano'), 0);
});

test('prezzi vecchi non si mostrano; il file pubblicato è valido', () => {
  assert.equal(carburantiRecenti(d, '2026-12-30'), true);
  assert.equal(carburantiRecenti(d, '2026-12-31'), false);
  assert.ok(carburantiValidi(JSON.parse(readFileSync(new URL('../../dati/carburanti.json', import.meta.url), 'utf8'))));
});

test('Portami lì: con le coordinate va al punto, senza cerca l\'indirizzo', () => {
  assert.match(linkPortami(d.distributori[0]), /destination=41\.6,12\.65$/);
  assert.match(linkPortami(d.distributori[3]), /query=D%20w/);
});
