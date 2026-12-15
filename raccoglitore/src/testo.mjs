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

// Pezzi di testo del sottotitolo: tutte le sequenze di 'paroleDiFila' parole consecutive.
// Due giornali che copiano lo stesso comunicato (es. dei Carabinieri) hanno titoli diversi
// ma l'inizio del testo identico: una sequenza lunga di parole uguali è la loro "impronta".
// Si toglie la coda "L'articolo ... proviene da ..." che alcuni siti aggiungono in automatico.
export function frasiTesto(testo = '', paroleDiFila = 8) {
  const pulito = normalizza(String(testo ?? '').replace(/\s+L['’]articolo\s[\s\S]*$/i, ''));
  const p = pulito ? pulito.split(' ') : [];
  const out = new Set();
  for (let i = 0; i + paroleDiFila <= p.length; i++) out.add(p.slice(i, i + paroleDiFila).join(' '));
  return out;
}

export function testoInComune(a, b) {
  for (const f of a) if (b.has(f)) return true;
  return false;
}

// Cerca una parola o frase in un testo già normalizzato e con spazi ai lati (" ... ").
// "arresti$" = parola intera, "^maxi" = inizio del testo; altrimenti basta che una parola del testo inizi così
// ("asl" non vale dentro "basilica", ma "arrest" trova arresto, arrestati...).
export function trova(testo, frase) {
  const inizio = frase.startsWith('^');
  const intera = frase.endsWith('$');
  const f = normalizza(frase.slice(inizio ? 1 : 0, intera ? -1 : undefined));
  if (!f) return false;
  if (inizio) return intera ? testo.startsWith(` ${f} `) : testo.startsWith(` ${f}`);
  return intera ? testo.includes(` ${f} `) : testo.includes(` ${f}`);
}

// Parole con la maiuscola che non sono nomi di persone, posti o locali (istituzioni, parole generiche).
const NON_NOMI = new Set(['aprilia', 'istituto', 'comprensivo', 'liceo', 'scuola', 'scuole', 'comune', 'regione', 'provincia', 'consiglio', 'comunale',
  'sindaco', 'giunta', 'guardia', 'finanza', 'carabinieri', 'polizia', 'asl', 'teatro', 'parco', 'piazza', 'via', 'viale', 'chiesa', 'san', 'santa',
  'open', 'day', 'natale', 'capodanno', 'ospedale', 'tribunale', 'procura', 'prefettura', 'governo', 'ministero', 'stato', 'italia', 'lazio',
  'meteo', 'sport', 'acqua', 'aprilia news', 'news', 'video', 'foto', 'live', 'presepi', 'nuovo', 'nuova', 'domani', 'oggi', 'ieri']);

// Parole che annunciano un luogo: il nome che segue (es. Teatro "Europa", Parco "dei Mille") è un posto, non un protagonista.
const LUOGHI = new Set(['teatro', 'piazza', 'parco', 'via', 'viale', 'largo', 'sala', 'cinema', 'centro', 'stadio', 'palazzetto', 'villa', 'chiesa',
  'auditorium', 'museo', 'biblioteca', 'scuola', 'istituto', 'liceo', 'ospedale', 'quartiere', 'località', 'contrada', 'strada', 'campo', 'palestra']);

/** Le parole del dizionario "comune": quelle che nei testi compaiono almeno una volta scritte in minuscolo. */
export function creaDizionario(articoli) {
  const minuscole = new Set();
  for (const a of articoli) {
    for (const t of `${a.titolo ?? ''} ${a.sottotitolo ?? ''}`.split(/[^\p{L}\p{N}']+/u)) {
      for (const p of t.split("'")) if (p && p === p.toLowerCase() && /\p{L}/u.test(p)) minuscole.add(normalizza(p));
    }
  }
  return minuscole;
}

/**
 * I nomi propri del titolo (persone, artisti, scuole, posti): parole con la maiuscola che nei testi
 * non compaiono mai in minuscolo. Le parole TUTTE MAIUSCOLE non contano (titoli urlati, sigle).
 * soloInMezzo: ignora la prima parola del titolo (che ha sempre la maiuscola).
 */
export function nomiPropri(titolo, dizionario, { soloInMezzo = false } = {}) {
  const out = new Set();
  const pezzi = (titolo ?? '').split(/[^\p{L}\p{N}']+/u).flatMap((t) => t.split("'")).filter(Boolean);
  const norm = pezzi.map((p) => normalizza(p));
  pezzi.forEach((p, i) => {
    if (soloInMezzo && i === 0) return;
    // nome di un luogo (Teatro Europa, Parco dei Mille): non conta come protagonista
    if (LUOGHI.has(norm[i - 1]) || (LUOGHI.has(norm[i - 2]) && ['dei', 'del', 'della', 'di', 'delle', 'degli'].includes(norm[i - 1]))) return;
    if (p.length < 4 || p === p.toUpperCase() || p[0] !== p[0].toUpperCase()) return;
    const n = normalizza(p);
    if (!n || NON_NOMI.has(n) || dizionario.has(n) || /^\d/.test(n)) return;
    out.add(n);
  });
  return out;
}
