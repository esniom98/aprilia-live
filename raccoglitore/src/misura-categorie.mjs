// Misura le categorie sul banco di prova (test/fixture/categorie-banco-di-prova.json: per ogni articolo la
// categoria giusta decisa a mano, più eventuali altre accettabili in "ancheBene").
// Due misure:
//  - per articolo: la categoria che il programma dà a ogni articolo (categorizzaTutti, contesto compreso);
//  - per storia: la categoria che si vede nell'app, cioè quella della storia (voto delle fonti + controllo
//    prima della pubblicazione), confrontata con la categoria giusta della notizia principale.
// Più "nel tempo": come nell'app, ogni 2 ore si ricalcolano solo gli articoli usciti fino a quel momento
// (ultimi 7 giorni); un errore che compare anche in un solo momento si vede nell'app per un po'.
import { categorizzaTutti } from './categorie.mjs';
import { costruisciStorie } from './classifica.mjs';

const ORA = 3600e3;
const giusta = (a, cat) => cat === a.attesa || (a.ancheBene ?? []).includes(cat);
const pulisci = (arts) => arts.map(({ categoria, categoriaCertezza, categoriaMotivo, ...a }) => ({ ...a }));

/** Categoria di ogni articolo, a partire da zero (senza categorie salvate). */
export function categorieArticoli(articoli, config, luoghi) {
  return categorizzaTutti(pulisci(articoli), config, { luoghi });
}

/**
 * articoli: banco di prova; config: categorie.json; luoghi: nomi di città; ranking: ranking.json (per le storie).
 * Restituisce numeri ed elenchi degli errori.
 */
export function misuraCategorie(articoli, config, { luoghi = [], ranking = null, rilevanza = null } = {}) {
  const fatti = categorieArticoli(articoli, config, luoghi);
  const errori = fatti.filter((a) => !giusta(a, a.categoria));
  const perCategoria = {};
  for (const a of fatti) {
    const v = (perCategoria[a.attesa] ??= { articoli: 0, giusti: 0 });
    v.articoli++;
    if (giusta(a, a.categoria)) v.giusti++;
  }
  const out = {
    articoli: fatti.length,
    erroriArticoli: errori.map((a) => ({ id: a.id, titolo: a.titolo, fonte: a.fonte, attesa: a.attesa, data: a.categoria, certezza: a.categoriaCertezza, motivo: a.categoriaMotivo })),
    perCategoria
  };
  if (ranking) {
    const perId = new Map(articoli.map((a) => [a.id, a]));
    const adesso = Math.max(...fatti.map((a) => Date.parse(a.data))) + ORA;
    const storie = costruisciStorie(fatti, {}, ranking, adesso, rilevanza, config);
    out.storie = storie.length;
    out.erroriStorie = storie.filter((s) => !giusta(perId.get(s.id), s.categoria))
      .map((s) => ({ titolo: s.titolo, fonte: s.fonte, attesa: perId.get(s.id).attesa, data: s.categoria, fonti: 1 + s.altreFonti.length, dubbia: Boolean(s.categoriaDubbia) }));
    // storie che uniscono notizie di categorie diverse (nessuna categoria va bene per tutti gli articoli)
    const gruppiMisti = [];
    for (const s of storie) {
      const ids = [s.id, ...s.altreFonti.map((x) => fatti.find((a) => a.link === x.link)?.id)].filter(Boolean);
      const arts = ids.map((id) => perId.get(id));
      const cats = new Set(arts.map((a) => a.attesa));
      if (cats.size > 1 && !arts.some((a) => arts.every((b) => giusta(b, a.attesa)))) gruppiMisti.push(arts.map((a) => `${a.attesa}: ${a.titolo}`));
    }
    out.storieConCategorieMiste = gruppiMisti;
  }
  return out;
}

/** Come sopra, ma ogni 2 ore con gli articoli usciti fino a quel momento: gli articoli sbagliati almeno una volta. */
export function misuraNelTempo(articoli, config, { luoghi = [], passoOre = 2 } = {}) {
  const tempi = articoli.map((a) => Date.parse(a.data));
  const sbagliati = new Map();
  let momenti = 0;
  for (let t = Math.min(...tempi) + passoOre * ORA; t <= Math.max(...tempi) + passoOre * ORA; t += passoOre * ORA) {
    const qui = articoli.filter((a) => Date.parse(a.data) <= t && Date.parse(a.data) > t - 7 * 24 * ORA);
    if (!qui.length) continue;
    momenti++;
    for (const a of categorieArticoli(qui, config, luoghi)) {
      if (!giusta(a, a.categoria) && !sbagliati.has(a.id)) sbagliati.set(a.id, { titolo: a.titolo, fonte: a.fonte, attesa: a.attesa, data: a.categoria, motivo: a.categoriaMotivo });
    }
  }
  return { momenti, sbagliati: [...sbagliati.values()] };
}
