// Come arrivare da un posto a un altro con i bus di Aprilia: a piedi fino alla fermata, uno o due bus, a piedi fino alla meta.
// Solo calcoli, senza pagine (la pagina è in viste-bus.js). Gli orari sono quelli programmati di dati/bus.json.
import { orarioDel, corseDel, metri, palo, latoFermata } from './bus.js';
import { adessoAprilia } from './farmacie.js';
import { oggiIso, piuGiorni } from './rifiuti.js';

const PASSO = 75, CURVE = 1.25; // metri al minuto; le strade non vanno in linea retta
const A_PIEDI = 600, A_PIEDI_MAX = 1500; // metri fino alla fermata: di solito 600; se la più vicina è più lontana, fino a 1500
const MARGINE = 4, ATTESA_MAX = 60; // minuti per cambiare bus: almeno 4, al massimo un'ora
const GIORNI = 7; // se oggi non ci sono più bus si guarda fino a una settimana avanti

/** Minuti a piedi per una distanza in linea d'aria (0 = si è già lì). */
export const minutiAPiedi = (m) => (m < 40 ? 0 : Math.ceil((m * CURVE) / PASSO));

/** Metri dalla fermata più vicina a uno di questi punti. */
export const fermataPiuVicina = (o, punti) => Math.min(...o.fermate.map(([, , lat, lon]) => Math.min(...punti.map((p) => metri(p, { lat, lon })))));

/** Le fermate a portata di piedi: Map(indice → metri). */
function vicine(o, punti, max) {
  const r = new Map();
  o.fermate.forEach(([, , lat, lon], i) => { const d = Math.min(...punti.map((p) => metri(p, { lat, lon }))); if (d <= max) r.set(i, d); });
  return r;
}
const raggio = (o, punti) => { const d = fermataPiuVicina(o, punti); return d <= A_PIEDI ? A_PIEDI : Math.min(A_PIEDI_MAX, d + 50); };

/**
 * I modi sensati di andare da un posto a un altro in una data, in ordine di partenza.
 * da, a = punti [{ lat, lon }]; dal = minuti da mezzanotte prima dei quali non si può uscire.
 * Ogni viaggio: { tratti: [{ linea, colore, verso, da (con lato e capolinea), a, parte, arriva, fermate }], piedi1, piedi2 (minuti), esci, arrivo }.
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
  const salgo = vicine(o, da, raggio(o, da)), scendo = vicine(o, a, raggio(o, a));
  const partenze = new Map(); // fermata → corse che ci passano (non al capolinea finale: lì non si sale)
  for (const c of corse) c.passaggi.forEach(([f, min], k) => { if (k < c.passaggi.length - 1) { if (!partenze.has(f)) partenze.set(f, []); partenze.get(f).push({ c, k, min }); } });
  const vicinato = new Map(); // fermata → fermate dove si può cambiare (la stessa o entro 200 metri)
  const intorno = (f) => { if (!vicinato.has(f)) vicinato.set(f, [...vicine(o, [{ lat: o.fermate[f][2], lon: o.fermate[f][3] }], 200)]); return vicinato.get(f); };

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
      for (const [f2, d] of intorno(g)) for (const n of partenze.get(f2) ?? []) {
        if (n.c.linea === c.linea || n.min < arriva + minutiAPiedi(traPali(d, c, j, n)) + MARGINE || n.min > arriva + ATTESA_MAX) continue;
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
    tratti: pezzi.map(({ c, k, j }) => ({ linea: c.linea, colore: o.linee.find((l) => l.id === c.linea)?.colore ?? '#5B6B86', verso: c.verso, da: { ...F(c, k), lato: latoFermata(o, c, k), capolinea: k === 0 }, a: F(c, j), parte: c.passaggi[k][1], arriva: c.passaggi[j][1], fermate: j - k }))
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

/** I giorni senza bus tra domani e 5 giorni dopo (feste): ['2026-12-25', '2026-12-26']. Oggi compreso se non ci sono bus. */
export function giorniSenzaBus(b, quando = new Date()) {
  const oggi = oggiIso(quando);
  return [0, 1, 2, 3, 4, 5].map((n) => piuGiorni(oggi, n)).filter((g) => { const o = orarioDel(b, g); return o && !o.giorni[g].length; });
}

/**
 * Gli orari di una linea a una fermata, come il foglio appeso alla fermata.
 * { fermate: [{ id, nome }] in ordine di percorso (senza il capolinea finale), fermata: { id, nome, lato, capolinea }, orari: [minuti] }
 */
export function orariFermata(b, data, linea, verso, idFermata) {
  const o = orarioDel(b, data);
  if (!o) return null;
  const tutte = o.corse.filter((c) => c[0] === linea && o.capolinea[c[4]] === verso);
  if (!tutte.length) return null;
  // l'ordine è quello del percorso più lungo; le fermate che fanno solo le altre corse si inseriscono dopo quella che le precede
  const percorsi = [...new Set(tutte.map((c) => c[2]))].map((p) => o.percorsi[p].filter((_, k) => k % 2 === 0).slice(0, -1)).sort((x, y) => y.length - x.length);
  const ordine = [];
  for (const p of percorsi) p.forEach((f, k) => { if (!ordine.includes(f)) ordine.splice(k ? ordine.indexOf(p[k - 1]) + 1 : 0, 0, f); });
  const fermate = ordine.map((i) => ({ id: o.fermate[i][0], nome: o.fermate[i][1], i }));
  const scelta = fermate.find((f) => f.id === idFermata) ?? fermate[0];
  const orari = new Set();
  let lato = null, capolinea = false; // da che lato si aspetta: solo se vale per tutte le corse del giorno
  for (const c of corseDel(o, data)) {
    if (c.linea !== linea || c.verso !== verso) continue;
    for (let k = 0; k < c.percorso.length - 2; k += 2) if (c.percorso[k] === scelta.i) {
      const suo = latoFermata(o, c, k / 2);
      if (!orari.size) { lato = suo; capolinea = k === 0; } else { if (suo !== lato) lato = null; if (k !== 0) capolinea = false; }
      orari.add(c.partenza + c.percorso[k + 1]);
      break;
    }
  }
  return { fermate: fermate.map(({ id, nome }) => ({ id, nome })), fermata: { id: scelta.id, nome: scelta.nome, lato, capolinea }, orari: [...orari].sort((x, y) => x - y) };
}
