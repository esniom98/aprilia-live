// Mette insieme le notizie che parlano della stessa cosa (anche da siti diversi).
import { parole, similarita } from './testo.mjs';

export function raggruppa(articoli, { sogliaSimilarita, finestraRaggruppamentoOre }) {
  const ordinati = [...articoli].sort((a, b) => new Date(a.data) - new Date(b.data));
  const storie = [];
  const finestra = finestraRaggruppamentoOre * 3600e3;
  for (const art of ordinati) {
    const p = parole(art.titolo);
    const t = new Date(art.data).getTime();
    let scelta = null;
    let migliore = 0;
    for (const s of storie) {
      if (Math.abs(t - s.ultimaData) > finestra) continue;
      if (s.articoli.some((x) => x.link === art.link)) continue;
      const sim = Math.max(...s.articoli.map((x) => similarita(p, x._parole)));
      if (sim >= sogliaSimilarita && sim > migliore) { migliore = sim; scelta = s; }
    }
    const conParole = { ...art, _parole: p };
    if (scelta) {
      scelta.articoli.push(conParole);
      scelta.ultimaData = Math.max(scelta.ultimaData, t);
    } else {
      storie.push({ articoli: [conParole], ultimaData: t });
    }
  }
  return storie;
}
