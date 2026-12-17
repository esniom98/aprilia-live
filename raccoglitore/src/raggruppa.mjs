// Mette insieme le notizie che parlano della stessa cosa (anche da siti diversi).
//  - titoli simili (parole in comune) = stesso fatto...
//  - ...ma non se i due titoli nominano persone, scuole o posti diversi (es. open day alla "Orzini" e alla "Pascoli")
//  - titoli diversi ma stesso testo (stesso comunicato copiato da due giornali, es. controlli dei Carabinieri):
//    se i sottotitoli hanno almeno 'testoUguale.paroleDiFila' parole di fila identiche e i titoli almeno una parola in comune
//  - stesso contenuto: due giornali che riscrivono lo stesso fatto con parole proprie. Serve TUTTO questo:
//    titolo + sottotitolo con molte parole RARE in comune (somiglianza pesata almeno 'contenuto.soglia'),
//    stessa categoria, tutti e due con sottotitolo, almeno una parola in comune nei titoli,
//    almeno un DETTAGLIO in comune (nome proprio, via, numero come "107" o "46enne") e nessun dettaglio
//    del titolo che manca nell'altro articolo (es. "Trastevere" contro "Albalonga": partite diverse)
//  - per eventi e cultura basta anche lo stesso nome proprio raro (es. "Antonino" in tre articoli sullo stesso concerto),
//    ma non per le notizie di scuola (parole in raggruppaPerNome.nonPer): la stessa scuola fa notizie diverse
//    (es. la "Gramsci" premiata in tv e la "Gramsci" che apre la nuova sede)
//  - seconda passata (indizi): due storie già fatte si uniscono se nei titoli hanno almeno 2 parole che in quei giorni
//    usano solo loro (es. "46enne" e "droga" per la donna fermata sulla Pontina), vedi unisciPerIndizi
import { parole, similarita, normalizza, trova, creaDizionario, nomiPropri, frasiTesto, testoInComune, pulisciSottotitolo, pesiParole, similaritaPesata, dettagli } from './testo.mjs';
import { nomiRari } from './categorie.mjs';

