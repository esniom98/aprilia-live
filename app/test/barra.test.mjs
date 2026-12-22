import test from 'node:test';
import assert from 'node:assert/strict';
import { scelteValide, alternaScelta, sezioneDiVista, tastiBarra, STRUMENTI, BARRA_PREDEFINITA } from '../js/barra.js';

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
test('tastiBarra nel menù: Home · tre sezioni · Altro, Home accesa', () => {
  const m = tastiBarra('menu', undefined);
  assert.deepEqual(m.map((x) => x.nome), ['Home', 'Notizie', 'Meteo', 'Rifiuti', 'Altro']);
  assert.deepEqual(acceso(m), ['menu']);
});
test('tastiBarra: Cerca, Salvate e Impostazioni accendono Altro; foglio aperto accende solo Altro', () => {
  for (const v of ['cerca', 'salvate', 'impostazioni']) assert.deepEqual(acceso(tastiBarra(v, undefined)), ['altro']);
  assert.deepEqual(acceso(tastiBarra('menu', undefined, true)), ['altro']);
});
test('tastiBarra in una scheda: Home · 3 strumenti · Sezioni, uno solo acceso', () => {
  for (const v of Object.keys(STRUMENTI)) {
    const t = tastiBarra(v, undefined);
    assert.equal(t.length, 5, v);
    assert.equal(t[0].nome, 'Home');
    assert.equal(t[4].nome, 'Sezioni');
    assert.equal(acceso(t).length, 1, v);
  }
  assert.deepEqual(tastiBarra('farmacie', undefined).map((x) => x.nome), ['Home', 'Di turno', 'Aperte ora', 'Vicino a me', 'Sezioni']);
  assert.deepEqual(acceso(tastiBarra('farmacie', undefined)), ['turno']); // il primo è acceso all'inizio
  assert.deepEqual(acceso(tastiBarra('farmacie', undefined, false, { strumento: 'aperte' })), ['aperte']);
  assert.deepEqual(acceso(tastiBarra('farmacie', undefined, false, { strumento: 'inventato' })), ['turno']);
  assert.deepEqual(acceso(tastiBarra('farmacie', undefined, true)), ['altro']);
});
test('tastiBarra: Notizie segue la categoria, Necrologi segue la parte della pagina', () => {
  assert.deepEqual(acceso(tastiBarra('home', undefined, false, { categoriaTop: true })), ['top']);
  assert.deepEqual(acceso(tastiBarra('home', undefined, false, { categoriaTop: false })), ['categorie']);
  assert.deepEqual(acceso(tastiBarra('home', undefined, false, { strumento: 'cerca', categoriaTop: true })), ['cerca']);
  assert.deepEqual(acceso(tastiBarra('necrologi', undefined, false, { necVista: 'funerali' })), ['funerali']);
  assert.deepEqual(acceso(tastiBarra('necrologi', undefined, false, {})), ['scomparsi']);
  assert.deepEqual(acceso(tastiBarra('necrologi', undefined, false, { necVista: 'funerali', necCercaAperta: true })), ['cerca']);
});
test('tastiBarra nei Bus: Dove vai · Linee · Fermata, acceso secondo la parte della pagina', () => {
  assert.deepEqual(tastiBarra('bus', undefined).map((x) => x.nome), ['Home', 'Dove vai', 'Linee', 'Fermata', 'Sezioni']);
  assert.deepEqual(acceso(tastiBarra('bus', undefined, false, {})), ['dove']);
  assert.deepEqual(acceso(tastiBarra('bus', undefined, false, { busStrumento: 'linee' })), ['linee']);
  assert.deepEqual(acceso(tastiBarra('bus', undefined, false, { busStrumento: 'fermata' })), ['fermata']);
  assert.equal(sezioneDiVista('bus'), 'bus');
});
