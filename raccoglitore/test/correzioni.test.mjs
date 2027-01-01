// Le scelte del pannello sui gruppi: separare, unire, nascondere una storia intera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gruppiCorretti, costruisciStorie, trovaUltimaOra } from '../src/classifica.mjs';
import { coppieDaUnire } from '../src/raggruppa.mjs';
import { readFileSync } from 'node:fs';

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
test('unitaA: più unioni sulla stessa notizia, e un articolo separato si può unire ad altro', () => {
  assert.deepEqual(con({ f: { unitaA: ['a', 'd'] } }), ['deabcf']);
  assert.deepEqual(con({ b: { separata: true, unitaA: 'f' } }), ['ac', 'de', 'fb']);
});

const RANKING = JSON.parse(readFileSync(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8')), ADESSO = Date.parse('2027-01-01T12:00:00Z');
const art = (id, titolo, sottotitolo, ore, altro) => ({ id, titolo, sottotitolo, link: `https://${id}.it`, fonte: id, fonteId: id, categoria: 'cronaca', immagine: 'https://x.it/f.jpg', data: new Date(ADESSO - ore * 36e5).toISOString(), ...altro });
const PONTINA = [
  art('uno', "L'anno inizia con un incidente sulla Pontina: chiuso un tratto di strada verso Latina", "Il sinistro si è verificato questa mattina, 1° gennaio, all'altezza dell'uscita di via Apriliana. La strada riaperta dopo i rilievi", 3, { categoria: 'annunci' }),
  art('due', 'Incidente sulla Pontina, deviazione su via Apriliana', "Strada chiusa al km 40+000 altezza all'altezza di via Apriliana, direzione Latina. Uscita obbligatoria su Via Apriliana", 2, { categoria: 'viabilita' }),
  art('tre', 'Meteo Aprilia, 31 dicembre 2026: nubi e piogge leggere', 'Il tempo ad Aprilia', 5), art('quattro', 'Meteo Aprilia, 1 gennaio 2027: nubi e piogge leggere', 'Il tempo ad Aprilia', 4)
];
const storie = (notizie = {}) => costruisciStorie(PONTINA, { notizie }, RANKING, ADESSO);
test('coppieDaUnire: propone i fatti simili rimasti divisi, non il meteo di due giorni', () => {
  assert.deepEqual(coppieDaUnire(storie(), PONTINA, RANKING).map(([a, b]) => [a, b]), [['due', 'uno']]);
  assert.deepEqual(coppieDaUnire(storie({ uno: { unitaA: 'due' } }), PONTINA, RANKING), []);
});
test('principale: il titolo scelto a mano resta, anche con due articoli della stessa testata', () => {
  const capo = (notizie) => storie(notizie).find((s) => s.altreFonti.length);
  assert.equal(capo({ uno: { unitaA: 'due' } }).id, 'uno');
  assert.equal(capo({ uno: { unitaA: 'due' }, due: { principale: true } }).id, 'due');
});
test('ultim\'ora a mano: davanti alle altre finché non scade', () => {
  const ultima = (scade) => trovaUltimaOra(storie(), { ultimora: { manuale: { titolo: 'Scelta', link: 'https://uno.it', scade } } }, RANKING, ADESSO);
  const messa = ultima('2027-01-01T15:00:00Z');
  assert.deepEqual([messa.titolo, messa.motivo, messa.elenco[0].categoria, messa.elenco.filter((x) => x.link === 'https://uno.it').length], ['Scelta', 'admin', 'annunci', 1]);
  assert.ok(messa.elenco.length > 1);
  assert.equal(ultima('2027-01-01T11:00:00Z').motivo, 'recente');
});
test('nascondiStoria: sparisce con tutte le fonti, anche se è stata unita', () => {
  assert.deepEqual(con({ b: { nascondiStoria: true } }), ['de', 'f']);
  assert.deepEqual(con({ d: { nascondiStoria: true }, f: { unitaA: 'e' } }), ['abc']);
});