// Prepara gli articoli e la funzione che dice quanto due articoli parlano della stessa cosa (0-1).
function confrontatore(articoli, { sogliaSimilarita, raggruppaPerNome = {}, sogliaNomiDiversi = 0.75, testoUguale = {}, contenuto = {} }) {
  const dizionario = creaDizionario(articoli);
  const rari = nomiRari(articoli, dizionario, raggruppaPerNome.massimoTitoli ?? 3);
  const paroleDiFila = testoUguale.paroleDiFila ?? 8;
  const categoriePerNome = new Set(raggruppaPerNome.categorie ?? []);
  const nonPerNome = raggruppaPerNome.nonPer ?? [];
  // frasi "di sito": compaiono nei sottotitoli di 3 o più articoli della stessa testata (es. "News di Aprilia in tempo reale"
  // di Sfera Magazine). Sono testo fisso del sito, non del fatto: non contano come testo in comune.
  const frasiDi = new Map(articoli.map((a) => [a, paroleDiFila > 0 ? frasiTesto(a.sottotitolo, paroleDiFila) : new Set()]));
  const conteggio = new Map();
  for (const [a, frasi] of frasiDi) for (const f of frasi) {
    const k = `${a.fonteId ?? a.fonte}\u0000${f}`;
    conteggio.set(k, (conteggio.get(k) ?? 0) + 1);
  }
  const frasiUtili = (a) => new Set([...(frasiDi.get(a) ?? [])].filter((f) => (conteggio.get(`${a.fonteId ?? a.fonte}\u0000${f}`) ?? 0) < 3));
  // contenuto: parole di titolo + sottotitolo, con il peso calcolato su tutti gli articoli (più rara = più pesante)
  const sogliaContenuto = contenuto.soglia ?? 0.4;
  const paroleContenuto = new Map(articoli.map((a) => [a, parole(`${a.titolo ?? ''} ${pulisciSottotitolo(a.sottotitolo)}`)]));
  const pesi = pesiParole([...paroleContenuto.values()]);
  const prepara = (a) => ({
    ...a,
    _parole: parole(a.titolo),
    _tutte: new Set(normalizza(a.titolo).split(' ')),
    _nomi: nomiPropri(a.titolo, dizionario),
    _nomiInMezzo: nomiPropri(a.titolo, dizionario, { soloInMezzo: true }),
    _frasi: frasiUtili(a),
    _contenuto: paroleContenuto.get(a) ?? new Set(),
    _dettagli: dettagli(`${a.titolo ?? ''}. ${pulisciSottotitolo(a.sottotitolo)}`, dizionario),
    _dettagliTitolo: dettagli(a.titolo, dizionario),
    _testo: new Set(normalizza(`${a.titolo ?? ''} ${pulisciSottotitolo(a.sottotitolo)}`).replace(/\b(\d+)([a-z]+)\b/g, '$1 $1$2').split(' ')),
    _haSotto: normalizza(pulisciSottotitolo(a.sottotitolo)).split(' ').length >= 5,
    _noNome: nonPerNome.some((f) => trova(` ${normalizza(`${a.titolo ?? ''} ${pulisciSottotitolo(a.sottotitolo)}`)} `, f))
  });
  // dettagli: almeno uno in comune, e quelli di ogni titolo presenti anche nell'altro articolo (titolo o sottotitolo)
  // e se tutti e due hanno numeri (età, quantità), almeno uno uguale: "35enne" e "42enne" sono due persone diverse
  const numeri = (x) => [...x._dettagli].filter((d) => /^\d/.test(d));
  const dettagliCompatibili = (a, b) => [...a._dettagli].some((d) => b._testo.has(d))
    && [...a._dettagliTitolo].every((d) => b._testo.has(d)) && [...b._dettagliTitolo].every((d) => a._testo.has(d))
    && (!numeri(a).length || !numeri(b).length || numeri(a).some((d) => numeri(b).includes(d)));
  // nomi propri in comune: un nome di uno dei due titoli che compare in tutti e due
  const nomiComuni = (a, b) => [...new Set([...a._nomi, ...b._nomi])].filter((n) => a._tutte.has(n) && b._tutte.has(n));
  const nomiDiversi = (a, b, sim = similarita(a._parole, b._parole), comuni = nomiComuni(a, b)) =>
    sim < sogliaNomiDiversi && a._nomiInMezzo.size > 0 && b._nomiInMezzo.size > 0 && !comuni.length;
  const somiglianza = (a, b) => {
    const sim = similarita(a._parole, b._parole);
    const comuni = nomiComuni(a, b);
    // nomi diversi: tutti e due i titoli nominano qualcuno, ma non lo stesso → fatti diversi (salvo titoli quasi uguali)
    if (nomiDiversi(a, b, sim, comuni)) return 0;
    // stesso comunicato: sottotitoli con un lungo pezzo identico (e titoli con almeno una parola in comune)
    if (sim < sogliaSimilarita && sim > 0 && testoInComune(a._frasi, b._frasi)) return sogliaSimilarita;
    // stesso contenuto: molte parole rare in comune in titolo + sottotitolo, stessa categoria
    if (sim < sogliaSimilarita && sim > 0 && sogliaContenuto > 0 && a._haSotto && b._haSotto && a.categoria && a.categoria === b.categoria
      && dettagliCompatibili(a, b) && similaritaPesata(a._contenuto, b._contenuto, pesi) >= sogliaContenuto) return sogliaSimilarita;
    if (sim < sogliaSimilarita && a.categoria && a.categoria === b.categoria && categoriePerNome.has(a.categoria) && !a._noNome && !b._noNome && comuni.some((n) => rari.has(n))) return sogliaSimilarita;
    return sim;
  };
  const somiglianzaContenuto = (a, b) => similaritaPesata(a._contenuto, b._contenuto, pesi);
  // nomi in conflitto: ognuno dei due titoli nomina qualcuno o qualcosa che nell'altro articolo (titolo e sottotitolo) non c'è
  // (es. "contro il Trastevere" e "contro la Cynthialbalonga": due partite diverse)
  const soloQui = (x, y) => [...x._nomiInMezzo].filter((n) => !y._testo.has(n));
  const nomiInConflitto = (a, b) => soloQui(a, b).length > 0 && soloQui(b, a).length > 0;
  return { prepara, somiglianza, somiglianzaContenuto, nomiDiversi, nomiInConflitto };
}

export function raggruppa(articoli, cfg) {
  const { sogliaSimilarita, finestraRaggruppamentoOre } = cfg;
  const { prepara, somiglianza, nomiDiversi, nomiInConflitto } = confrontatore(articoli, cfg);
  const ordinati = [...articoli].sort((a, b) => new Date(a.data) - new Date(b.data));
  const storie = [];
  const finestra = finestraRaggruppamentoOre * 3600e3;
  for (const originale of ordinati) {
    const art = prepara(originale);
    const t = new Date(art.data).getTime();
    let scelta = null;
    let migliore = 0;
    for (const s of storie) {
      // stesso indirizzo = stesso articolo (es. due voci di Google Notizie che portano allo stesso articolo vero):
      // va nella stessa storia, mai in una storia nuova (prima diventava un doppione nell'app)
      if (s.articoli.some((x) => x.link === art.link)) { scelta = s; break; }
      if (Math.abs(t - s.ultimaData) > finestra) continue;
      const sim = Math.max(...s.articoli.map((x) => somiglianza(art, x)));
      if (sim >= sogliaSimilarita && sim > migliore) { migliore = sim; scelta = s; }
    }
    if (scelta) {
      scelta.articoli.push(art);
      scelta.ultimaData = Math.max(scelta.ultimaData, t);
    } else {
      storie.push({ articoli: [art], ultimaData: t });
    }
  }
  return unisciPerIndizi(storie, cfg, (a, b) => nomiDiversi(a, b) || nomiInConflitto(a, b));
}

