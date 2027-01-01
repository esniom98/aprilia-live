// Il pannello admin sul server di Cloudflare: controlla chi entra, dà i file da leggere e scrive le modifiche.
import { chiEntra, entraCon, esci, mandaLink, linkBuono, cambiaPassword, codiceValido } from './accesso.mjs';
import { chiediImpronta, entraConImpronta, leggiImpronte, cambiaImpronte } from './impronta.mjs';
import { archivio, FILE } from './archivio.mjs';
import { OPERAZIONI, Errore } from './modifiche.mjs';
import { leggiTotali, leggiAdesso } from './totali.mjs';
import { leggiVoti, leggiLetture } from './voti.mjs';

const SICUREZZA = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' https: data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin',
  'strict-transport-security': 'max-age=31536000', 'cache-control': 'no-store'
};
const conSicurezza = (r) => { const n = new Response(r.body, r); for (const [k, v] of Object.entries(SICUREZZA)) n.headers.set(k, v); return n; };
const json = (dati, status = 200) => new Response(JSON.stringify(dati), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const vaiA = (dove, altre = {}) => new Response(null, { status: 303, headers: { location: dove, ...altre } });
// Quello che serve alla pagina per entrare: l'unica cosa visibile a tutti
const PER_ENTRARE = ['/pannello.css', '/manrope.woff2', '/icona.png', '/js/entra.js', '/js/impronta.js', '/.well-known/assetlinks.json']; // l'ultimo lega il pannello all'app Android

// I file con la storia su GitHub. Le notizie non ci sono: il loro storico sta in correzioni.json, e si può annullare
const STORICO = ['messaggi', 'siti', 'siti-ignorati', 'distributori', 'pagine-google'];

// Le pagine per entrare, aperte a tutti
const PAGINE_ACCESSO = ['/entra', '/esci', '/dimenticata', '/nuova-password', '/impronta'];

/** Una pagina per entrare con una frase sopra i campi e, per la password nuova, il codice del link (già controllato: solo cifre e lettere). */
async function paginaCon(env, url, via, { errore, fatto, codice = '', stato = 200 }) {
  const pagina = await (await env.PAGINE.fetch(new Request(`${url.origin}${via}`))).text();
  const frase = errore ? `<p class="errore" role="alert">${errore}</p>` : fatto ? `<p class="fatto" role="status">${fatto}</p>` : '';
  return new Response(pagina.replace('<!--messaggio-->', frase).replace('name="codice" value=""', `name="codice" value="${codiceValido(codice) ? codice : ''}"`), { status: stato, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

/** Entrare, uscire e scegliere una password nuova. */
async function accesso(richiesta, env, url, adesso) {
  const via = url.pathname;
  if (richiesta.method === 'POST') {
    if (richiesta.headers.get('origin') !== url.origin) return json({ errore: 'Non permesso' }, 403);
    if (via === '/esci') return vaiA('/entra', { 'set-cookie': await esci(richiesta, env) });
    const corpo = await richiesta.text(), dati = Object.fromEntries(new URLSearchParams(corpo.length > 4000 ? '' : corpo));
    if (via === '/impronta') {
      let detto; try { detto = JSON.parse(corpo.length > 20000 ? '' : corpo); } catch { return json({ errore: 'Richiesta non valida' }, 400); }
      const { cookie, errore, stato } = await entraConImpronta(richiesta, env, url, detto ?? {}, adesso);
      if (!cookie) return json({ errore }, stato);
      const r = json({ fatto: true }); r.headers.set('set-cookie', cookie); return r;
    }
    if (via === '/dimenticata') return paginaCon(env, url, via, await mandaLink(richiesta, env, dati, { adesso }));
    const esito = via === '/entra' ? await entraCon(richiesta, env, dati, { adesso }) : await cambiaPassword(richiesta, env, dati, { adesso });
    if (esito.cookie) return vaiA('/', { 'set-cookie': esito.cookie });
    return paginaCon(env, url, esito.scaduto ? '/dimenticata' : via, { ...esito, codice: dati.codice });
  }
  if (!['GET', 'HEAD'].includes(richiesta.method) || via === '/esci') return json({ errore: 'Non permesso' }, 405);
  if (via === '/impronta') return json(await chiediImpronta(env, adesso));
  if (via !== '/nuova-password') return env.PAGINE.fetch(richiesta);
  const codice = url.searchParams.get('codice');
  return await linkBuono(env, codice, adesso) ? paginaCon(env, url, via, { codice }) : paginaCon(env, url, '/dimenticata', { errore: 'Il link è scaduto o è già stato usato. Chiedine un altro', stato: 400 });
}

export async function rispondi(richiesta, env, { fetchFn = fetch, adesso = Date.now(), entra = chiEntra } = {}) {
  const url = new URL(richiesta.url);
  if (PAGINE_ACCESSO.includes(url.pathname)) return accesso(richiesta, env, url, adesso);
  const lettura = ['GET', 'HEAD'].includes(richiesta.method);
  if (lettura && PER_ENTRARE.includes(url.pathname)) return env.PAGINE.fetch(richiesta);
  if (!await entra(richiesta, env, { adesso })) return lettura && url.pathname === '/' ? vaiA('/entra') : json({ errore: 'Devi entrare di nuovo' }, 403);
  if (!url.pathname.startsWith('/api/')) return lettura ? env.PAGINE.fetch(richiesta) : json({ errore: 'Non permesso' }, 405);

  const [, , cosa, nome] = url.pathname.split('/');
  if (richiesta.method === 'GET') {
    if (cosa === 'file' && Object.hasOwn(FILE, nome ?? '')) return new Response(await archivio(env, fetchFn).leggi(nome), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    if (cosa === 'storico') return json((await Promise.all(STORICO.map(async (f) => (await archivio(env, fetchFn).storia(f)).map((v) => ({ ...v, file: f }))))).flat());
    if (cosa === 'conteggi') return json(await leggiTotali(env.CONTEGGI, adesso));
    if (cosa === 'voti') return json({ voti: await leggiVoti(env.CONTEGGI), letture: await leggiLetture(env.CONTEGGI) });
    if (cosa === 'adesso') return json(await leggiAdesso(env.CONTEGGI, adesso));
    if (cosa === 'sicurezza') return json({ progetto: env.GITHUB_REPO, righe: (await env.CONTEGGI.prepare('SELECT cosa, esito, data, controllato FROM sicurezza').all()).results });
    if (cosa === 'impronte') return json(await leggiImpronte(env, adesso));
    return json({ errore: 'Non trovato' }, 404);
  }
  if (richiesta.method !== 'POST' || !['salva', 'impronte'].includes(cosa)) return json({ errore: 'Non permesso' }, 405);
  // Una modifica parte solo dalla pagina del pannello, mai da un altro sito
  if (richiesta.headers.get('origin') !== url.origin || !richiesta.headers.get('content-type')?.startsWith('application/json')) return json({ errore: 'Non permesso' }, 403);
  const corpo = await richiesta.text();
  if (corpo.length > (cosa === 'salva' ? 700e3 : 20000)) return json({ errore: 'Testo troppo lungo' }, 413); // 700.000: un messaggio con la sua immagine
  try {
    let dati; try { dati = JSON.parse(corpo); } catch { throw new Errore('Richiesta non valida'); }
    if (cosa === 'impronte') { const { stato = 200, ...esito } = await cambiaImpronte(richiesta, env, url, dati, adesso); return json(esito, stato); }
    if (!Object.hasOwn(OPERAZIONI, dati?.operazione ?? '')) throw new Errore('Operazione sconosciuta');
    if (corpo.length > 20000 && dati.operazione !== 'messaggio') return json({ errore: 'Testo troppo lungo' }, 413);
    const { file, frase, modifica, immagine } = await OPERAZIONI[dati.operazione](dati, { fetchFn, adesso });
    if (immagine) await archivio(env, fetchFn).immagine(immagine); // prima l'immagine: se non si salva, il messaggio non esce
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
