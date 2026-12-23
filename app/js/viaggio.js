// Come arrivare da un posto a un altro con bus di Aprilia, Cotral e treni: a piedi fino alla fermata, uno o due mezzi, a piedi fino alla meta.
// Solo calcoli, senza pagine (la pagina è in viste-bus.js). Gli orari sono quelli programmati delle tre reti unite (orarioDel in bus.js).
import { orarioDel, urbaniDel, corseDel, metri, palo, latoFermata, adAprilia } from './bus.js';
import { adessoAprilia } from './farmacie.js';
import { oggiIso, piuGiorni } from './rifiuti.js';

const PASSO = 75, CURVE = 1.25; // metri al minuto; le strade non vanno in linea retta
const A_PIEDI = 600, A_PIEDI_MAX = 1500; // metri fino alla fermata: di solito 600; se la più vicina è più lontana, fino a 1500
const A_PIEDI_TRENO = 1500; // fino alla stazione si cammina di più
const CAMBIO = 350; // metri tra due fermate dove si può cambiare mezzo (dalla fermata del bus al binario sono circa 200)
const MARGINE = 4, ATTESA_MAX = 60; // minuti per cambiare mezzo: almeno 4, al massimo un'ora
const GRIGIO = '#5B6B86'; // linea senza colore
const GIORNI = 7; // se oggi non ci sono più bus si guarda fino a una settimana avanti

/** Minuti a piedi per una distanza in linea d'aria (0 = si è già lì). */
export const minutiAPiedi = (m) => (m < 40 ? 0 : Math.ceil((m * CURVE) / PASSO));

/** Metri dalla fermata più vicina a uno di questi punti. */
export const fermataPiuVicina = (o, punti) => Math.min(...o.fermate.map(([, , lat, lon]) => Math.min(...punti.map((p) => metri(p, { lat, lon })))));

/** Le fermate a portata di piedi: Map(indice → metri). Le stazioni valgono anche da più lontano (maxTreno). */
function vicine(o, punti, max, maxTreno = max) {
  const r = new Map();
  o.fermate.forEach(([, , lat, lon], i) => { const d = Math.min(...punti.map((p) => metri(p, { lat, lon }))); if (d <= (o.reti?.[i] === 'treni' ? maxTreno : max)) r.set(i, d); });
  return r;
}
// un punto può chiedere un raggio più largo (raggio, in metri): i posti dove le fermate vicine hanno poche corse
const raggio = (o, punti) => { const d = fermataPiuVicina(o, punti); return Math.max(d <= A_PIEDI ? A_PIEDI : Math.min(A_PIEDI_MAX, d + 50), ...punti.map((p) => p.raggio ?? 0)); };

/**
 * I modi sensati di andare da un posto a un altro in una data, in ordine di partenza.
 * da, a = punti [{ lat, lon }]; dal = minuti da mezzanotte prima dei quali non si può uscire.
 * Ogni viaggio: { tratti: [{ linea, colore, verso, da (con lato e capolinea), a, parte, arriva, fermate, prima (nome della fermata prima di quella dove si scende), tappe (punti per la mappa) }], piedi1, piedi2 (minuti), esci, arrivo }.
 * Si toglie un viaggio se un altro parte dopo e arriva prima (un cambio pesa 12 minuti, camminare alla fine il doppio).
 */