// ---- Seconda passata: indizi ----
// Numeri scritti in lettere e età scritte in modi diversi diventano uguali: "46 anni" = "46enne", "undicimila" = "11mila",
// "ventenne" = "20enne". Così due giornali che scrivono la stessa età o la stessa cifra in modo diverso hanno lo stesso indizio.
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
export function uniformaNumeri(testo = '') {
  return normalizza(testo)
    .replace(/\b(\d{1,3}) anni\b/g, '$1enne')
    .replace(/\b([a-z]+?)(enne|mila)\b/g, (x, n, fine) => { const v = numeroInLettere(n) ?? numeroInLettere(`${n}i`) ?? numeroInLettere(`${n}a`) ?? numeroInLettere(`${n}e`) ?? numeroInLettere(`${n}o`); return v ? `${v}${fine}` : x; });
}
const eta = (t) => new Set([...uniformaNumeri(t).matchAll(/\b(\d{1,3})enne\b/g)].map((m) => m[1]));
// numeri nei titoli ("107", "24", "8mila", "46enne"): se due storie ne hanno e nessuno è in comune, sono fatti diversi
const numeri = (t) => [...uniformaNumeri(t).split(' ')].filter((w) => /\d/.test(w));

/**
 * Seconda passata: unisce due storie che i titoli non hanno messo insieme ma che hanno almeno 'indizi.minimo' INDIZI in comune.
 * Un indizio è una parola dei titoli che in quei giorni compare SOLO in queste due storie (es. "46enne" e "Pontina",
 * "kartodromo" e "dissequestrato"). Per contare quante storie usano una parola si usano le storie già fatte,
 * così una notizia ripresa da 10 giornali conta una volta sola.
 * Le parole di 'indizi.paroleGeneriche' (es. "grande successo", "nuovo portale") non sono mai indizi.
 * Serve anche: stessa categoria, uscite a meno di 'indizi.ore' ore, almeno due testate diverse,
 * età compatibili (46enne e 35enne = persone diverse), almeno un numero in comune nei titoli se tutte e due ne hanno
 * (107 e 91 contro 8mila e 46enne = fatti diversi), nessuna coppia di articoli con nomi diversi (le scuole dell'open day,
 * "contro il Trastevere" e "contro la Cynthialbalonga").
 */
function unisciPerIndizi(storie, cfg, bloccata) {
  if (!(cfg.indizi?.minimo ?? 2)) return storie;
  // si ripete finché si unisce qualcosa: dopo un'unione le parole della storia unita contano una volta sola
  // (es. Studio 93 entra nella storia della Pontina, e allora "46enne" torna un indizio per l'articolo di Telegolfo)
  for (let giro = 0; giro < 5; giro++) {
    const prima = storie.length;
    storie = unaPassataIndizi(storie, cfg, bloccata);
    if (storie.length === prima) break;
  }
  return storie;
}

