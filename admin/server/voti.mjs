// I voti dei sondaggi: si accettano solo per il messaggio che è nell'app adesso, e si salva solo il totale di ogni risposta.
// "Uno per dispositivo" lo ricorda il telefono: qui non si riconosce nessuno, quindi il risultato è indicativo.
import { URL_MESSAGGI, messaggioValido, risposteDi } from '../../app/js/messaggi.js';

/** { voto: id, risposta: numero }. Vero se il voto è contato, falso se il sondaggio non è aperto. I totali non si dicono a chi vota: li legge solo il pannello. */
export async function vota(db, { voto: id, risposta }, adesso, fetchFn = fetch) {
  const r = await fetchFn(URL_MESSAGGI[0], { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) throw new Error(`GitHub non dà i messaggi (${r.status})`);
  const m = (await r.json()).attivo, risposte = risposteDi(m);
  if (!messaggioValido(m, adesso) || m.id !== id || !risposte || !Number.isInteger(risposta) || risposta < 0 || risposta >= risposte.length) return false;
  await db.prepare('INSERT INTO voti (messaggio, risposta, numero) VALUES (?, ?, 1) ON CONFLICT (messaggio, risposta) DO UPDATE SET numero = numero + 1').bind(id, risposta).run();
  return true;
}

/** Tutti i voti, per il pannello: { id: { 0: 12, 1: 7 } }. */
export async function leggiVoti(db) {
  const tutti = {};
  for (const { messaggio, risposta, numero } of (await db.prepare('SELECT messaggio, risposta, numero FROM voti').all()).results) (tutti[messaggio] ??= {})[risposta] = numero;
  return tutti;
}