export function viaggiDel(b, data, da, a, dal = 0) {
  const o = orarioDel(b, data);
  if (!o || !da.length || !a.length) return [];
  const corse = corseDel(o, data).map((c) => {
    const passaggi = [];
    for (let k = 0; k < c.percorso.length; k += 2) passaggi.push([c.percorso[k], c.partenza + c.percorso[k + 1]]);
    return { ...c, passaggi };
  });
  if (!corse.length) return [];
  const salgo = vicine(o, da, raggio(o, da), A_PIEDI_TRENO), scendo = vicine(o, a, raggio(o, a), A_PIEDI_TRENO);
  const utili = new Set(corse.filter((c) => c.passaggi.some(([f]) => scendo.has(f)))); // il secondo mezzo deve arrivare a destinazione
  const partenze = new Map(); // fermata → corse che ci passano (non al capolinea finale: lì non si sale)
  for (const c of corse) c.passaggi.forEach(([f, min], k) => { if (k < c.passaggi.length - 1) { if (!partenze.has(f)) partenze.set(f, []); partenze.get(f).push({ c, k, min }); } });
  for (const p of partenze.values()) p.sort((x, y) => x.min - y.min);
  const cambi = new Map(); // fermata → le partenze utili per cambiare, in ordine di orario
  const partenzeUtili = (f) => { if (!cambi.has(f)) cambi.set(f, (partenze.get(f) ?? []).filter((n) => utili.has(n.c))); return cambi.get(f); };
  const primaDopo = (lista, min) => { let a1 = 0, z = lista.length; while (a1 < z) { const m = (a1 + z) >> 1; if (lista[m].min < min) a1 = m + 1; else z = m; } return a1; };
  const vicinato = new Map(); // fermata → fermate dove si può cambiare
  const intorno = (f) => { if (!vicinato.has(f)) vicinato.set(f, [...vicine(o, [{ lat: o.fermate[f][2], lon: o.fermate[f][3] }], CAMBIO)]); return vicinato.get(f); };

  // i metri fino al palo giusto (i due lati di una fermata possono essere lontani); se si parte proprio da quella fermata, pochi metri non contano
  const finoAlPalo = (punti, centro, c, k) => {
    const p = c.pali && palo(o, c.pali[k]);
    if (!p) return centro;
    const d = Math.min(...punti.map((x) => metri(x, p)));
    return centro === 0 && d < 120 ? 0 : d;
  };

  // i metri tra il palo dove si scende e quello dove si risale
  const traPali = (centro, c, j, n) => { const x = c.pali && palo(o, c.pali[j]), y = n.c.pali && palo(o, n.c.pali[n.k]); return x && y ? metri(x, y) : centro; };

  const trovati = [];
  const metti = (pezzi, m1, centro) => {
    const ultimo = pezzi.at(-1);
    const piedi1 = minutiAPiedi(m1), piedi2 = minutiAPiedi(finoAlPalo(a, centro, ultimo.c, ultimo.j));
    const parte = pezzi[0].c.passaggi[pezzi[0].k][1], arriva = pezzi.at(-1).c.passaggi[pezzi.at(-1).j][1];
    trovati.push({ pezzi, piedi1, piedi2, esci: parte - piedi1, arrivo: arriva + piedi2, costo: arriva + piedi2 * 2 + piedi1 / 2 + (pezzi.length - 1) * 12 });
  };
  for (const [f, centro] of salgo) for (const { c, k, min } of partenze.get(f) ?? []) {
    const m1 = finoAlPalo(da, centro, c, k);
    if (min - minutiAPiedi(m1) < dal) continue;
    for (let j = k + 1; j < c.passaggi.length; j++) {
      const [g, arriva] = c.passaggi[j];
      if (scendo.has(g)) metti([{ c, k, j }], m1, scendo.get(g));
      for (const [f2, d] of intorno(g)) for (let lista = partenzeUtili(f2), q0 = primaDopo(lista, arriva + MARGINE); q0 < lista.length && lista[q0].min <= arriva + ATTESA_MAX; q0++) {
        const n = lista[q0];
        if ((n.c.linea === c.linea && c.linea !== 'Treno') || n.min < arriva + minutiAPiedi(traPali(d, c, j, n)) + MARGINE) continue;
        for (let q = n.k + 1; q < n.c.passaggi.length; q++) if (scendo.has(n.c.passaggi[q][0])) metti([{ c, k, j }, { c: n.c, k: n.k, j: q }], m1, scendo.get(n.c.passaggi[q][0]));
      }
    }
  }
  // dal viaggio che parte più tardi: si tiene solo se arriva prima di tutti quelli che partono dopo
  trovati.sort((x, y) => y.esci - x.esci || x.costo - y.costo);
  const buoni = [];
  let migliore = Infinity;
  for (const v of trovati) if (v.costo < migliore) { migliore = v.costo; buoni.push(v); }
  // la stessa corsa si propone una volta sola, con la fermata più comoda
  const visti = new Set();
  // la fermata con la posizione del palo dove passa quella corsa; palo e lato mancano se il file degli orari non li ha
  const F = (c, k) => { const [id, nome, lat, lon] = o.fermate[c.passaggi[k][0]]; return { id, nome, lat, lon, ...(c.pali && { palo: c.pali[k], ...palo(o, c.pali[k]) }) }; };
  return buoni.sort((x, y) => x.costo - y.costo || y.esci - x.esci).filter((v) => {
    const prima = v.pezzi[0].c, ultima = v.pezzi.at(-1).c;
    const chiavi = [`da ${corse.indexOf(prima)}`, `a ${corse.indexOf(ultima)}`];
    if (chiavi.some((x) => visti.has(x))) return false;
    chiavi.forEach((x) => visti.add(x));
    return true;
  }).sort((x, y) => x.esci - y.esci).map(({ pezzi, piedi1, piedi2, esci, arrivo }) => ({
    piedi1, piedi2, esci, arrivo,
    tratti: pezzi.map(({ c, k, j }) => ({ linea: c.linea, colore: o.linee.find((l) => l.id === c.linea)?.colore ?? GRIGIO, rete: o.linee.find((l) => l.id === c.linea)?.rete, verso: c.verso, da: { ...F(c, k), lato: latoFermata(o, c, k), capolinea: k === 0 }, a: F(c, j), prima: j - k > 1 ? o.fermate[c.passaggi[j - 1][0]][1] : null, parte: c.passaggi[k][1], arriva: c.passaggi[j][1], fermate: j - k, tappe: c.passaggi.slice(k, j + 1).map(([f]) => ({ lat: o.fermate[f][2], lon: o.fermate[f][3] })) }))
  }));
}