function unaPassataIndizi(storie, cfg, bloccata) {
  const ind = cfg.indizi ?? {};
  const minimo = ind.minimo ?? 2;
  const minimoTesto = ind.minimoTesto ?? 3;
  if (storie.length < 2) return storie;
  const finestra = (ind.ore ?? 24) * 3600e3;
  const generiche = new Set([...parole((ind.paroleGeneriche ?? []).join(' '))]);
  const info = storie.map((s) => {
    const tempi = s.articoli.map((a) => new Date(a.data).getTime());
    const utili = (testo) => [...parole(uniformaNumeri(testo))].filter((w) => (w.length >= 4 || /\d/.test(w)) && !generiche.has(w));
    return {
      s, da: Math.min(...tempi), a: Math.max(...tempi),
      parole: new Set(s.articoli.flatMap((a) => utili(a.titolo))),
      testo: new Set(s.articoli.flatMap((a) => utili(`${a.titolo ?? ''} ${pulisciSottotitolo(a.sottotitolo)}`))),
      categorie: new Set(s.articoli.map((a) => a.categoria).filter(Boolean)),
      fonti: new Set(s.articoli.map((a) => a.fonte ?? a.fonteId)),
      eta: new Set(s.articoli.flatMap((a) => [...eta(`${a.titolo ?? ''} ${pulisciSottotitolo(a.sottotitolo)}`)])),
      numeri: new Set(s.articoli.flatMap((a) => numeri(a.titolo ?? '')))
    };
  });
  const vicine = (x, y) => x.da - y.a <= finestra && y.da - x.a <= finestra;
  const padre = info.map((_, i) => i);
  const radice = (i) => (padre[i] === i ? i : (padre[i] = radice(padre[i])));
  for (let i = 0; i < info.length; i++) for (let j = i + 1; j < info.length; j++) {
    const x = info[i], y = info[j];
    if (radice(i) === radice(j) || !vicine(x, y)) continue;
    if (![...x.categorie].some((c) => y.categorie.has(c))) continue;
    if (new Set([...x.fonti, ...y.fonti]).size < 2) continue;
    if (x.eta.size && y.eta.size && ![...x.eta].some((e) => y.eta.has(e))) continue;
    // es. "fermati 107 soggetti e 91 veicoli" (controlli dei Carabinieri) e "fermata sulla Pontina con 8mila euro, 46enne":
    // tutte e due con numeri nel titolo, nessuno uguale = fatti diversi (il 17/12 si erano uniti per "fermat" + parole dei sottotitoli)
    if (x.numeri.size && y.numeri.size && ![...x.numeri].some((n) => y.numeri.has(n))) continue;
    // indizi = parole in comune che nei giorni vicini usano solo queste due storie (nei titoli, o in titoli e sottotitoli)
    const indizi = (campo) => [...x[campo]].filter((w) => y[campo].has(w)
      && info.filter((z) => z[campo].has(w) && (vicine(z, x) || vicine(z, y))).length <= 2);
    const neiTitoli = indizi('parole');
    // basta: 'minimo' indizi nei titoli, oppure almeno 1 nei titoli e 'minimoTesto' contando anche i sottotitoli
    // (es. "arrestata una 46enne per detenzione di stupefacenti": nel titolo solo "46enne", nel sottotitolo
    // "Pontina", "perquisizioni", "detenzione", "stupefacenti" come negli altri articoli della storia)
    if (neiTitoli.length < minimo && !(neiTitoli.length >= 1 && minimoTesto && indizi('testo').length >= minimoTesto)) continue;
    if (x.s.articoli.some((a) => y.s.articoli.some((b) => bloccata(a, b)))) continue;
    padre[radice(j)] = radice(i);
  }
  const gruppi = new Map();
  info.forEach((x, i) => {
    const r = radice(i);
    if (!gruppi.has(r)) gruppi.set(r, { articoli: [], ultimaData: 0 });
    const g = gruppi.get(r);
    g.articoli.push(...x.s.articoli);
    g.ultimaData = Math.max(g.ultimaData, x.s.ultimaData);
  });
  return [...gruppi.values()];
}

/**
 * Rete di sicurezza per l'admin: coppie di articoli rimasti in storie DIVERSE ma un po' simili
 * (titoli o contenuto almeno 'soglia'), usciti a meno di 'finestraRaggruppamentoOre' ore.
 * Non cambia niente: serve a vedere se il raggruppamento ha perso un doppione (strumenti/controlla-categorie.mjs).
 */
export function possibiliDoppioni(articoli, cfg, { soglia = 0.25, massimo = 20 } = {}) {
  const storie = raggruppa(articoli, cfg);
  const { prepara, somiglianza, somiglianzaContenuto } = confrontatore(articoli, cfg);
  const storiaDi = new Map();
  storie.forEach((s, i) => s.articoli.forEach((a) => storiaDi.set(a.link, i)));
  const pronti = articoli.map(prepara);
  const finestra = cfg.finestraRaggruppamentoOre * 3600e3;
  const out = [];
  for (let i = 0; i < pronti.length; i++) for (let j = i + 1; j < pronti.length; j++) {
    const a = pronti[i], b = pronti[j];
    if (storiaDi.get(a.link) === storiaDi.get(b.link)) continue;
    if (Math.abs(new Date(a.data) - new Date(b.data)) > finestra) continue;
    const titoli = similarita(a._parole, b._parole);
    const testo = somiglianzaContenuto(a, b);
    if (Math.max(titoli, testo) < soglia) continue;
    out.push({ a, b, titoli: +titoli.toFixed(2), contenuto: +testo.toFixed(2), bloccata: somiglianza(a, b) === 0 });
  }
  return out.sort((x, y) => Math.max(y.titoli, y.contenuto) - Math.max(x.titoli, x.contenuto)).slice(0, massimo);
}
