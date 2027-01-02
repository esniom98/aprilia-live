// Accesso, salvataggi e conteggi del pannello.
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { rispondi } from '../server/pannello.mjs';
import { ORIGINE_APP, dispositivo } from '../server/impronta.mjs';
import { chiEntra } from '../server/accesso.mjs';
import { conta } from '../server/conta.mjs';
import { leggiVoti, pulisciVotanti } from '../server/voti.mjs';
import { righeDa, somma, presenza, leggiTotali, leggiAdesso, chiudiGiornata } from '../server/totali.mjs';
import { apertura, momento, lettura } from '../../app/js/presenze.js';
import { githubFinto, databaseFinto } from './finti.mjs';
import { RACCOLTA, PAGINE, MODELLI, daCompletare } from '../pubblico/js/raccolta.js';
import { paginaNostra } from '../../app/js/indirizzi.js';
import { nomeImmagine, risposteDi, MASSIMI } from '../../app/js/messaggi.js';

const ADESSO = Date.parse('2026-12-24T15:00:00Z');
const CASA = 'https://admin.aprilialive.it';
const A = '0123456789ab', B = 'ba9876543210', C = 'cccccccccccc';
const env = { GITHUB_REPO: 'x/y', GITHUB_TOKEN: 'segreto', PAGINE: { fetch: async () => new Response('pagina') } };
const salva = async (gh, corpo, testate = {}, altro = {}) => {
  const r = await rispondi(new Request(`${CASA}/api/salva`, { method: 'POST', headers: { origin: CASA, 'content-type': 'application/json', ...testate }, body: JSON.stringify(corpo) }), env, { fetchFn: gh.fetchFn, adesso: ADESSO, entra: async () => 'x', ...altro });
  return { codice: r.status, ...(await r.json()) };
};
const vuote = () => githubFinto({ 'dati/config/correzioni.json': JSON.stringify({ _aiuto: 'a', notizie: {}, ultimora: { manuale: null } }) });

// ---------- Accesso ----------
const PASSWORD = 'una-password-lunga';
const conAccesso = (altro = {}) => ({ ...env, ADMIN_EMAIL: 'admin@esempio.it', ADMIN_PASSWORD: PASSWORD, CONTEGGI: databaseFinto(), PAGINE: { fetch: async () => new Response('<!--messaggio--><input name="codice" value="">') }, ...altro });
const prova = (e, { email = 'admin@esempio.it', password = PASSWORD, ip = '1.2.3.4', origin = CASA, adesso = ADESSO } = {}) => rispondi(new Request(`${CASA}/entra`, { method: 'POST', headers: { origin, 'cf-connecting-ip': ip, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ email, password }) }), e, { adesso });
const cookieDi = (r) => r.headers.get('set-cookie')?.split(';')[0];
const chi = (e, cookie, adesso = ADESSO) => chiEntra(new Request(CASA, { headers: cookie ? { cookie } : {} }), e, { adesso });

