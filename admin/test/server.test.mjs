// Accesso, salvataggi e conteggi del pannello.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rispondi } from '../server/pannello.mjs';
import { chiEntra } from '../server/accesso.mjs';
import { conta } from '../server/conta.mjs';
import { righeDa, somma, leggiTotali, lunedi } from '../server/totali.mjs';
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
const conAccesso = (altro = {}) => ({ ...env, ADMIN_EMAIL: 'admin@esempio.it', ADMIN_PASSWORD: PASSWORD, CONTEGGI: databaseFinto(), PAGINE: { fetch: async () => new Response('<!--errore-->') }, ...altro });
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
test('senza accesso si vede solo la pagina per entrare', async () => {
  const gh = vuote(), e = conAccesso(), stato = async (via, method = 'GET') => (await rispondi(new Request(CASA + via, { method }), e, { fetchFn: gh.fetchFn })).status;
  assert.equal(await stato('/'), 303);
  for (const via of ['/entra', '/pannello.css', '/manrope.woff2', '/icona.png']) assert.equal(await stato(via), 200, via);
  for (const [via, metodo] of [['/index.html'], ['/js/main.js'], ['/api/file/siti'], ['/api/conteggi'], ['/api/sicurezza'], ['/api/salva', 'POST'], ['/pannello.css', 'POST']]) assert.equal(await stato(via, metodo), 403, via);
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
  const db = databaseFinto(), s = { tipo: 'iphone', versione: '0.20.0', oggi: true, settimana: true, mese: true, nuova: true, aperture: 2, schede: { bus: 3, altro: 9 }, giornali: { 'Studio 93': 1, Finto: 5 } };
  await somma(db, righeDa(s, ADESSO, ['Studio 93']));
  await somma(db, righeDa({ tipo: 'iphone', oggi: false, aperture: 1, schede: { bus: 1 } }, ADESSO));
  const { righe, nuoveDaSempre, dal } = await leggiTotali(db, ADESSO), n = (voce, chiave) => righe.filter((r) => r.voce === voce && r.chiave === chiave).reduce((t, r) => t + r.numero, 0);
  assert.equal(dal, '2026-12-24');
  assert.deepEqual([n('persone', 'iphone'), n('aperture', 'tutte'), n('scheda', 'bus'), n('scheda', 'altro'), n('giornale', 'Studio 93'), n('giornale', 'Finto'), n('fascia', 'pomeriggio')], [1, 3, 4, 0, 1, 0, 3]);
  assert.equal(righe.find((r) => r.voce === 'persone_settimana').giorno, '2026-12-21');
  assert.equal(righe.find((r) => r.voce === 'persone_mese').giorno, '2026-12-01');
  assert.deepEqual(nuoveDaSempre.map((r) => ({ ...r })), [{ chiave: 'iphone', numero: 1 }]);
  assert.deepEqual(righeDa({ tipo: 'boh', aperture: 1 }, ADESSO), []);
  assert.equal(righeDa({ tipo: 'apk', aperture: 1e9 }, ADESSO)[0][4], 50);
  assert.equal(lunedi('2026-12-27'), '2026-12-21');
});
test('conteggi: le parole cercate non si salvano, nemmeno se una versione vecchia le manda', () => {
  assert.deepEqual(righeDa({ tipo: 'apk', nonTrovate: ['Mario Rossi'] }, ADESSO), []);
});
test('conteggi: solo dall\'app e dal sito, solo segnali piccoli e leggibili', async () => {
  const db = databaseFinto(), manda = (corpo, origin, method = 'POST') => conta(new Request('https://conta.aprilialive.it/', { method, headers: origin ? { origin } : {}, ...(method === 'POST' && { body: corpo }) }), { CONTEGGI: db }, ADESSO).then((r) => r.status);
  const buono = JSON.stringify({ tipo: 'apk', oggi: true });
  assert.equal(await manda(buono, 'https://aprilialive.it'), 204);
  assert.equal(await manda(buono, 'https://altro.it'), 404);
  assert.equal(await manda(buono), 404);
  assert.equal(await manda('', 'https://aprilialive.it', 'GET'), 404);
  assert.equal(await manda('{', 'https://aprilialive.it'), 400);
  assert.equal(await manda('null', 'https://aprilialive.it'), 204);
  assert.equal(await manda('x'.repeat(3000), 'https://aprilialive.it'), 413);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM totali').first()).n, 1);
});

test('dopo la divisione: impostazioni nel repository del codice, dati in quello pubblico', async () => {
  const visti = [];
  const fetchFn = async (url) => { visti.push(url); return new Response('{}'); };
  const { archivio } = await import('../server/archivio.mjs');
  const a = archivio({ GITHUB_REPO: 'esniom98/aprilia-live', GITHUB_REPO_CODICE: 'esniom98/aprilia-live-codice', GITHUB_TOKEN: 't' }, fetchFn);
  await a.leggi('correzioni'); await a.leggi('notizie'); await a.leggi('suggerimenti-siti');
  assert.match(visti[0], /repos\/esniom98\/aprilia-live-codice\/contents\/dati\/config\/correzioni\.json/);
  assert.match(visti[1], /repos\/esniom98\/aprilia-live\/contents\/dati\/notizie\.json/);
  assert.match(visti[2], /repos\/esniom98\/aprilia-live-codice\/contents\/dati\/suggerimenti-siti\.json/);
  const prima = []; await archivio({ GITHUB_REPO: 'x/y', GITHUB_TOKEN: 't' }, async (u) => { prima.push(u); return new Response('{}'); }).leggi('siti');
  assert.match(prima[0], /repos\/x\/y\/contents\/dati\/config\/siti\.json/);
});
