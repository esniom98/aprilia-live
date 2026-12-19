// COLLEGAMENTI: terza fase del raggruppamento (dopo le prove tra articoli e gli indizi, vedi raggruppa.mjs).
// Invece di guardare solo titoli e sottotitoli, si LEGGE il testo degli articoli (src/lettura.mjs) e si confrontano
// le storie come farebbe un redattore: chi (nomi di persone, enti, società), dove (vie, località), quanti (numeri, età)
// e di cosa parla il testo (parole rare in comune).
//
// Per ogni coppia di storie uscite a meno di 'ore' ore:
//  - somiglianza del testo: parole in comune pesate sulla rarità (una parola usata in poche storie della settimana pesa molto);
//  - "ancore": nomi propri e numeri che compaiono SOLO in queste due storie (o in pochissime) e in tutte e due;
//  - COLLEGAMENTO SICURO (si uniscono da sole): testo molto simile E almeno 'ancoreSicure' ancore, di cui almeno un nome;
//  - CASO DUBBIO: testo abbastanza simile e almeno un'ancora. Lo decide il giudice (Claude, src/giudice.mjs), se c'è;
//    senza giudice resta separato (meglio una notizia doppia che due notizie diverse unite).
//  - TESTO MOLTO SIMILE (dal 19/12): somiglianza almeno 'sogliaTestoSolo' con il testo vero letto di tutte e due le storie: si uniscono anche senza ancore (cronaca senza nomi, es. violenza in famiglia).
// I blocchi di sempre (età diverse, date diverse, nomi in conflitto) valgono anche qui, controllati su tutta la storia.
import { normalizza, parole } from './testo.mjs';

export const VALORI_COLLEGAMENTI = {
  attivo: true,
  ore: 48,
  sogliaSicura: 0.3,
  ancoreSicure: 3,
  sogliaTestoSolo: 0.4,
  paroleTestoLetto: 60,
  sogliaDubbio: 0.12,
  ancoreDubbio: 1,
  massimoStorieAncora: 2,
  // parole con la maiuscola che non sono "ancore" (città, istituzioni, testate, parole di servizio)
  nonAncore: []
};

const NON_ANCORE = new Set(['aprilia', 'latina', 'roma', 'lazio', 'italia', 'pontina', 'nettuno', 'anzio', 'cisterna', 'pomezia', 'ardea', 'velletri',
  'comune', 'regione', 'provincia', 'carabinieri', 'polizia', 'questura', 'procura', 'tribunale', 'prefettura', 'asl', 'sindaco', 'giunta',
  'consiglio', 'comunale', 'regionale', 'stato', 'governo', 'ministero', 'guardia', 'finanza', 'vigili', 'fuoco', 'locale', 'municipale',
  'news', 'notizie', 'foto', 'video', 'redazione', 'articolo', 'leggi', 'anche', 'facebook', 'instagram', 'whatsapp', 'telegram', 'youtube',
  'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre',
  'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica', 'natale', 'capodanno', 'covid', 'europa', 'europea']);

/**
 * L'IMPRONTA di un testo: le parole scritte in minuscolo, le parole con la maiuscola in mezzo alla frase (possibili nomi)
 * e i numeri di almeno 2 cifre (età, quantità; non anni, date e orari). È un elenco di parole in ordine alfabetico:
 * basta per confrontare due articoli ma non permette di ricostruire il testo (che non si pubblica nel repository).
 */