test('entra solo chi ha email e password giuste, e resta dentro 30 giorni', async () => {
  const e = conAccesso(), r = await prova(e, { email: ' Admin@Esempio.it ' }), c = cookieDi(r);
  assert.deepEqual([r.status, r.headers.get('location')], [303, '/']);
  assert.match(r.headers.get('set-cookie'), /^__Host-accesso=[0-9a-f]{64}; Path=\/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax$/);
  assert.equal(await chi(e, `altro=1; ${c}`), 'admin@esempio.it');
  assert.equal(await chi(e, c, ADESSO + 31 * 864e5), null, 'scaduto');
  for (const male of [null, '__Host-accesso=', `__Host-accesso=${'0'.repeat(64)}`]) assert.equal(await chi(e, male), null);
  assert.equal(await chi({ ...e, ADMIN_PASSWORD: 'un\'altra-password-lunga' }, c), null, 'password cambiata: fuori tutti');
  for (const male of [{ email: 'altro@esempio.it' }, { password: 'sbagliata' }, { password: '' }]) { const x = await prova(e, { ...male, ip: '9.9.9.9' }); assert.deepEqual([x.status, cookieDi(x)], [401, undefined]); assert.match(await x.text(), /Email o password sbagliata/); }
  assert.equal((await prova(e, { origin: 'https://altro.it' })).status, 403);
});
test('se manca un\'impostazione o la password è corta non entra nessuno', async () => {
  for (const manca of [{ ADMIN_EMAIL: '' }, { ADMIN_PASSWORD: undefined }, { ADMIN_PASSWORD: 'corta' }, { CONTEGGI: undefined }]) assert.equal((await prova(conAccesso(manca), { password: manca.ADMIN_PASSWORD ?? '' })).status, 503);
});
test('dopo cinque tentativi sbagliati ci si ferma 15 minuti, anche con la password giusta', async () => {
  const e = conAccesso();
  assert.deepEqual((await Promise.all(Array.from({ length: 8 }, () => prova(e, { password: 'no' })))).map((r) => r.status).sort(), [401, 401, 401, 401, 401, 429, 429, 429]);
  assert.equal((await prova(e)).status, 429);
  assert.equal((await prova(e, { ip: '5.6.7.8' })).status, 303, 'gli altri entrano');
  assert.equal((await prova(e, { adesso: ADESSO + 16 * 60e3 })).status, 303);
  const casa = conAccesso();
  for (let i = 0; i < 5; i++) await prova(casa, { password: 'no', ip: `2001:db8:1:2::${i + 1}` });
  assert.equal((await prova(casa, { ip: '2001:db8:1:2:aaaa::1' })).status, 429, 'stessa casa');
  assert.equal((await prova(casa, { ip: '2001:db8:1:3::1' })).status, 303);
});
test('uscire chiude l\'accesso', async () => {
  const e = conAccesso(), c = cookieDi(await prova(e)), esci = (origin) => rispondi(new Request(`${CASA}/esci`, { method: 'POST', headers: { cookie: c, origin } }), e, { adesso: ADESSO });
  assert.equal((await esci('https://altro.it')).status, 403);
  assert.ok(await chi(e, c));
  assert.match((await esci(CASA)).headers.get('set-cookie'), /Max-Age=0/);
  assert.equal(await chi(e, c), null);
});
test('password dimenticata: il link arriva solo all\'admin, vale una volta e 15 minuti', async () => {
  const posta = [], e = conAccesso({ POSTA: { send: async (m) => { posta.push(m); } } }), NUOVA = 'la mia frase nuova & lunga';
  const manda = (via, dati, { ip = '1.2.3.4', origin = CASA, adesso = ADESSO } = {}) => rispondi(new Request(CASA + via, { method: 'POST', headers: { origin, 'cf-connecting-ip': ip, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(dati) }), e, { adesso });
  const apri = (link, adesso = ADESSO) => rispondi(new Request(link), e, { adesso }), linkDi = (m) => m.text.match(/https:\S+/)[0], codiceDi = (m) => linkDi(m).split('=')[1];
  const altra = await manda('/dimenticata', { email: 'altro@esempio.it' }), mia = await manda('/dimenticata', { email: 'Admin@esempio.it' });
  assert.equal(await altra.text(), await mia.text(), 'stessa risposta');
  assert.deepEqual(posta.map((m) => m.to), ['admin@esempio.it']);
  assert.equal((await manda('/dimenticata', { email: 'admin@esempio.it' }, { origin: 'https://altro.it' })).status, 403);
  await e.CONTEGGI.prepare("INSERT INTO chiavi VALUES ('a', 'b', -7, 0, 'c', 1, 1, 'd')").bind().run();
  const vecchio = cookieDi(await prova(e)), codice = codiceDi(posta[0]);
  for (let i = 0; i < 2; i++) assert.match(await (await apri(linkDi(posta[0]))).text(), new RegExp(`value="${codice}"`), 'guardarlo non lo consuma');
  assert.equal((await apri(linkDi(posta[0]), ADESSO + 16 * 60e3)).status, 400);
  for (const male of [{ password: 'corta', ripeti: 'corta' }, { password: NUOVA, ripeti: 'diversa-ma-lunga' }, { codice: 'f'.repeat(64) }, { codice: '"><script>' }]) {
    const r = await manda('/nuova-password', { codice, password: NUOVA, ripeti: NUOVA, ...male }); assert.equal(r.status, 400); assert.doesNotMatch(await r.text(), /<script>/);
  }
  assert.equal((await manda('/nuova-password', { codice, password: NUOVA, ripeti: NUOVA }, { adesso: ADESSO + 16 * 60e3 })).status, 400);
  const due = await Promise.all([1, 2].map(() => manda('/nuova-password', { codice, password: NUOVA, ripeti: NUOVA })));
  assert.deepEqual(due.map((r) => r.status).sort(), [303, 400], 'una volta sola');
  assert.equal(await chi(e, cookieDi(due.find((r) => r.status === 303))), 'admin@esempio.it');
  assert.equal(await chi(e, vecchio), null, 'gli accessi di prima sono chiusi');
  assert.match(posta.at(-1).subject, /è cambiata/);
  assert.equal((await e.CONTEGGI.prepare('SELECT COUNT(*) AS n FROM chiavi').first()).n, 0, 'le impronte si tolgono');
  assert.equal((await prova(e, { ip: '7.7.7.7' })).status, 401, 'la password vecchia non vale più');
  assert.equal((await prova(e, { ip: '7.7.7.7', password: NUOVA })).status, 303);
  e.ADMIN_PASSWORD = 'segreto-cambiato-su-github';
  assert.equal((await prova(e, { ip: '7.7.7.8', password: NUOVA })).status, 401, 'cambiando il segreto torna a valere quello');
  assert.equal((await prova(e, { ip: '7.7.7.8', password: e.ADMIN_PASSWORD })).status, 303);
});
test('password dimenticata: poche email, e se la posta non va lo dice', async () => {
  let partite = 0; const e = conAccesso({ POSTA: { send: async () => { partite++; } } });
  const chiede = (env_, ip, adesso = ADESSO) => rispondi(new Request(`${CASA}/dimenticata`, { method: 'POST', headers: { origin: CASA, 'cf-connecting-ip': ip, 'content-type': 'application/x-www-form-urlencoded' }, body: 'email=admin@esempio.it' }), env_, { adesso });
  for (let i = 0; i < 8; i++) await chiede(e, `10.0.0.${i}`);
  assert.equal(partite, 5);
  assert.equal((await chiede(e, '10.0.0.99')).status, 429);
  assert.equal((await chiede(e, '10.0.0.99', ADESSO + 16 * 60e3)).status, 200);
  const rotta = await chiede(conAccesso({ POSTA: { send: async () => { throw new Error('no'); } } }), '1.1.1.1');
  assert.equal(rotta.status, 502); assert.match(await rotta.text(), /Non riesco a mandare/);
  assert.equal((await chiede(conAccesso(), '1.1.1.1')).status, 503);
});
// ---------- Impronta e volto ----------
const b64u = (b) => Buffer.from(b).toString('base64url');
const sha256 = async (b) => Buffer.from(await crypto.subtle.digest('SHA-256', b));
/** Un telefono finto con la sua chiave: firma come fa quello vero. */
async function telefonoFinto() {
  const coppia = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), id = crypto.getRandomValues(new Uint8Array(16));
  const cliente = (type, sfida, origin) => Buffer.from(JSON.stringify({ type, challenge: sfida, origin, crossOrigin: false }));
  const dati = async (sito, segni, conto) => { const c = Buffer.alloc(5); c[0] = segni; c.writeUInt32BE(conto, 1); return Buffer.concat([await sha256(Buffer.from(sito)), c]); };
  const der = (f) => { const n = (x) => { let i = 0; while (i < 31 && !x[i]) i++; x = x.subarray(i); if (x[0] > 127) x = Buffer.concat([Buffer.from([0]), x]); return Buffer.concat([Buffer.from([2, x.length]), x]); }; const c = Buffer.concat([n(f.subarray(0, 32)), n(f.subarray(32))]); return Buffer.concat([Buffer.from([0x30, c.length]), c]); };
  return { id: b64u(id),
    async crea(sfida, { origin = CASA, sito = 'admin.aprilialive.it', segni = 0x45, conto = 0 } = {}) {
      return { id: b64u(id), cliente: b64u(cliente('webauthn.create', sfida, origin)), dati: b64u(Buffer.concat([await dati(sito, segni, conto), Buffer.alloc(16), Buffer.from([0, id.length]), id, Buffer.from('chiave')])), pubblica: b64u(await crypto.subtle.exportKey('spki', coppia.publicKey)), tipo: -7 };
    },
    async firma(sfida, { origin = CASA, sito = 'admin.aprilialive.it', segni = 5, conto = 0, tipo = 'webauthn.get' } = {}) {
      const c = cliente(tipo, sfida, origin), d = await dati(sito, segni, conto);
      const f = Buffer.from(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, coppia.privateKey, Buffer.concat([d, await sha256(c)])));
      return { id: b64u(id), cliente: b64u(c), dati: b64u(d), firma: b64u(der(f)) };
    } };
}
const impronte = (e, { adesso = ADESSO } = {}) => {
  const via = async (strada, corpo, testate = {}) => { const r = await rispondi(new Request(CASA + strada, corpo ? { method: 'POST', headers: { origin: CASA, 'content-type': 'application/json', 'user-agent': 'Android 15; wv)', ...testate }, body: JSON.stringify(corpo) } : { headers: testate }), e, { adesso }); return { codice: r.status, cookie: cookieDi(r), ...(await r.json()) }; };
  return { chiedi: () => via('/impronta'), entra: (c, t = {}) => via('/impronta', c, t), elenco: (cookie) => via('/api/impronte', null, { cookie }), cambia: (cookie, c, t = {}) => via('/api/impronte', c, { cookie, ...t }) };
};
async function conImpronta() {
  const posta = [], e = conAccesso({ POSTA: { send: async (m) => { posta.push(m); } } }), cookie = cookieDi(await prova(e)), t = await telefonoFinto(), i = impronte(e);
  assert.equal((await i.cambia(cookie, await t.crea((await i.elenco(cookie)).sfida))).codice, 200);
  return { e, cookie, t, i, posta };
}
test('impronta: si attiva da dentro, poi si entra senza password, dal sito e dall\'app', async () => {
  const vuoto = impronte(conAccesso()); assert.equal((await vuoto.chiedi()).attiva, false);
  const { e, cookie, t, i, posta } = await conImpronta();
  assert.match(posta[0].subject, /Impronta attivata/);
  assert.deepEqual((await i.elenco(cookie)).dispositivi.map((d) => [d.id, d.nome]), [[t.id, 'App Android']]);
  for (const origin of [CASA, ORIGINE_APP]) for (let n = 0; n < 4; n++) { // più volte: le firme hanno lunghezze diverse
    const c = await i.chiedi(); assert.equal(c.attiva, true);
    const r = await i.entra(await t.firma(c.sfida, { origin }), { 'cf-connecting-ip': `1.1.${n}.1` });
    assert.equal(r.codice, 200); assert.equal(await chi(e, r.cookie), 'admin@esempio.it');
  }
  assert.equal((await i.cambia(cookie, { togli: t.id })).codice, 200);
  assert.equal((await i.entra(await t.firma((await i.chiedi()).sfida))).codice, 401, 'tolta, non vale più');
});
test('impronta: niente entra se qualcosa non torna', async () => {
  const { e, cookie, t, i } = await conImpronta(), altro = await telefonoFinto(), buona = async () => (await i.chiedi()).sfida;
  let n = 0; const no = async (corpo, perche, chiede = i) => { const r = await chiede.entra(corpo, { 'cf-connecting-ip': `9.9.${n++}.9` }); assert.equal(r.codice, 401, perche); assert.equal(r.cookie, undefined); };
  await no(await t.firma(await buona(), { origin: 'https://altro.it' }), 'altro sito');
  await no(await t.firma(await buona(), { sito: 'aprilialive.it' }), 'altro nome');
  await no(await t.firma(await buona(), { segni: 1 }), 'persona non riconosciuta');
  await no(await t.firma(await buona(), { tipo: 'webauthn.create' }), 'altro tipo');
  await no(await t.firma((await i.elenco(cookie)).sfida), 'domanda per attivare');
  await no(await t.firma(b64u(Buffer.from('9999999999999.aa.bb'))), 'domanda inventata');
  await no(await t.firma(await buona()), 'domanda scaduta', impronte(e, { adesso: ADESSO + 6 * 60e3 }));
  await no({ ...await altro.firma(await buona()), id: t.id }, 'altra chiave');
  await no(await altro.firma(await buona()), 'telefono sconosciuto');
  for (const male of [{}, { cliente: 'a', dati: '%%', firma: 3 }, { ...await t.firma(await buona()), firma: 'MAA' }]) await no(male, 'dati rotti');
  const usata = await t.firma(await buona()); assert.equal((await i.entra(usata)).codice, 200); await no(usata, 'una volta sola');
  const contata = await t.firma(await buona(), { conto: 5 }); assert.equal((await i.entra(contata, { 'cf-connecting-ip': '8.8.8.8' })).codice, 200); await no(await t.firma(await buona(), { conto: 5 }), 'copia della chiave');
  await e.CONTEGGI.prepare('UPDATE chiavi SET pubblica = ?').bind((await altro.crea('x')).pubblica).run();
  await no({ ...await altro.firma(await buona()), id: t.id }, 'archivio cambiato da fuori');
});
test('impronta: si attiva solo da dentro e dal pannello, e cambiando la password si toglie', async () => {
  const { e, cookie, t, i } = await conImpronta(), altro = await telefonoFinto(), sfida = (await i.elenco(cookie)).sfida;
  assert.equal((await i.cambia('', await altro.crea(sfida))).codice, 403);
  assert.equal((await i.cambia(cookie, await altro.crea(sfida), { origin: 'https://altro.it' })).codice, 403);
  for (const male of [await altro.crea((await i.chiedi()).sfida), await altro.crea(sfida, { segni: 0x41 }), { ...await altro.crea(sfida), id: t.id }, { ...await altro.crea(sfida), tipo: -8 }, { ...await altro.crea(sfida), pubblica: 'AAAA' }]) assert.equal((await i.cambia(cookie, male)).codice, 400);
  assert.equal((await i.elenco(cookie)).dispositivi.length, 1);
  for (let n = 0; n < 5; n++) await i.entra({}, { 'cf-connecting-ip': '5.5.5.5' });
  assert.equal((await i.entra(await t.firma((await i.chiedi()).sfida), { 'cf-connecting-ip': '5.5.5.5' })).codice, 429);
  e.ADMIN_PASSWORD = 'segreto-cambiato-su-github'; assert.equal((await i.chiedi()).attiva, false);
});
test('impronta: il pannello e l\'app Android hanno la stessa chiave di firma', async () => {
  const [app, pannello] = ['../../app', '../pubblico'].map((via) => JSON.parse(readFileSync(new URL(`${via}/.well-known/assetlinks.json`, import.meta.url), 'utf8'))[0].target);
  assert.deepEqual(app, pannello);
  assert.equal(ORIGINE_APP, `android:apk-key-hash:${Buffer.from(app.sha256_cert_fingerprints[0].replaceAll(':', ''), 'hex').toString('base64url')}`);
  assert.equal(dispositivo('Mozilla/5.0 (iPhone; CPU'), 'iPhone');
});
test('senza accesso si vede solo la pagina per entrare', async () => {
  const gh = vuote(), e = conAccesso(), stato = async (via, method = 'GET') => (await rispondi(new Request(CASA + via, { method }), e, { fetchFn: gh.fetchFn })).status;
  assert.equal(await stato('/'), 303);
  for (const via of ['/entra', '/dimenticata', '/pannello.css', '/manrope.woff2', '/icona.png']) assert.equal(await stato(via), 200, via);
  for (const [via, metodo] of [['/index.html'], ['/nuova-password.html'], ['/js/main.js'], ['/api/file/siti'], ['/api/conteggi'], ['/api/adesso'], ['/api/sicurezza'], ['/api/salva', 'POST'], ['/pannello.css', 'POST']]) assert.equal(await stato(via, metodo), 403, via);
  assert.equal(gh.salvataggi.length, 0);
});
test('si leggono solo i file previsti, e si salva solo dalla pagina del pannello', async () => {
  const gh = vuote(), leggi = (via) => rispondi(new Request(CASA + via), env, { fetchFn: gh.fetchFn, entra: async () => 'x' });
  assert.equal((await leggi('/api/file/siti')).status, 200);
  for (const via of ['/api/file/categorie', '/api/file/constructor', '/api/file/..%2f..%2fREADME.md', '/api/file/']) assert.equal((await leggi(via)).status, 404, via);
  const giusta = { operazione: 'notizia', ids: [A], categoria: 'sport', evidenza: false, nascondi: false };
  assert.equal((await salva(gh, giusta, { origin: 'https://altro.it' })).codice, 403);
  assert.equal((await salva(gh, giusta, { 'content-type': 'text/plain' })).codice, 403);
  assert.equal((await salva(gh, { operazione: 'toString' })).codice, 400);
  assert.equal(gh.salvataggi.length, 0);
});

