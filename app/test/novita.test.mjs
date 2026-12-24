// Novità delle versioni: finestra di aggiornamento e storia nelle Impostazioni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { vociNovita, dataVersione } from '../js/novita.js';
import { VERSIONE_APP, FILE_APP } from '../js/config.js';

const leggi = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');

test('le voci scritte male si saltano e non se ne mostrano più di cinque', () => {
  const buona = { tipo: 'novita', titolo: 'Bus' };
  assert.deepEqual(vociNovita([null, { tipo: 'altro', titolo: 'x' }, { tipo: 'novita', titolo: ' ' }, { tipo: 'constructor', titolo: 'x' }, buona]), [buona]);
  assert.equal(vociNovita(Array(8).fill(buona)).length, 5);
  assert.deepEqual(vociNovita(undefined), []);
});

test('la data si legge in italiano, se è scritta bene', () => {
  assert.equal(dataVersione('2026-12-04'), '4 dicembre');
  assert.equal(dataVersione('2026-13-04'), '');
  assert.equal(dataVersione(undefined), '');
});

test('novita.json: la versione in uso è la prima e tutte le voci sono scritte bene', () => {
  const { versioni } = JSON.parse(leggi('dati/novita.json'));
  assert.equal(versioni[0].versione, VERSIONE_APP);
  for (const v of versioni) {
    assert.ok(dataVersione(v.data), v.versione);
    assert.equal(vociNovita(v.voci).length, v.voci.length, v.versione);
  }
});

test('il numero di versione è lo stesso dappertutto', () => {
  assert.equal(JSON.parse(leggi('app/package.json')).version, VERSIONE_APP);
  assert.ok(leggi('app/sw.js').includes(`'aprilia-live-${VERSIONE_APP}'`));
});

test('tutti i file dell\'app sono negli elenchi per l\'aggiornamento e per l\'uso senza rete', () => {
  const sw = leggi('app/sw.js');
  for (const cartella of ['js', 'css']) {
    for (const f of readdirSync(new URL(`../${cartella}/`, import.meta.url))) {
      assert.ok(FILE_APP.includes(`${cartella}/${f}`), `config.js: manca ${f}`);
      assert.ok(sw.includes(`'${cartella}/${f}'`), `sw.js: manca ${f}`);
    }
  }
});
