// Costruisce le "storie" (notizie raggruppate), il punteggio per la homepage e l'ultim'ora.
import { raggruppa } from './raggruppa.mjs';

const ORA = 3600e3;

function piuFrequente(valori) {
  const conta = new Map();
  for (const v of valori) conta.set(v, (conta.get(v) ?? 0) + 1);
  return [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function scegliPrincipale(articoli) {
  // preferisce chi ha immagine e sottotitolo, a parità il più vecchio (la fonte originale)
  return [...articoli].sort((a, b) => {
    const pa = (a.immagine ? 2 : 0) + (a.sottotitolo ? 1 : 0);
    const pb = (b.immagine ? 2 : 0) + (b.sottotitolo ? 1 : 0);
    return pb - pa || new Date(a.data) - new Date(b.data);
  })[0];
}

export function costruisciStorie(articoli, correzioni, ranking, adesso) {
  const visibili = articoli.filter((a) => !correzioni.notizie?.[a.id]?.nascondi);
  const gruppi = raggruppa(visibili, ranking);
  const storie = gruppi.map(({ articoli: arts }) => {
    const principale = scegliPrincipale(arts);
    const corretta = arts.map((a) => correzioni.notizie?.[a.id]?.categoria).find(Boolean);
    const categoria = corretta ?? piuFrequente(arts.map((a) => a.categoria));
    const evidenza = arts.some((a) => correzioni.notizie?.[a.id]?.evidenza);
    const fonti = [...new Set(arts.map((a) => a.fonte))];
    const piuRecente = Math.max(...arts.map((a) => new Date(a.data).getTime()));
    const piuVecchia = Math.min(...arts.map((a) => new Date(a.data).getTime()));
    const etaOre = Math.max(0, (adesso - piuRecente) / ORA);
    const bonusFonti = 1 + ranking.bonusPerFonteInPiu * (fonti.length - 1);
    const punteggio = bonusFonti * Math.pow(2, -etaOre / ranking.mezzaVitaOre) + (evidenza ? ranking.bonusEvidenza : 0);
    return {
      id: principale.id,
      titolo: principale.titolo,
      sottotitolo: principale.sottotitolo,
      immagine: principale.immagine ?? arts.find((a) => a.immagine)?.immagine ?? null,
      link: principale.link,
      fonte: principale.fonte,
      data: new Date(piuRecente).toISOString(),
      categoria,
      evidenza,
      punteggio: Math.round(punteggio * 1000) / 1000,
      altreFonti: arts.filter((a) => a.id !== principale.id).map((a) => ({ fonte: a.fonte, titolo: a.titolo, link: a.link })),
      _primo: piuVecchia,
      _fonti: fonti.length
    };
  });
  return storie.sort((a, b) => b.punteggio - a.punteggio || new Date(b.data) - new Date(a.data));
}

export function trovaUltimaOra(storie, correzioni, ranking, adesso) {
  const manuale = correzioni.ultimora?.manuale;
  if (manuale?.titolo && (!manuale.scade || new Date(manuale.scade).getTime() > adesso)) {
    return { titolo: manuale.titolo, link: manuale.link ?? null, motivo: 'admin', fino: manuale.scade ?? null };
  }
  const cfg = ranking.ultimora;
  const parole = cfg.parole.map((p) => p.toLowerCase());
  const candidate = [];
  for (const s of storie) {
    const etaOre = (adesso - new Date(s.data).getTime()) / ORA;
    if (etaOre > cfg.durataOre) continue;
    const moltiSiti = s._fonti >= cfg.fontiMinime && (new Date(s.data).getTime() - s._primo) / ORA <= cfg.finestraFontiOre;
    const testo = s.titolo.toLowerCase();
    const urgente = etaOre <= cfg.maxEtaParoleOre && parole.some((p) => testo.includes(p));
    if (moltiSiti || urgente) candidate.push({ s, motivo: moltiSiti ? 'molti-siti' : 'parole-urgenti' });
  }
  if (!candidate.length) return null;
  candidate.sort((a, b) => b.s.punteggio - a.s.punteggio);
  const { s, motivo } = candidate[0];
  return { titolo: s.titolo, link: s.link, storiaId: s.id, motivo, fino: new Date(new Date(s.data).getTime() + cfg.durataOre * ORA).toISOString() };
}
