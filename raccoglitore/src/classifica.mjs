// Costruisce le "storie" (notizie raggruppate), il punteggio per la homepage e l'ultim'ora.
import { raggruppa } from './raggruppa.mjs';
import { calcolaRilevanza } from './rilevanza.mjs';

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

export function costruisciStorie(articoli, correzioni, ranking, adesso, rilevanzaCfg = null) {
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
    // quanto è importante: pesa il testo della notizia principale (titolo e sottotitolo)
    const rilevanza = rilevanzaCfg ? calcolaRilevanza(principale, categoria, rilevanzaCfg) : { moltiplicatore: 1, punti: 0, motivi: [], localita: 'non-indicata' };
    // le notizie importanti restano in alto più a lungo, quelle leggere scendono prima
    const d = rilevanzaCfg?.durataImportanti;
    const durata = !d ? 1 : rilevanza.moltiplicatore >= d.sogliaAlta ? d.moltiplicatoreAlta : rilevanza.moltiplicatore <= d.sogliaBassa ? d.moltiplicatoreBassa : 1;
    const bonusFonti = 1 + ranking.bonusPerFonteInPiu * (fonti.length - 1);
    const freschezza = Math.pow(2, -etaOre / (ranking.mezzaVitaOre * durata));
    const punteggio = bonusFonti * freschezza * rilevanza.moltiplicatore + (evidenza ? ranking.bonusEvidenza : 0);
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
      rilevanza: rilevanza.moltiplicatore,
      motiviRilevanza: rilevanza.motivi,
      localita: rilevanza.localita,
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
  const urgenti = [];
  for (const s of storie) {
    if (s.localita === 'altro') continue; // le urgenze di altri comuni non sono "ultim'ora" per Aprilia
    const etaOre = (adesso - new Date(s.data).getTime()) / ORA;
    if (etaOre > cfg.durataOre) continue;
    const moltiSiti = s._fonti >= cfg.fontiMinime && (new Date(s.data).getTime() - s._primo) / ORA <= cfg.finestraFontiOre;
    const testo = s.titolo.toLowerCase();
    const urgente = etaOre <= cfg.maxEtaParoleOre && parole.some((p) => testo.includes(p));
    if (moltiSiti || urgente) urgenti.push({ s, motivo: moltiSiti ? 'molti-siti' : 'parole-urgenti' });
  }
  urgenti.sort((a, b) => b.s.punteggio - a.s.punteggio);
  // poi le notizie più importanti e recenti su Aprilia, per riempire la striscia
  const usate = new Set(urgenti.map((u) => u.s.id));
  const importanti = storie
    .filter((s) => !usate.has(s.id) && s.localita !== 'altro' && s.punteggio >= cfg.sogliaPunteggio && (adesso - new Date(s.data).getTime()) / ORA <= cfg.importantiOre)
    .sort((a, b) => b.punteggio - a.punteggio)
    .map((s) => ({ s, motivo: 'importante' }));
  // se non bastano, si riempie con le ultime notizie su Aprilia di qualsiasi categoria, dalla più recente
  const gia = new Set([...usate, ...importanti.map((x) => x.s.id)]);
  const recenti = storie
    .filter((s) => !gia.has(s.id) && s.localita !== 'altro')
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .map((s) => ({ s, motivo: 'recente' }));
  const elenco = [...urgenti, ...importanti, ...recenti].slice(0, cfg.massimo).map(({ s, motivo }) => ({ titolo: s.titolo, link: s.link, storiaId: s.id, motivo }));
  if (!elenco.length) return null;
  const prima = urgenti[0]?.s ?? importanti[0]?.s ?? recenti[0].s;
  const ore = urgenti.length ? cfg.durataOre : importanti.length ? cfg.importantiOre : 2;
  return { titolo: elenco[0].titolo, link: elenco[0].link, storiaId: elenco[0].storiaId, motivo: elenco[0].motivo, fino: new Date(new Date(prima.data).getTime() + ore * ORA).toISOString(), elenco };
}
