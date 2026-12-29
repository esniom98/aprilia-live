// Il pannello admin sul server di Cloudflare: controlla chi entra, dà i file da leggere e scrive le modifiche.
import { chiEntra, entraCon, esci } from './accesso.mjs';
import { archivio, FILE } from './archivio.mjs';
import { OPERAZIONI, Errore } from './modifiche.mjs';
import { leggiTotali, leggiAdesso } from './totali.mjs';

const SICUREZZA = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' https: data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin',
  'strict-transport-security': 'max-age=31536000', 'cache-control': 'no-store'
};
const conSicurezza = (r) => { const n = new Response(r.body, r); for (const [k, v] of Object.entries(SICUREZZA)) n.headers.set(k, v); return n; };
const json = (dati, status = 200) => new Response(JSON.stringify(dati), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const vaiA = (dove, altre = {}) => new Response(null, { status: 303, headers: { location: dove, ...altre } });
// Quello che serve alla pagina per entrare: l'unica cosa visibile a tutti
const PER_ENTRARE = ['/pannello.css', '/manrope.woff2', '/icona.png'];

/** La pagina con email e password, e l'uscita. */
async function accesso(richiesta, env, url, adesso) {
  if (richiesta.method === 'POST') {
    if (richiesta.headers.get('origin') !== url.origin) return json({ errore: 'Non permesso' }, 403);
    if (url.pathname === '/esci') return vaiA('/entra', { 'set-cookie': await esci(richiesta, env) });
    const corpo = await richiesta.text(), dati = new URLSearchParams(corpo.length > 2000 ? '' : corpo);
    const esito = await entraCon(richiesta, env, { email: dati.get('email'), password: dati.get('password') }, { adesso });
    if (esito.cookie) return vaiA('/', { 'set-cookie': esito.cookie });
    const pagina = await (await env.PAGINE.fetch(new Request(`${url.origin}/entra`))).text();
    return new Response(pagina.replace('<!--errore-->', `<p class="errore" role="alert">${esito.errore}</p>`), { status: esito.stato, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  return url.pathname === '/entra' && ['GET', 'HEAD'].includes(richiesta.method) ? env.PAGINE.fetch(richiesta) : json({ errore: 'Non permesso' }, 405);
}

export async function rispondi(richiesta, env, { fetchFn = fetch, adesso = Date.now(), entra = chiEntra } = {}) {
  const url = new URL(richiesta.url);
  if (url.pathname === '/entra' || url.pathname === '/esci') return accesso(richiesta, env, url, adesso);
  const lettura = ['GET', 'HEAD'].includes(richiesta.method);
  if (lettura && PER_ENTRARE.includes(url.pathname)) return env.PAGINE.fetch(richiesta);
  if (!await entra(richiesta, env, { adesso })) return lettura && url.pathname === '/' ? vaiA('/entra') : json({ errore: 'Devi entrare di nuovo' }, 403);
  if (!url.pathname.startsWith('/api/')) return lettura ? env.PAGINE.fetch(richiesta) : json({ errore: 'Non permesso' }, 405);

  const [, , cosa, nome] = url.pathname.split('/');
  if (richiesta.method === 'GET') {
    if (cosa === 'file' && Object.hasOwn(FILE, nome ?? '')) return new Response(await archivio(env, fetchFn).leggi(nome), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    if (cosa === 'conteggi') return json(await leggiTotali(env.CONTEGGI, adesso));
    if (cosa === 'adesso') return json(await leggiAdesso(env.CONTEGGI, adesso));
    if (cosa === 'sicurezza') return json({ progetto: env.GITHUB_REPO, righe: (await env.CONTEGGI.prepare('SELECT cosa, esito, data, controllato FROM sicurezza').all()).results });
    return json({ errore: 'Non trovato' }, 404);
  }
  if (richiesta.method !== 'POST' || cosa !== 'salva') return json({ errore: 'Non permesso' }, 405);
  // Una modifica parte solo dalla pagina del pannello, mai da un altro sito
  if (richiesta.headers.get('origin') !== url.origin || !richiesta.headers.get('content-type')?.startsWith('application/json')) return json({ errore: 'Non permesso' }, 403);
  const corpo = await richiesta.text();
  if (corpo.length > 20000) return json({ errore: 'Testo troppo lungo' }, 413);
  try {
    let dati; try { dati = JSON.parse(corpo); } catch { throw new Errore('Richiesta non valida'); }
    if (!Object.hasOwn(OPERAZIONI, dati?.operazione ?? '')) throw new Errore('Operazione sconosciuta');
    const { file, frase, modifica } = await OPERAZIONI[dati.operazione](dati, { fetchFn, adesso });
    return json({ file, dati: await archivio(env, fetchFn).cambia(file, modifica, frase) });
  } catch (e) {
    if (e instanceof Errore) return json({ errore: e.message }, 400);
    throw e;
  }
}

export default {
  async fetch(richiesta, env) {
    try { return conSicurezza(await rispondi(richiesta, env)); } catch (e) {
      console.error(e);
      return conSicurezza(json({ errore: 'Il pannello non riesce a rispondere. Riprova tra poco' }, 502));
    }
  }
};
