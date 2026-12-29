// Accesso, salvataggi e conteggi del pannello.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rispondi } from '../server/pannello.mjs';
import { chiEntra } from '../server/accesso.mjs';
import { conta } from '../server/conta.mjs';
import { righeDa, somma, leggiTotali, leggiAdesso, chiudiGiornata, lunedi } from '../server/totali.mjs';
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
test('app in uso: ogni dispositivo conta una volta, nel giorno in cui l\'ha aperta l\'ultima volta', async () => {
  const db = databaseFinto(), giorno = (n) => ADESSO + n * 864e5, iso = (n) => new Date(giorno(n)).toISOString().slice(0, 10);
  const apre = (n, prima, tipo = 'iphone', altro = {}) => somma(db, righeDa({ tipo, oggi: true, prima, ...altro }, giorno(n)));
  const conta = async (n) => { const { inUso, ferme, sparite, tipi } = (await leggiTotali(db, giorno(n))).dispositivi; return [inUso, ferme, sparite, tipi]; };
  await apre(0, null); await apre(0, null, 'apk'); await apre(0, null, 'sito-computer');
  await apre(0, undefined, 'apk'); // una versione vecchia, che non dice quando l'ha aperta prima: non entra
  await apre(3, { giorno: iso(0), tipo: 'iphone' });
  assert.deepEqual(await conta(3), [2, 0, 0, { iphone: 1, apk: 1 }]);
  assert.deepEqual(await conta(31), [1, 1, 0, { iphone: 1 }]);
  assert.deepEqual(await conta(91), [0, 1, 1, {}]);
  await apre(100, { giorno: iso(3), tipo: 'iphone' }, 'android');
  assert.deepEqual(await conta(100), [1, 0, 1, { android: 1 }], 'torna in uso, anche se ha cambiato modo di installarla');
  for (const male of [{ giorno: iso(200), tipo: 'apk' }, { giorno: 'x', tipo: 'apk' }, { giorno: iso(0), tipo: 'boh' }, 'x', { giorno: iso(50), tipo: 'apk' }]) await apre(100, male, 'computer');
  assert.equal((await conta(100))[2], 1, 'un giorno sbagliato non toglie nessuno');
  await chiudiGiornata(db, giorno(100)); await chiudiGiornata(db, giorno(100));
  assert.deepEqual((await leggiTotali(db, giorno(101))).inUso.map((r) => ({ ...r })), [{ giorno: iso(100), numero: 6 }]);
});
test('chi c\'è adesso: i segnali dell\'ultimo minuto intero, e si tiene un giorno', async () => {
  const db = databaseFinto(), manda = (tipo, ms) => conta(new Request('https://conta.aprilialive.it/', { method: 'POST', headers: { origin: 'https://aprilialive.it' }, body: JSON.stringify({ tipo, adesso: true }) }), { CONTEGGI: db }, ms);
  for (const t of ['apk', 'apk', 'iphone', 'boh']) assert.equal((await manda(t, ADESSO)).status, 204);
  await manda('apk', ADESSO - 7 * 60e3);
  const a = await leggiAdesso(db, ADESSO + 60e3);
  assert.deepEqual([a.tipi, a.storia.length, a.storia.at(-1), a.storia.at(-2)], [{ apk: 2, iphone: 1 }, 24, 3, 1]);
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
