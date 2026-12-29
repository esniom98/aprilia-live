// Il riepilogo di Google Search Console: collegamento con l'account dell'admin (sola lettura) e lettura dei numeri, una volta al giorno.
// I segreti GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET stanno solo su Cloudflare. Il permesso e i numeri stanno nell'archivio privato, mai su GitHub.
import { Errore } from './modifiche.mjs';

const PERMESSO = 'https://www.googleapis.com/auth/webmasters.readonly';
const API = 'https://www.googleapis.com/webmasters/v3', ISPEZIONE = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', CHIAVI = 'https://oauth2.googleapis.com';
const SITO = 'https://aprilialive.it', PROPRIETA = ['sc-domain:aprilialive.it', `${SITO}/`];
export const PERIODI = [7, 28, 90];
const RIGHE = 20, PAGINE_MASSIME = 30, INSIEME = 5; // Cloudflare gratis permette 50 richieste per giro
const MINUTI_RICHIESTA = 10;

const sposta = (giorno, n) => new Date(Date.parse(`${giorno}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const esadecimale = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const impronta = async (t) => esadecimale(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const ritorno = (url) => `${url.origin}/google/ritorno`;
const pronto = (env) => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

const leggi = (db, cosa) => db.prepare('SELECT valore, quando FROM google WHERE cosa = ?').bind(cosa).first();
const scrivi = (db, cosa, valore, quando) => db.prepare('INSERT INTO google (cosa, valore, quando) VALUES (?, ?, ?) ON CONFLICT (cosa) DO UPDATE SET valore = excluded.valore, quando = excluded.quando').bind(cosa, valore, quando).run();
const togli = (db, ...cose) => db.batch(cose.map((c) => db.prepare('DELETE FROM google WHERE cosa = ?').bind(c)));

/** Un errore da mostrare all'admin. scollegato: il permesso non vale più e va ridato. */
class ErroreGoogle extends Errore { constructor(frase, scollegato = false) { super(frase); this.scollegato = scollegato; } }

/** Quello che vede il pannello: mai la chiave. */
export async function leggiGoogle(env) {
  const db = env.CONTEGGI, [chiave, dati, errore] = await Promise.all(['chiave', 'dati', 'errore'].map((c) => leggi(db, c)));
  return { pronto: pronto(env), collegato: pronto(env) && !!chiave, dati: dati ? { ...JSON.parse(dati.valore), letto: dati.quando } : null, errore: errore?.valore ?? null };
}

/** L'indirizzo di Google dove dare il permesso. Il codice 'state' vale dieci minuti e una volta sola. */
export async function collega(env, url, adesso) {
  if (!pronto(env)) throw new ErroreGoogle('Mancano i due codici di Google nei segreti di GitHub');
  const codice = esadecimale(crypto.getRandomValues(new Uint8Array(32)));
  await scrivi(env.CONTEGGI, 'richiesta', await impronta(codice), adesso + MINUTI_RICHIESTA * 60e3);
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: ritorno(url), response_type: 'code', scope: PERMESSO, access_type: 'offline', prompt: 'consent', state: codice })}`;
}

async function chiediChiave(env, valori, fetchFn) {
  const r = await fetchFn(`${CHIAVI}/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, ...valori }).toString() });
  const corpo = await r.json().catch(() => ({}));
  if (r.ok && corpo.access_token) return corpo;
  if (corpo.error === 'invalid_grant') throw new ErroreGoogle('Il permesso di Google non vale più. Collega di nuovo', true);
  if (corpo.error === 'invalid_client') throw new ErroreGoogle('I due codici di Google nei segreti di GitHub non sono giusti');
  throw new ErroreGoogle('Google non risponde, riprova più tardi');
}

/** Il ritorno da Google dopo il permesso. Vero se è collegato; se no la frase resta in 'errore'. */
export async function ritornoGoogle(env, url, { fetchFn, adesso }) {
  const db = env.CONTEGGI, richiesta = await leggi(db, 'richiesta'), stato = url.searchParams.get('state') ?? '';
  if (!pronto(env) || !richiesta || richiesta.quando < adesso || richiesta.valore !== await impronta(stato)) return false; // non l'ha chiesto il pannello
  await togli(db, 'richiesta', 'errore');
  try {
    if (!url.searchParams.get('code')) throw new ErroreGoogle('Non hai dato il permesso a Google');
    const c = await chiediChiave(env, { grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: ritorno(url) }, fetchFn);
    if (!c.refresh_token || !(c.scope ?? PERMESSO).split(' ').includes(PERMESSO)) throw new ErroreGoogle('Manca il permesso di leggere Search Console. Collega di nuovo e lascia la spunta');
    await scrivi(db, 'chiave', c.refresh_token, adesso);
    return true;
  } catch (e) { await segnaErrore(db, e, adesso); return false; }
}

async function segnaErrore(db, e, adesso) {
  if (!(e instanceof ErroreGoogle)) console.error(e);
  if (e.scollegato) await togli(db, 'chiave');
  await scrivi(db, 'errore', e instanceof ErroreGoogle ? e.message : 'Non riesco a leggere i numeri di Google, riprovo domani', adesso);
}

/** Toglie il collegamento qui e, se risponde, anche nell'account Google. */
export async function scollega(env, fetchFn) {
  const chiave = await leggi(env.CONTEGGI, 'chiave');
  await togli(env.CONTEGGI, 'chiave', 'dati', 'errore', 'richiesta');
  if (chiave) await fetchFn(`${CHIAVI}/revoke`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: chiave.valore }).toString() }).catch(() => null);
}

/** Rilegge tutto da Google. Se qualcosa non va restano i numeri di prima, con la frase dell'errore. */
export async function aggiornaGoogle(env, { fetchFn = fetch, adesso = Date.now() } = {}) {
  const db = env.CONTEGGI, chiave = await leggi(db, 'chiave');
  if (!pronto(env) || !chiave) return;
  try {
    const { access_token } = await chiediChiave(env, { grant_type: 'refresh_token', refresh_token: chiave.valore }, fetchFn);
    const chiedi = async (via, corpo) => {
      const r = await fetchFn(via, { method: corpo ? 'POST' : 'GET', headers: { authorization: `Bearer ${access_token}`, ...(corpo && { 'content-type': 'application/json' }) }, ...(corpo && { body: JSON.stringify(corpo) }) });
      if (r.status === 403) throw new ErroreGoogle('Google non fa leggere Search Console: controlla che nel progetto di Google sia accesa la "Google Search Console API"');
      if (!r.ok) throw new ErroreGoogle('Google non risponde, riprovo domani');
      return r.json();
    };
    await scrivi(db, 'dati', JSON.stringify(await riepilogo(chiedi, fetchFn, adesso)), adesso);
    await togli(db, 'errore');
  } catch (e) { await segnaErrore(db, e, adesso); }
}

async function riepilogo(chiedi, fetchFn, adesso) {
  const siti = ((await chiedi(`${API}/sites`)).siteEntry ?? []).filter((s) => s.permissionLevel !== 'siteUnverifiedUser').map((s) => s.siteUrl);
  const sito = PROPRIETA.find((p) => siti.includes(p));
  if (!sito) throw new ErroreGoogle('In questo account Google non c\'è aprilialive.it. Collega l\'account che usi per Search Console', true);
  const cerca = async (corpo) => (await chiedi(`${API}/sites/${encodeURIComponent(sito)}/searchAnalytics/query`, corpo)).rows ?? [];
  const oggi = new Date(adesso).toISOString().slice(0, 10);
  // il doppio del periodo più lungo, per il confronto con quello prima: [giorno, visite, comparse, posizione]
  const giorni = (await cerca({ startDate: sposta(oggi, -2 * PERIODI.at(-1) - 5), endDate: oggi, dimensions: ['date'], rowLimit: 400 })).map((r) => [r.keys[0], r.clicks, r.impressions, r.position]).sort((a, b) => a[0].localeCompare(b[0]));
  const fine = giorni.at(-1)?.[0] ?? sposta(oggi, -3); // Google arriva fino a due o tre giorni fa
  const classifica = async (dimensione, n) => (await cerca({ startDate: sposta(fine, 1 - n), endDate: fine, dimensions: [dimensione], rowLimit: RIGHE })).map((r) => [r.keys[0], r.clicks, r.impressions, r.position]);
  const periodi = Object.fromEntries(await Promise.all(PERIODI.map(async (n) => { const [ricerche, pagine] = await Promise.all([classifica('query', n), classifica('page', n)]); return [n, { ricerche, pagine }]; })));
  return { fine, giorni, periodi, indice: await paginePresenti(chiedi, fetchFn, sito) };
}

/** Le pagine della mappa del sito e se sono su Google: [[via, true | false | null]]; null = non si sa. */
async function paginePresenti(chiedi, fetchFn, siteUrl) {
  const mappa = await fetchFn(`${SITO}/sitemap.xml`).then((r) => (r.ok ? r.text() : ''), () => '');
  const pagine = [...mappa.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(SITO)).slice(0, PAGINE_MASSIME), esiti = new Map(), fila = [...pagine];
  await Promise.all(Array.from({ length: INSIEME }, async () => {
    for (let u = fila.shift(); u; u = fila.shift()) {
      const verdetto = await chiedi(ISPEZIONE, { inspectionUrl: u, siteUrl, languageCode: 'it' }).then((r) => r.inspectionResult?.indexStatusResult?.verdict, () => null);
      esiti.set(u, verdetto ? verdetto === 'PASS' : null);
    }
  }));
  return pagine.map((u) => [u.slice(SITO.length) || '/', esiti.get(u)]);
}
