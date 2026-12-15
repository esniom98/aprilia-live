// Controllo di coerenza delle categorie, fatto su ogni storia (notizia con tutte le sue fonti) PRIMA della pubblicazione.
// Serve a non mettere una notizia in una categoria "pesante" (es. Politica, Cronaca) per un indizio solo:
// il presepe del Comitato di Quartiere finiva in Politica per la sola parola "comitato" nel sottotitolo di un giornale.
//
// Regole, in ordine:
//  1. se almeno una fonte ha la categoria scelta con certezza (sezione del sito, parole sicure o contesto) → va bene;
//  2. altrimenti si sommano gli indizi di TUTTE le fonti (titoli, sottotitoli e sezioni): se una categoria arriva
//     alla soglia sicura (pesi.sogliaSicura) e supera le altre → si usa quella;
//     Cronaca e Politica (richiedonoIndizioForte in categorie.json) servono almeno una parola forte o una sezione del sito;
//  3. altrimenti la categoria è dubbia: la notizia va nella categoria predefinita (Annunci utili) e finisce
//     nell'elenco "categorieDubbie" di dati/stato.json, così l'admin la può correggere a mano (correzioni.json).
import { puntiCategorie } from './categorie.mjs';

const SICURE = new Set(['sezione', 'parole', 'contesto']);
const PESI_PREDEFINITI = { sogliaSicura: 3 };

/**
 * articoli: le fonti della storia (con categoria e categoriaCertezza già calcolate da categorizzaTutti)
 * scelta: la categoria uscita dal voto delle fonti
 * Restituisce { categoria, dubbia, motivo }.
 */
export function controllaCategoria(articoli, scelta, config) {
  if (!config?.categorie) return { categoria: scelta, dubbia: false, motivo: 'nessun controllo' };
  if (articoli.some((a) => a.categoria === scelta && SICURE.has(a.categoriaCertezza))) {
    return { categoria: scelta, dubbia: false, motivo: 'almeno una fonte sicura' };
  }
  const pesi = { ...PESI_PREDEFINITI, ...(config.pesi ?? {}) };
  const somma = {};
  const sicure = new Set();
  for (const a of articoli) {
    const r = puntiCategorie(a, config);
    for (const [id, p] of Object.entries(r.punti)) somma[id] = (somma[id] ?? 0) + p;
    for (const id of r.sicure) sicure.add(id);
  }
  const voci = Object.entries(somma).sort((x, y) => y[1] - x[1]);
  const [primo, secondo] = voci;
  const serveForte = primo && (config.richiedonoIndizioForte ?? []).includes(primo[0]) && !sicure.has(primo[0]);
  if (primo && primo[1] >= pesi.sogliaSicura && primo[1] > (secondo?.[1] ?? 0) && !serveForte) {
    return { categoria: primo[0], dubbia: false, motivo: `indizi di tutte le fonti insieme (${primo[1]} punti)` };
  }
  const elenco = (voci.length ? voci.map(([id, p]) => `${id} ${p}`).join(', ') : 'nessun indizio') + (serveForte ? `; ${primo[0]} senza parole forti` : '');
  return {
    categoria: config.predefinita,
    dubbia: scelta !== config.predefinita,
    scartata: scelta,
    motivo: `indizi troppo deboli (${elenco})`
  };
}

/** L'elenco per stato.json: le storie la cui categoria è stata giudicata dubbia in questo giro. */
export function elencoDubbie(storie) {
  return storie
    .filter((s) => s.categoriaDubbia)
    .map((s) => ({ id: s.id, titolo: s.titolo, fonte: s.fonte, link: s.link, messaIn: s.categoria, scartata: s.categoriaDubbia.scartata, motivo: s.categoriaDubbia.motivo }));
}

/**
 * Controlli "da guardare" che non cambiano la categoria, scritti in stato.json → controlloCategorie:
 *  - margineStretto: notizie in cui la seconda categoria ha quasi gli stessi punti della prima (es. Ambiente 7, Politica 6):
 *    la scelta potrebbe essere sbagliata;
 *  - sezioniSconosciute: le sezioni dei siti che non dicono niente al programma, delle notizie con categoria debole
 *    o predefinita, dalle più frequenti: aggiungerle a traduzioneSezioniSito rende le categorie più sicure.
 */
export function controlliDaGuardare(articoli, config, { margine = 1, massimo = 15 } = {}) {
  const margineStretto = [];
  const conta = new Map();
  const traduzione = config.traduzioneSezioniSito ?? {};
  const generiche = new Set(config.sezioniGeneriche ?? []);
  for (const a of articoli) {
    const voci = Object.entries(puntiCategorie(a, config).punti).sort((x, y) => y[1] - x[1]);
    const [p, s] = voci;
    if (p && s && p[1] >= 3 && p[1] - s[1] <= margine && !['sezione'].includes(a.categoriaCertezza)) {
      margineStretto.push({ titolo: a.titolo, fonte: a.fonte, categoria: a.categoria, punti: voci.slice(0, 3).map(([id, n]) => `${id} ${n}`).join(', ') });
    }
    if (['debole', 'predefinita'].includes(a.categoriaCertezza)) {
      for (const sez of a.sezioniSito ?? []) {
        const k = sez.toLowerCase().trim();
        if (!k || traduzione[k] || generiche.has(k)) continue;
        conta.set(k, (conta.get(k) ?? 0) + 1);
      }
    }
  }
  const sezioniSconosciute = [...conta.entries()].sort((x, y) => y[1] - x[1]).slice(0, massimo).map(([sezione, volte]) => ({ sezione, volte }));
  return { margineStretto, sezioniSconosciute };
}
