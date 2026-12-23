import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { elezioniValide, elezioniVisibili, candidatiInOrdine, iniziali, frasiCard, notizieElezioni } from '../js/elezioni.js';

const dati = JSON.parse(await readFile(new URL('../../dati/elezioni.json', import.meta.url), 'utf8'));
const n = { notizie: [
  { titolo: 'Sondaggio tra i candidati', link: 'https://a', candidati: ['zingaretti'] },
  { titolo: 'Le elezioni slittano', link: 'https://b', candidati: [] }
] };

test('il file vero è valido e ogni proposta ha frase, fonte e link', () => {
  assert.equal(elezioniValide(dati), true);
  assert.equal(elezioniVisibili({ ...dati, attiva: true }), true); // nel file vero la sezione può essere spenta
  for (const c of dati.candidati) {
    assert.ok(c.fonte?.link.startsWith('https://'));
    for (const p of c.proposte) { assert.ok(p.frase && p.fonte && p.tema); assert.ok(p.link.startsWith('https://')); }
  }
});
test('la sezione sparisce se spenta, senza candidati o con dati sbagliati', () => {
  assert.equal(elezioniVisibili({ ...dati, attiva: false }), false);
  assert.equal(elezioniVisibili({ ...dati, candidati: [] }), false);
  assert.equal(elezioniVisibili(null), false);
});
test('ordine per cognome, iniziali, frasi della card', () => {
  const d = { candidati: [{ nome: 'Zeno Verdi', cognome: 'Verdi' }, { nome: 'Ada Bianchi', cognome: 'Bianchi' }] };
  assert.deepEqual(candidatiInOrdine(d).map((c) => c.cognome), ['Bianchi', 'Verdi']);
  assert.equal(iniziali('Davide Zingaretti'), 'DZ');
  assert.deepEqual(frasiCard(d), ['2 candidati sindaco', 'Candidati e proposte', 'Data da fissare']);
  assert.equal(frasiCard({ candidati: [{}], dataVoto: '2027-05-23' })[2], 'Si vota il 23 maggio');
});
test('notizie di un candidato; niente sondaggi nei 15 giorni prima del voto', () => {
  assert.equal(notizieElezioni(n, dati).length, 2);
  assert.equal(notizieElezioni(n, dati, 'zingaretti').length, 1);
  const d = { dataVoto: '2027-05-23' };
  assert.equal(notizieElezioni(n, d, null, Date.parse('2027-05-01')).length, 2);
  assert.equal(notizieElezioni(n, d, null, Date.parse('2027-05-10')).length, 1);
});