// ---------- Modifiche ----------
test('notizia: la scelta vale per tutta la storia, e rimessa com\'era sparisce', async () => {
  const gh = vuote();
  const r = await salva(gh, { operazione: 'notizia', ids: [A, B], categoria: 'sport', evidenza: true, nascondi: false });
  assert.deepEqual(r.dati.notizie, { [A]: { categoria: 'sport', evidenza: true, quando: new Date(ADESSO).toISOString() } });
  assert.equal(r.dati._aiuto, 'a');
  assert.equal(gh.salvataggi[0].branch, 'main');
  assert.match(gh.salvataggi[0].author.email, /noreply/);
  assert.deepEqual((await salva(gh, { operazione: 'notizia', ids: [B, A], categoria: null, evidenza: false, nascondi: true })).dati.notizie, { [B]: { nascondiStoria: true, quando: new Date(ADESSO).toISOString() } });
  assert.deepEqual((await salva(gh, { operazione: 'notizia', ids: [A, B], categoria: null, evidenza: false, nascondi: false })).dati.notizie, {});
});
test('notizia: valori sbagliati fermati con una frase chiara', async () => {
  const gh = vuote(), base = { operazione: 'notizia', ids: [A], categoria: null, evidenza: false, nascondi: false };
  for (const male of [{ ids: [] }, { ids: ['__proto__'] }, { ids: 'x' }, { categoria: 'moto' }, { evidenza: 'si' }]) { const r = await salva(gh, { ...base, ...male }); assert.equal(r.codice, 400); assert.ok(r.errore); }
  assert.equal(gh.salvataggi.length, 0);
});
test('le correzioni di notizie ormai vecchie si tolgono da sole', async () => {
  const gh = githubFinto({ 'dati/config/correzioni.json': JSON.stringify({ notizie: { [B]: { categoria: 'sport', quando: '2026-09-01T00:00:00Z' }, [C]: { categoria: 'sport' } } }) });
  assert.deepEqual(Object.keys((await salva(gh, { operazione: 'notizia', ids: [A], categoria: 'sport', evidenza: false, nascondi: false })).dati.notizie), [C, A]);
});
const senzaQuando = (dati) => Object.fromEntries(Object.entries(dati.notizie).map(([k, { quando, ...c }]) => [k, c]));
test('separa, unisci e togli le unioni', async () => {
  const gh = vuote(), scelte = async (x) => senzaQuando((await salva(gh, x)).dati), unisci = (principale, ...storie) => ({ operazione: 'unisci', storie, principale });
  assert.deepEqual(await scelte(unisci(B, [A], [B])), { [A]: { unitaA: B }, [B]: { principale: true } });
  assert.deepEqual(await scelte(unisci(C, [A], [C])), { [A]: { unitaA: [B, C] }, [B]: { principale: true }, [C]: { principale: true } }, 'la prima unione non si perde');
  assert.deepEqual(await scelte({ operazione: 'separa', id: A }), { [A]: { separata: true }, [B]: { principale: true }, [C]: { unitaA: B, principale: true } }, 'chi era unito tramite A resta insieme');
  assert.deepEqual(await scelte({ operazione: 'annullaUnione', ids: [A, B, C] }), {});
  for (const male of [unisci(A, [A]), unisci(A, [A], [A]), unisci(C, [A], [B]), unisci(A, [A], ['x'])]) assert.equal((await salva(gh, male)).codice, 400);
});
test('unisci tante storie insieme: titolo e categoria scelti, quelle lasciate fuori non si propongono più', async () => {
  const gh = vuote(), D = 'd'.repeat(12), { dati } = await salva(gh, { operazione: 'unisci', storie: [[A], [B], [C]], principale: B, categoria: 'cronaca', diverse: [D], nome: ' Il  titolo ' });
  assert.deepEqual(senzaQuando(dati), { [A]: { unitaA: B }, [B]: { principale: true, categoria: 'cronaca' }, [C]: { unitaA: B } });
  assert.deepEqual(dati.diverse.map((d) => d.ids), [[B, D]]);
  assert.deepEqual([dati.storico.length, dati.storico[0].cosa, dati.storico[0].titolo], [1, 'unite 3', 'Il titolo']);
  const dopo = (await salva(gh, { operazione: 'annulla', codice: dati.storico[0].codice })).dati;
  assert.deepEqual([dopo.notizie, dopo.diverse, dopo.storico], [{}, undefined, []]);
  assert.equal((await salva(gh, { operazione: 'annulla', codice: dati.storico[0].codice })).codice, 400, 'una volta sola');
});
test('annulla: torna indietro solo quello che non è stato cambiato di nuovo', async () => {
  const gh = vuote(), notizia = (categoria, evidenza) => salva(gh, { operazione: 'notizia', ids: [A], categoria, evidenza, nascondi: false });
  const primo = (await notizia('sport', true)).dati.storico[0].codice, secondo = (await notizia('politica', true)).dati.storico[0].codice;
  assert.notEqual(primo, secondo, 'codici diversi anche nello stesso istante');
  assert.deepEqual(senzaQuando((await salva(gh, { operazione: 'annulla', codice: primo })).dati), { [A]: { categoria: 'politica' } });
  assert.deepEqual(senzaQuando((await salva(gh, { operazione: 'annulla', codice: secondo })).dati), { [A]: { categoria: 'sport' } });
  const unite = async (principale, ...storie) => (await salva(gh, { operazione: 'unisci', storie, principale })).dati.storico[0].codice;
  const uno = await unite(B, [A], [B]); await unite(C, [A], [C]);
  assert.equal(senzaQuando((await salva(gh, { operazione: 'annulla', codice: uno })).dati)[A].unitaA, C, 'resta l\'altra unione');
});
test('sono diverse, ultim\'ora a mano e storico degli altri file', async () => {
  const gh = vuote(), { dati } = await salva(gh, { operazione: 'diverse', ids: [A, B] });
  assert.deepEqual([dati.diverse[0].ids, dati.notizie], [[A, B], {}]);
  const giusta = { operazione: 'ultimora', titolo: 'Strada chiusa', link: 'https://x.it/a?b=1', ore: 3 }, messa = (await salva(gh, giusta)).dati;
  assert.deepEqual(messa.ultimora.manuale, { titolo: 'Strada chiusa', link: 'https://x.it/a?b=1', scade: new Date(ADESSO + 3 * 36e5).toISOString() });
  assert.equal(messa.diverse.length, 1, 'il resto non si tocca');
  for (const male of [{ ore: 5 }, { link: 'javascript:alert(1)' }, { titolo: ' ' }]) assert.equal((await salva(gh, { ...giusta, ...male })).codice, 400);
  assert.equal((await salva(gh, { operazione: 'annulla', codice: messa.storico[0].codice })).dati.ultimora.manuale, null);
  await salva(gh, { operazione: 'sitoAttivo', id: 'studio93', attivo: false });
  const r = await rispondi(new Request(`${CASA}/api/storico`), env, { fetchFn: gh.fetchFn, entra: async () => 'x' });
  assert.deepEqual((await r.json()).map(({ frase, file }) => [frase, file]), [['fonte in pausa', 'siti']]);
});
test('fonti: pausa, scelta delle notizie, scarto', async () => {
  const gh = githubFinto();
  assert.equal((await salva(gh, { operazione: 'sitoAttivo', id: 'studio93', attivo: false })).dati.find((s) => s.id === 'studio93').attivo, false);
  assert.equal((await salva(gh, { operazione: 'sitoQuali', id: 'studio93', quali: 'nazionale' })).dati.find((s) => s.id === 'studio93').soloAprilia, 'nazionale');
  assert.equal((await salva(gh, { operazione: 'sitoAttivo', id: 'boh', attivo: true })).codice, 400);
  assert.deepEqual((await salva(gh, { operazione: 'sitoScarta', dominio: 'rainews.it' })).dati.domini, ['rainews.it']);
});
test('fonti: un sito nuovo entra solo se le notizie automatiche ci sono davvero', async () => {
  const gh = githubFinto(), rete = (buoni) => ({ fetchFn: async (u, o) => (String(u).startsWith('https://api.github.com') ? gh.fetchFn(u, o) : buoni.includes(String(u)) ? new Response('<?xml version="1.0"?><rss version="2.0">') : new Response('<html>', { status: 200 })) });
  const nuovo = { operazione: 'sitoAggiungi', nome: ' Latina  Quotidiano ', sito: 'www.latinaquotidiano.it', feed: '', quali: 'aprilia' };
  assert.equal((await salva(gh, nuovo, {}, rete([]))).codice, 400);
  const r = await salva(gh, nuovo, {}, rete(['https://www.latinaquotidiano.it/rss.xml']));
  assert.deepEqual(r.dati.at(-1), { id: 'latinaquotidiano', nome: 'Latina Quotidiano', sito: 'https://www.latinaquotidiano.it', feed: 'https://www.latinaquotidiano.it/rss.xml', soloAprilia: true, attivo: true, ambito: 'provincia' });
  assert.match((await salva(gh, nuovo, {}, rete(['https://www.latinaquotidiano.it/rss.xml']))).errore, /già/);
  for (const sito of ['javascript:alert(1)', 'localhost', 'http://a:b@c.it', 'ftp://x.it', '']) assert.equal((await salva(gh, { ...nuovo, sito }, {}, rete([]))).codice, 400, sito);
});
test('google: titolo e descrizione si scrivono e si rimettono com\'erano', async () => {
  const gh = githubFinto({ 'dati/config/pagine-google.json': '{"pagine":{}}' });
  assert.deepEqual((await salva(gh, { operazione: 'google', pagina: 'bus', titolo: 'Bus', descrizione: 'Orari' })).dati.pagine, { bus: { titolo: 'Bus', descrizione: 'Orari' } });
  assert.deepEqual((await salva(gh, { operazione: 'google', pagina: 'bus', titolo: '', descrizione: '' })).dati.pagine, {});
  for (const male of [{ pagina: 'necrologi' }, { titolo: 'x'.repeat(71) }, { descrizione: '' }]) assert.equal((await salva(gh, { operazione: 'google', pagina: 'bus', titolo: 'Bus', descrizione: 'Orari', ...male })).codice, 400);
});
test('se il file cambia mentre si salva, si riprova senza perdere niente', async () => {
  const gh = vuote(), via = 'dati/config/correzioni.json'; let una = true;
  const fetchFn = (u, o) => { if (o.method === 'PUT' && una) { una = false; gh.file[via] = JSON.stringify({ notizie: { [B]: { categoria: 'sport' } } }); } return gh.fetchFn(u, o); };
  assert.deepEqual(Object.keys((await salva(gh, { operazione: 'notizia', ids: [A], categoria: 'eventi', evidenza: false, nascondi: false }, {}, { fetchFn })).dati.notizie), [B, A]);
});

