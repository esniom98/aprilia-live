import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { apriArchivio } from '../cloudflare.mjs';
import { salva, riprendi, daTenere } from '../copia.mjs';
import { controlla } from '../conteggi.mjs';
import { aggiorna, chiaveGithub, tokenCloudflare, dominio, daAvvisare } from '../scadenze.mjs';

const GIORNO = 864e5, ADESSO = Date.parse('2026-12-25T03:23:00Z');
/** Cloudflare finto: un conto con i suoi archivi veri (in memoria). */
function cloudflare() {
  const archivi = new Map();
  const bene = (result) => Response.json({ success: true, result });
  return { archivi, async fetchFn(url, { body } = {}) {
    const u = new URL(url), corpo = body && JSON.parse(body), id = u.pathname.match(/database\/([^/]+)\/query/)?.[1];
    if (id) return bene([{ results: archivi.get(id).prepare(corpo.sql).all(...corpo.params) }]);
    if (corpo) { archivi.set(corpo.name, new DatabaseSync(':memory:')); return bene({ name: corpo.name, uuid: corpo.name }); }
    return bene([...archivi.keys()].map((n) => ({ name: n, uuid: n })));
  } };
}
const apri = (c, crea = true) => apriArchivio('prova', { token: 't', conto: 'c', fetchFn: c.fetchFn, crea });

test('la copia salvata si riprende identica, anche se è più grande di un pezzo', async () => {
  const c = cloudflare(), chiedi = await apri(c), dati = randomBytes(1_500_000);
  const { pezzi } = await salva(chiedi, dati, 'p', ADESSO);
  assert.equal(pezzi, 3);
  assert.deepEqual(await riprendi(await apri(c, false), ADESSO), dati);
});
test('una copia rovinata si riconosce, e non toglie quelle buone', async () => {
  const chiedi = await apri(cloudflare());
  await salva(chiedi, Buffer.from('prima'), 'p', ADESSO - GIORNO);
  const storto = (sql, v) => chiedi(sql, sql.startsWith('INSERT INTO pezzi') ? [v[0], v[1], 'AAAA'] : v);
  await assert.rejects(salva(storto, Buffer.from('seconda'), 'p', ADESSO), /rovinata/);
  assert.deepEqual((await chiedi('SELECT id FROM copie')).map((r) => r.id), [ADESSO - GIORNO]);
});
test('dopo un anno restano le copie recenti e poche vecchie, senza toccare gli altri progetti', async () => {
  const chiedi = await apri(cloudflare());
  await salva(chiedi, Buffer.from('altro'), 'altro', ADESSO - 400 * GIORNO);
  for (let g = 365; g >= 0; g--) await salva(chiedi, Buffer.from(`giorno ${g}`), 'p', ADESSO - g * GIORNO);
  const ids = (await chiedi('SELECT id FROM copie WHERE progetto = ? ORDER BY id DESC', ['p'])).map((r) => r.id);
  assert.ok(ids.length >= 12 && ids.length <= 17, String(ids.length));
  for (let g = 0; g < 7; g++) assert.ok(ids.includes(ADESSO - g * GIORNO));
  assert.ok(ids.at(-1) < ADESSO - 120 * GIORNO);
  assert.equal((await riprendi(chiedi, ADESSO - 400 * GIORNO)).toString(), 'altro');
  assert.equal((await chiedi('SELECT COUNT(DISTINCT copia) AS n FROM pezzi'))[0].n, ids.length + 1);
});
test('se lo spazio stringe si tengono le più recenti, mai meno di tre', () => {
  const copie = Array.from({ length: 10 }, (_, g) => ({ id: ADESSO - g * GIORNO, byte: 75 }));
  assert.equal(daTenere(copie, ADESSO, 500).length, 5);
  assert.deepEqual(daTenere(copie, ADESSO, 10), copie.slice(0, 3).map((c) => c.id));
});

