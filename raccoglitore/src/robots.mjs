// Controllo di robots.txt: rispettiamo i siti che non vogliono essere letti.
// Regole standard (come Google, RFC 9309):
//  - le righe "User-agent" una dopo l'altra formano UN gruppo, con le regole che seguono;
//  - vale il gruppo scritto per il nostro programma (AprilialiveBot), se c'è; altrimenti quello per tutti ("*");
//  - tra Allow e Disallow vince la regola più lunga (più precisa); a parità vince Allow;
//  - "*" vale qualsiasi testo, "$" in fondo vuol dire "finisce qui".
//  - se robots.txt non c'è (risposta 4xx) si può leggere; se il sito non risponde o ha un guasto (5xx, 429) vale la copia delle ultime 24 ore; senza copia non si legge, si riprova al giro dopo.

/** Come si presenta il nostro programma ai siti: nome vero e pagina che spiega cosa fa. */
export const USER_AGENT = 'AprilialiveBot/0.1 (+https://aprilialive.it/fonti)';

// Gli ultimi robots.txt letti ({ origine: { testo, letto } }): lo standard (RFC 9309) permette di usare una copia fino a 24 ore.
// Così non si chiede lo stesso file a ogni giro, e un sito che per un momento non risponde si legge con le regole che ha scritto lui.
const ORA = 3600e3;
let memoria = null;
/** Accende la memoria (raccogli.mjs, dati in .cache/robots.json) e la restituisce, da salvare a fine giro. */
export function ricordaRobots(salvati = {}) { memoria = salvati; return memoria; }

/** Legge robots.txt di un sito: il testo, '' se non c'è, null se non si riesce a sapere (vietato() lo tratta come un no). */
export async function leggiRobots(fetchFn, origine, adesso = Date.now()) {
  const copia = memoria?.[origine];
  if (copia && adesso - copia.letto < ORA) return copia.testo;
  try {
    const r = await fetchFn(`${origine}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(20000), redirect: 'follow' });
    // 202 = pagina di controllo anti-robot, non il file vero
    const testo = r.status === 202 ? null : r.ok ? await r.text() : r.status >= 400 && r.status < 500 && r.status !== 429 ? '' : null;
    if (testo !== null) {
      if (memoria) memoria[origine] = { testo, letto: adesso };
      return testo;
    }
  } catch { /* non risponde: vale la copia, se c'è */ }
  return copia && adesso - copia.letto < 24 * ORA ? copia.testo : null;
}

const NOSTRO = /apriliabot|aprilialive/i;

function gruppi(testoRobots) {
  const out = [];
  let attuale = null;
  let inRegole = false;
  for (const riga of String(testoRobots ?? '').split(/\r?\n/)) {
    const m = riga.replace(/#.*/, '').trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const chiave = m[1].toLowerCase();
    const valore = m[2].trim();
    if (chiave === 'user-agent') {
      // un "User-agent" dopo delle regole apre un gruppo nuovo
      if (!attuale || inRegole) { attuale = { agenti: [], regole: [] }; out.push(attuale); inRegole = false; }
      attuale.agenti.push(valore);
    } else if (attuale && (chiave === 'allow' || chiave === 'disallow')) {
      inRegole = true;
      if (valore) attuale.regole.push({ permesso: chiave === 'allow', percorso: valore });
    }
  }
  return out;
}

function corrisponde(regola, percorso) {
  const fine = regola.endsWith('$');
  const corpo = (fine ? regola.slice(0, -1) : regola).replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${corpo}${fine ? '$' : ''}`).test(percorso);
}

export function vietato(testoRobots, percorso) {
  if (testoRobots === null) return true;
  const tutti = gruppi(testoRobots);
  const nostri = tutti.filter((g) => g.agenti.some((a) => NOSTRO.test(a)));
  const validi = nostri.length ? nostri : tutti.filter((g) => g.agenti.includes('*'));
  let migliore = null;
  for (const r of validi.flatMap((g) => g.regole)) {
    if (!corrisponde(r.percorso, percorso)) continue;
    if (!migliore || r.percorso.length > migliore.percorso.length || (r.percorso.length === migliore.percorso.length && r.permesso)) migliore = r;
  }
  return migliore ? !migliore.permesso : false;
}
