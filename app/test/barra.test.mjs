import test from 'node:test';
import assert from 'node:assert/strict';
import { scelteValide, alternaScelta, sezioneDiVista, tastiBarra, BARRA_PREDEFINITA } from '../js/barra.js';

test('scelteValide: toglie sconosciute e doppioni, al massimo tre, altrimenti quelle di base', () => {
  assert.deepEqual(scelteValide(undefined), BARRA_PREDEFINITA);
  assert.deepEqual(scelteValide(['xx']), BARRA_PREDEFINITA);
  assert.deepEqual(scelteValide(['meteo', 'meteo', 'farmacie', 'numeri', 'rifiuti']), ['meteo', 'farmacie', 'numeri']);
});
test('alternaScelta: aggiunge, toglie, con tre già scelte esce la più vecchia, ne resta sempre una', () => {
  assert.deepEqual(alternaScelta(['notizie', 'meteo', 'rifiuti'], 'farmacie'), ['meteo', 'rifiuti', 'farmacie']);
  assert.deepEqual(alternaScelta(['notizie', 'meteo'], 'rifiuti'), ['notizie', 'meteo', 'rifiuti']);
  assert.deepEqual(alternaScelta(['notizie', 'meteo', 'rifiuti'], 'meteo'), ['notizie', 'rifiuti']);
  assert.deepEqual(alternaScelta(['meteo'], 'meteo'), ['meteo']);
  assert.deepEqual(alternaScelta(['meteo'], 'inventata'), ['meteo']);
});
test('sezioneDiVista: home = Notizie, oggi = Meteo', () => {
  assert.equal(sezioneDiVista('home'), 'notizie');
  assert.equal(sezioneDiVista('oggi'), 'meteo');
  assert.equal(sezioneDiVista('menu'), null);
  assert.equal(sezioneDiVista('cerca'), null);
});
const acceso = (t) => t.filter((x) => x.acceso).map((x) => x.id);
test('tastiBarra: uguale ovunque, Home · tre sezioni · Sezioni', () => {
  for (const v of ['menu', 'home', 'farmacie', 'rifiuti', 'oggi', 'numeri', 'cerca']) assert.deepEqual(tastiBarra(v, undefined).map((x) => x.nome), ['Home', 'Notizie', 'Farmacie', 'Rifiuti', 'Sezioni'], v);
});
test('tastiBarra: si accende la sezione in cui si è, altrimenti Sezioni', () => {
  assert.deepEqual(acceso(tastiBarra('menu', undefined)), ['menu']);
  assert.deepEqual(acceso(tastiBarra('home', undefined)), ['notizie']);
  assert.deepEqual(acceso(tastiBarra('farmacie', undefined)), ['farmacie']);
  assert.deepEqual(acceso(tastiBarra('oggi', undefined)), ['altro']);
  assert.deepEqual(acceso(tastiBarra('oggi', ['meteo'])), ['meteo']);
  for (const v of ['cerca', 'salvate', 'impostazioni']) assert.deepEqual(acceso(tastiBarra(v, undefined)), ['altro']);
  assert.deepEqual(acceso(tastiBarra('farmacie', undefined, true)), ['altro']);
});
