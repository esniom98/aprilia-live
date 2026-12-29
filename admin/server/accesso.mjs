// Chi può entrare: email e password dell'admin. La prima password sta nei segreti di Cloudflare (ADMIN_PASSWORD), mai nel progetto.
// Con "Password dimenticata?" se ne sceglie una nuova da un link mandato per email: in archivio va solo la sua impronta.
// Se si cambia il segreto ADMIN_PASSWORD torna a valere quello: è la via di riserva se l'email non arriva.
// Chi entra riceve un codice casuale in un cookie; in archivio resta solo la sua impronta, calcolata con la password:
// se la password cambia, tutti gli accessi aperti smettono di valere. Se manca un'impostazione non entra nessuno.
export const MINUTI = 15, TENTATIVI = 5, TENTATIVI_TUTTI = 200;
const GIORNI = 30, LUNGHEZZA_MINIMA = 14, LUNGHEZZA_MASSIMA = 200, LINK = 5; // LINK: quanti se ne mandano al massimo ogni 15 minuti
const COOKIE = '__Host-accesso';

const testo = (t) => new TextEncoder().encode(t);
const esadecimale = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export async function impronta(password, valore) {
  const chiave = await crypto.subtle.importKey('raw', testo(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return esadecimale(await crypto.subtle.sign('HMAC', chiave, testo(valore)));
}
/** Confronto che dura sempre uguale: si confrontano le impronte, non i testi. */
export async function uguali(password, a, b) {
  const [x, y] = await Promise.all([impronta(password, `confronto:${a}`), impronta(password, `confronto:${b}`)]);
  let diverso = 0; for (let i = 0; i < x.length; i++) diverso |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diverso === 0;
}
export const pronto = (env) => Boolean(env.ADMIN_EMAIL && env.ADMIN_PASSWORD?.length >= LUNGHEZZA_MINIMA && env.CONTEGGI);
const codiceDi = (richiesta) => richiesta.headers.get('cookie')?.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
const cookie = (codice, secondi) => `${COOKIE}=${codice}; Path=/; Max-Age=${secondi}; Secure; HttpOnly; SameSite=Lax`;
// Con gli indirizzi nuovi (IPv6) ogni casa ne ha moltissimi: si guarda solo la parte comune
const reteDi = (ip) => { if (!ip.includes(':')) return ip; const [prima, dopo = ''] = ip.split('::'), a = prima.split(':').filter(Boolean), b = dopo.split(':').filter(Boolean); return (ip.includes('::') ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a).slice(0, 4).join(':'); };
export const codiceNuovo = () => esadecimale(crypto.getRandomValues(new Uint8Array(32)));
/** Da quale rete arriva la richiesta: solo l'impronta. cosa: tentativi di password ('rete') o link chiesti ('link'). */
export const reteImpronta = (richiesta, env, cosa = 'rete') => impronta(env.ADMIN_PASSWORD, `${cosa}:${reteDi(richiesta.headers.get('cf-connecting-ip') ?? '')}`);

/** L'email di chi è già entrato, oppure null. */
export async function chiEntra(richiesta, env, { adesso = Date.now() } = {}) {
  const codice = codiceDi(richiesta);
  if (!pronto(env) || !/^[0-9a-f]{64}$/.test(codice ?? '')) return null;
  const riga = await env.CONTEGGI.prepare('SELECT scade FROM accessi WHERE impronta = ?').bind(await impronta(env.ADMIN_PASSWORD, `accesso:${codice}`)).first();
  return riga?.scade > adesso ? env.ADMIN_EMAIL : null;
}

/** Aggiunge un tentativo e dice quanti ne sono stati fatti negli ultimi minuti. Si conta prima di guardare la password, così non si aggira provando in parallelo. */
export async function tentativo(db, chi, adesso) {
  const { numero } = await db.prepare('INSERT INTO tentativi (chi, numero, scade) VALUES (?1, 1, ?2) ON CONFLICT (chi) DO UPDATE SET numero = CASE WHEN scade > ?3 THEN numero + 1 ELSE 1 END, scade = CASE WHEN scade > ?3 THEN scade ELSE ?2 END RETURNING numero').bind(chi, adesso + MINUTI * 60e3, adesso).first();
  return numero;
}

/** Prova a entrare: { cookie } se va bene, { errore } con la frase da mostrare se no. */
export async function entraCon(richiesta, env, { email, password }, { adesso = Date.now() } = {}) {
  if (!pronto(env)) return { errore: 'Il pannello non è ancora configurato', stato: 503 };
  const db = env.CONTEGGI, chi = await reteImpronta(richiesta, env);
  const troppi = await tentativo(db, chi, adesso) > TENTATIVI || await tentativo(db, 'tutti', adesso) > TENTATIVI_TUTTI;
  if (troppi) return { errore: `Troppi tentativi. Riprova tra ${MINUTI} minuti`, stato: 429 };
  const [emailGiusta, passwordGiusta] = await Promise.all([uguali(env.ADMIN_PASSWORD, String(email ?? '').trim().toLowerCase(), env.ADMIN_EMAIL.toLowerCase()), passwordGiustaE(env, String(password ?? ''))]);
  if (!emailGiusta || !passwordGiusta) return { errore: 'Email o password sbagliata', stato: 401 };
  return { cookie: await apriAccesso(env, chi, adesso) };
}

export async function apriAccesso(env, chi, adesso) {
  const db = env.CONTEGGI, codice = codiceNuovo();
  await db.batch([
    db.prepare('DELETE FROM accessi WHERE scade <= ?').bind(adesso), db.prepare('DELETE FROM tentativi WHERE scade <= ? OR chi = ?').bind(adesso, chi),
    db.prepare('INSERT INTO accessi (impronta, scade) VALUES (?, ?)').bind(await impronta(env.ADMIN_PASSWORD, `accesso:${codice}`), adesso + GIORNI * 864e5)
  ]);
  return cookie(codice, GIORNI * 86400);
}

/** Vale la password scelta dal pannello, se c'è ed è stata scelta dopo l'ultimo cambio del segreto; altrimenti il segreto. */
async function passwordGiustaE(env, password) {
  const scelta = await env.CONTEGGI.prepare('SELECT sale, impronta, base FROM password WHERE uno = 1').first();
  if (!scelta || scelta.base !== await impronta(env.ADMIN_PASSWORD, `base:${scelta.sale}`)) return uguali(env.ADMIN_PASSWORD, password, env.ADMIN_PASSWORD);
  return uguali(env.ADMIN_PASSWORD, await impronta(env.ADMIN_PASSWORD, `password:${scelta.sale}:${password}`), scelta.impronta);
}

// ---------- password dimenticata ----------

const MITTENTE = { email: 'pannello@aprilialive.it', name: 'Pannello Aprilia Live' };
/** Un'email di avviso all'admin; se non parte si va avanti lo stesso. */
export const avvisaAdmin = async (env, subject, text) => { try { await env.POSTA?.send({ to: env.ADMIN_EMAIL, from: MITTENTE, subject, text }); } catch (e) { console.error('avviso non partito', e?.code); } };
const NON_PARTE = 'Non riesco a mandare l\'email. Riprova tra poco';

/** Manda il link per la password nuova, solo all'indirizzo dell'admin: { fatto } o { errore, stato }. Chi scrive un'altra email riceve la stessa risposta. */
export async function mandaLink(richiesta, env, { email }, { adesso = Date.now() } = {}) {
  if (!pronto(env)) return { errore: 'Il pannello non è ancora configurato', stato: 503 };
  const fatto = `Se l'email è quella del pannello, il link è in arrivo. Vale ${MINUTI} minuti`;
  const chi = await reteImpronta(richiesta, env, 'link');
  if (await tentativo(env.CONTEGGI, chi, adesso) > LINK) return { errore: `Troppe richieste. Riprova tra ${MINUTI} minuti`, stato: 429 };
  if (!await uguali(env.ADMIN_PASSWORD, String(email ?? '').trim().toLowerCase(), env.ADMIN_EMAIL.toLowerCase())) return { fatto };
  if (await tentativo(env.CONTEGGI, 'link', adesso) > LINK) return { errore: `Troppe richieste. Riprova tra ${MINUTI} minuti`, stato: 429 };
  if (!env.POSTA) return { errore: NON_PARTE, stato: 503 };
  const codice = codiceNuovo(), link = `${new URL(richiesta.url).origin}/nuova-password?codice=${codice}`;
  await env.CONTEGGI.batch([
    env.CONTEGGI.prepare('DELETE FROM recuperi WHERE scade <= ?').bind(adesso),
    env.CONTEGGI.prepare('INSERT INTO recuperi (impronta, scade) VALUES (?, ?)').bind(await impronta(env.ADMIN_PASSWORD, `recupero:${codice}`), adesso + MINUTI * 60e3)
  ]);
  try {
    await env.POSTA.send({ to: env.ADMIN_EMAIL, from: MITTENTE, subject: 'Scegli una password nuova per il pannello',
      text: `Per scegliere una password nuova apri questo link. Vale ${MINUTI} minuti e una volta sola:\n\n${link}\n\nSe non l'hai chiesto, non fare niente: la password resta quella di prima.`,
      html: `<p>Per scegliere una password nuova tocca qui. Il link vale ${MINUTI} minuti e una volta sola.</p><p><a href="${link}">Scegli la password nuova</a></p><p>Se non l'hai chiesto, non fare niente: la password resta quella di prima.</p>` });
  } catch (e) { console.error('email non partita', e?.code, e?.message); return { errore: NON_PARTE, stato: 502 }; }
  return { fatto };
}

export const codiceValido = (codice) => /^[0-9a-f]{64}$/.test(codice ?? '');
const SCADUTO = 'Il link è scaduto o è già stato usato. Chiedine un altro';

/** Vero se il link è ancora buono. Guardarlo non lo consuma: certi programmi di posta aprono i link da soli. */
export async function linkBuono(env, codice, adesso = Date.now()) {
  if (!pronto(env) || !codiceValido(codice)) return false;
  const riga = await env.CONTEGGI.prepare('SELECT scade FROM recuperi WHERE impronta = ?').bind(await impronta(env.ADMIN_PASSWORD, `recupero:${codice}`)).first();
  return riga?.scade > adesso;
}

/** Salva la password nuova, chiude tutti gli accessi aperti, toglie le impronte e fa entrare: { cookie } o { errore, stato, scaduto }. */
export async function cambiaPassword(richiesta, env, { codice, password, ripeti }, { adesso = Date.now() } = {}) {
  if (!await linkBuono(env, codice, adesso)) return { errore: SCADUTO, stato: 400, scaduto: true };
  if (typeof password !== 'string' || password.length < LUNGHEZZA_MINIMA || password.length > LUNGHEZZA_MASSIMA) return { errore: `Servono almeno ${LUNGHEZZA_MINIMA} caratteri`, stato: 400 };
  if (password !== ripeti) return { errore: 'Le due password sono diverse', stato: 400 };
  const db = env.CONTEGGI, sale = codiceNuovo();
  // si toglie prima il link: se arrivano due richieste insieme ne passa una sola
  const tolto = await db.prepare('DELETE FROM recuperi WHERE impronta = ? RETURNING scade').bind(await impronta(env.ADMIN_PASSWORD, `recupero:${codice}`)).first();
  if (!tolto) return { errore: SCADUTO, stato: 400, scaduto: true };
  await db.batch([
    db.prepare('INSERT INTO password (uno, sale, impronta, base) VALUES (1, ?1, ?2, ?3) ON CONFLICT (uno) DO UPDATE SET sale = ?1, impronta = ?2, base = ?3').bind(sale, await impronta(env.ADMIN_PASSWORD, `password:${sale}:${password}`), await impronta(env.ADMIN_PASSWORD, `base:${sale}`)),
    db.prepare('DELETE FROM recuperi'), db.prepare('DELETE FROM accessi'), db.prepare('DELETE FROM chiavi')
  ]);
  await avvisaAdmin(env, 'La password del pannello è cambiata', 'La password del pannello è appena stata cambiata. Le impronte attivate vanno attivate di nuovo. Se non sei stato tu, chiedi subito un link nuovo da "Password dimenticata?" e controlla chi può leggere questa casella.');
  return { cookie: await apriAccesso(env, await reteImpronta(richiesta, env), adesso) };
}

/** Chiude l'accesso di questo dispositivo. */
export async function esci(richiesta, env) {
  const codice = codiceDi(richiesta);
  if (pronto(env) && codice) await env.CONTEGGI.prepare('DELETE FROM accessi WHERE impronta = ?').bind(await impronta(env.ADMIN_PASSWORD, `accesso:${codice}`)).run();
  return cookie('', 0);
}
