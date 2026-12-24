// Chi può entrare: Cloudflare Access chiede l'email e il codice, poi aggiunge a ogni richiesta un lasciapassare firmato.
// Qui il lasciapassare si ricontrolla ogni volta: firma, scadenza, pannello giusto ed email dell'admin. Se manca qualcosa non si entra.
const daBase64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const daJson = (t) => JSON.parse(new TextDecoder().decode(daBase64(t)));

let chiavi = { squadra: '', elenco: [] };
async function chiaveDi(squadra, kid, fetchFn) {
  const cerca = () => (chiavi.squadra === squadra ? chiavi.elenco.find((k) => k.kid === kid) : null);
  if (!cerca()) {
    const r = await fetchFn(`https://${squadra}.cloudflareaccess.com/cdn-cgi/access/certs`);
    if (!r.ok) throw new Error('chiavi di Cloudflare non disponibili');
    chiavi = { squadra, elenco: (await r.json()).keys ?? [] };
  }
  return cerca();
}

/** L'email di chi è entrato, oppure null. */
export async function chiEntra(richiesta, env, { fetchFn = fetch, adesso = Date.now() } = {}) {
  const { ACCESSO_SQUADRA: squadra, ACCESSO_AUD: aud, ADMIN_EMAIL: admin } = env;
  const lasciapassare = richiesta.headers.get('cf-access-jwt-assertion');
  if (!squadra || !aud || !admin || !lasciapassare) return null;
  try {
    const [testa, corpo, firma] = lasciapassare.split('.');
    const { alg, kid } = daJson(testa), dati = daJson(corpo);
    if (alg !== 'RS256' || dati.iss !== `https://${squadra}.cloudflareaccess.com` || ![dati.aud].flat().includes(aud)) return null;
    if (!(dati.exp * 1000 > adesso) || dati.nbf * 1000 > adesso + 60e3) return null;
    const jwk = await chiaveDi(squadra, kid, fetchFn);
    if (!jwk) return null;
    const chiave = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', chiave, daBase64(firma), new TextEncoder().encode(`${testa}.${corpo}`))) return null;
    const email = String(dati.email ?? '').toLowerCase();
    return admin.toLowerCase().split(',').map((x) => x.trim()).filter(Boolean).includes(email) ? email : null;
  } catch { return null; }
}