// ---------- Conteggi ----------
test('conteggi: si sommano solo le cose conosciute', async () => {
  const db = databaseFinto(), s = { tipo: 'iphone', aperture: 2, schede: { bus: 3, altro: 9 }, giornali: { 'Studio 93': 1, Finto: 5 } };
  await somma(db, righeDa(s, ADESSO, ['Studio 93']));
  await somma(db, righeDa({ tipo: 'iphone', oggi: true, nuova: true, aperture: 1, schede: { bus: 1 } }, ADESSO)); // una versione vecchia dell'app: niente persone, solo il resto
  const { righe, dal } = await leggiTotali(db, ADESSO), n = (voce, chiave) => righe.filter((r) => r.voce === voce && r.chiave === chiave).reduce((t, r) => t + r.numero, 0);
  assert.equal(dal, null);
  assert.deepEqual([n('aperture', 'tutte'), n('scheda', 'bus'), n('scheda', 'altro'), n('giornale', 'Studio 93'), n('giornale', 'Finto'), n('fascia', 'pomeriggio')], [3, 4, 0, 1, 0, 3]);
  assert.deepEqual(righeDa({ tipo: 'boh', aperture: 1 }, ADESSO), []);
  assert.equal(righeDa({ tipo: 'apk', aperture: 1e9 }, ADESSO)[0][4], 50);
});
test('conteggi: le parole cercate non si salvano, nemmeno se una versione vecchia le manda', () => {
  assert.deepEqual(righeDa({ tipo: 'apk', nonTrovate: ['Mario Rossi'] }, ADESSO), []);
});
test('conteggi: solo dall\'app e dal sito, solo segnali piccoli e leggibili', async () => {
  const db = databaseFinto(), manda = (corpo, origin, method = 'POST') => conta(new Request('https://conta.aprilialive.it/', { method, headers: origin ? { origin } : {}, ...(method === 'POST' && { body: corpo }) }), { CONTEGGI: db }, ADESSO).then((r) => r.status);
  const buono = JSON.stringify({ tipo: 'apk', aperture: 1 });
  assert.equal(await manda(buono, 'https://aprilialive.it'), 204);
  assert.equal(await manda(buono, 'https://altro.it'), 404);
  assert.equal(await manda(buono), 404);
  assert.equal(await manda('', 'https://aprilialive.it', 'GET'), 404);
  assert.equal(await manda('{', 'https://aprilialive.it'), 400);
  assert.equal(await manda('null', 'https://aprilialive.it'), 204);
  assert.equal(await manda('x'.repeat(3000), 'https://aprilialive.it'), 413);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM totali').first()).n, 2);
});
/** Un dispositivo finto, con la stessa memoria di quello vero (app/js/presenze.js). */
const dispositivoFinto = (db, tipo) => { let giorno = null, minuto = null; const spedisci = (s, ms) => conta(new Request('https://conta.aprilialive.it/', { method: 'POST', headers: { origin: 'https://aprilialive.it' }, body: JSON.stringify(s) }), { CONTEGGI: db }, ms);
  return { apre: async (ms, come = tipo) => { const a = apertura(giorno, come, ms); if (a) { giorno = a.ricorda; await spedisci(a.segnale, ms); } }, resta: async (ms) => { const m = momento(minuto, tipo, ms); if (m) { minuto = m.ricorda; await spedisci(m.segnale, ms); } } }; };
