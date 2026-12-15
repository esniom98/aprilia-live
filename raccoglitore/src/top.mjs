// Sceglie le notizie della Top in homepage, con un po' di varietà (stile Google News).
// Il punteggio di ogni storia resta quello di classifica.mjs: qui si decide solo QUALI storie entrano e in che ordine.
// Tutte le regole e i numeri stanno in dati/config/ranking.json, sezione "top".
import { normalizza, parole, similarita, trova, creaDizionario, nomiPropri } from './testo.mjs';
import { nomiRari } from './categorie.mjs';

const PREDEFINITE = {
  posti: 10,
  minimoNotizie: 3,
  sogliaMinima: 0.3,
  penalitaCategoria: 0.7,
  penalitaFonte: 0.85,
  massimoPerFonte: 4,
  penalitaStessoArgomento: 0.5,
  sogliaStessoFatto: 0.45,
  sogliaStessoArgomento: 0.25,
  gravi: { sogliaRilevanza: 3, gruppi: [], frasi: [] },
  quartieri: [],
  riservati: []
};

const testoDi = (s) => ` ${normalizza(`${s.titolo} ${s.sottotitolo ?? ''}`)} `;

/** Notizia grave (strage, omicidio, blitz importante, crisi politica...): passa oltre la penalità per categoria e il limite per testata. */
export function eGrave(storia, regole) {
  const g = regole.gravi ?? {};
  const gruppi = new Set((storia.motiviRilevanza ?? []).map((m) => m.split(':')[0]));
  const perGruppo = (storia.rilevanza ?? 0) >= (g.sogliaRilevanza ?? 3) && (g.gruppi ?? []).some((x) => gruppi.has(x));
  if (perGruppo) return true;
  const titolo = ` ${normalizza(storia.titolo)} `;
  return (g.frasi ?? []).some((f) => trova(titolo, f));
}

/** I quartieri e le zone di Aprilia nominati nella notizia (servono a non mettere due notizie sullo stesso posto). */
export function quartieriDi(storia, regole) {
  const t = testoDi(storia);
  return (regole.quartieri ?? []).filter((q) => trova(t, q)).map(normalizza);
}

/** Confronta una storia con quelle già scelte: 'stesso-fatto', 'stesso-argomento' oppure null. */
function relazione(cand, scelte, regole) {
  let peggiore = null;
  for (const s of scelte) {
    const sim = similarita(cand._p, s._p);
    if (sim >= regole.sogliaStessoFatto) return { tipo: 'stesso-fatto', con: s };
    const stessoQuartiere = cand._q.some((q) => s._q.includes(q));
    // stesso protagonista (nome proprio raro in tutti e due i titoli, es. lo stesso artista o la stessa scuola)
    const stessoNome = [...cand._n].some((n) => s._t.has(n)) || [...s._n].some((n) => cand._t.has(n));
    if (!peggiore && (sim >= regole.sogliaStessoArgomento || stessoQuartiere || stessoNome)) peggiore = { tipo: 'stesso-argomento', con: s };
  }
  return peggiore;
}

/**
 * Restituisce { scelte, motivi }:
 *  - scelte: le storie della Top, nell'ordine in cui vanno mostrate (al massimo `posti`, anche meno se non ce ne sono di buone)
 *  - motivi: per ogni storia esclusa o penalizzata, il perché (serve alle prove e al confronto prima/dopo)
 * Regole:
 *  1. ogni notizia in più della stessa categoria vale un po' meno (penalità progressiva, non un limite fisso)
 *  2. le notizie gravi non hanno la penalità di categoria, non la fanno pesare sulle altre e possono superare il limite per testata
 *  3. lo stesso fatto (titoli molto simili) occupa un solo posto
 *  4. stesso argomento, stesso quartiere o stesso protagonista (nome proprio raro) di una notizia già scelta: penalità
 *  5. nessuna testata oltre `massimoPerFonte` posti (ogni posto in più della stessa testata vale già un po' meno)
 *  6. posti riservati (es. politica, eventi/sport) solo se la notizia supera la soglia di qualità
 *  7. sotto `sogliaMinima` una notizia non entra: meglio meno notizie che notizie deboli (ma almeno `minimoNotizie` se ci sono)
 */
