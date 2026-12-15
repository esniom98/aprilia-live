// Controllo di coerenza delle categorie, fatto su ogni storia (notizia con tutte le sue fonti) PRIMA della pubblicazione.
// Serve a non mettere una notizia in una categoria "pesante" (es. Politica, Cronaca) per un indizio solo:
// il presepe del Comitato di Quartiere finiva in Politica per la sola parola "comitato" nel sottotitolo di un giornale.
//
// Regole, in ordine:
//  1. se almeno una fonte ha la categoria scelta con certezza (sezione del sito, parole sicure o contesto) → va bene;
//  2. altrimenti si sommano gli indizi di TUTTE le fonti (titoli, sottotitoli e sezioni): se una categoria arriva
//     alla soglia sicura (pesi.sogliaSicura) e supera le altre → si usa quella;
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
  for (const a of articoli) {
    for (const [id, p] of Object.entries(puntiCategorie(a, config).punti)) somma[id] = (somma[id] ?? 0) + p;
  }
  const voci = Object.entries(somma).sort((x, y) => y[1] - x[1]);
  const [primo, secondo] = voci;
  if (primo && primo[1] >= pesi.sogliaSicura && primo[1] > (secondo?.[1] ?? 0)) {
    return { categoria: primo[0], dubbia: false, motivo: `indizi di tutte le fonti insieme (${primo[1]} punti)` };
  }
  const elenco = voci.length ? voci.map(([id, p]) => `${id} ${p}`).join(', ') : 'nessun indizio';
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
