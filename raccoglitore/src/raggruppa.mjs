// Mette insieme le notizie che parlano dello stesso fatto (anche da siti diversi).
// Regole in dati/config/ranking.json → "raggruppamento" (spiegazione nel campo _aiuto).
//
// Come funziona (dal 17/12/2026, riscritto dopo gli errori del 17/12):
//  1. PROVE tra due articoli. Due articoli sono lo stesso fatto se c'è almeno una di queste prove:
//     - titoli simili (parole in comune, 'sogliaTitoli'; per due articoli della stessa testata serve di più, 'sogliaStessaTestata':
//       due avvisi del Comune con poche parole uguali sono notizie diverse);
//     - stesso comunicato: sottotitoli con 'paroleDiFila' parole di fila identiche (e almeno una parola in comune nei titoli);
//     - stesso contenuto: titolo + sottotitolo con molte parole rare in comune ('sogliaContenuto'), stessa categoria
//       e almeno un dettaglio in comune (nome, via, numero) senza dettagli che si contraddicono;
//     - stesso lutto: tutti e due parlano della morte della stessa persona (nome e cognome), anche se i giornali l'hanno messa
//       in categorie diverse (Stradaioli, 26/12: una storia in Cronaca, una in Politica e una in Info utili);
//     - stesso protagonista raro per eventi e cultura (es. "Antonino" in pochi titoli), non per le scuole.
//  2. INDIZI tra due storie già fatte: parole dei titoli che in quei giorni usano SOLO quelle due storie
//     (es. "46enne" e "distributore"). Si contano le storie, non gli articoli: una notizia ripresa da 10 giornali conta una volta.
//  3. BLOCCHI, controllati su TUTTA la storia prima di ogni unione (così una catena A-B-C non unisce A e C se si contraddicono):
//     - età diverse (46enne e 31enne = persone diverse), date diverse nei titoli ("15 dicembre" e "16 dicembre": due meteo diversi);
//     - nomi diversi nei titoli (open day alla "Orzini" e alla "Pascoli", "contro il Trastevere" e "contro la Cynthialbalonga");
//     - solo per gli indizi: numeri tutti diversi nei titoli (107 persone e 91 veicoli contro 8mila euro e 46enne).
//  4. ORDINE: si uniscono prima le coppie con la prova più forte, poi le altre. Il risultato non dipende dall'ordine
//     in cui arrivano gli articoli (prima un articolo poteva finire in storie diverse a seconda di chi arrivava per primo).
// Quanto è giusto si misura sul banco di prova: node strumenti/misura-raggruppamento.mjs
import { parole, similarita, normalizza, trova, creaDizionario, nomiPropri, nomiECognomi, frasiTesto, pulisciSottotitolo, pesiParole, similaritaPesata, dettagli } from './testo.mjs';
import { nomiRari } from './categorie.mjs';
import { schede, confronta, verdetto, rappresentante, improntaDi, VALORI_COLLEGAMENTI } from './collegamenti.mjs';
import { chiaveCoppia } from './giudice.mjs';

