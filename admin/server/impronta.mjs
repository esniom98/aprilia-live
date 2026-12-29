// Entrare con l'impronta, il volto o il blocco schermo (passkey, WebAuthn). Il telefono tiene la chiave segreta e firma una domanda
// usa e getta; qui si controlla la firma con la chiave pubblica. Il dito o il viso non arrivano mai qui.
import { impronta, uguali, tentativo, apriAccesso, reteImpronta, codiceNuovo, avvisaAdmin, pronto, TENTATIVI, TENTATIVI_TUTTI, MINUTI } from './accesso.mjs';

const DURATA = 5 * 60e3, MASSIMO = 10;
// Dentro l'app Android la richiesta arriva a nome dell'app: è l'impronta della sua chiave di firma, la stessa di app/.well-known/assetlinks.json
export const ORIGINE_APP = 'android:apk-key-hash:mxWc4EdPImE_0xuDy0UDuYiNbCZW_cOElrTvt4rQP8Y';
const FIRME = { [-7]: { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }, [-257]: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } };
const NON_VA = 'Impronta non riconosciuta. Entra con la password';

const daBase = (t) => { if (typeof t !== 'string' || !/^[\w-]*$/.test(t)) throw new Error('testo non valido'); return Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)); };
const inBase = (b) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const sha = async (b) => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const stessi = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const firmaRiga = (env, r) => impronta(env.ADMIN_PASSWORD, `chiave:${r.id}:${r.tipo}:${r.pubblica}`);

/** La domanda da firmare: porta con sé la scadenza e la nostra firma, così non serve salvarla. cosa: 'entra' o 'aggiungi'. */
async function nuovaSfida(env, cosa, adesso) {
  const corpo = `${adesso + DURATA}.${codiceNuovo().slice(0, 32)}`;
  return inBase(new TextEncoder().encode(`${corpo}.${await impronta(env.ADMIN_PASSWORD, `sfida:${cosa}:${corpo}`)}`));
}
async function sfidaBuona(env, cosa, sfida, adesso) {
  const [scade, caso, firma] = new TextDecoder().decode(daBase(sfida)).split('.');
  return Number(scade) > adesso && await uguali(env.ADMIN_PASSWORD, firma ?? '', await impronta(env.ADMIN_PASSWORD, `sfida:${cosa}:${scade}.${caso}`));
}
/** Vero solo la prima volta. */
async function consuma(env, sfida, adesso) {
  await env.CONTEGGI.prepare('DELETE FROM sfide WHERE scade <= ?').bind(adesso).run();
  return Boolean(await env.CONTEGGI.prepare('INSERT INTO sfide (impronta, scade) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING scade').bind(await impronta(env.ADMIN_PASSWORD, `usata:${sfida}`), adesso + DURATA).first());
}

/** Quello che vale sia per attivare sia per entrare: domanda nostra, sito nostro, persona riconosciuta dal telefono. */
async function controlla(env, url, cosa, { cliente, dati }, adesso) {
  const detto = JSON.parse(new TextDecoder().decode(daBase(cliente))), d = daBase(dati);
  const bene = detto.type === (cosa === 'entra' ? 'webauthn.get' : 'webauthn.create') && [url.origin, ORIGINE_APP].includes(detto.origin) && detto.crossOrigin !== true
    && d.length >= 37 && stessi(d.slice(0, 32), await sha(new TextEncoder().encode(url.hostname))) && (d[32] & 5) === 5 // 1: presente, 4: riconosciuta
    && await sfidaBuona(env, cosa, detto.challenge, adesso);
  if (!bene) throw new Error('controllo non superato');
  return { sfida: detto.challenge, d, conto: new DataView(d.buffer).getUint32(33) };
}

/** Le firme ECDSA arrivano in formato DER, qui servono i due numeri da 32 byte uno dopo l'altro. */
function daDer(f) {
  const numeri = []; let p = 2;
  if (f[0] !== 0x30 || f[1] !== f.length - 2) throw new Error('firma non valida');
  for (let i = 0; i < 2; i++) {
    const lunghezza = f[p + 1]; let n = f.slice(p + 2, p + 2 + lunghezza);
    if (f[p] !== 2 || n.length !== lunghezza) throw new Error('firma non valida');
    while (n.length > 32 && n[0] === 0) n = n.slice(1);
    if (n.length > 32) throw new Error('firma non valida');
    numeri.push(...Array(32 - n.length).fill(0), ...n); p += 2 + lunghezza;
  }
  return Uint8Array.from(numeri);
}

/** Che telefono o computer è, in parole semplici. */
export function dispositivo(ua = '') {
  if (/Android/.test(ua)) return /; wv\)/.test(ua) ? 'App Android' : 'Telefono Android';
  return /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Windows/.test(ua) ? 'Computer Windows' : /Mac OS/.test(ua) ? 'Mac' : 'Computer';
}