const sposta = (v, min) => ({ ...v, esci: v.esci + min, arrivo: v.arrivo + min, tratti: v.tratti.map((t) => ({ ...t, parte: t.parte + min, arriva: t.arriva + min })) });

/**
 * I viaggi da proporre adesso: { giorno, traGiorni, viaggi, piedi }.
 * Quelli di oggi (anche le corse di ieri che finiscono dopo mezzanotte); se non ce ne sono più, il primo giorno che ne ha.
 * piedi = minuti per andarci solo a piedi: i viaggi più lenti di così non si propongono.
 */
export function cercaViaggi(b, da, a, quando = new Date(), dal = null) {
  const oggi = oggiIso(quando);
  const adesso = dal ?? adessoAprilia(quando).minuti;
  const piedi = minutiAPiedi(Math.min(...da.flatMap((p) => a.map((q) => metri(p, q)))));
  const convengono = (v) => v.arrivo - v.esci < piedi;
  const ieri = adesso < 180 ? viaggiDel(b, piuGiorni(oggi, -1), da, a, adesso + 1440).map((v) => sposta(v, -1440)) : [];
  let viaggi = [...ieri, ...viaggiDel(b, oggi, da, a, adesso)].filter(convengono);
  let traGiorni = 0;
  while (!viaggi.length && dal == null && traGiorni < GIORNI) viaggi = viaggiDel(b, piuGiorni(oggi, ++traGiorni), da, a).filter(convengono);
  return { giorno: piuGiorni(oggi, viaggi.length ? traGiorni : 0), traGiorni: viaggi.length ? traGiorni : 0, viaggi, piedi };
}

/**
 * Per un comune con più arrivi (Roma Termini, Laurentina, Anagnina...): il primo viaggio per ognuno, da chi arriva prima.
 * arrivi = [{ id, nome, lat, lon }]. Risultato: [{ arrivo, traGiorni, giorno, viaggio }], al massimo quattro; due arrivi con lo stesso viaggio valgono uno.
 */
