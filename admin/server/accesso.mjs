// Chi può entrare: email e password dell'admin. La password sta nei segreti di Cloudflare (ADMIN_PASSWORD), mai nel progetto.
// Chi entra riceve un codice casuale in un cookie; in archivio resta solo la sua impronta, calcolata con la password:
// se la password cambia, tutti gli accessi aperti smettono di valere. Se manca un'impostazione non entra nessuno.
const GIORNI = 30, MINUTI = 15, TENTATIVI = 5, TENTATIVI_TUTTI = 200, LUNGHEZZA_MINIMA = 14;
const COOKIE = '__Host-accesso';

const testo = (t) => new TextEncoder().encode(t);
const esadecimale = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function impronta(password, valore) {
  const chiave = await crypto.subtle.importKey('raw', testo(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return esadecimale(await crypto.subtle.sign('HMAC', chiave, testo(valore)));
}
/** Confronto che dura sempre uguale: si confrontano le impronte, non i testi. */
async function uguali(password, a, b) {
  const [x, y] = await Promise.all([impronta(password, `confronto:${a}`), impronta(password, `confronto:${b}`)]);
  let diverso = 0; for (let i = 0; i < x.length; i++) diverso |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diverso === 0;
}
const pronto = (env) => Boolean(env.ADMIN_EMAIL && env.ADMIN_PASSWORD?.length >= LUNGHEZZA_MINIMA && env.CONTEGGI);
const codiceDi = (richiesta) => richiesta.headers.get('cookie')?.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
const cookie = (codice, secondi) => `${COOKIE}=${codice}; Path=/; Max-Age=${secondi}; Secure; HttpOnly; SameSite=Lax`;
// Con gli indirizzi nuovi (IPv6) ogni casa ne ha moltissimi: si guarda solo la parte comune
const reteDi = (ip) => { if (!ip.includes(':')) return ip; const [prima, dopo = ''] = ip.split('::'), a = prima.split(':').filter(Boolean), b = dopo.split(':').filter(Boolean); return (ip.includes('::') ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a).slice(0, 4).join(':'); };

/** L'email di chi è già entrato, oppure null. */
export async function chiEntra(richiesta, env, { adesso = Date.now() } = {}) {
  const codice = codiceDi(richiesta);
  if (!pronto(env) || !/^[0-9a-f]{64}$/.test(codice ?? '')) return null;
  const riga = await env.CONTEGGI.prepare('SELECT scade FROM accessi WHERE impronta = ?').bind(await impronta(env.ADMIN_PASSWORD, `accesso:${codice}`)).first();
  return riga?.scade > adesso ? env.ADMIN_EMAIL : null;
}

/** Aggiunge un tentativo e dice quanti ne sono stati fatti negli ultimi minuti. Si conta prima di guardare la password, così non si aggira provando in parallelo. */
async function tentativo(db, chi, adesso) {
  const { numero } = await db.prepare('INSERT INTO tentativi (chi, numero, scade) VALUES (?1, 1, ?2) ON CONFLICT (chi) DO UPDATE SET numero = CASE WHEN scade > ?3 THEN numero + 1 ELSE 1 END, scade = CASE WHEN scade > ?3 THEN scade ELSE ?2 END RETURNING numero').bind(chi, adesso + MINUTI * 60e3, adesso).first();
  return numero;
}

/** Prova a entrare: { cookie } se va bene, { errore } con la frase da mostrare se no. */
export async function entraCon(richiesta, env, { email, password }, { adesso = Date.now() } = {}) {
  if (!pronto(env)) return { errore: 'Il pannello non è ancora configurato', stato: 503 };
  const db = env.CONTEGGI, chi = await impronta(env.ADMIN_PASSWORD, `rete:${reteDi(richiesta.headers.get('cf-connecting-ip') ?? '')}`);
  const troppi = await tentativo(db, chi, adesso) > TENTATIVI || await tentativo(db, 'tutti', adesso) > TENTATIVI_TUTTI;
  if (troppi) return { errore: `Troppi tentativi. Riprova tra ${MINUTI} minuti`, stato: 429 };
  const [emailGiusta, passwordGiusta] = await Promise.all([uguali(env.ADMIN_PASSWORD, String(email ?? '').trim().toLowerCase(), env.ADMIN_EMAIL.toLowerCase()), uguali(env.ADMIN_PASSWORD, String(password ?? ''), env.ADMIN_PASSWORD)]);
  if (!emailGiusta || !passwordGiusta) return { errore: 'Email o password sbagliata', stato: 401 };
  const codice = esadecimale(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([
    db.prepare('DELETE FROM accessi WHERE scade <= ?').bind(adesso), db.prepare('DELETE FROM tentativi WHERE scade <= ? OR chi = ?').bind(adesso, chi),
    db.prepare('INSERT INTO accessi (impronta, scade) VALUES (?, ?)').bind(await impronta(env.ADMIN_PASSWORD, `accesso:${codice}`), adesso + GIORNI * 864e5)
  ]);
  return { cookie: cookie(codice, GIORNI * 86400) };
}

/** Chiude l'accesso di questo dispositivo. */
export async function esci(richiesta, env) {
  const codice = codiceDi(richiesta);
  if (pronto(env) && codice) await env.CONTEGGI.prepare('DELETE FROM accessi WHERE impronta = ?').bind(await impronta(env.ADMIN_PASSWORD, `accesso:${codice}`)).run();
  return cookie('', 0);
}