export function improntaDi(testo = '') {
  const minuscole = new Set(), maiuscole = new Set(), numeri = new Set();
  const pulito = String(testo ?? '').replace(/\d{1,2}[:.]\d{2}/g, ' ');
  for (const frase of pulito.split(/[.!?:;|«»"“”()\[\]]+|\s[-–—]\s/)) {
    const pezzi = frase.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    pezzi.forEach((p, i) => {
      if (!/\p{L}/u.test(p)) return;
      const n = normalizza(p);
      if (!n) return;
      if (p === p.toLowerCase()) { minuscole.add(n); return; }
      // la prima parola della frase ha sempre la maiuscola; le parole TUTTE MAIUSCOLE sono titoli urlati o sigle
      if (i === 0 || p.length < 4 || (p.length > 4 && p === p.toUpperCase())) return;
      if (p[0] === p[0].toUpperCase()) maiuscole.add(n);
    });
  }
  const t = normalizza(pulito).split(' ');
  t.forEach((w, i) => {
    const m = w.match(/^(\d{2,})(enne|mila)?$/);
    if (!m) return;
    const n = Number(m[1]);
    if (n >= 1900 && n <= 2100) return; // anni
    if (/^(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)/.test(t[i + 1] ?? '')) return; // date
    numeri.add(`#${m[1]}${m[2] ?? ''}`);
  });
  return { minuscole: [...minuscole].sort(), maiuscole: [...maiuscole].sort(), numeri: [...numeri].sort() };
}

/** Unisce più impronte (es. titolo + sottotitolo + testo). */
const unisciImpronte = (lista) => ({
  minuscole: lista.flatMap((x) => x?.minuscole ?? []),
  maiuscole: lista.flatMap((x) => x?.maiuscole ?? []),
  numeri: lista.flatMap((x) => x?.numeri ?? [])
});

/** Ancore di un'impronta: nomi (con la maiuscola e mai scritti in minuscolo nei testi di questi giorni) e numeri. */
export function ancoreDi(impronta, dizionario, extra = new Set()) {
  const out = new Set(impronta.numeri ?? []);
  for (const n of impronta.maiuscole ?? []) if (!dizionario.has(n) && !NON_ANCORE.has(n) && !extra.has(n)) out.add(n);
  return out;
}

/** Le parole (radici) di un'impronta, per la somiglianza del testo. */
export const paroleDi = (impronta) => parole([...(impronta.minuscole ?? []), ...(impronta.maiuscole ?? [])].join(' '));

/** Impronta completa di un articolo: titolo + sottotitolo + testo (impronte: Map id → impronta del testo). */
export function improntaArticolo(a, impronte) {
  return unisciImpronte([improntaDi(`${a.titolo ?? ''}. ${a.sottotitolo ?? ''}`), impronte.get(a.id)]);
}

/**
 * Prepara le "schede" delle storie per il confronto. storie: array di array di articoli (già con titolo e sottotitolo
 * riscritti con gli alias); impronte: Map id → impronta del testo dell'articolo (vedi improntaDi).
 */
export function schede(storie, impronte, regole = {}) {
  const C = { ...VALORI_COLLEGAMENTI, ...regole };
  const tutte = new Map(storie.flat().map((a) => [a, improntaArticolo(a, impronte)]));
  const dizionario = new Set([...tutte.values()].flatMap((x) => x.minuscole));
  const extra = new Set((C.nonAncore ?? []).map((x) => normalizza(x)));
  const out = storie.map((arts) => ({
    arts,
    da: Math.min(...arts.map((a) => Date.parse(a.data))),
    a: Math.max(...arts.map((a) => Date.parse(a.data))),
    parole: new Set(arts.flatMap((a) => [...paroleDi(tutte.get(a))])),
    ancore: new Set(arts.flatMap((a) => [...ancoreDi(tutte.get(a), dizionario, extra)])),
    categorie: new Set(arts.map((a) => a.categoria).filter(Boolean)),
    // la storia ha almeno un articolo di cui si è letto il testo vero (non solo titolo e sottotitolo)
    letta: arts.some((a) => (impronte.get(a.id)?.minuscole?.length ?? 0) >= C.paroleTestoLetto)
  }));
  // rarità calcolata sulle STORIE (una notizia ripresa da 10 giornali conta una volta)
  const df = new Map(), dfAncore = new Map();
  for (const s of out) {
    for (const w of s.parole) df.set(w, (df.get(w) ?? 0) + 1);
    for (const w of s.ancore) dfAncore.set(w, (dfAncore.get(w) ?? 0) + 1);
  }
  const n = out.length;
  const peso = (w) => Math.log((n + 1) / ((df.get(w) ?? 0) + 0.5)) ** 2;
  for (const s of out) s.norma = Math.sqrt([...s.parole].reduce((t, w) => t + peso(w), 0)) || 1;
  return { schede: out, peso, dfAncore, C };
}

/** Confronto tra due schede: { somiglianza, ancore: [...] }. */
export function confronta(x, y, { peso, dfAncore, C }) {
  let comune = 0;
  const [piccolo, grande] = x.parole.size <= y.parole.size ? [x, y] : [y, x];
  for (const w of piccolo.parole) if (grande.parole.has(w)) comune += peso(w);
  const somiglianza = comune / (x.norma * y.norma);
  const ancore = [...x.ancore].filter((w) => y.ancore.has(w) && (dfAncore.get(w) ?? 0) <= C.massimoStorieAncora);
  return { somiglianza, ancore, lette: Boolean(x.letta && y.letta) };
}

/** Che cosa fare con due storie: 'unisci', 'testo' (unisci, solo per il testo molto simile), 'dubbio' o null. */
export function verdetto({ somiglianza, ancore, lette = false }, C) {
  const nomi = ancore.filter((w) => !w.startsWith('#'));
  if (somiglianza >= C.sogliaSicura && ancore.length >= C.ancoreSicure && nomi.length >= 1) return 'unisci';
  // Notizie di cronaca senza nomi (violenza in famiglia, incidenti): non ci sono ancore, ma il testo racconta le stesse cose
  // (stessi dettagli rari). Serve un testo MOLTO simile; restano i blocchi (età, date, numeri tutti diversi, nomi in conflitto).
  // Solo se di tutte e due le storie si è letto il testo vero: con titolo e sottotitolo le parole di servizio
  // ("i biancocelesti vincono 2 a 1 in casa...") fanno sembrare uguali due partite diverse.
  if (C.sogliaTestoSolo > 0 && lette && somiglianza >= C.sogliaTestoSolo) return 'testo';
  if (somiglianza >= C.sogliaDubbio && ancore.length >= C.ancoreDubbio) return 'dubbio';
  return null;
}

/** L'articolo che rappresenta una storia davanti al giudice: quello con più testo (a pari testo, l'id più piccolo). */
export function rappresentante(arts, impronte) {
  const lunghezza = (a) => (impronte.get(a.id)?.minuscole?.length ?? 0) * 1000 + String(a.sottotitolo ?? '').length;
  return [...arts].sort((p, q) => lunghezza(q) - lunghezza(p) || String(p.id).localeCompare(String(q.id)))[0];
}

/** Impronte salvate in forma corta ({ id: ["minuscole", "maiuscole", "numeri"] }, parole separate da spazi) → Map id → impronta. */
export function impronteSalvate(dati = {}) {
  const lista = (s) => (s ? String(s).split(' ') : []);
  return new Map(Object.entries(dati).map(([id, [m, M, n]]) => [id, { minuscole: lista(m), maiuscole: lista(M), numeri: lista(n) }]));
}
/** Impronta → forma corta da salvare. */
export const improntaCorta = (i) => [i.minuscole.join(' '), i.maiuscole.join(' '), i.numeri.join(' ')];
