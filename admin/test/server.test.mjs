// Accesso, salvataggi e conteggi del pannello.
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { rispondi } from '../server/pannello.mjs';
import { ORIGINE_APP, dispositivo } from '../server/impronta.mjs';
import { chiEntra } from '../server/accesso.mjs';
import { conta } from '../server/conta.mjs';
import { righeDa, somma, presenza, leggiTotali, leggiAdesso, chiudiGiornata, provenienza, senzaScherzi } from '../server/totali.mjs';
import { apertura, momento } from '../../app/js/presenze.js';
import { githubFinto, databaseFinto } from './finti.mjs';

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
test('separa, unisci e annulla', async () => {
  const gh = vuote(), scelte = async (x) => Object.fromEntries(Object.entries((await salva(gh, x)).dati.notizie).map(([k, { quando, ...c }]) => [k, c]));
  assert.deepEqual(await scelte({ operazione: 'unisci', id: A, con: B }), { [A]: { unitaA: B } });
  assert.deepEqual(await scelte({ operazione: 'unisci', id: B, con: A }), { [B]: { unitaA: A } }, 'mai in cerchio');
  assert.deepEqual(await scelte({ operazione: 'separa', id: A }), { [A]: { separata: true } }, 'separare scioglie l\'unione');
  assert.deepEqual(await scelte({ operazione: 'unisci', id: C, con: A }), { [C]: { unitaA: A } });
  assert.deepEqual(await scelte({ operazione: 'annullaUnione', ids: [A, C] }), {});
  assert.equal((await salva(gh, { operazione: 'unisci', id: A, con: A })).codice, 400);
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

// ---------- Google e link ----------
const CODICI = { GOOGLE_CLIENT_ID: 'mio-id', GOOGLE_CLIENT_SECRET: 'mio-segreto' };
/** Google finto: segna le richieste e risponde come quello vero. */
function googleFinto({ siti = ['sc-domain:aprilialive.it'], chiave = {}, stato = 200 } = {}) {
  const richieste = [];
  return { richieste, async fetchFn(u, o = {}) {
    richieste.push([u, o]);
    if (u.endsWith('/token')) return Response.json(chiave.error ? chiave : { access_token: 'breve', refresh_token: 'lunga', scope: 'https://www.googleapis.com/auth/webmasters.readonly', ...chiave }, { status: chiave.error ? 400 : 200 });
    if (u.endsWith('/revoke')) return new Response('');
    if (u.endsWith('sitemap.xml')) return new Response('<loc>https://aprilialive.it/</loc><loc>https://aprilialive.it/farmacie</loc><loc>https://aprilialive.it/bus</loc><loc>https://altro.it/</loc>');
    if (stato !== 200) return new Response('{}', { status: stato });
    if (u.endsWith('/sites')) return Response.json({ siteEntry: siti.map((siteUrl) => ({ siteUrl, permissionLevel: 'siteOwner' })) });
    const corpo = JSON.parse(o.body);
    if (corpo.inspectionUrl) return corpo.inspectionUrl.endsWith('bus') ? new Response('', { status: 500 }) : Response.json({ inspectionResult: { indexStatusResult: { verdict: corpo.inspectionUrl.endsWith('farmacie') ? 'NEUTRAL' : 'PASS' } } });
    if (corpo.dimensions[0] === 'date') return Response.json({ rows: [{ keys: ['2026-12-22'], clicks: 3, impressions: 30, position: 5 }, { keys: ['2026-12-21'], clicks: 1, impressions: 10, position: 9 }] });
    return Response.json({ rows: [{ keys: [corpo.dimensions[0] === 'page' ? 'https://aprilialive.it/farmacie' : 'farmacia aprilia'], clicks: 2, impressions: 20, position: 4 }] });
  } };
}
const conGoogle = (altro) => ({ ...env, ...CODICI, CONTEGGI: databaseFinto(), ...altro });
const manda = async (e, g, azione, { origin = CASA } = {}) => { const r = await rispondi(new Request(`${CASA}/api/google`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ azione }) }), e, { fetchFn: g.fetchFn, adesso: ADESSO, entra: async () => 'x' }); return { codice: r.status, ...(await r.json()) }; };
const torna = (e, g, via, { adesso = ADESSO, entra = async () => 'x' } = {}) => rispondi(new Request(`${CASA}/google/ritorno?${new URLSearchParams(via)}`), e, { fetchFn: g.fetchFn, adesso, entra });
const guarda = async (e) => (await rispondi(new Request(`${CASA}/api/google`), e, { entra: async () => 'x' })).json();
const collegato = async (g, e = conGoogle()) => { const state = new URL((await manda(e, g, 'collega')).vai).searchParams.get('state'); await torna(e, g, { state, code: 'abc' }); return e; };

