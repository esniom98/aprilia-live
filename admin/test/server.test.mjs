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
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
async function squadra() {
  const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k1' }, nome = `s${Math.random().toString(36).slice(2)}`;
  const firma = async (dati, testa = { alg: 'RS256', kid: 'k1' }) => { const t = `${b64(testa)}.${b64(dati)}`; return `${t}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, Buffer.from(t))).toString('base64url')}`; };
  const buono = { iss: `https://${nome}.cloudflareaccess.com`, aud: ['pannello'], email: 'Admin@Esempio.it', exp: ADESSO / 1000 + 60, nbf: ADESSO / 1000 - 60 };
  const entra = (token, altro = {}) => chiEntra(new Request(CASA, { headers: token ? { 'cf-access-jwt-assertion': token } : {} }), { ACCESSO_SQUADRA: nome, ACCESSO_AUD: 'pannello', ADMIN_EMAIL: 'admin@esempio.it', ...altro }, { adesso: ADESSO, fetchFn: async () => Response.json({ keys: [jwk] }) });
  return { firma, buono, entra };
}
test('entra solo l\'admin con un lasciapassare firmato, valido e per questo pannello', async () => {
  const { firma, buono, entra } = await squadra(), altra = await squadra();
  assert.equal(await entra(await firma(buono)), 'admin@esempio.it');
  assert.equal(await entra(null), null);
  assert.equal(await entra('a.b.c'), null);
  for (const male of [{ email: 'altro@esempio.it' }, { email: undefined }, { aud: ['altro'] }, { iss: 'https://finto.cloudflareaccess.com' }, { exp: ADESSO / 1000 - 1 }, { exp: undefined }, { nbf: ADESSO / 1000 + 600 }]) assert.equal(await entra(await firma({ ...buono, ...male })), null, JSON.stringify(male));
  assert.equal(await entra(await altra.firma(buono)), null, 'firma di un altro');
  assert.equal(await entra(await firma(buono, { alg: 'none', kid: 'k1' })), null);
  const [t, , f] = (await firma(buono)).split('.');
  assert.equal(await entra(`${t}.${b64({ ...buono, exp: buono.exp + 9999 })}.${f}`), null, 'dati cambiati dopo la firma');
  for (const manca of ['ACCESSO_AUD', 'ACCESSO_SQUADRA', 'ADMIN_EMAIL']) assert.equal(await entra(await firma(buono), { [manca]: '' }), null, `senza ${manca} non entra nessuno`);
});
test('senza accesso non si vede niente: né pagine, né dati, né salvataggi', async () => {
  const gh = vuote();
  for (const [via, metodo] of [['/', 'GET'], ['/js/main.js', 'GET'], ['/api/file/siti', 'GET'], ['/api/conteggi', 'GET'], ['/api/salva', 'POST']]) assert.equal((await rispondi(new Request(CASA + via, { method: metodo }), env, { fetchFn: gh.fetchFn })).status, 403, via);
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
  const db = databaseFinto(), s = { tipo: 'iphone', versione: '0.20.0', oggi: true, settimana: true, mese: true, nuova: true, aperture: 2, schede: { bus: 3, altro: 9 }, giornali: { 'Studio 93': 1, Finto: 5 }, nonTrovate: ['Veterinario', '3331234567', 'x'] };
  await somma(db, righeDa(s, ADESSO, ['Studio 93']), ADESSO);
  await somma(db, righeDa({ tipo: 'iphone', oggi: false, aperture: 1, schede: { bus: 1 } }, ADESSO), ADESSO);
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
test('conteggi: una ricerca si vede solo dalla terza volta, le altre si cancellano dopo una settimana', async () => {
  const db = databaseFinto(), cerca = (t, quando) => somma(db, righeDa({ tipo: 'apk', nonTrovate: [t] }, quando), quando), viste = async (q) => (await leggiTotali(db, q)).righe.filter((r) => r.voce === 'non_trovata').map((r) => r.chiave);
  for (let i = 0; i < 3; i++) await cerca('mercato', ADESSO);
  await cerca('Mario Rossi', ADESSO);
  assert.deepEqual(await viste(ADESSO), ['mercato']);
  await cerca('altro', ADESSO + 7 * 864e5);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM totali WHERE chiave = 'mario rossi'").first()).n, 0);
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
