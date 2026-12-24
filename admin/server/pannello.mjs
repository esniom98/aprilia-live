// Il pannello admin sul server di Cloudflare: controlla chi entra, dà i file da leggere e scrive le modifiche.
import { chiEntra } from './accesso.mjs';
import { archivio, FILE } from './archivio.mjs';
import { OPERAZIONI, Errore } from './modifiche.mjs';
import { leggiTotali } from './totali.mjs';

const SICUREZZA = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' https: data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  'strict-transport-security': 'max-age=31536000', 'cache-control': 'no-store'
};
const conSicurezza = (r) => { const n = new Response(r.body, r); for (const [k, v] of Object.entries(SICUREZZA)) n.headers.set(k, v); return n; };
const json = (dati, status = 200) => new Response(JSON.stringify(dati), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function rispondi(richiesta, env, { fetchFn = fetch, adesso = Date.now(), entra = chiEntra } = {}) {
  const url = new URL(richiesta.url);
  if (!await entra(richiesta, env, { fetchFn, adesso })) return url.pathname.startsWith('/api/') ? json({ errore: 'Devi entrare di nuovo' }, 403) : new Response('Accesso riservato', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (!url.pathname.startsWith('/api/')) return richiesta.method === 'GET' || richiesta.method === 'HEAD' ? env.PAGINE.fetch(richiesta) : json({ errore: 'Non permesso' }, 405);

  const [, , cosa, nome] = url.pathname.split('/');
  if (richiesta.method === 'GET') {
    if (cosa === 'file' && Object.hasOwn(FILE, nome ?? '')) return new Response(await archivio(env, fetchFn).leggi(nome), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    if (cosa === 'conteggi') return json(await leggiTotali(env.CONTEGGI, adesso));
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
      return conSicurezza(json({ errore: 'Non riesco a parlare con GitHub. Riprova tra poco' }, 502));
    }
  }
};
