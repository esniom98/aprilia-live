// Funzioni per confrontare i titoli.
const PAROLE_VUOTE = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'di', 'a', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra', 'e', 'ed', 'o', 'che', 'del', 'dello', 'della', 'dei', 'degli', 'delle', 'al', 'allo', 'alla', 'ai', 'agli', 'alle', 'dal', 'dalla', 'dai', 'dalle', 'nel', 'nella', 'nei', 'nelle', 'sul', 'sulla', 'sui', 'sulle', 'si', 'è', 'non', 'più', 'ad', 'ha', 'sono', 'anche', 'dopo', 'prima', 'aprilia']);

export function normalizza(testo = '') {
  return testo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parole(titolo) {
  const out = new Set();
  for (const p of normalizza(titolo).split(' ')) {
    if (p.length < 3 || PAROLE_VUOTE.has(p)) continue;
    // radice grezza: toglie la vocale finale, così "ciclabile/ciclabili" coincidono
    // radice grezza: parole lunghe tagliate a 6 lettere (diffida/diffidano), le altre senza vocale finale
    out.add(p.length > 6 ? p.slice(0, 6) : p.length > 4 ? p.replace(/[aeio]$/, '') : p);
  }
  return out;
}

// Somiglianza tra due titoli: vale il valore più alto tra
// - Jaccard (parole in comune su parole totali)
// - parole in comune sul titolo più corto, ma solo se in comune ce ne sono almeno 3
//   (due siti scrivono lo stesso fatto con parole diverse e lunghezze diverse)
export function similarita(a, b) {
  if (!a.size || !b.size) return 0;
  let comuni = 0;
  for (const p of a) if (b.has(p)) comuni++;
  const jaccard = comuni / (a.size + b.size - comuni);
  const sulPiuCorto = comuni >= 3 ? comuni / Math.min(a.size, b.size) : 0;
  return Math.max(jaccard, sulPiuCorto);
}
