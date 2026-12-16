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
  const somiglianza = (a, b) => {
    const sim = similarita(a._parole, b._parole);
    const comuni = nomiComuni(a, b);
    // nomi diversi: tutti e due i titoli nominano qualcuno, ma non lo stesso → fatti diversi (salvo titoli quasi uguali)
    if (sim < sogliaNomiDiversi && a._nomiInMezzo.size && b._nomiInMezzo.size && !comuni.length) return 0;
    // stesso comunicato: sottotitoli con un lungo pezzo identico (e titoli con almeno una parola in comune)
    if (sim < sogliaSimilarita && sim > 0 && testoInComune(a._frasi, b._frasi)) return sogliaSimilarita;
    // stesso contenuto: molte parole rare in comune in titolo + sottotitolo, stessa categoria
    if (sim < sogliaSimilarita && sim > 0 && sogliaContenuto > 0 && a._haSotto && b._haSotto && a.categoria && a.categoria === b.categoria
      && dettagliCompatibili(a, b) && similaritaPesata(a._contenuto, b._contenuto, pesi) >= sogliaContenuto) return sogliaSimilarita;
    if (sim < sogliaSimilarita && a.categoria && a.categoria === b.categoria && categoriePerNome.has(a.categoria) && !a._noNome && !b._noNome && comuni.some((n) => rari.has(n))) return sogliaSimilarita;
    return sim;
  };
  const somiglianzaContenuto = (a, b) => similaritaPesata(a._contenuto, b._contenuto, pesi);
  return { prepara, somiglianza, somiglianzaContenuto };
}

export function raggruppa(articoli, cfg) {
  const { sogliaSimilarita, finestraRaggruppamentoOre } = cfg;
  const { prepara, somiglianza } = confrontatore(articoli, cfg);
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
  return storie;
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
