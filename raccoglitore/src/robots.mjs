// Controllo di robots.txt: rispettiamo i siti che non vogliono essere letti.
// Regole standard (come Google, RFC 9309):
//  - le righe "User-agent" una dopo l'altra formano UN gruppo, con le regole che seguono;
//  - vale il gruppo scritto per il nostro programma (AprilialiveBot), se c'è; altrimenti quello per tutti ("*");
//  - tra Allow e Disallow vince la regola più lunga (più precisa); a parità vince Allow;
//  - "*" vale qualsiasi testo, "$" in fondo vuol dire "finisce qui".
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