const attive = async (env) => {
  const righe = (await env.CONTEGGI.prepare('SELECT * FROM chiavi ORDER BY creata').all()).results, buone = [];
  for (const r of righe) if (r.firma === await firmaRiga(env, r)) buone.push(r);
  return buone;
};

/** Per la pagina di ingresso: la domanda da firmare e se c'è almeno un'impronta attiva. */
export async function chiediImpronta(env, adesso) {
  if (!pronto(env)) return { attiva: false };
  return { attiva: (await attive(env)).length > 0, sfida: await nuovaSfida(env, 'entra', adesso) };
}

/** Entra con l'impronta: { cookie } o { errore, stato }. */
export async function entraConImpronta(richiesta, env, url, corpo, adesso) {
  if (!pronto(env)) return { errore: 'Il pannello non è ancora configurato', stato: 503 };
  const chi = await reteImpronta(richiesta, env);
  if (await tentativo(env.CONTEGGI, chi, adesso) > TENTATIVI || await tentativo(env.CONTEGGI, 'tutti', adesso) > TENTATIVI_TUTTI) return { errore: `Troppi tentativi. Riprova tra ${MINUTI} minuti`, stato: 429 };
  try {
    const { sfida, d, conto } = await controlla(env, url, 'entra', corpo, adesso);
    const riga = (await attive(env)).find((r) => r.id === corpo.id);
    if (!riga) return { errore: NON_VA, stato: 401 };
    const regole = FIRME[riga.tipo], chiave = await crypto.subtle.importKey('spki', daBase(riga.pubblica), regole, false, ['verify']);
    const firma = daBase(corpo.firma), firmato = Uint8Array.from([...d, ...await sha(daBase(corpo.cliente))]);
    if (!await crypto.subtle.verify(regole, chiave, riga.tipo === -7 ? daDer(firma) : firma, firmato)) return { errore: NON_VA, stato: 401 };
    if ((conto || riga.conto) && conto <= riga.conto) return { errore: NON_VA, stato: 401 }; // una copia della chiave
    if (!await consuma(env, sfida, adesso)) return { errore: NON_VA, stato: 401 };
    await env.CONTEGGI.prepare('UPDATE chiavi SET conto = ?, usata = ? WHERE id = ?').bind(conto, adesso, riga.id).run();
    return { cookie: await apriAccesso(env, chi, adesso) };
  } catch { return { errore: NON_VA, stato: 401 }; }
}

/** Per chi è già entrato: i dispositivi attivi e la domanda per aggiungerne uno. */
export async function leggiImpronte(env, adesso) {
  return { dispositivi: (await attive(env)).map(({ id, nome, creata, usata }) => ({ id, nome, creata, usata })), sfida: await nuovaSfida(env, 'aggiungi', adesso) };
}

/** Attiva o toglie un dispositivo: { fatto } o { errore, stato }. */
export async function cambiaImpronte(richiesta, env, url, corpo, adesso) {
  if (typeof corpo?.togli === 'string') {
    await env.CONTEGGI.prepare('DELETE FROM chiavi WHERE id = ?').bind(corpo.togli).run();
    return { fatto: true };
  }
  const db = env.CONTEGGI, tipo = Number(corpo?.tipo), nome = dispositivo(richiesta.headers.get('user-agent') ?? '');
  if ((await attive(env)).length >= MASSIMO) return { errore: `Ci sono già ${MASSIMO} dispositivi: togline uno`, stato: 400 };
  try {
    const { sfida, d } = await controlla(env, url, 'aggiungi', corpo, adesso);
    const id = daBase(corpo.id), lunghezza = (d[53] << 8) | d[54];
    // il codice della chiave sta anche dentro i dati del telefono: devono coincidere
    if (!(d[32] & 64) || lunghezza !== id.length || !stessi(d.slice(55, 55 + lunghezza), id) || !Object.hasOwn(FIRME, tipo)) throw new Error('chiave non valida');
    await crypto.subtle.importKey('spki', daBase(corpo.pubblica), FIRME[tipo], false, ['verify']);
    if (!await consuma(env, sfida, adesso)) throw new Error('domanda già usata');
    const riga = { id: corpo.id, tipo, pubblica: corpo.pubblica };
    await db.prepare('INSERT INTO chiavi (id, pubblica, tipo, conto, nome, creata, firma) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(riga.id, riga.pubblica, tipo, new DataView(d.buffer).getUint32(33), nome, adesso, await firmaRiga(env, riga)).run();
  } catch { return { errore: 'Non riesco ad attivarla. Ricarica la pagina e riprova', stato: 400 }; }
  await avvisaAdmin(env, 'Impronta attivata nel pannello', `Da adesso si può entrare nel pannello con l'impronta o il volto da un nuovo dispositivo: ${nome}. Se non sei stato tu, usa "Password dimenticata?": chiude tutto e toglie tutte le impronte.`);
  return { fatto: true };
}
