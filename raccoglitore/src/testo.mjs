// Funzioni per confrontare i titoli.
const PAROLE_VUOTE = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'di', 'a', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra', 'e', 'ed', 'o', 'che', 'del', 'dello', 'della', 'dei', 'degli', 'delle', 'al', 'allo', 'alla', 'ai', 'agli', 'alle', 'dal', 'dalla', 'dai', 'dalle', 'nel', 'nella', 'nei', 'nelle', 'sul', 'sulla', 'sui', 'sulle', 'si', 'è', 'non', 'più', 'ad', 'ha', 'sono', 'anche', 'dopo', 'prima', 'aprilia',
  // articoli con l'apostrofo ("dell’Asam", "nell’area"): il segno ’ diventa uno spazio e restava la parola "dell"
  'dell', 'nell', 'dall', 'sull', 'all', 'quell', 'quest']);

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
export const pulisciSottotitolo = (testo = '') => String(testo ?? '').replace(/\s+L['’]articolo\s[\s\S]*$/i, '');

export function frasiTesto(testo = '', paroleDiFila = 8) {
  const pulito = normalizza(pulisciSottotitolo(testo));
  const p = pulito ? pulito.split(' ') : [];
  const out = new Set();
  for (let i = 0; i + paroleDiFila <= p.length; i++) out.add(p.slice(i, i + paroleDiFila).join(' '));
  return out;
}

// Somiglianza del contenuto (titolo + sottotitolo) pesata sulle parole rare:
// una parola che compare in pochi articoli (es. "elicottero", "kartodromi") conta molto,
// una parola comune (es. "comune", "carabinieri") conta poco. Va da 0 (niente in comune) a 1 (stesse parole).
// pesi: Map parola → peso (vedi pesiParole).
export function pesiParole(insiemi) {
  const df = new Map();
  for (const ins of insiemi) for (const w of ins) df.set(w, (df.get(w) ?? 0) + 1);
  const n = insiemi.length;
  const pesi = new Map();
  for (const [w, c] of df) pesi.set(w, Math.log((n + 1) / (c + 0.5)) ** 2);
  return pesi;
}

export function similaritaPesata(a, b, pesi) {
  if (!a.size || !b.size) return 0;
  let comune = 0, na = 0, nb = 0;
  for (const w of a) { const p = pesi.get(w) ?? 0; na += p; if (b.has(w)) comune += p; }
  for (const w of b) nb += pesi.get(w) ?? 0;
  return na && nb ? comune / Math.sqrt(na * nb) : 0;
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
export function nomiPropri(titolo, dizionario, { soloInMezzo = false, conLuoghi = false } = {}) {
  const out = new Set();
  const pezzi = (titolo ?? '').split(/[^\p{L}\p{N}']+/u).flatMap((t) => t.split("'")).filter(Boolean);
  const norm = pezzi.map((p) => normalizza(p));
  pezzi.forEach((p, i) => {
    if (soloInMezzo && i === 0) return;
    // nome di un luogo (Teatro Europa, Parco dei Mille): non conta come protagonista
    if (!conLuoghi && (LUOGHI.has(norm[i - 1]) || (LUOGHI.has(norm[i - 2]) && ['dei', 'del', 'della', 'di', 'delle', 'degli'].includes(norm[i - 1])))) return;
    if (p.length < 4 || p === p.toUpperCase() || p[0] !== p[0].toUpperCase()) return;
    const n = normalizza(p);
    if (!n || NON_NOMI.has(n) || dizionario.has(n) || /^\d/.test(n)) return;
    out.add(n);
  });
  return out;
}

/**
 * Nome e cognome delle persone scritti di seguito con la maiuscola ("Giacomo Stradaioli" → "giacomo stradaioli").
 * Almeno una delle due parole non deve mai comparire in minuscolo nei testi (così vale anche "Rosa Mancini").
 */
export function nomiECognomi(testo, dizionario) {
  const out = new Set();
  for (const m of String(testo ?? '').matchAll(/(?<![\p{L}\p{N}])(?=(\p{Lu}\p{Ll}{2,}) (\p{Lu}['’]?\p{L}*\p{Ll}{2,})(?![\p{L}\p{N}]))/gu)) {
    const due = [normalizza(m[1]), normalizza(m[2])];
    if (due.some((n) => NON_NOMI.has(n) || LUOGHI.has(n)) || due.every((n) => dizionario.has(n))) continue;
    out.add(due.join(' '));
  }
  return out;
}

const MESI = /^(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)/;
/**
 * I "dettagli" di un testo: nomi propri (anche di vie e posti) e numeri di almeno 2 cifre
 * (es. "107" soggetti, "46enne", "23" tonnellate). Non contano anni (2026), date ("18 dicembre") e orari (17:30).
 */
export function dettagli(testo, dizionario) {
  // la prima parola di ogni frase ha sempre la maiuscola ("Rogo a Campoverde", "Fiamme nella notte"): non conta
  const out = new Set();
  for (const frase of String(testo ?? '').split(/[.!?:;|–—«»"“”]+|\s-\s/)) {
    for (const n of nomiPropri(frase.trim(), dizionario, { soloInMezzo: true, conLuoghi: true })) out.add(n);
  }
  const t = normalizza(String(testo ?? '').replace(/\d{1,2}[:.]\d{2}/g, ' '));
  const p = t.split(' ');
  p.forEach((w, i) => {
    const m = w.match(/^(\d{2,})([a-z]*)$/);
    if (!m) return;
    const n = Number(m[1]);
    if (n >= 1900 && n <= 2100) return;
    if (!m[2] && MESI.test(p[i + 1] ?? '')) return;
    out.add(m[1]);
  });
  return out;
}

// Alcuni giornali (es. Mondoreale) mettono davanti al titolo una parola in maiuscolo e una barra:
// "APRILIA | Deposito di esplosivi..." o "RUNNING | Runforever Aprilia...".
// Se la parola è un luogo diventa "Aprilia, Deposito di esplosivi..." (così il filtro del luogo la riconosce,
// es. "Latina, ..." = altro comune); se è un argomento ("RUNNING") si toglie.
export function pulisciPrefissoTitolo(titolo = '', luoghi = []) {
  const m = String(titolo).match(/^\s*([A-ZÀ-ÖØ-Þ'’.\s]{3,40}?)\s*\|\s*(\S[\s\S]*)$/);
  if (!m) return titolo;
  const prefisso = m[1].trim();
  const resto = m[2].trim();
  if (!luoghi.some((l) => normalizza(l) === normalizza(prefisso))) return resto;
  const nome = prefisso.toLowerCase().replace(/(^|[\s'’])(\p{L})/gu, (x, a, b) => a + b.toUpperCase());
  return `${nome}, ${resto}`;
}