const github = (status, headers) => async () => new Response('{}', { status, headers });
test('chiave GitHub: data, senza scadenza, scaduta, guasto', async () => {
  assert.deepEqual(await chiaveGithub('k', 'a/b', github(200, { 'github-authentication-token-expiration': '2027-12-25 09:00:00 UTC' })), { esito: 'data', data: '2027-12-25' });
  assert.deepEqual(await chiaveGithub('k', 'a/b', github(200)), { esito: 'mai' });
  assert.deepEqual(await chiaveGithub('k', 'a/b', github(401)), { esito: 'rifiutata' });
  await assert.rejects(chiaveGithub('k', 'a/b', github(500)));
});
test('token Cloudflare: della persona o del conto', async () => {
  const risponde = (buono) => async (url) => (url.includes(buono) ? Response.json({ success: true, result: { status: 'active', expires_on: '2027-06-01T00:00:00Z' } }) : Response.json({ success: false, errors: [{ message: 'Invalid API Token' }] }, { status: 401 }));
  for (const dove of ['/user/', '/accounts/c/']) assert.deepEqual(await tokenCloudflare({ token: 't', conto: 'c' }, risponde(dove)), { esito: 'data', data: '2027-06-01' });
  await assert.rejects(tokenCloudflare({ token: 't', conto: 'c' }, risponde('niente')), /Invalid/);
});
test('dominio: la data del registro .it', async () => {
  assert.deepEqual(await dominio('x.it', async () => 'Domain:             x.it\nStatus:             ok\nCreated:            2026-12-24 10:00:00\nExpire Date:        2027-12-24\n'), { esito: 'data', data: '2027-12-24' });
  await assert.rejects(dominio('x.it', async () => 'Status: AVAILABLE'));
});
test('se una lettura fallisce resta la data di prima, e si avvisa solo nei giorni giusti', async () => {
  const chiedi = await apri(cloudflare()), data = (d) => async () => ({ esito: 'data', data: d });
  await aggiorna(chiedi, [['github', data('2027-12-25')]], ADESSO);
  const esiti = await aggiorna(chiedi, [['github', async () => { throw new Error('guasto'); }], ['dominio', data('2027-01-24')], ['cloudflare', data('2027-01-23')], ['copia', data('2026-12-25')]], ADESSO);
  assert.equal((await chiedi('SELECT data FROM sicurezza WHERE cosa = ?', ['github']))[0].data, '2027-12-25');
  assert.deepEqual(daAvvisare(esiti, ADESSO).map((e) => e.cosa), ['dominio']);
});

test('statistiche: si controlla il programma e si leggono i totali, senza scrivere niente', async () => {
  const db = new DatabaseSync(':memory:'); db.exec((await import('node:fs')).readFileSync(new URL('../../admin/server/conteggi.sql', import.meta.url), 'utf8'));
  const chiedi = async (sql, valori = []) => { assert.match(sql, /^SELECT/); return db.prepare(sql).all(...valori); }, va = (stato) => async () => new Response(null, { status: stato });
  assert.match(await controlla(chiedi, ADESSO, va(500)), /500/);
  assert.match(await controlla(chiedi, ADESSO, async () => { throw new Error('rete'); }), /irraggiungibile/);
  assert.equal(await controlla(chiedi, ADESSO, va(204)), null, 'non si è ancora cominciato');
  db.exec("INSERT INTO totali VALUES ('2026-12-24', 'dispositivi', 'apk', 'app', 20), ('2026-12-24', 'scheda', 'menu', 'app', 5)");
  assert.match(await controlla(chiedi, ADESSO, va(204)), /segnali/);
  db.exec(`INSERT INTO adesso VALUES (${Math.floor(ADESSO / 60e3) - 300}, 'apk', 1)`);
  assert.match(await controlla(chiedi, ADESSO, va(204)), /nessun articolo/);
  db.exec("INSERT INTO totali VALUES ('2026-12-24', 'articolo', 'aaaaaaaaaaaa', 'app', 1)");
  assert.equal(await controlla(chiedi, ADESSO, va(204)), null);
});