test('dispositivi: oggi, 7 e 30 giorni sono sempre dispositivi diversi, confrontati con un conto fatto a mano', async () => {
  const db = databaseFinto(); let seme = 5; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const tutti = ['apk', 'iphone', 'android', 'computer', 'sito-telefono', 'sito-computer'].flatMap((tipo) => Array.from({ length: 8 }, () => ({ tipo, d: dispositivoFinto(db, tipo), giorni: new Set(), spesso: caso() * 0.5 })));
  for (let g = 0; g < 45; g++) for (const t of tutti) if (caso() < t.spesso) { t.giorni.add(g); for (let volte = 0; volte < 3; volte++) await t.d.apre(ADESSO + g * 864e5 + volte * 36e5); }
  const { dispositivi, righe } = await leggiTotali(db, ADESSO + 44 * 864e5 + 3 * 36e5), aMano = (n, dove) => tutti.filter((t) => t.tipo.startsWith('sito') === (dove === 'sito') && [...t.giorni].some((g) => g > 44 - n)).length;
  for (const [nome, n] of [['oggi', 1], ['sette', 7], ['trenta', 30]]) assert.deepEqual([dispositivi[nome].app, dispositivi[nome].sito], [aMano(n, 'app'), aMano(n, 'sito')], nome);
  assert.equal(righe.filter((r) => r.voce === 'dispositivi').reduce((n, r) => n + r.numero, 0), tutti.reduce((n, t) => n + t.giorni.size, 0));
});
test('dispositivi: chi passa dal sito all\'app lo stesso giorno conta una volta, e i segnali strani non contano', async () => {
  const db = databaseFinto(), d = dispositivoFinto(db, 'sito-telefono');
  await d.apre(ADESSO); await d.apre(ADESSO + 1e3, 'android');
  const oggi = async () => { const { dispositivi: x, righe } = await leggiTotali(db, ADESSO); return [x.oggi.app, x.oggi.sito, righe.filter((r) => r.voce === 'dispositivi').reduce((n, r) => n + r.numero, 0)]; };
  assert.deepEqual(await oggi(), [1, 0, 1]);
  for (const male of [{ presenza: '2026-12-20', tipo: 'apk' }, { presenza: '2027-01-20', tipo: 'apk' }, { presenza: '2026-12-24', tipo: 'boh' }, { presenza: true, tipo: 'apk' }]) await presenza(db, male, ADESSO);
  assert.deepEqual(await oggi(), [1, 0, 1]);
  await presenza(db, { presenza: '2026-12-24', tipo: 'apk', prima: { giorno: 'x', tipo: 'apk' } }, ADESSO); assert.deepEqual(await oggi(), [2, 0, 2]);
  await chiudiGiornata(db, ADESSO); await chiudiGiornata(db, ADESSO);
  assert.deepEqual((await leggiTotali(db, ADESSO)).sere.map((r) => ({ ...r })), [{ giorno: '2026-12-24', dove: 'app', numero: 2 }, { giorno: '2026-12-24', dove: 'sito', numero: 0 }]);
});
test('chi legge e chi torna: dispositivi diversi, confrontati con un conto fatto a mano', async () => {
  const db = databaseFinto(); let seme = 11; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647, G = 864e5;
  const spedisci = (s, ms) => s && conta(new Request('https://conta.aprilialive.it/', { method: 'POST', headers: { origin: 'https://aprilialive.it' }, body: JSON.stringify(s.segnale) }), { CONTEGGI: db }, ms);
  const tutti = Array.from({ length: 40 }, (_, i) => ({ sito: i % 2 === 0, spesso: caso() * 0.3, giorni: [], letti: [], memoria: null, letto: null }));
  for (let g = 0; g < 20; g++) for (const t of tutti) {
    if (caso() > t.spesso) continue;
    const ms = ADESSO + g * G, legge = caso() < 0.5; t.giorni.push(g); if (legge) t.letti.push(g);
    // alcuni, lo stesso giorno, passano dal sito all'app: restano un dispositivo solo
    const passa = t.sito && caso() < 0.2, tipi = passa ? ['sito-telefono', 'android'] : [t.sito ? 'sito-telefono' : 'android']; if (passa) t.sito = false;
    for (const tipo of [...tipi, tipi.at(-1)]) {
      const a = apertura(t.memoria, tipo, ms); if (a) { t.memoria = a.ricorda; await spedisci(a, ms); }
      const l = legge && lettura(t.letto, t.memoria.tipo, ms); if (l) { t.letto = l.ricorda; await spedisci(l, ms); }
    }
  }
  const x = await leggiTotali(db, ADESSO + 19 * G), somma_ = (voce) => x.righe.filter((r) => r.voce === voce).reduce((n, r) => n + r.numero, 0), due = (v) => v.app + v.sito;
  assert.deepEqual([due(x.lettori.oggi), due(x.lettori.sette), due(x.lettori.trenta)], [1, 7, 30].map((n) => tutti.filter((t) => t.letti.some((g) => g > 19 - n)).length));
  assert.equal(somma_('nuovi'), tutti.filter((t) => t.giorni.length).length);
  assert.equal(somma_('tornati'), tutti.filter((t) => t.giorni.length > 1).length);
  for (const r of x.righe.filter((y) => y.voce === 'tornati')) assert.ok(r.numero <= x.righe.find((y) => y.voce === 'nuovi' && y.giorno === r.giorno && y.chiave === r.chiave).numero, 'mai più tornati che arrivati');
  const prima = somma_('nuovi'); await presenza(db, { presenza: '2026-12-24', tipo: 'apk', prima: null }, ADESSO); // una versione vecchia dell'app non dice se è nuova
  assert.equal((await leggiTotali(db, ADESSO + 19 * G)).righe.filter((r) => r.voce === 'nuovi').reduce((n, r) => n + r.numero, 0), prima);
});
test('chi c\'è adesso: dispositivi diversi negli ultimi cinque minuti', async () => {
  const db = databaseFinto(), a = dispositivoFinto(db, 'apk'), b = dispositivoFinto(db, 'iphone'), c = dispositivoFinto(db, 'sito-computer'), min = (n) => ADESSO + n * 60e3;
  for (let n = 0; n <= 10; n++) { await a.resta(min(n)); if (n < 3) await b.resta(min(n)); if (n === 8) await c.resta(min(n)); if (n === 2) assert.deepEqual(await leggiAdesso(db, min(n)), { app: 2, sito: 0 }); }
  assert.deepEqual(await leggiAdesso(db, min(10)), { app: 1, sito: 1 });
  assert.deepEqual(await leggiAdesso(db, min(30)), { app: 0, sito: 0 });
  await conta(new Request('https://conta.aprilialive.it/', { method: 'POST', headers: { origin: 'https://aprilialive.it' }, body: '{"adesso":true,"tipo":"apk"}' }), { CONTEGGI: db }, min(30));
  assert.deepEqual(await leggiAdesso(db, min(30)), { app: 0, sito: 0 }, 'una versione vecchia dell\'app');
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM totali').first()).n, 0, 'non tocca gli altri conteggi');
  await chiudiGiornata(db, ADESSO + 2 * 864e5);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM adesso').first()).n, 0);
});
test('link condivisi: si conta l\'apertura della notizia, solo con un codice vero', () => {
  assert.deepEqual(righeDa({ condivisa: A }, ADESSO), [['2026-12-24', 'condivisa', A, 'sito', 1]]);
  assert.deepEqual(righeDa({ condivisa: '<b>' }, ADESSO), []);
});
test('articoli più aperti: solo il codice della notizia, pochi per volta', () => {
  const articoli = Object.fromEntries([['<b>', 1], [A, 2], ...Array.from({ length: 20 }, (_, i) => [String(i).padStart(12, '0'), 1])]);
  const righe = righeDa({ tipo: 'apk', articoli }, ADESSO);
  assert.equal(righe.length, 10);
  assert.ok(righe.some((r) => r[1] === 'articolo' && r[2] === A && r[4] === 2));
});

