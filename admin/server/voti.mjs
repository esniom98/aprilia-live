// I voti dei sondaggi e quanti dispositivi hanno letto un messaggio: si accettano solo per il messaggio che è nell'app adesso, e si salvano solo i totali.
// "Uno per dispositivo" lo ricorda il telefono: qui non si riconosce nessuno, quindi il risultato è indicativo.
import { URL_MESSAGGI, messaggioValido, risposteDi, aggiorna } from '../../app/js/messaggi.js';

/** Il messaggio che è nell'app adesso, o null. */
async function inApp(adesso, fetchFn) {
  const r = await fetchFn(URL_MESSAGGI[0], { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) throw new Error(`GitHub non dà i messaggi (${r.status})`);
  const m = aggiorna(await r.json(), adesso).attivo;
  return messaggioValido(m, adesso) ? m : null;
}

/** { voto: id, risposta: numero }. Vero se il voto è contato, falso se il sondaggio non è aperto. I totali non si dicono a chi vota: li legge solo il pannello. */
export async function vota(db, { voto: id, risposta }, adesso, fetchFn = fetch) {
  const m = await inApp(adesso, fetchFn), risposte = risposteDi(m);
  if (m?.id !== id || !risposte || !Number.isInteger(risposta) || risposta < 0 || risposta >= risposte.length) return false;
  await db.prepare('INSERT INTO voti (messaggio, risposta, numero) VALUES (?, ?, 1) ON CONFLICT (messaggio, risposta) DO UPDATE SET numero = numero + 1').bind(id, risposta).run();
  return true;
}

/** { letto: id }: un dispositivo in più ha letto il messaggio. */
export async function letto(db, { letto: id }, adesso, fetchFn = fetch) {
  const m = await inApp(adesso, fetchFn);
  if (m && m.id === id) await db.prepare('INSERT INTO letture (messaggio, numero) VALUES (?, 1) ON CONFLICT (messaggio) DO UPDATE SET numero = numero + 1').bind(id).run();
}

/** Quanti dispositivi hanno letto ogni messaggio, per il pannello: { id: 120 }. */
export const leggiLetture = async (db) => Object.fromEntries((await db.prepare('SELECT messaggio, numero FROM letture').all()).results.map((r) => [r.messaggio, r.numero]));

/** Tutti i voti, per il pannello: { id: { 0: 12, 1: 7 } }. */
export async function leggiVoti(db) {
  const tutti = {};
  for (const { messaggio, risposta, numero } of (await db.prepare('SELECT messaggio, risposta, numero FROM voti').all()).results) (tutti[messaggio] ??= {})[risposta] = numero;
  return tutti;
}
