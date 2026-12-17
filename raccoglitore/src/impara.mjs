// Il programma "impara" proponendo, non cambiando: guarda le notizie dell'archivio e le correzioni dell'admin
// e scrive dei suggerimenti in dati/suggerimenti-categorie.json. Nessuna regola cambia da sola: ogni suggerimento
// va approvato (basta dirlo a Claude), poi entra in dati/config/categorie.json e nel banco di prova.
//
//  1. sezioni dei siti: una sezione che il programma non conosce (es. "solidarietà") ma che un sito usa per
//     notizie che le parole chiave mettono con sicurezza sempre nella stessa categoria → proposta di collegarla;
//  2. correzioni dell'admin (dati/config/correzioni.json): ogni notizia corretta a mano che le regole mettono ancora
//     nella categoria sbagliata diventa un "caso da imparare", con le parole del titolo che potrebbero diventare indizi.
import { spiegaCategoria, paroleDiLuogo } from './categorie.mjs';
import { normalizza, trova } from './testo.mjs';

const PAROLE_VUOTE = new Set(['della', 'delle', 'degli', 'dello', 'nella', 'nelle', 'sulla', 'sulle', 'dalla', 'dalle', 'alla', 'alle',
  'questo', 'questa', 'quello', 'quella', 'sono', 'anche', 'ancora', 'dopo', 'prima', 'oggi', 'domani', 'ieri', 'tutti', 'tutte',
  'aprilia', 'presso', 'circa', 'sempre', 'ecco', 'quando', 'dove', 'perche', 'come', 'nuovo', 'nuova', 'nuovi', 'nuove', 'grande']);

/** Categoria che danno le sole parole (senza sezioni e indirizzo), se è sicura; altrimenti null. */
function categoriaDaParole(a, config) {
  const r = spiegaCategoria({ ...a, sezioniSito: [], link: '' }, config);
  return r.certezza === 'parole' ? r.categoria : null;
}

/** Proposte di nuove voci per traduzioneSezioniSito. */
export function suggerisciSezioni(articoli, config, { luoghi = [], minimo = 3, quota = 0.8, massimoParole = 3 } = {}) {
  const traduzione = config.traduzioneSezioniSito ?? {};
  const generiche = new Set(config.sezioniGeneriche ?? []);
  const nomiLuogo = paroleDiLuogo(luoghi);
  const voti = new Map();
  for (const a of articoli) {
    const sezioni = [...new Set((a.sezioniSito ?? []).map((s) => s.toLowerCase().trim()))];
    if (!sezioni.length) continue;
    const cat = categoriaDaParole(a, config);
    if (!cat) continue;
    for (const s of sezioni) {
      const p = normalizza(s).split(' ').filter(Boolean);
      if (!p.length || traduzione[s] || generiche.has(s) || p.length > massimoParole) continue;
      if (p.every((x) => nomiLuogo.has(x) || x === 'aprilia' || x.length < 4)) continue;
      const v = voti.get(s) ?? { totale: 0, per: {}, esempi: [] };
      v.totale++;
      v.per[cat] = (v.per[cat] ?? 0) + 1;
      if (v.esempi.length < 3) v.esempi.push(a.titolo);
      voti.set(s, v);
    }
  }
  const out = [];
  for (const [sezione, v] of voti) {
    const [categoria, n] = Object.entries(v.per).sort((x, y) => y[1] - x[1])[0];
    if (v.totale >= minimo && n / v.totale >= quota) out.push({ sezione, categoria, notizie: v.totale, concordi: n, esempi: v.esempi });
  }
  return out.sort((x, y) => y.notizie - x.notizie);
}

/** Le correzioni dell'admin che le regole non rifanno ancora da sole, con le parole che potrebbero diventare indizi. */
export function casiDaImparare(articoli, correzioni, config, { luoghi = [] } = {}) {
  const nomiLuogo = paroleDiLuogo(luoghi);
  const tutteLeParole = Object.values(config.categorie).flatMap((c) => [...(c.forti ?? []), ...(c.parole ?? [])]);
  const out = [];
  for (const a of articoli) {
    const giusta = correzioni.notizie?.[a.id]?.categoria;
    if (!giusta || !config.categorie[giusta]) continue;
    const r = spiegaCategoria(a, config);
    if (r.categoria === giusta) continue;
    const parole = [...new Set(normalizza(`${a.titolo} ${a.sottotitolo ?? ''}`).split(' '))]
      .filter((p) => p.length >= 5 && !PAROLE_VUOTE.has(p) && !nomiLuogo.has(p) && !/^\d/.test(p))
      .filter((p) => !tutteLeParole.some((x) => trova(` ${p} `, x)));
    // prima le parole che compaiono anche in altre notizie sicure della categoria giusta
    const sostegno = (p) => articoli.filter((b) => b !== a && b.categoria === giusta && trova(` ${normalizza(b.titolo)} `, p)).length;
    const paroleProposte = parole.map((p) => [p, sostegno(p)]).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([p]) => p);
    out.push({
      caso: { id: a.id, titolo: a.titolo, sottotitolo: a.sottotitolo ?? '', link: a.link, fonte: a.fonte, data: a.data, sezioniSito: a.sezioniSito ?? [], attesa: giusta },
      calcolata: r.categoria,
      motivo: r.motivo,
      paroleProposte
    });
  }
  return out;
}

export const AIUTO_SUGGERIMENTI = "Suggerimenti per migliorare le categorie, rifatti a ogni giro (raccoglitore/src/impara.mjs). Nessuno è già attivo: per approvarne uno basta dirlo a Claude. 'sezioni': sezioni dei siti non ancora conosciute che un sito usa per notizie sempre della stessa categoria (si aggiungono a traduzioneSezioniSito in dati/config/categorie.json). 'casiDaImparare': notizie corrette a mano dall'admin che le regole mettono ancora nella categoria sbagliata, con le parole che potrebbero diventare indizi; una volta sistemate le regole il caso entra nel banco di prova (raccoglitore/test/fixture/categorie-banco-di-prova.json), così l'errore non torna.";