export function modiPerArrivare(b, da, arrivi, quando = new Date()) {
  const visti = new Set();
  return arrivi.map((arrivo) => { const r = cercaViaggi(b, da, [arrivo], quando); return { arrivo, giorno: r.giorno, traGiorni: r.traGiorni, viaggio: r.viaggi.reduce((x, y) => (x && x.arrivo <= y.arrivo ? x : y), null) }; })
    .filter((m) => m.viaggio)
    .sort((x, y) => x.traGiorni - y.traGiorni || x.viaggio.arrivo - y.viaggio.arrivo)
    .filter(({ viaggio: { tratti } }) => { const t = tratti.at(-1), k = `${t.linea} ${t.verso} ${t.parte} ${t.da.id}`; if (visti.has(k)) return false; visti.add(k); return true; })
    .slice(0, 4);
}

/** I giorni senza bus urbani tra domani e 5 giorni dopo (feste): ['2026-12-25', '2026-12-26']. Oggi compreso se non ci sono bus. */
export function giorniSenzaBus(b, quando = new Date()) {
  const oggi = oggiIso(quando);
  return [0, 1, 2, 3, 4, 5].map((n) => piuGiorni(oggi, n)).filter((g) => { const o = urbaniDel(b, g); return o && !o.giorni[g].length; });
}

// ---------- fermate ----------

const nomeUguale = (x, y) => x.toLowerCase() === y.toLowerCase();
/** Il posto di una fermata: tutte le fermate delle varie reti nello stesso punto (entro 70 metri, o stesso nome entro 400). [indici] */
export function stessoPosto(o, i) {
  const qui = { lat: o.fermate[i][2], lon: o.fermate[i][3] };
  return o.fermate.flatMap(([, nome, lat, lon], k) => { const d = metri(qui, { lat, lon }); return k === i || d < 70 || (d < 400 && nomeUguale(nome, o.fermate[i][1])) ? [k] : []; });
}

/** Le fermate di Aprilia più vicine a un punto: [{ id, nome, lat, lon, metri, indici, linee: [linea] }]; lo stesso posto compare una volta sola. */
export function fermateVicine(o, data, punto, quante = 6) {
  const linee = new Map(); // fermata → linee che ci si prendono quel giorno (non all'ultima fermata: lì si scende e basta)
  for (const c of corseDel(o, data)) for (let k = 0; k < c.percorso.length - 2; k += 2) { const f = c.percorso[k]; if (!linee.has(f)) linee.set(f, new Set()); linee.get(f).add(c.linea); }
  const presi = new Set(), r = [];
  const ordine = [...linee.keys()].filter((i) => adAprilia(o, i)).map((i) => ({ i, d: metri(punto, { lat: o.fermate[i][2], lon: o.fermate[i][3] }) })).sort((x, y) => x.d - y.d);
  for (const { i, d } of ordine) {
    if (presi.has(i)) continue;
    const indici = stessoPosto(o, i);
    indici.forEach((k) => presi.add(k));
    const [id, nome, lat, lon] = o.fermate[i];
    const sue = new Set(indici.flatMap((k) => [...(linee.get(k) ?? [])]));
    r.push({ id, nome, lat, lon, metri: d, indici, linee: o.linee.filter((l) => sue.has(l.id)) });
    if (r.length === quante) break;
  }
  return r;
}

/**
 * Cosa passa in un posto in una data: [{ linea, colore, rete, verso, lato, orari: [minuti] }], una voce per linea e direzione.
 * lato = da che parte della strada si aspetta, solo se vale per tutte le corse della voce.
 */
export function passaggiDa(o, data, indici) {
  const qui = new Set(indici), voci = new Map();
  for (const c of corseDel(o, data)) for (let k = 0; k < c.percorso.length - 2; k += 2) {
    if (!qui.has(c.percorso[k])) continue;
    const chiave = `${c.linea}|${c.verso}`, lato = latoFermata(o, c, k / 2);
    if (!voci.has(chiave)) { const l = o.linee.find((x) => x.id === c.linea); voci.set(chiave, { linea: c.linea, colore: l?.colore ?? GRIGIO, rete: l?.rete, verso: c.verso, lato, orari: new Set() }); }
    const v = voci.get(chiave);
    if (v.lato !== lato) v.lato = null;
    v.orari.add(c.partenza + c.percorso[k + 1]);
    break;
  }
  return [...voci.values()].map((v) => ({ ...v, orari: [...v.orari].sort((x, y) => x - y) })).sort((x, y) => x.orari[0] - y.orari[0]);
}
