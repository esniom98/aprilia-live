// I voti dei sondaggi e quanti dispositivi hanno letto un messaggio: si accettano solo per il messaggio che è nell'app adesso, e si salvano solo i totali.
// "Uno per dispositivo" lo ricorda il telefono, ma in incognito si dimentica. Per questo ogni voto lascia anche un'impronta della connessione,
// che vale solo per quel sondaggio, non dice cosa si è votato e si cancella entro un giorno dalla chiusura (pulisciVotanti).
import { URL_MESSAGGI, messaggioValido, risposteDi, aggiorna } from '../../app/js/messaggi.js';

/** Il messaggio che è nell'app adesso, o null. */
async function inApp(adesso, fetchFn) {
  const r = await fetchFn(URL_MESSAGGI[0], { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) throw new Error(`GitHub non dà i messaggi (${r.status})`);
  const m = aggiorna(await r.json(), adesso).attivo;
  return messaggioValido(m, adesso) ? m : null;
}

const RIPETUTO = -1; // tra le risposte: quanti voti ripetuti sono stati fermati
/** Da un computer un voto per connessione, con qualsiasi browser. I telefoni su rete mobile hanno spesso lo stesso indirizzo di tanti altri: tre per connessione e modello. */
const LIMITE = { computer: 1, telefono: 3 };

/** La connessione: indirizzo e, per i telefoni, browser e modello. Di un indirizzo IPv6 conta solo la parte della casa: il resto cambia da solo. */
export function connessione(indirizzo, browser) {
  const telefono = /Android|iPhone|iPad|Mobile/.test(browser);
  let rete = indirizzo;
  if (rete.includes(':')) { const [prima, dopo] = rete.split('::'), a = prima.split(':').filter(Boolean), b = dopo === undefined ? [] : dopo.split(':').filter(Boolean); rete = [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b].slice(0, 4).map((x) => x.toLowerCase().replace(/^0+(?=.)/, '')).join(':'); }
  return { tipo: telefono ? 'telefono' : 'computer', testo: telefono ? `telefono|${rete}|${browser}` : `computer|${rete}` };
}

/** Falso se da questa connessione sono già arrivati tutti i voti possibili. Il sale è a caso e diverso per ogni sondaggio: senza, dall'impronta non si torna all'indirizzo. */
async function puoVotare(db, id, { indirizzo, browser }) {
  if (!indirizzo) return true;
  const caso = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await db.prepare('INSERT INTO votanti_sale (messaggio, sale) VALUES (?, ?) ON CONFLICT (messaggio) DO NOTHING').bind(id, caso).run();
  const { sale } = await db.prepare('SELECT sale FROM votanti_sale WHERE messaggio = ?').bind(id).first(), { tipo, testo } = connessione(indirizzo, browser);
  const impronta = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sale}|${testo}`)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  // una sola operazione: due voti insieme non passano entrambi
  return !!await db.prepare('INSERT INTO votanti (messaggio, impronta, numero) VALUES (?, ?, 1) ON CONFLICT (messaggio, impronta) DO UPDATE SET numero = numero + 1 WHERE numero < ? RETURNING numero').bind(id, impronta, LIMITE[tipo]).first();
}

/** Ogni sera: via le impronte dei sondaggi che non sono più nell'app. */
export async function pulisciVotanti(db, adesso, fetchFn = fetch) {
  const id = (await inApp(adesso, fetchFn))?.id ?? '';
  await db.batch(['votanti', 'votanti_sale'].map((t) => db.prepare(`DELETE FROM ${t} WHERE messaggio <> ?`).bind(id)));
}

/** { voto: id, risposta: numero }. 'contato', 'ripetuto' se da questa connessione si è già votato, 'chiuso' se il sondaggio non è aperto. I totali non si dicono a chi vota: li legge solo il pannello. */
export async function vota(db, { voto: id, risposta }, chi, adesso, fetchFn = fetch) {
  const m = await inApp(adesso, fetchFn), risposte = risposteDi(m);
  if (m?.id !== id || !risposte || !Number.isInteger(risposta) || risposta < 0 || risposta >= risposte.length) return 'chiuso';
  const buono = await puoVotare(db, id, chi);
  await db.prepare('INSERT INTO voti (messaggio, risposta, numero) VALUES (?, ?, 1) ON CONFLICT (messaggio, risposta) DO UPDATE SET numero = numero + 1').bind(id, buono ? risposta : RIPETUTO).run();
  return buono ? 'contato' : 'ripetuto';
}

/** { letto: id }: un dispositivo in più ha letto il messaggio. */
export async function letto(db, { letto: id }, adesso, fetchFn = fetch) {
  const m = await inApp(adesso, fetchFn);
  if (m && m.id === id) await db.prepare('INSERT INTO letture (messaggio, numero) VALUES (?, 1) ON CONFLICT (messaggio) DO UPDATE SET numero = numero + 1').bind(id).run();
}

/** Quanti dispositivi hanno letto ogni messaggio, per il pannello: { id: 120 }. */
export const leggiLetture = async (db) => Object.fromEntries((await db.prepare('SELECT messaggio, numero FROM letture').all()).results.map((r) => [r.messaggio, r.numero]));

/** Tutti i voti, per il pannello: { id: { 0: 12, 1: 7, '-1': 3 } }. -1: i voti ripetuti, non contati. */
export async function leggiVoti(db) {
  const tutti = {};
  for (const { messaggio, risposta, numero } of (await db.prepare('SELECT messaggio, risposta, numero FROM voti').all()).results) (tutti[messaggio] ??= {})[risposta] = numero;
  return tutti;
}