test('distributori: si nascondono e si correggono, i campi vuoti tornano al Ministero', async () => {
  const gh = githubFinto(), base = { operazione: 'distributore', id: '46297', nascosto: false, nome: '', indirizzo: '', posizione: '' };
  const r = await salva(gh, { ...base, nascosto: true, posizione: '41.6, 12.65' });
  assert.equal(r.file, 'distributori');
  assert.deepEqual(r.dati.distributori['46297'], { nascosto: true, lat: 41.6, lon: 12.65 });
  assert.equal(gh.salvataggi[0].via, 'dati/config/carburanti.json');
  assert.equal((await salva(gh, base)).dati.distributori['46297'], undefined);
  for (const male of [{ id: 'x' }, { nascosto: 'si' }, { posizione: '45.4, 9.1' }, { posizione: 'ciao' }]) assert.equal((await salva(gh, { ...base, ...male })).codice, 400);
});
test('messaggi: si pubblica, si corregge, si toglie, e quelli vecchi restano tra i passati', async () => {
  const via = 'dati/messaggi.json', gh = githubFinto({ [via]: JSON.stringify({ _aiuto: 'a', attivo: null, passati: [] }) }), ora = () => JSON.parse(gh.file[via]);
  const base = { operazione: 'messaggio', id: null, titolo: ' Lavori ', testo: 'Prima  riga\n\n\n\nSeconda', link: { url: 'aprilialive.it/meteo' }, immagine: null, volte: 'una', fino: '2026-12-30T07:00:00Z' };
  assert.equal((await salva(gh, base)).codice, 200);
  const primo = ora().attivo;
  assert.deepEqual([primo.titolo, primo.testo, primo.link, ora()._aiuto], ['Lavori', 'Prima riga\n\nSeconda', { url: 'https://aprilialive.it/meteo', nome: 'Leggi tutto' }, 'a']);
  await salva(gh, { ...base, id: primo.id, titolo: 'Corretto', chiudi: ' Va  bene ' }, {}, { adesso: ADESSO + 1000 });
  assert.deepEqual([primo.chiudi, ora().attivo.chiudi], [null, 'Va bene']);
  assert.deepEqual([ora().attivo.id, ora().attivo.titolo, ora().attivo.dal, ora().passati.length], [primo.id, 'Corretto', primo.dal, 0]);
  await salva(gh, { ...base, id: primo.id, titolo: 'Corretto', link: { url: 'mailto:info@aprilialive.it?bcc=x@y.it&subject=Orari%20farmacia' } }, {}, { adesso: ADESSO + 1500 });
  assert.deepEqual(ora().attivo.link, { url: 'mailto:info@aprilialive.it?subject=Orari%20farmacia', nome: 'Scrivi un\'email' }, 'email: restano solo indirizzo e oggetto');
  const jpg = `data:image/jpeg;base64,/9j/${'A'.repeat(300000)}`;
  assert.equal((await salva(gh, { ...base, titolo: 'Secondo', immagine: jpg }, {}, { adesso: ADESSO + 2000 })).codice, 200);
  const due = ora();
  assert.deepEqual([due.passati.map((x) => x.titolo), gh.salvataggi.at(-2).via, gh.salvataggi.at(-1).via], [['Corretto'], `dati/messaggi/${due.attivo.immagine}`, via], 'prima l\'immagine, poi il messaggio');
  assert.equal((await salva(gh, { ...base, id: primo.id })).codice, 400, 'non è più quello di adesso');
  await salva(gh, { operazione: 'messaggioTogli', id: due.attivo.id });
  assert.deepEqual([ora().attivo, ora().passati.map((x) => x.titolo)], [null, ['Secondo', 'Corretto']]);
  const quante = gh.salvataggi.length;
  for (const [male, frase] of [[{ titolo: '' }, /titolo/], [{ testo: ' ' }, /messaggio/], [{ testo: 'a'.repeat(301) }, /300/], [{ chiudi: 'a'.repeat(25) }, /24/], [{ volte: 'constructor' }, /quante volte/], [{ fino: '2026-12-01' }, /passata/], [{ fino: 'x' }, /passata/], [{ fino: '2029-01-01' }, /lontana/], [{ link: { url: 'http://x.it' } }, /https/], [{ link: { url: 'mailto:sbagliato' } }, /email/], [{ link: { url: `mailto:a@b.it?subject=${'a'.repeat(81)}` } }, /80/], [{ link: { url: 'javascript:alert(1)' } }, /link/], [{ immagine: 'data:image/svg+xml;base64,AAAA' }, /Immagine/], [{ immagine: '../versione.json' }, /Immagine/]]) {
    const r = await salva(gh, { ...base, ...male }); assert.equal(r.codice, 400, JSON.stringify(male)); assert.match(r.errore, frase);
  }
  assert.equal((await salva(gh, { operazione: 'google', pagina: 'menu', titolo: 'a'.repeat(30000) })).codice, 413, 'solo i messaggi possono essere grandi');
  assert.equal(gh.salvataggi.length, quante);
});
test('sondaggi: si vota solo quello aperto, si salvano solo i totali, e il pannello li legge', async () => {
  const db = databaseFinto(), attivo = { id: 'm1', titolo: 'Cosa aggiungiamo?', testo: '', volte: 'una', fino: '2026-12-30T07:00:00Z', sondaggio: { risposte: ['Eventi', 'Uffici'] } };
  let adesso = attivo; const finto = async () => Response.json({ attivo: adesso });
  const voto = (corpo, origin = 'https://aprilialive.it', quando = ADESSO) => conta(new Request('https://conta.aprilialive.it/', { method: 'POST', headers: { origin }, body: JSON.stringify(corpo) }), { CONTEGGI: db }, quando, finto);
  await voto({ voto: 'm1', risposta: 1 }); await voto({ voto: 'm1', risposta: 0 });
  const r = await voto({ voto: 'm1', risposta: 1 });
  assert.deepEqual([r.status, r.headers.get('access-control-allow-origin'), await r.json()], [200, 'https://aprilialive.it', { contato: true }], 'chi vota non riceve i risultati');
  for (const male of [{ voto: 'altro', risposta: 0 }, { voto: 'm1', risposta: 2 }, { voto: 'm1', risposta: -1 }, { voto: 'm1', risposta: '0' }, { voto: 'm1' }, { voto: null, risposta: 0 }]) assert.equal((await voto(male)).status, 409, JSON.stringify(male));
  assert.equal((await voto({ voto: 'm1', risposta: 0 }, 'https://altro.it')).status, 404);
  assert.equal((await voto({ voto: 'm1', risposta: 0 }, undefined, Date.parse('2026-12-31'))).status, 409, 'scaduto');
  adesso = null; assert.equal((await voto({ voto: 'm1', risposta: 0 })).status, 409, 'tolto');
  const p = await rispondi(new Request(`${CASA}/api/voti`), { ...env, CONTEGGI: db }, { entra: async () => 'x' });
  assert.deepEqual(await p.json(), { voti: { m1: { 0: 1, 1: 2 } }, letture: {} });
  assert.equal((await rispondi(new Request(`${CASA}/api/voti`), { ...env, CONTEGGI: db }, { entra: async () => null })).status, 403);
});
test('sondaggi: le risposte si controllano, e correggendo il messaggio non cambiano', async () => {
  const via = 'dati/messaggi.json', gh = githubFinto({ [via]: JSON.stringify({ attivo: null, passati: [] }) }), ora = () => JSON.parse(gh.file[via]);
  const base = { operazione: 'messaggio', id: null, titolo: 'Cosa aggiungiamo?', testo: '', volte: 'una', fino: '2026-12-30T07:00:00Z', risposte: [' Eventi ', 'Uffici'] };
  assert.equal((await salva(gh, base)).codice, 200);
  assert.deepEqual(ora().attivo.sondaggio, { risposte: ['Eventi', 'Uffici'] });
  await salva(gh, { ...base, id: ora().attivo.id, titolo: 'Corretto', risposte: ['Altro', 'Altro ancora'] });
  assert.deepEqual([ora().attivo.titolo, ora().attivo.sondaggio.risposte], ['Corretto', ['Eventi', 'Uffici']]);
  for (const [risposte, frase] of [[['una'], /da 2 a 5/], [Array(6).fill('a'), /da 2 a 5/], [['a', ' '], /risposta 2/], [['a', 'A'], /uguali/], [['a', 'b'.repeat(41)], /40/], ['ab', /da 2 a 5/]]) assert.match((await salva(gh, { ...base, risposte })).errore, frase);
});
test('raccolta dei messaggi: ogni immagine c\'è, è leggera e si può pubblicare', async () => {
  const via = 'dati/messaggi.json', gh = githubFinto({ [via]: JSON.stringify({ attivo: null, passati: [] }) }), voci = Object.values(RACCOLTA).flat();
  assert.equal(new Set(voci.map(([file]) => file)).size, voci.length);
  for (const [file] of voci) {
    const jpg = readFileSync(new URL(`../../dati/messaggi/${file}.jpg`, import.meta.url));
    assert.ok(nomeImmagine(`${file}.jpg`) && jpg[0] === 0xff && jpg[1] === 0xd8 && jpg.length < 150e3, file);
  }
  await salva(gh, { operazione: 'messaggio', id: null, titolo: 'Avviso', testo: 'Testo', volte: 'una', fino: '2026-12-30T07:00:00Z', immagine: 'avviso.jpg' });
  assert.deepEqual([JSON.parse(gh.file[via]).attivo.immagine, gh.salvataggi.length], ['avviso.jpg', 1], 'l\'immagine non si ricarica');
});
test('pagine e modelli dei messaggi: le pagine ci sono nell\'app, i modelli stanno nei limiti', () => {
  const file = Object.values(RACCOLTA).flat().map(([f]) => `${f}.jpg`);
  for (const [url, p] of Object.entries(PAGINE)) { assert.ok(paginaNostra(url), url); assert.ok(file.includes(p.immagine)); assert.ok(`Apri ${p.nome}`.length <= MASSIMI.tasto); }
  for (const m of Object.values(MODELLI)) {
    assert.ok(m.titolo.length <= MASSIMI.titolo && m.testo.length <= MASSIMI.testo && (!m.immagine || file.includes(m.immagine)), m.nome);
    assert.ok(daCompletare(`${m.titolo} ${m.testo}`), `${m.nome}: qualcosa da completare c'è sempre`);
  }
  assert.equal(daCompletare('Tutto scritto'), null);
});
test('messaggi in programma: escono da soli, e fino ad allora si cambiano o si annullano', async () => {
  const via = 'dati/messaggi.json', gh = githubFinto({ [via]: JSON.stringify({ attivo: null, passati: [] }) }), ora = () => JSON.parse(gh.file[via]);
  const base = { operazione: 'messaggio', id: null, titolo: 'Adesso', testo: 'Testo', volte: 'una', fino: '2026-12-30T07:00:00Z' }, dopo = { ...base, titolo: 'Dopo', dal: '2026-12-26T08:00:00Z', risposte: ['a', 'b'] };
  await salva(gh, base); await salva(gh, dopo, {}, { adesso: ADESSO + 1 });
  const p = ora().programma[0];
  assert.deepEqual([ora().attivo.titolo, p.titolo, p.dal], ['Adesso', 'Dopo', '2026-12-26T08:00:00.000Z']);
  await salva(gh, { ...dopo, id: p.id, titolo: 'Cambiato', risposte: ['c', 'd'] });
  assert.deepEqual([ora().programma.length, ora().programma[0].id, ora().programma[0].titolo, risposteDi(ora().programma[0])], [1, p.id, 'Cambiato', ['c', 'd']]);
  // arrivata l'ora: una modifica qualsiasi lo trova già uscito
  const poi = { adesso: Date.parse('2026-12-26T09:00:00Z') };
  await salva(gh, { ...base, id: p.id, titolo: 'Corretto' }, {}, poi);
  assert.deepEqual([ora().attivo.titolo, ora().attivo.dal, ora().programma, ora().passati.map((m) => m.titolo)], ['Corretto', p.dal, [], ['Adesso']]);
  // pubblicare subito uno in programma, e annullarne un altro
  await salva(gh, { ...dopo, dal: '2026-12-28T08:00:00Z' }, {}, { adesso: poi.adesso + 1 }); await salva(gh, { ...dopo, titolo: 'Altro', dal: '2026-12-27T08:00:00Z' }, {}, { adesso: poi.adesso + 2 });
  const [uno, due] = ora().programma;
  await salva(gh, { operazione: 'messaggioTogli', id: uno.id }, {}, poi); await salva(gh, { ...base, id: due.id, titolo: 'Subito' }, {}, poi);
  assert.deepEqual([ora().attivo.id, ora().attivo.titolo, ora().programma, ora().passati.length], [due.id, 'Subito', [], 2]);
  for (const [male, frase] of [[{ dal: '2026-12-01' }, /già passato/], [{ dal: 'x' }, /già passato/], [{ dal: '2026-12-31T08:00:00Z' }, /prima dell/], [{ dal: '2026-12-27T08:00:00Z', id: due.id }, /già uscito/]]) assert.match((await salva(gh, { ...base, ...male }, {}, poi)).errore, frase);
  for (let i = 0; i < 5; i++) assert.equal((await salva(gh, dopo.dal && { ...dopo, dal: '2026-12-28T08:00:00Z' }, {}, { adesso: poi.adesso + 10 + i })).codice, 200);
  assert.match((await salva(gh, { ...dopo, dal: '2026-12-28T08:00:00Z' }, {}, { adesso: poi.adesso + 20 })).errore, /già 5/);
});
test('letture: si contano solo quelle del messaggio che è nell\'app', async () => {
  const db = databaseFinto(), m = (id, dal) => ({ id, titolo: 'T', testo: '', volte: 'una', dal, fino: '2026-12-30T07:00:00Z' });
  const finto = async () => Response.json({ attivo: m('a', '2026-12-24T07:00:00Z'), programma: [m('b', '2026-12-26T07:00:00Z')] });
  const letto = (id, quando = ADESSO) => conta(new Request('https://conta.aprilialive.it/', { method: 'POST', headers: { origin: 'https://aprilialive.it' }, body: JSON.stringify({ letto: id }) }), { CONTEGGI: db }, quando, finto);
  for (const x of ['a', 'a', 'b', 'altro', null, { x: 1 }]) { const r = await letto(x); assert.deepEqual([r.status, await r.text()], [204, '']); }
  await letto('b', Date.parse('2026-12-27'));
  const p = await rispondi(new Request(`${CASA}/api/voti`), { ...env, CONTEGGI: db }, { entra: async () => 'x' });
  assert.deepEqual((await p.json()).letture, { a: 2, b: 1 });
});
test('messaggio modificato: torna a chi l\'ha già letto solo se si chiede, e la richiesta di prima resta', async () => {
  const via = 'dati/messaggi.json', gh = githubFinto({ [via]: JSON.stringify({ attivo: null, passati: [] }) }), ora = () => JSON.parse(gh.file[via]).attivo;
  const base = { operazione: 'messaggio', id: null, titolo: 'Uno', testo: 'Testo', volte: 'una', fino: '2026-12-30T07:00:00Z' };
  await salva(gh, { ...base, rimostra: true }); assert.equal(ora().edizione, undefined, 'nuovo: lo vedono già tutti');
  const edizioni = [];
  for (const rimostra of [false, true, false, true]) { await salva(gh, { ...base, id: ora().id, rimostra }); edizioni.push(ora().edizione); }
  assert.deepEqual(edizioni, [undefined, 1, 1, 2]);
});
test('sondaggi: i voti ripetuti dalla stessa connessione si fermano, e le impronte si cancellano alla chiusura', async () => {
  const db = databaseFinto(), PC = 'Mozilla/5.0 (Windows NT 10.0) Chrome/140', TEL = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) Mobile/15E148';
  let attivo = { id: 'm1', titolo: 'Utile?', testo: '', volte: 'una', fino: '2026-12-30T07:00:00Z', sondaggio: { risposte: ['Sì', 'No'] } };
  const finto = async () => Response.json({ attivo });
  const voto = async (ip, browser, risposta = 0) => (await conta(new Request('https://conta.aprilialive.it/', { method: 'POST', headers: { origin: 'https://aprilialive.it', 'cf-connecting-ip': ip, 'user-agent': browser }, body: JSON.stringify({ voto: attivo.id, risposta }) }), { CONTEGGI: db }, ADESSO, finto)).status;
  const righe = (t) => db.prepare(`SELECT * FROM ${t}`).all().then((r) => r.results);
  assert.deepEqual([await voto('1.2.3.4', PC), await voto('1.2.3.4', `${PC} Edg/140`, 1), await voto('1.2.3.5', PC)], [200, 403, 200], 'in incognito o con un altro browser non si rivota');
  const tel = []; for (let i = 0; i < 4; i++) tel.push(await voto('1.2.3.4', TEL)); assert.deepEqual(tel, [200, 200, 200, 403]);
  assert.deepEqual([await voto('2001:db8:1:2::1', PC), await voto('2001:0db8:1:2:aaaa:bbbb:cccc:dddd', PC), await voto('2001:db8:1:3::1', PC)], [200, 403, 200], 'IPv6: conta la rete di casa');
  assert.deepEqual((await leggiVoti(db)).m1, { '-1': 3, 0: 7 });
  assert.ok(!JSON.stringify(await righe('votanti')).includes('1.2.3') && (await righe('votanti')).every((r) => /^[0-9a-f]{64}$/.test(r.impronta)));
  await pulisciVotanti(db, ADESSO, finto); assert.equal((await righe('votanti')).length, 5, 'ancora aperto: restano');
  attivo = { ...attivo, id: 'm2' }; assert.equal(await voto('1.2.3.4', PC), 200, 'un altro sondaggio riparte da zero');
  await pulisciVotanti(db, ADESSO, finto); assert.deepEqual([(await righe('votanti')).map((r) => r.messaggio), (await righe('votanti_sale')).map((r) => r.messaggio)], [['m2'], ['m2']]);
  await assert.rejects(pulisciVotanti(db, ADESSO, async () => new Response(null, { status: 500 }))); assert.equal((await righe('votanti')).length, 1, 'senza risposta non si cancella niente');
  attivo = null; await pulisciVotanti(db, ADESSO, finto); assert.deepEqual([await righe('votanti'), await righe('votanti_sale')], [[], []]);
});