export function scegliTop(storie, regoleCfg = {}) {
  const regole = { ...PREDEFINITE, ...regoleCfg, gravi: { ...PREDEFINITE.gravi, ...(regoleCfg.gravi ?? {}) } };
  const motivi = {};
  const dizionario = creaDizionario(storie);
  const rari = nomiRari(storie, dizionario);
  const candidate = storie
    .filter((s) => s.localita !== 'altro')
    .map((s) => ({
      s,
      _p: parole(s.titolo),
      _q: quartieriDi(s, regole),
      _n: new Set([...nomiPropri(s.titolo, dizionario)].filter((n) => rari.has(n))),
      _t: new Set(normalizza(s.titolo).split(' ')),
      grave: eGrave(s, regole)
    }));
  const ordinate = [...candidate].sort((a, b) => b.s.punteggio - a.s.punteggio);
  const buone = ordinate.filter((c) => c.s.punteggio >= regole.sogliaMinima);
  // se le notizie buone sono poche, si riempie fino al minimo con le migliori rimaste (la homepage non resta mai vuota)
  const disponibili = buone.length >= regole.minimoNotizie ? buone : ordinate.slice(0, Math.max(buone.length, regole.minimoNotizie));
  for (const c of ordinate) if (!disponibili.includes(c)) motivi[c.s.id] = 'sotto la soglia minima';

  const riservati = regole.riservati ?? [];
  const scelte = [];
  const perCategoria = new Map();
  const perFonte = new Map();
  const chiaveFonte = (c) => (c.s.fonte ?? '').trim().toLowerCase();

  const valuta = (c) => {
    const rel = relazione(c, scelte, regole);
    if (rel?.tipo === 'stesso-fatto') return { valore: -1, motivo: `stesso fatto di: ${rel.con.s.titolo}` };
    const nFonte = perFonte.get(chiaveFonte(c)) ?? 0;
    const pieno = !c.grave && nFonte >= regole.massimoPerFonte;
    const nCat = perCategoria.get(c.s.categoria) ?? 0;
    let valore = c.s.punteggio;
    if (!c.grave) valore *= Math.pow(regole.penalitaCategoria, nCat);
    valore *= Math.pow(regole.penalitaFonte, nFonte);
    if (rel?.tipo === 'stesso-argomento') valore *= regole.penalitaStessoArgomento;
    const note = [];
    if (!c.grave && nCat) note.push(`${nCat} già in ${c.s.categoria}`);
    if (nFonte) note.push(`${nFonte} già di ${c.s.fonte}`);
    if (rel) note.push(`argomento vicino a: ${rel.con.s.titolo}`);
    // limite per testata raggiunto: fuori, ma il motivo dice anche le altre penalità (spesso sarebbe rimasta fuori comunque)
    if (pieno) return { valore: -1, motivo: [`già ${nFonte} notizie di ${c.s.fonte}`, ...note.filter((x) => !x.includes(' già di '))].join('; ') };
    return { valore, motivo: note.join('; ') || null };
  };
  const aggiungi = (c, { valore, motivo }) => {
    c.valore = valore;
    scelte.push(c);
    // le gravi stanno "fuori quota": non tolgono spazio alle altre notizie della stessa categoria
    if (!c.grave) perCategoria.set(c.s.categoria, (perCategoria.get(c.s.categoria) ?? 0) + 1);
    perFonte.set(chiaveFonte(c), (perFonte.get(chiaveFonte(c)) ?? 0) + 1);
    if (motivo) motivi[c.s.id] = motivo;
    else delete motivi[c.s.id];
  };

  // posti per le notizie "normali": quelli riservati restano liberi solo se c'è una notizia adatta e abbastanza buona
  const adatteRiservate = riservati.map((r) => disponibili.find((c) => r.categorie.includes(c.s.categoria) && c.s.punteggio >= r.sogliaQualita));
  const postiLiberi = regole.posti - adatteRiservate.filter(Boolean).length;

  // scelta passo per passo: ogni volta entra la notizia con il valore (dopo le penalità) più alto
  const restanti = [...disponibili];
  while (scelte.length < postiLiberi && restanti.length) {
    let migliore = null;
    for (const c of restanti) {
      const v = valuta(c);
      if (v.valore < 0) { motivi[c.s.id] = v.motivo; continue; }
      if (!migliore || v.valore > migliore.v.valore) migliore = { c, v };
    }
    if (!migliore) break;
    restanti.splice(restanti.indexOf(migliore.c), 1);
    aggiungi(migliore.c, migliore.v);
  }

  // posti riservati: se la categoria non c'è ancora, entra la migliore notizia adatta che supera la soglia di qualità
  for (const r of riservati) {
    if (scelte.length >= regole.posti) break;
    if (scelte.some((c) => r.categorie.includes(c.s.categoria))) continue;
    const adatta = restanti
      .filter((c) => r.categorie.includes(c.s.categoria) && c.s.punteggio >= r.sogliaQualita)
      .find((c) => valuta(c).valore >= 0);
    if (!adatta) continue;
    restanti.splice(restanti.indexOf(adatta), 1);
    aggiungi(adatta, { valore: valuta(adatta).valore, motivo: `posto riservato: ${r.nome}` });
  }
  // se i posti riservati non sono serviti, si riempiono con le notizie normali
  while (scelte.length < regole.posti && restanti.length) {
    let migliore = null;
    for (const c of restanti) {
      const v = valuta(c);
      if (v.valore >= 0 && (!migliore || v.valore > migliore.v.valore)) migliore = { c, v };
    }
    if (!migliore) break;
    restanti.splice(restanti.indexOf(migliore.c), 1);
    aggiungi(migliore.c, migliore.v);
  }
  for (const c of restanti) if (!motivi[c.s.id]) motivi[c.s.id] = valuta(c).motivo ?? 'posti finiti';
  // ordine finale: per valore dopo le penalità (le notizie riservate vanno al loro posto, non per forza in fondo)
  const inOrdine = [...scelte].sort((a, b) => b.valore - a.valore);
  return { scelte: inOrdine.map((c) => c.s), motivi };
}

/** Mette in testa all'elenco le storie della Top (nel loro ordine), poi tutte le altre per punteggio. */
export function ordinaConTop(storie, scelte) {
  const ids = new Set(scelte.map((s) => s.id));
  return [...scelte, ...storie.filter((s) => !ids.has(s.id))];
}
