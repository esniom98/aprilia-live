// Controllo semplice di robots.txt: rispettiamo i siti che non vogliono essere letti.
export function vietato(testoRobots, percorso) {
  let nostroBlocco = false;
  let regole = [];
  for (const riga of testoRobots.split(/\r?\n/)) {
    const pulita = riga.replace(/#.*/, '').trim();
    const m = pulita.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const chiave = m[1].toLowerCase();
    if (chiave === 'user-agent') nostroBlocco = m[2].trim() === '*' || /apriliabot|aprilialive/i.test(m[2]);
    else if (nostroBlocco && chiave === 'disallow' && m[2].trim()) regole.push(m[2].trim());
    else if (nostroBlocco && chiave === 'allow' && m[2].trim()) regole = regole.filter((r) => r !== m[2].trim() && !m[2].trim().startsWith(r));
  }
  return regole.some((r) => percorso.startsWith(r));
}
