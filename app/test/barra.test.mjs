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
test('tastiBarra: cinque tasti e uno solo acceso', () => {
  const m = tastiBarra('menu', undefined);
  assert.equal(m.length, 5);
  assert.deepEqual(acceso(m), ['menu']);
  assert.deepEqual(m.map((x) => x.nome), ['Home', 'Notizie', 'Meteo', 'Rifiuti', 'Altro']);
  assert.deepEqual(acceso(tastiBarra('home', undefined)), ['notizie']);
  assert.deepEqual(acceso(tastiBarra('oggi', undefined)), ['meteo']);
  assert.deepEqual(acceso(tastiBarra('rifiuti', undefined)), ['rifiuti']);
});
test('tastiBarra: una sezione fuori dalla barra mostra il suo nome nel quinto tasto', () => {
  const t = tastiBarra('farmacie', undefined);
  assert.equal(t.length, 5);
  assert.deepEqual(t[4], { id: 'farmacie', tipo: 'altro', nome: 'Farmacie', acceso: true });
  assert.deepEqual(acceso(t), ['farmacie']);
  assert.equal(tastiBarra('farmacie', ['farmacie', 'meteo']).length, 4); // con due sezioni scelte: Home, 2 sezioni, Altro
});
test('tastiBarra: Cerca, Salvate e Impostazioni accendono Altro; foglio aperto accende solo Altro', () => {
  for (const v of ['cerca', 'salvate', 'impostazioni']) assert.deepEqual(acceso(tastiBarra(v, undefined)), ['altro']);
  assert.deepEqual(acceso(tastiBarra('farmacie', undefined, true)), ['altro']);
  assert.deepEqual(acceso(tastiBarra('menu', undefined, true)), ['altro']);
});