test('google: ci si collega in sola lettura, solo se l\'ha chiesto il pannello e una volta sola', async () => {
  const e = conGoogle(), g = googleFinto(), vai = new URL((await manda(e, g, 'collega')).vai), state = vai.searchParams.get('state');
  assert.deepEqual([vai.origin, vai.searchParams.get('scope'), vai.searchParams.get('redirect_uri'), vai.searchParams.get('access_type')], ['https://accounts.google.com', 'https://www.googleapis.com/auth/webmasters.readonly', `${CASA}/google/ritorno`, 'offline']);
  assert.ok(!vai.href.includes('mio-segreto'));
  await torna(e, g, { state: 'f'.repeat(64), code: 'abc' }); await torna(e, g, { state, code: 'abc' }, { adesso: ADESSO + 11 * 60e3 });
  assert.equal((await torna(e, g, { state, code: 'abc' }, { entra: async () => null })).headers.get('location'), '/entra', 'chi non è entrato');
  assert.equal(g.richieste.length, 0);
  const r = await torna(e, g, { state, code: 'abc' });
  assert.deepEqual([r.status, r.headers.get('location'), (await guarda(e)).collegato], [303, '/#google/ricerche', true]);
  await torna(e, g, { state, code: 'abc' });
  assert.equal(g.richieste.length, 1, 'il codice vale una volta');
  assert.ok(!JSON.stringify(await guarda(e)).includes('lunga'), 'la chiave non esce mai');
  assert.equal((await manda(e, g, 'scollega', { origin: 'https://altro.it' })).codice, 403);
  assert.equal((await manda(e, g, 'boh')).codice, 400);
  await manda(e, g, 'scollega');
  assert.match(g.richieste.at(-1)[0], /revoke$/); assert.equal((await guarda(e)).collegato, false);
});
test('google: senza codici, senza permesso o con l\'account sbagliato lo dice', async () => {
  const spento = conGoogle({ GOOGLE_CLIENT_SECRET: undefined });
  assert.equal((await guarda(spento)).pronto, false); assert.equal((await manda(spento, googleFinto(), 'collega')).codice, 400);
  const no = conGoogle(), g = googleFinto(), state = new URL((await manda(no, g, 'collega')).vai).searchParams.get('state');
  await torna(no, g, { state, error: 'access_denied' }); assert.match((await guarda(no)).errore, /permesso/);
  assert.match((await guarda(await collegato(googleFinto({ chiave: { scope: 'altro' } })))).errore, /spunta/);
  const altro = googleFinto({ siti: ['sc-domain:altro.it'] }), e = await collegato(altro), dopo = await manda(e, altro, 'aggiorna');
  assert.match(dopo.errore, /non c'è aprilialive/); assert.equal(dopo.collegato, false);
});
test('google: i numeri si leggono, e se qualcosa non va restano quelli di prima', async () => {
  const g = googleFinto(), e = await collegato(g), { dati, errore } = await manda(e, g, 'aggiorna');
  assert.equal(errore, null);
  assert.deepEqual([dati.fine, dati.giorni, dati.indice], ['2026-12-22', [['2026-12-21', 1, 10, 9], ['2026-12-22', 3, 30, 5]], [['/', true], ['/farmacie', false], ['/bus', null]]]);
  assert.deepEqual(dati.periodi[28], { ricerche: [['farmacia aprilia', 2, 20, 4]], pagine: [['https://aprilialive.it/farmacie', 2, 20, 4]] });
  assert.ok(g.richieste.length < 45, 'Cloudflare ne permette 50');
  const giu = await manda(e, googleFinto({ stato: 500 }), 'aggiorna'); assert.deepEqual([giu.collegato, giu.dati.fine, /riprovo/.test(giu.errore)], [true, '2026-12-22', true]);
  assert.match((await manda(e, googleFinto({ stato: 403 }), 'aggiorna')).errore, /API/);
  const via = await manda(e, googleFinto({ chiave: { error: 'invalid_grant' } }), 'aggiorna'); assert.deepEqual([via.collegato, !!via.dati, /Collega di nuovo/.test(via.errore)], [false, true, true]);
});
test('arrivi: solo il nome del sito, mai la pagina; le notizie condivise si contano', async () => {
  for (const [da, nome] of [['l.facebook.com', 'Facebook'], ['app:com.facebook.katana', 'Facebook'], ['www.google.it', 'Google'], ['google.co.uk', 'Google'], ['mail.google.com', 'Gmail'], ['www.studio93.it', 'studio93.it'], ['t.co', 'X'], ['finto-facebook.com.truffa.it', 'finto-facebook.com.truffa.it'], ['app:com.boh', 'sconosciuto'], ['https://x.it/a?nome=mario', 'sconosciuto'], ['aprilialive.it', 'sconosciuto'], ['192.168.1.1', 'sconosciuto'], [{}, 'sconosciuto']]) assert.equal(provenienza(da), nome, String(da));
  const chiavi = (s) => righeDa(s, ADESSO).filter((r) => ['arrivo', 'condivisa'].includes(r[1])).map((r) => r.slice(1, 3));
  assert.deepEqual(chiavi({ tipo: 'sito-telefono', aperture: 1, da: 'blog.it' }), [['arrivo', 'blog.it']]);
  assert.deepEqual(chiavi({ tipo: 'apk', aperture: 1, da: 'blog.it' }), []); assert.deepEqual(chiavi({ tipo: 'sito-telefono', aperture: 1 }), []);
  assert.deepEqual(chiavi({ condivisa: A, da: '' }), [['condivisa', A], ['arrivo', 'condivisa']]); assert.deepEqual(chiavi({ condivisa: '<b>', da: '' }), []);
});
test('arrivi: chi inventa nomi non riempie l\'archivio, e dopo 90 giorni si cancellano', async () => {
  const db = databaseFinto(), manda = async (da) => somma(db, await senzaScherzi(db, righeDa({ tipo: 'sito-telefono', da }, ADESSO)));
  await manda('blog.it'); for (let i = 0; i < 310; i++) await manda(`sito${i}.it`); await manda('blog.it');
  const righe = (await leggiTotali(db, ADESSO)).righe.filter((r) => r.voce === 'arrivo');
  assert.deepEqual([righe.length, righe.find((r) => r.chiave === 'blog.it').numero], [300, 2]);
  assert.equal((await leggiTotali(db, ADESSO + 80 * 864e5)).righe.length, 300);
  await chiudiGiornata(db, ADESSO + 91 * 864e5);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM totali WHERE voce = 'arrivo'").first()).n, 0);
});
