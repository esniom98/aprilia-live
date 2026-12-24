// Le scelte del pannello sui gruppi: separare, unire, nascondere una storia intera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gruppiCorretti } from '../src/classifica.mjs';

const GRUPPI = [['a', 'b', 'c'], ['d', 'e'], ['f']].map((ids) => ({ articoli: ids.map((id) => ({ id })) }));
const con = (notizie) => gruppiCorretti(GRUPPI, { notizie }).map((g) => g.articoli.map((a) => a.id).join('')).sort();

test('senza scelte i gruppi restano com\'erano', () => {
  assert.deepEqual(con({}), ['abc', 'de', 'f']);
  assert.deepEqual(con({ a: { categoria: 'sport' } }), ['abc', 'de', 'f']);
  assert.equal(gruppiCorretti(GRUPPI, {}).length, 3);
});
test('separata: l\'articolo sta da solo, gli altri restano insieme', () => assert.deepEqual(con({ b: { separata: true } }), ['ac', 'b', 'de', 'f']));
test('unitaA: due storie intere diventano una', () => {
  assert.deepEqual(con({ e: { unitaA: 'a' } }), ['abcde', 'f']);
  assert.deepEqual(con({ e: { unitaA: 'a' }, f: { unitaA: 'd' } }), ['abcdef']);
  assert.deepEqual(con({ e: { unitaA: 'sparita' }, z: { unitaA: 'a' }, a: { unitaA: 'b' } }), ['abc', 'de', 'f']);
});
test('nascondiStoria: sparisce con tutte le fonti, anche se è stata unita', () => {
  assert.deepEqual(con({ b: { nascondiStoria: true } }), ['de', 'f']);
  assert.deepEqual(con({ d: { nascondiStoria: true }, f: { unitaA: 'e' } }), ['abc']);
});