// ---- Numeri scritti in modi diversi ----
// "46 anni" = "46enne", "undicimila" = "11mila", "ventenne" = "20enne": due giornali che scrivono la stessa età
// o la stessa cifra in modo diverso hanno lo stesso indizio.
const DECINE = { venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90 };
const UNITA = { uno: 1, un: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9 };
const PICCOLI = { dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19, ...DECINE };
function numeroInLettere(w) {
  if (PICCOLI[w]) return PICCOLI[w];
  if (UNITA[w] && w !== 'un') return UNITA[w];
  for (const [d, v] of Object.entries(DECINE)) {
    const radice = d.slice(0, -1); // "quarant" + "asei" / "otto"
    for (const [u, vu] of Object.entries(UNITA)) if (w === radice + u || w === d + u) return v + vu;
  }
  return null;
}
// Pesi: "quattro quintali", "4 quintali" e "400 kg" diventano "400 chili" (30/12: i fuochi d'artificio sequestrati erano due
// storie perché 4 e 400 sembravano numeri diversi). Con la virgola ("1,5 tonnellate") il peso resta com'è scritto.
const CHILI = { quintale: 100, quintali: 100, tonnellata: 1000, tonnellate: 1000, kg: 1, chilo: 1, chilogrammi: 1 };
const PESO = new RegExp(`(?<!\\d )\\b(\\d+|[a-z]+) (${Object.keys(CHILI).join('|')})\\b`, 'g');
const inChili = (x, n, unita) => {
  const v = /^\d/.test(n) ? Number(n) : /^una?$/.test(n) ? 1 : numeroInLettere(n);
  return v ? `${v * CHILI[unita]} chili` : x;
};
export function uniformaNumeri(testo = '') {
  return normalizza(testo)
    .replace(PESO, inChili)
    .replace(/\b(\d{1,3}) anni\b/g, '$1enne')
    .replace(/\b([a-z]+?)(enne|mila)\b/g, (x, n, fine) => { const v = numeroInLettere(n) ?? numeroInLettere(`${n}i`) ?? numeroInLettere(`${n}a`) ?? numeroInLettere(`${n}e`) ?? numeroInLettere(`${n}o`); return v ? `${v}${fine}` : x; });
}
const ETA = /^\d{1,3}enn/; // come resta "25enne" dopo parole()
const eta = (t) => new Set([...uniformaNumeri(t).matchAll(/\b(\d{1,3})enne\b/g)].map((m) => m[1]));
// numeri dei titoli ("107", "24", "8mila", "46enne"); non contano anni (2026) e date ("15 dicembre")
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
// "112" e gli altri numeri di emergenza non sono quantità: "chiama il 112" (LatinaToday) e "47enne" (Mondoreale) sono lo stesso fatto
const EMERGENZA = /^(112|113|115|117|118|1515|1522|1530)$/;
const numeri = (t) => {
  const p = uniformaNumeri(t).split(' ');
  return p.filter((w, i) => /\d/.test(w) && !/^(19|20)\d\d$/.test(w) && !EMERGENZA.test(w) && !MESI.includes(p[i + 1]));
};
// date nei titoli: "15 dicembre", "1° gennaio" → "15-12". Due titoli con date tutte diverse parlano di giorni diversi
// (es. "Meteo Aprilia, 15 dicembre" e "Meteo Aprilia, 16 dicembre").
const date = (t) => new Set([...normalizza(t).matchAll(/\b(\d{1,2}) (gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b/g)]
  .map((m) => `${Number(m[1])}-${MESI.indexOf(m[2]) + 1}`));

const VALORI = {
  finestraOre: 48,
  sogliaTitoli: 0.5,
  quasiUguali: 0.75,
  sogliaStessaTestata: 0.6,
  paroleDiFila: 8,
  sogliaContenuto: 0.4,
  luoghi: [],
  protagonista: { categorie: ['eventi'], nonPer: [], massimoTitoli: 3 },
  lutti: { frasi: [] },
  alias: [],
  modiDiDire: [],
  indizi: { minimo: 2, minimoTesto: 3, minimoConEta: 2, articoliSommati: 6, ore: 24, massimoStorieSettimana: 4, paroleGeneriche: [], luoghiValgonoMezzo: true },
  collegamenti: VALORI_COLLEGAMENTI
};

/** Le regole del raggruppamento, da ranking.json → raggruppamento (con i valori normali per quelle che mancano). */
export function regole(cfg = {}) {
  const r = cfg.raggruppamento ?? {};
  return { ...VALORI, ...r, protagonista: { ...VALORI.protagonista, ...(r.protagonista ?? {}) }, lutti: { ...VALORI.lutti, ...(r.lutti ?? {}) }, indizi: { ...VALORI.indizi, ...(r.indizi ?? {}) },
    collegamenti: { ...VALORI.collegamenti, ...(r.collegamenti ?? {}) } };
}

// ---- Nomi diversi della stessa cosa (alias) ----
// ranking.json → raggruppamento.alias: [["Asam", "Aprilia Multiservizi", "Multiservizi", "ASAM"], ...]: il primo nome è quello
// che si usa per confrontare, gli altri sono modi diversi di chiamare lo stesso ente. Prima di confrontare gli articoli si
// riscrivono titolo e sottotitolo con il primo nome (solo per il raggruppamento: nell'app i titoli restano come sono).
// Allo stesso modo ranking.json → raggruppamento.modiDiDire: espressioni che vogliono dire la stessa cosa
// ("trovato morto" e "ritrovato senza vita" sono 5 parole tutte diverse per lo stesso fatto).
const SPAZIO_PAROLA = '(?<![\\p{L}\\p{N}])';
const FINE_PAROLA = '(?![\\p{L}\\p{N}])';
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function conAlias(articoli, alias = []) {
  const regole = alias.filter((g) => Array.isArray(g) && g.length > 1).map(([nome, ...altri]) => ({
    nome,
    re: new RegExp(`${SPAZIO_PAROLA}(${[...altri].sort((x, y) => y.length - x.length).map(escape).join('|')})${FINE_PAROLA}`, 'giu')
  }));
  if (!regole.length) return articoli;
  const riscrivi = (t) => (t == null ? t : regole.reduce((x, r) => x.replace(r.re, r.nome), String(t)));
  return articoli.map((a) => ({ ...a, titolo: riscrivi(a.titolo), sottotitolo: riscrivi(a.sottotitolo), _originale: a._originale ?? a }));
}

const jaccard = (x, y) => {
  if (!x.size || !y.size) return 0;
  let c = 0;
  for (const w of x) if (y.has(w)) c++;
  return c / (x.size + y.size - c);
};

// Prepara gli articoli e le prove tra due articoli.
function confrontatore(articoli, cfg, impronte = new Map(), contesto = articoli) {
  const R = regole(cfg);
  const dizionario = creaDizionario(articoli);
  const generiche = new Set([...parole((R.indizi.paroleGeneriche ?? []).join(' '))]);
  // quartieri e posti: non sono protagonisti (il presepe e la panchina rossa di Carroceto sono due notizie diverse)
  const luoghi = new Set(R.luoghi.flatMap((l) => normalizza(l).split(' ')).filter((w) => w.length >= 4));
  const rari = new Set([...nomiRari(contesto, dizionario, R.protagonista.massimoTitoli)].filter((n) => !luoghi.has(n)));
  const categoriePerNome = new Set(R.protagonista.categorie ?? []);
  const nonPerNome = R.protagonista.nonPer ?? [];
  // frasi "di sito": compaiono nei sottotitoli di 3 o più articoli della stessa testata (es. "News di Aprilia in tempo reale"
  // di Sfera Magazine). Sono testo fisso del sito, non del fatto: non contano come testo in comune.
  const frasiDi = new Map(articoli.map((a) => [a, R.paroleDiFila > 0 ? frasiTesto(a.sottotitolo, R.paroleDiFila) : new Set()]));
  const conteggio = new Map();
  for (const [a, frasi] of frasiDi) for (const f of frasi) {
    const k = `${a.fonteId ?? a.fonte}\u0000${f}`;
    conteggio.set(k, (conteggio.get(k) ?? 0) + 1);
  }
  const frasiUtili = (a) => new Set([...(frasiDi.get(a) ?? [])].filter((f) => (conteggio.get(`${a.fonteId ?? a.fonte}\u0000${f}`) ?? 0) < 3));
  // contenuto: parole di titolo + sottotitolo, con il peso calcolato su tutti gli articoli (più rara = più pesante)
  const paroleContenuto = new Map(articoli.map((a) => [a, parole(`${a.titolo ?? ''} ${pulisciSottotitolo(a.sottotitolo)}`)]));
  const pesi = pesiParole([...paroleContenuto.values()]);
  const prepara = (a) => {
    const sotto = pulisciSottotitolo(a.sottotitolo);
    const tutto = `${a.titolo ?? ''} ${sotto}`;
    return {
      ...a,
      _originale: a._originale ?? a,
      _ms: new Date(a.data).getTime(),
      _fonte: normalizza(a.fonte ?? a.fonteId ?? ''),
      _parole: parole(a.titolo),
      _tutte: new Set(normalizza(a.titolo).split(' ')),
      _nomi: nomiPropri(a.titolo, dizionario),
      _nomiInMezzo: nomiPropri(a.titolo, dizionario, { soloInMezzo: true }),
      _frasi: frasiUtili(a),
      _contenuto: paroleContenuto.get(a) ?? new Set(),
      _dettagli: dettagli(`${a.titolo ?? ''}. ${sotto}`, dizionario),
      _dettagliTitolo: dettagli(a.titolo, dizionario),
      _testo: new Set(normalizza(tutto).replace(/\b(\d+)([a-z]+)\b/g, '$1 $1$2').split(' ')),
      // con il testo dell'articolo (terza fase, collegamenti): un nome scritto nel testo non è un "nome in conflitto"
      _testoPieno: new Set([...normalizza(tutto).replace(/\b(\d+)([a-z]+)\b/g, '$1 $1$2').split(' '),
        ...(impronte.get(a.id)?.minuscole ?? []), ...(impronte.get(a.id)?.maiuscole ?? []), ...(impronte.get(a.id)?.numeri ?? []).map((x) => x.slice(1))]),
      _haSotto: normalizza(sotto).split(' ').length >= 5,
      _noNome: nonPerNome.some((f) => trova(` ${normalizza(tutto)} `, f)),
      _lutto: (R.lutti.frasi ?? []).some((f) => trova(` ${normalizza(tutto)} `, f)),
      _persone: nomiECognomi(tutto, dizionario),
      _personeTitolo: nomiECognomi(a.titolo, dizionario),
      _testoLungo: ` ${normalizza(tutto)} `,
      _eta: eta(tutto),
      _date: date(a.titolo ?? ''),
      _numeri: new Set(numeri(a.titolo ?? ''))
    };
  };
  // dettagli: almeno uno in comune, e quelli di ogni titolo presenti anche nell'altro articolo (titolo o sottotitolo)
  // e se tutti e due hanno numeri (età, quantità), almeno uno uguale: "35enne" e "42enne" sono due persone diverse
  const numeriDettagli = (x) => [...x._dettagli].filter((d) => /^\d/.test(d));
  const dettagliCompatibili = (a, b) => [...a._dettagli].some((d) => b._testo.has(d))
    && [...a._dettagliTitolo].every((d) => b._testo.has(d)) && [...b._dettagliTitolo].every((d) => a._testo.has(d))
    && (!numeriDettagli(a).length || !numeriDettagli(b).length || numeriDettagli(a).some((d) => numeriDettagli(b).includes(d)));
  // nomi LEGATI: due nomi scritti insieme nello stesso articolo (titolo o sottotitolo) di questi giorni.
  // Es. Studio 93: "Aprilia Multiservizi, ... nuovo liquidatore unico" / "Sarà Giampiero Sirleo ad occuparsi della chiusura dell'Asam":
  // Multiservizi, Sirleo e Asam sono legati, quindi "chiudere la Multiservizi" e "liquidatore dell'Asam: incarico a Sirleo"
  // non sono "nomi diversi". Vale solo per gli indizi (seconda fase), che chiedono già parole rare in comune nei titoli.
  const legati = new Map();
  for (const a of articoli) {
    const nomi = [...dettagli(`${a.titolo ?? ''}. ${pulisciSottotitolo(a.sottotitolo)}`, dizionario)].filter((d) => !/^\d/.test(d));
    for (const n of nomi) { if (!legati.has(n)) legati.set(n, new Set()); for (const m of nomi) if (m !== n) legati.get(n).add(m); }
  }
  const nomiComuni = (a, b) => [...new Set([...a._nomi, ...b._nomi])].filter((n) => a._tutte.has(n) && b._tutte.has(n));
  const frasiComuni = (a, b) => [...a._frasi].some((f) => b._frasi.has(f));
  const somiglianzaContenuto = (a, b) => similaritaPesata(a._contenuto, b._contenuto, pesi);

  // stesso lutto: tutti e due parlano di una morte e hanno in comune nome e cognome di una persona, con il cognome in tutti e
  // due i titoli. Se ogni titolo ha anche un'altra persona che nell'altro articolo non c'è, sono due morti diverse
  // ("Addio a Mario Rossi, il cordoglio di Principi" e "Addio a Luigi Bianchi, il cordoglio di Principi").
  const haPersona = (x, nome) => x._testoLungo.includes(` ${nome} `);
  const stessoLutto = (a, b) => {
    if (!a._lutto || !b._lutto) return false;
    const inComune = [...a._persone, ...b._persone].some((nome) => {
      const cognome = nome.split(' ').at(-1);
      return haPersona(a, nome) && haPersona(b, nome) && a._tutte.has(cognome) && b._tutte.has(cognome);
    });
    const altra = (x, y) => [...x._personeTitolo].some((nome) => !haPersona(y, nome));
    return inComune && !(altra(a, b) && altra(b, a));
  };

  /**
   * La prova più forte che a e b sono lo stesso fatto: { forza (0-1), tipo } oppure null.
   * forza ≥ sogliaTitoli = abbastanza per unire.
   */
  const prova = (a, b) => {
    if (a.link === b.link) return { forza: 2, tipo: 'stesso indirizzo' };
    const sim = similarita(a._parole, b._parole);
    // se tutte le parole in comune sono generiche ("arrestati", "due", "uomini") i titoli non sono una prova, salvo titoli quasi uguali
    const soloGeneriche = sim < R.quasiUguali && ![...a._parole].some((w) => b._parole.has(w) && !generiche.has(w));
    if (sim >= R.sogliaTitoli && !soloGeneriche && (!stessaTestata(a, b) || jaccard(a._parole, b._parole) >= R.sogliaStessaTestata)) return { forza: sim, tipo: 'titoli simili' };
    if (sim <= 0) return null; // nessuna parola in comune nei titoli: servono gli indizi (seconda fase)
    if (frasiComuni(a, b)) return { forza: R.sogliaTitoli, tipo: 'stesso comunicato' };
    if (stessoLutto(a, b)) return { forza: R.sogliaTitoli, tipo: 'stesso lutto' };
    if (R.sogliaContenuto > 0 && a._haSotto && b._haSotto && a.categoria && a.categoria === b.categoria
      && dettagliCompatibili(a, b) && somiglianzaContenuto(a, b) >= R.sogliaContenuto) return { forza: R.sogliaTitoli, tipo: 'stesso contenuto' };
    if (a.categoria && a.categoria === b.categoria && categoriePerNome.has(a.categoria) && !a._noNome && !b._noNome
      && nomiComuni(a, b).some((n) => rari.has(n))) return { forza: R.sogliaTitoli, tipo: 'stesso protagonista' };
    return null;
  };

  // stessa testata: con i titoli simili non basta avere parole in comune sul titolo più corto, servono parole in comune
  // su TUTTE le parole dei due titoli ('sogliaStessaTestata'). "Avviso all'utenza del IV Settore Urbanistica" e
  // "Avviso ... nuovo portale ... del Settore Urbanistica" (Comune di Aprilia) hanno 3 parole in comune su 13: due avvisi diversi.
  // Non è un blocco: due articoli della stessa testata sullo stesso fatto (Studio 93 sul Comune Riciclone, premio e
  // analisi del calo) si uniscono lo stesso se ci sono altre prove (altri giornali, indizi).
  const stessaTestata = (a, b) => a.link !== b.link && a._fonte && a._fonte === b._fonte;
  /**
   * Blocchi tra due storie (gruppi di articoli già preparati): motivo (testo) se non possono stare insieme, altrimenti null.
   * forza = la prova che le vuole unire: con titoli quasi uguali ('quasiUguali') i nomi non bloccano.
   */
  const bloccoStorie = (X, Y, forza = 0, { conLegati = false, conTesto = false, conNumeri = false } = {}) => {
    const unione = (S, campo) => new Set(S.flatMap((a) => [...a[campo]]));
    const etaX = unione(X, '_eta'), etaY = unione(Y, '_eta');
    if (etaX.size && etaY.size && ![...etaX].some((e) => etaY.has(e))) return 'età diverse';
    const dateX = unione(X, '_date'), dateY = unione(Y, '_date');
    if (dateX.size && dateY.size && ![...dateX].some((d) => dateY.has(d))) return 'date diverse';
    if (forza >= R.quasiUguali) return null;
    // numeri tutti diversi nei titoli, solo per le unioni con i soli "titoli simili" (18/12, caso vero): "oltre 13 chili di
    // hashish, due arresti" (Guardia di Finanza) e "fermata con hashish e 8mila euro, arrestata 46enne" avevano 3-4 parole
    // in comune (hashish, sequestro, spaccio, oltre) ma sono due fatti diversi: 13 contro 46enne, 8mila, 11mila.
    // Non vale per le altre prove (stesso comunicato, contenuto, indizi): lo stesso controllo dei Carabinieri si racconta
    // anche con numeri diversi ("24 multe" e "107 persone, 91 veicoli").
    if (conNumeri) {
      const numX = unione(X, '_numeri'), numY = unione(Y, '_numeri');
      if (numX.size && numY.size && ![...numX].some((n) => numY.has(n))) return 'numeri diversi';
    }
    // nomi in conflitto: le due storie hanno nomi "principali" (nel titolo di più di metà dei loro articoli),
    // nessuno in comune, e ognuna ne ha almeno uno che nell'altra storia (titoli e sottotitoli) non c'è proprio.
    // Es. open day alla "Orzini" e alla "Pascoli", "contro il Trastevere" e "contro la Cynthialbalonga",
    // "Antonino canta" e "Michela Borgia canta Mina" nello stesso teatro. Un nome scritto in un solo articolo su tanti non decide.
    const principali = (S) => {
      const conta = new Map();
      for (const a of S) for (const n of a._nomi) conta.set(n, (conta.get(n) ?? 0) + 1);
      return [...conta].filter(([, c]) => c * 2 > S.length).map(([n]) => n);
    };
    const testo = (S) => new Set(S.flatMap((a) => [...a[conTesto ? '_testoPieno' : '_testo']]));
    const nX = principali(X), nY = principali(Y), tX = testo(X), tY = testo(Y);
    const inComune = nX.some((n) => tY.has(n)) || nY.some((n) => tX.has(n))
      || (conLegati && nX.some((n) => nY.some((m) => legati.get(n)?.has(m))));
    if (!inComune && nX.some((n) => !tY.has(n)) && nY.some((n) => !tX.has(n))) return 'nomi in conflitto';
    return null;
  };
  const blocco = (a, b) => bloccoStorie([a], [b], similarita(a._parole, b._parole));
  return { prepara, prova, blocco, bloccoStorie, somiglianzaContenuto, R };
}

// ---- Le storie (gruppi di articoli) ----
class Storie {
  constructor(articoli, bloccoStorie) {
    this.padre = articoli.map((_, i) => i);
    this.membri = articoli.map((_, i) => [i]);
    this.articoli = articoli;
    this.bloccoStorie = bloccoStorie;
  }
  radice(i) { while (this.padre[i] !== i) { this.padre[i] = this.padre[this.padre[i]]; i = this.padre[i]; } return i; }
  /** Unisce le storie di i e j se non si bloccano (forza = la prova che le vuole unire). true se unite (o già insieme). */
  unisci(i, j, forza = 0, opzioni = {}) {
    const x = this.radice(i), y = this.radice(j);
    if (x === y) return true;
    const arts = (r) => this.membri[r].map((k) => this.articoli[k]);
    if (forza < 2 && this.bloccoStorie(arts(x), arts(y), forza, opzioni)) return false;
    const [grande, piccola] = this.membri[x].length >= this.membri[y].length ? [x, y] : [y, x];
    this.padre[piccola] = grande;
    this.membri[grande].push(...this.membri[piccola]);
    this.membri[piccola] = [];
    return true;
  }
  gruppi() {
    const out = [];
    this.articoli.forEach((_, i) => { if (this.padre[i] === i) out.push(this.membri[i].map((k) => this.articoli[k])); });
    return out;
  }
}

/**
 * opzioni (tutte facoltative):
 *  - testi: Map (o oggetto) id → testo dell'articolo (src/lettura.mjs). Senza testi la terza fase usa titolo e sottotitolo.
 *  - impronte: Map (o oggetto) id → impronta del testo (collegamenti.mjs, improntaDi), al posto dei testi (banco di prova).
 *  - giudizi: Map chiave coppia → { stesso, sicurezza } con le risposte del giudice (src/giudice.mjs, dati/giudizi.json).
 *  - contesto: tutti gli articoli conosciuti (archivio), anche più vecchi di quelli da raggruppare: servono solo a contare quanto è raro
 *    un nome. Senza, "Antonino" (5 titoli) diventava raro appena i primi articoli uscivano dai 7 giorni, e univa eventi diversi.
 *  - dubbi: un array dove si aggiungono i casi dubbi senza risposta del giudice (da chiedere: vedi decidiDubbi).
 */
const comeMap = (x) => (x instanceof Map ? x : new Map(Object.entries(x ?? {})));
// impronte dei testi (si calcolano una volta per testo)
const cacheImpronte = new Map();
function impronteDa({ testi, impronte }) {
  const out = new Map(comeMap(impronte));
  for (const [id, t] of comeMap(testi)) {
    if (!t || out.has(id)) continue;
    const k = `${id}\u0000${t.length}`;
    if (!cacheImpronte.has(k)) { if (cacheImpronte.size > 5000) cacheImpronte.clear(); cacheImpronte.set(k, improntaDi(t)); }
    out.set(id, cacheImpronte.get(k));
  }
  return out;
}

export function raggruppa(articoliVeri, cfg, opzioni = {}) {
  const impronte = impronteDa(opzioni);
  const { alias, modiDiDire } = regole(cfg);
  const articoli = conAlias(articoliVeri, [...alias, ...modiDiDire]);
  const { prepara, prova, bloccoStorie, R } = confrontatore(articoli, cfg, impronte, opzioni.contesto ?? articoli);
  // ordine fisso (data, poi indirizzo): lo stesso elenco dà sempre le stesse storie
  const pronti = articoli.map(prepara).sort((a, b) => a._ms - b._ms || String(a.link).localeCompare(String(b.link)));
  const finestra = R.finestraOre * 3600e3;
  const storie = new Storie(pronti, bloccoStorie);
  // fase 1: prove tra due articoli, dalla più forte alla più debole
  const coppie = [];
  for (let i = 0; i < pronti.length; i++) for (let j = i + 1; j < pronti.length; j++) {
    const a = pronti[i], b = pronti[j];
    if (a.link !== b.link && b._ms - a._ms > finestra) break;
    const p = prova(a, b);
    if (p && p.forza >= R.sogliaTitoli) coppie.push([p.forza, i, j, p.tipo]);
  }
  // stesso indirizzo anche fuori dalla finestra (es. due voci di Google Notizie che portano allo stesso articolo)
  const perLink = new Map();
  pronti.forEach((a, i) => { if (perLink.has(a.link)) coppie.push([2, perLink.get(a.link), i]); else perLink.set(a.link, i); });
  coppie.sort((x, y) => y[0] - x[0] || x[1] - y[1] || x[2] - y[2]);
  for (const [forza, i, j, tipo] of coppie) storie.unisci(i, j, forza, { conNumeri: tipo === 'titoli simili' });
  // fase 2: indizi tra storie
  unisciPerIndizi(storie, R);
  // fase 3: collegamenti letti nel testo degli articoli (e giudice per i casi dubbi)
  unisciPerLettura(storie, R, impronte, opzioni);
  return storie.gruppi()
    .map((g) => ({ articoli: g.map((a) => toglidati(a)), ultimaData: Math.max(...g.map((a) => a._ms)) }));
}

// Gli articoli tornano come sono entrati (senza i campi di lavoro).
const toglidati = (a) => a._originale;

/**
 * Seconda fase: unisce due storie che le prove tra articoli non hanno messo insieme ma che hanno almeno
 * 'indizi.minimo' INDIZI in comune nei titoli (o 1 nei titoli e 'indizi.minimoTesto' contando i sottotitoli,
 * 'indizi.minimoConEta' se uno è la stessa età), tutti nella stessa coppia di articoli se le due storie insieme
 * hanno più di 'indizi.articoliSommati' articoli.
 * Un indizio è una parola che nei giorni vicini compare SOLO in queste due storie (es. "46enne" e "distributore",
 * "kartodromo" e "dissequestrato"). I nomi dei quartieri e dei paesi valgono mezzo indizio (molte notizie diverse
 * succedono nello stesso posto: il presepe e la panchina rossa di Carroceto). Le parole di 'indizi.paroleGeneriche'
 * non sono mai indizi, e nemmeno le parole nei titoli di più di 'indizi.massimoStorieSettimana' storie di tutto l'elenco
 * (parole di tutti i giorni che mancano dall'elenco, es. "raccolta"). Serve anche: stessa categoria, uscite a meno di 'indizi.ore' ore, due testate diverse,
 * numeri dei titoli compatibili, e nessun blocco tra gli articoli. Si ripete finché si unisce qualcosa.
 */
function unisciPerIndizi(storie, R) {
  const ind = R.indizi;
  if (!ind.minimo) return;
  const finestra = (ind.ore ?? 24) * 3600e3;
  const generiche = new Set([...parole((ind.paroleGeneriche ?? []).join(' '))]);
  const luoghi = new Set([...parole((R.luoghi ?? []).join(' '))]);
  const utili = (testo) => [...parole(uniformaNumeri(testo))].filter((w) => (w.length >= 4 || /\d/.test(w)) && !generiche.has(w));
  const memoria = new Map();
  const paroleArticolo = (a) => {
    if (!memoria.has(a)) memoria.set(a, { parole: new Set(utili(a.titolo ?? '')), testo: new Set(utili(`${a.titolo ?? ''} ${pulisciSottotitolo(a.sottotitolo)}`)) });
    return memoria.get(a);
  };
  for (let giro = 0; giro < 6; giro++) {
    const gruppi = storie.articoli.map((_, i) => i).filter((i) => storie.padre[i] === i).map((r) => ({ r, arts: storie.membri[r].map((k) => storie.articoli[k]) }));
    const info = gruppi.map(({ r, arts }) => ({
      r,
      da: Math.min(...arts.map((a) => a._ms)), a: Math.max(...arts.map((a) => a._ms)),
      articoli: arts.map(paroleArticolo),
      parole: new Set(arts.flatMap((a) => [...paroleArticolo(a).parole])),
      testo: new Set(arts.flatMap((a) => [...paroleArticolo(a).testo])),
      categorie: new Set(arts.map((a) => a.categoria).filter(Boolean)),
      fonti: new Set(arts.map((a) => a._fonte)),
      numeri: new Set(arts.flatMap((a) => [...a._numeri]))
    }));
    const vicine = (x, y) => x.da - y.a <= finestra && y.da - x.a <= finestra;
    // in quante storie di tutto l'elenco (di solito 7 giorni) compare ogni parola dei titoli
    const frequenti = new Map();
    for (const z of info) for (const w of z.parole) frequenti.set(w, (frequenti.get(w) ?? 0) + 1);
    const candidate = [];
    for (let i = 0; i < info.length; i++) for (let j = i + 1; j < info.length; j++) {
      const x = info[i], y = info[j];
      if (!vicine(x, y)) continue;
      if (![...x.categorie].some((c) => y.categorie.has(c))) continue;
      if (new Set([...x.fonti, ...y.fonti]).size < 2) continue;
      // es. "fermati 107 soggetti e 91 veicoli" (controlli dei Carabinieri) e "fermata sulla Pontina con 8mila euro, 46enne"
      if (x.numeri.size && y.numeri.size && ![...x.numeri].some((n) => y.numeri.has(n))) continue;
      // peso di ogni parola in comune tra le due storie (0 = non è un indizio)
      const pesiIndizi = (campo) => {
        const pesi = new Map();
        for (const w of x[campo]) {
          if (!y[campo].has(w)) continue;
          if (info.filter((z) => z[campo].has(w) && (vicine(z, x) || vicine(z, y))).length > 2) continue;
          // parola "di tutti i giorni": nei titoli di troppe storie della settimana (es. "raccolta": differenziata, fondi, porta a porta)
          if (ind.massimoStorieSettimana && (frequenti.get(w) ?? 0) > ind.massimoStorieSettimana) continue;
          pesi.set(w, ind.luoghiValgonoMezzo && luoghi.has(w) ? 0.5 : 1);
        }
        return pesi;
      };
      const pesiTitoli = pesiIndizi('parole');
      if (!pesiTitoli.size) continue;
      const pesiTesto = pesiIndizi('testo');
      // Gli indizi devono stare tutti nella STESSA coppia di articoli (uno per storia): una storia con 30 titoli contiene
      // così tante parole che, sommandole tutte, si aggancerebbe a qualunque notizia (22/12: furto al Banco Alimentare,
      // acqua pubblica e parco canile in una storia sola).
      // Con pochi articoli in tutto (al massimo 'articoliSommati') il rischio non c'è e si sommano, come prima.
      const poche = x.articoli.length + y.articoli.length <= (ind.articoliSommati ?? 0);
      let forza = 0;
      for (const p of poche ? [x] : x.articoli) for (const q of poche ? [y] : y.articoli) {
        const somma = (campo, pesi, solo = () => true) => {
          let n = 0;
          for (const [w, peso] of pesi) if (p[campo].has(w) && q[campo].has(w) && solo(w)) n += peso;
          return n;
        };
        const neiTitoli = somma('parole', pesiTitoli);
        if (neiTitoli < 1) continue;
        const nelTesto = neiTitoli >= ind.minimo ? 0 : somma('testo', pesiTesto);
        // stessa età (es. "25enne" e "un giovane di 25 anni") scritta solo in queste due storie: è l'indizio più forte sulla
        // persona, quindi bastano 'minimoConEta' indizi in tutto, se nei titoli ce n'è uno che non è l'età (es. "autopsia")
        const conEta = ind.minimoConEta > 0 && nelTesto >= ind.minimoConEta && somma('testo', pesiTesto, (w) => ETA.test(w)) >= 1
          && somma('parole', pesiTitoli, (w) => !ETA.test(w)) >= 1;
        if (neiTitoli < ind.minimo && !(ind.minimoTesto && nelTesto >= ind.minimoTesto) && !conEta) continue;
        forza = Math.max(forza, neiTitoli * 10 + nelTesto);
      }
      if (!forza) continue;
      candidate.push([forza, x.r, y.r]);
    }
    if (!candidate.length) return;
    candidate.sort((p, q) => q[0] - p[0] || p[1] - q[1] || p[2] - q[2]);
    let unite = 0;
    const toccate = new Set();
    for (const [, p, q] of candidate) {
      // una unione per storia a ogni giro: dopo, le parole si ricontano (la storia unita conta una volta sola)
      if (toccate.has(p) || toccate.has(q)) continue;
      if (storie.radice(p) === storie.radice(q)) continue;
      if (storie.unisci(p, q, 0, { conLegati: true })) { unite++; toccate.add(p); toccate.add(q); }
    }
    if (!unite) return;
  }
}

/**
 * Terza fase: collegamenti tra storie letti nel TESTO degli articoli (src/collegamenti.mjs).
 * Collegamento sicuro → si uniscono; caso dubbio → decide il giudice (risposte già salvate in 'giudizi'),
 * altrimenti restano separate e il caso finisce in 'dubbi' (si chiede al giudice prima del giro successivo).
 * Si uniscono solo storie della stessa categoria (per i collegamenti sicuri) e senza blocchi (età, date, nomi in conflitto).
 */
function unisciPerLettura(storie, R, impronte, { giudizi = new Map(), dubbi = null } = {}) {
  const C = R.collegamenti;
  if (!C?.attivo) return;
  const finestra = (C.ore ?? 48) * 3600e3;
  const giaChiesti = new Set();
  for (let giro = 0; giro < 4; giro++) {
    const radici = storie.articoli.map((_, i) => i).filter((i) => storie.padre[i] === i);
    const gruppi = radici.map((r) => storie.membri[r].map((k) => storie.articoli[k]));
    const S = schede(gruppi, impronte, C);
    const candidate = [];
    for (let i = 0; i < S.schede.length; i++) for (let j = i + 1; j < S.schede.length; j++) {
      const x = S.schede[i], y = S.schede[j];
      if (x.da - y.a > finestra || y.da - x.a > finestra) continue;
      const c = confronta(x, y, S);
      const v = verdetto(c, C);
      if (!v) continue;
      const stessaCategoria = [...x.categorie].some((k) => y.categorie.has(k));
      let unire = (v === 'unisci' || v === 'testo') && stessaCategoria;
      if (!unire) {
        const ra = rappresentante(x.arts, impronte), rb = rappresentante(y.arts, impronte);
        const chiave = chiaveCoppia(ra, rb);
        const g = giudizi.get(chiave);
        if (g) unire = g.stesso === true && g.sicurezza === 'alta';
        else if (dubbi && !giaChiesti.has(chiave)) {
          giaChiesti.add(chiave);
          dubbi.push({ chiave, a: ra._originale ?? ra, b: rb._originale ?? rb, somiglianza: +c.somiglianza.toFixed(3), ancore: c.ancore });
        }
      }
      if (unire) candidate.push([c.somiglianza, radici[i], radici[j], v === 'testo']);
    }
    candidate.sort((p, q) => q[0] - p[0] || p[1] - q[1] || p[2] - q[2]);
    let unite = 0;
    const toccate = new Set();
    for (const [, p, q, soloTesto] of candidate) {
      if (toccate.has(p) || toccate.has(q) || storie.radice(p) === storie.radice(q)) continue;
      // con il solo testo simile (senza nomi né numeri in comune) contano anche i numeri tutti diversi (13 chili contro 46enne)
      if (storie.unisci(p, q, 0, { conLegati: true, conTesto: true, conNumeri: soloTesto })) { unite++; toccate.add(p); toccate.add(q); }
    }
    if (!unite) return;
  }
}

/**
 * Prima di raggruppare: chiede al giudice (Claude) i casi dubbi che non ha ancora deciso e salva le risposte in 'giudizi'.
 * Ripete finché trova casi nuovi (le unioni decise possono crearne altri), al massimo 3 volte.
 * Restituisce quante domande ha fatto. Senza giudice non fa niente.
 */
export async function decidiDubbi(articoli, cfg, { testi = new Map(), impronte = new Map(), giudizi = new Map(), giudice = null, contesto, adesso = Date.now() } = {}) {
  if (!giudice) return 0;
  const t = comeMap(testi);
  // tetto giornaliero: le domande delle ultime 24 ore sono già in 'giudizi'
  const massimo = giudice.regole?.massimoAlGiorno ?? Infinity;
  let fatteOggi = [...giudizi.values()].filter((g) => Date.parse(g.quando ?? 0) > adesso - 24 * 3600e3).length;
  let chieste = 0;
  for (let giro = 0; giro < 3; giro++) {
    const dubbi = [];
    raggruppa(articoli, cfg, { testi: t, impronte, giudizi, dubbi, contesto });
    const nuovi = dubbi.filter((d) => !giudizi.has(d.chiave));
    if (!nuovi.length) break;
    let risposte = 0;
    for (const d of nuovi) {
      if (fatteOggi >= massimo) return chieste;
      const r = await giudice.chiedi(d.a, d.b, t.get(d.a.id), t.get(d.b.id));
      if (!r) continue;
      chieste++; risposte++; fatteOggi++;
      giudizi.set(d.chiave, { ...r, quando: new Date(adesso).toISOString(), titoli: [d.a.titolo, d.b.titolo] });
    }
    if (!risposte) break;
  }
  return chieste;
}

/**
 * Rete di sicurezza per l'admin: coppie di articoli rimasti in storie DIVERSE ma un po' simili
 * (titoli o contenuto almeno 'soglia'), usciti a meno di 'finestraOre' ore, con il blocco che le tiene separate (se c'è).
 * Non cambia niente: serve a vedere se il raggruppamento ha perso un doppione (strumenti/controlla-categorie.mjs).
 */
export function possibiliDoppioni(articoli, cfg, { soglia = 0.25, massimo = 20, storie = raggruppa(articoli, cfg) } = {}) {
  const lavoro = conAlias(articoli, regole(cfg).alias);
  const { prepara, blocco, somiglianzaContenuto, R } = confrontatore(lavoro, cfg);
  const storiaDi = new Map();
  storie.forEach((s, i) => s.articoli.forEach((a) => storiaDi.set(a.link, i)));
  const pronti = lavoro.map(prepara);
  const finestra = R.finestraOre * 3600e3;
  const out = [];
  for (let i = 0; i < pronti.length; i++) for (let j = i + 1; j < pronti.length; j++) {
    const a = pronti[i], b = pronti[j];
    if (storiaDi.get(a.link) === storiaDi.get(b.link)) continue;
    if (Math.abs(a._ms - b._ms) > finestra) continue;
    const titoli = similarita(a._parole, b._parole);
    const testo = somiglianzaContenuto(a, b);
    if (Math.max(titoli, testo) < soglia) continue;
    const motivo = blocco(a, b);
    out.push({ a: a._originale, b: b._originale, titoli: +titoli.toFixed(2), contenuto: +testo.toFixed(2), bloccata: Boolean(motivo), motivo });
  }
  return out.sort((x, y) => Math.max(y.titoli, y.contenuto) - Math.max(x.titoli, x.contenuto)).slice(0, massimo);
}

/**
 * Le storie pubblicate che forse raccontano lo stesso fatto: [[id, id, quanto si somigliano], ...], dalla coppia più simile.
 * Il pannello le propone nella scheda "Da unire" e decide l'admin: qui non si unisce niente. Restano fuori le coppie con un
 * blocco (date, età o nomi diversi), come il meteo di due giorni.
 */
export function coppieDaUnire(storie, articoli, cfg) {
  const perLink = new Map(articoli.map((a) => [a.link, a]));
  const gruppi = storie.map((s) => ({ id: s.id, articoli: [s, ...(s.altreFonti ?? [])].map((x) => perLink.get(x.link)).filter(Boolean) })).filter((g) => g.articoli.length);
  const storiaDi = new Map(gruppi.flatMap((g) => g.articoli.map((a) => [a.link, g.id])));
  const coppie = new Map();
  for (const d of possibiliDoppioni(gruppi.flatMap((g) => g.articoli), cfg, { storie: gruppi, massimo: Infinity })) {
    const ids = [storiaDi.get(d.a.link), storiaDi.get(d.b.link)].sort(), chiave = ids.join('|');
    if (!d.bloccata && !coppie.has(chiave)) coppie.set(chiave, [...ids, Math.max(d.titoli, d.contenuto)]);
  }
  return [...coppie.values()].slice(0, 60);
}
