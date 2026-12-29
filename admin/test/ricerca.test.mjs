// La ricerca nel menù del pannello.
import test from 'node:test';
import assert from 'node:assert/strict';
import { prepara } from '../prepara.mjs';

test('trova pagine, fonti e notizie, senza badare agli accenti', async () => {
  const cartella = await prepara();
  const { trova } = await import(`${cartella}/js/ricerca.js`);
  const notizia = (id, titolo, nascondi = false) => ({ id, titolo, fonte: 'X', scelta: { nascondi } });
  const ctx = { dati: { siti: [{ nome: 'Studio 93' }, { nome: 'Google', tipo: 'googlenews' }] }, notizie: [notizia('a', 'Il sindaco è in città'), notizia('b', 'Città in festa', true)] };
  const pagine = { sicurezza: ['Sicurezza', 'scudo'], altro: ['Altro', 'altro'] };
  assert.deepEqual(trova('citta', ctx, pagine).map((r) => [r.notizia, r.dove]), [['a', '#notizie/tutte'], ['b', '#notizie/nascoste']]);
  assert.deepEqual(trova('password', ctx, pagine).map((r) => r.dove), ['#sicurezza']);
  assert.deepEqual([trova('studio', ctx, pagine)[0].titolo, trova('google', ctx, pagine).length, trova('  ', ctx, pagine).length], ['Studio 93', 0, 0]);
});
