// Costruisce le "storie" (notizie raggruppate), il punteggio per la homepage e l'ultim'ora.
import { raggruppa } from './raggruppa.mjs';
import { calcolaRilevanza } from './rilevanza.mjs';
import { controllaCategoria } from './coerenza.mjs';
import { normalizza } from './testo.mjs';

const ORA = 3600e3;

// Quanto vale il "voto" di ogni articolo sulla categoria della storia, secondo quanto è sicura la sua categoria
// (il sito che dichiara la sezione conta più di una parola chiave; la categoria predefinita quasi nulla).
const PESO_CERTEZZA = { sezione: 3, parole: 2, contesto: 1.5, debole: 1, predefinita: 0.25 };

export function categoriaDellaStoria(articoli, principale) {
  const voti = new Map();
  for (const a of articoli) voti.set(a.categoria, (voti.get(a.categoria) ?? 0) + (PESO_CERTEZZA[a.categoriaCertezza] ?? 1));
  const max = Math.max(...voti.values());
  const primi = [...voti.entries()].filter(([, n]) => n === max).map(([v]) => v);
  return primi.includes(principale.categoria) ? principale.categoria : primi[0];
}

// preferisce chi ha immagine e sottotitolo, a parità il più vecchio (la fonte originale)
const migliorePrima = (a, b) => {
  const pa = (a.immagine ? 2 : 0) + (a.sottotitolo ? 1 : 0);
  const pb = (b.immagine ? 2 : 0) + (b.sottotitolo ? 1 : 0);
  return pb - pa || new Date(a.data) - new Date(b.data);
};

// Tutte le foto diverse degli articoli del gruppo, prima quella della principale (al massimo 4)
export function fotoDellaStoria(principale, articoli) {
  return [...new Set([principale, ...articoli].map((a) => a.immagine).filter(Boolean))].slice(0, 4);
}

function scegliPrincipale(articoli) {
  return [...articoli].sort(migliorePrima)[0];
}

// Se la stessa testata ha scritto più articoli sullo stesso fatto (es. lo ripubblica ore dopo
// con un titolo un po' diverso), nella storia ne resta uno solo: il migliore, a parità il primo.
// Così l'elenco delle fonti non ripete lo stesso sito e la ripubblicazione non fa sembrare nuova la notizia.
export function unoPerFonte(articoli, preferito = null) {
  const scelti = new Map();
  const linkVisti = new Set();
  // a parità di testata vince l'articolo ammesso davvero su quello "soloFonte"
  for (const a of [...articoli].sort((x, y) => (y === preferito) - (x === preferito) || (x.soloFonte ? 1 : 0) - (y.soloFonte ? 1 : 0) || migliorePrima(x, y))) {
    const chiave = (a.fonte ?? '').trim().toLowerCase();
    // lo stesso articolo (stesso indirizzo) arrivato due volte, anche con un nome di testata un po' diverso: conta una volta
    if (scelti.has(chiave) || linkVisti.has(a.link)) continue;
    scelti.set(chiave, a);
    linkVisti.add(a.link);
  }
  return articoli.filter((a) => [...scelti.values()].includes(a));
}

// Quante voci DIVERSE parlano della storia. Lo stesso lancio d'agenzia ripubblicato identico da tanti giornali
// (es. ANSA ripreso da L'Adige, Bresciaoggi, Il Mattino di Padova...) conta una volta sola: è un solo testo, non
// tanti giornali che hanno seguito il fatto. Titoli uguali a parte "Foto:" / "Video:" davanti e la punteggiatura.
export function vociDiverse(articoli) {
  const titoli = new Set(articoli.map((a) => normalizza(String(a.titolo ?? '').replace(/^\s*(foto|video|gallery)\s*[:|-]\s*/i, ''))));
  return titoli.size;
}

/**
 * Le scelte dell'admin sui gruppi (correzioni.json): 'separata' stacca un articolo e lo lascia da solo, 'unitaA' mette insieme
 * due storie intere (un codice o un elenco di codici), 'nascondiStoria' toglie la storia con tutte le sue fonti, anche quelle che arrivano dopo.
 */
export function gruppiCorretti(gruppi, correzioni) {
  const scelte = correzioni.notizie ?? {};
  let storie = gruppi.flatMap(({ articoli }) => [articoli.filter((a) => !scelte[a.id]?.separata), ...articoli.filter((a) => scelte[a.id]?.separata).map((a) => [a])]).filter((g) => g.length);
  for (const [id, c] of Object.entries(scelte)) for (const unitaA of [c.unitaA ?? []].flat()) {
    const una = storie.find((g) => g.some((a) => a.id === id)), altra = storie.find((g) => g.some((a) => a.id === unitaA));
    if (una && altra && una !== altra) storie = [...storie.filter((g) => g !== una && g !== altra), [...altra, ...una]];
  }
  return storie.filter((g) => !g.some((a) => scelte[a.id]?.nascondiStoria)).map((articoli) => ({ articoli }));
}

// categorieCfg (dati/config/categorie.json): se c'è, la categoria di ogni storia passa dal controllo di coerenza
// (src/coerenza.mjs) prima della pubblicazione. Le correzioni a mano dell'admin non vengono toccate.
// lettura: { testi, giudizi } per la terza fase del raggruppamento (testo degli articoli e risposte del giudice, vedi raggruppa.mjs)
export function costruisciStorie(articoli, correzioni, ranking, adesso, rilevanzaCfg = null, categorieCfg = null, lettura = {}) {
  const visibili = articoli.filter((a) => !correzioni.notizie?.[a.id]?.nascondi);
  // gli articoli "soloFonte" (titolo che inizia con un altro comune ma cita Aprilia, vedi omonimie.mjs) entrano nel
  // raggruppamento, ma una storia fatta solo di loro non si pubblica e non possono essere la notizia principale
  const gruppi = gruppiCorretti(raggruppa(visibili, ranking, lettura), correzioni).filter((g) => g.articoli.some((a) => !a.soloFonte));
  const storie = gruppi.map(({ articoli: tutti }) => {
    // il titolo scelto a mano dall'admin quando unisce più notizie vince sulle regole
    const scelto = tutti.find((a) => !a.soloFonte && correzioni.notizie?.[a.id]?.principale) ?? null;
    const arts = unoPerFonte(tutti, scelto);
    const principale = scelto ?? scegliPrincipale(arts.filter((a) => !a.soloFonte));
    const foto = fotoDellaStoria(principale, tutti);
    const corretta = tutti.map((a) => correzioni.notizie?.[a.id]?.categoria).find(Boolean);
    // categoria unica per tutta la storia: voto delle fonti, pesato su quanto è sicura ognuna; a parità vale la principale
    const votata = corretta ?? categoriaDellaStoria(arts, principale);
    const controllo = corretta || !categorieCfg ? null : controllaCategoria(arts, votata, categorieCfg);
    const categoria = controllo?.categoria ?? votata;
    const evidenza = tutti.some((a) => correzioni.notizie?.[a.id]?.evidenza);
    const fonti = [...new Set(arts.map((a) => a.fonte))];
    const piuRecente = Math.max(...arts.map((a) => new Date(a.data).getTime()));
    const piuVecchia = Math.min(...arts.map((a) => new Date(a.data).getTime()));
    const etaOre = Math.max(0, (adesso - piuRecente) / ORA);
    // quanto è importante: pesa il testo della notizia principale (titolo e sottotitolo)
    const rilevanza = rilevanzaCfg ? calcolaRilevanza(principale, categoria, rilevanzaCfg) : { moltiplicatore: 1, punti: 0, motivi: [], localita: 'non-indicata' };
    // le notizie importanti restano in alto più a lungo, quelle leggere scendono prima
    const d = rilevanzaCfg?.durataImportanti;
    const durata = !d ? 1 : rilevanza.moltiplicatore >= d.sogliaAlta ? d.moltiplicatoreAlta : rilevanza.moltiplicatore <= d.sogliaBassa ? d.moltiplicatoreBassa : 1;
    // la copertura (più siti ne parlano) aiuta, ma non può valere più dell'importanza della notizia stessa
    // (le copie identiche dello stesso articolo contano una volta sola, vedi vociDiverse)
    const bonusFonti = Math.min(1 + ranking.bonusPerFonteInPiu * (vociDiverse(arts) - 1), Math.max(1, rilevanza.moltiplicatore));
    // freschezza: nelle prime 24 ore scende piano (decide l'importanza), poi dimezza ogni mezzaVita ore
    const giorno = ranking.oreGiornoPieno ?? 24;
    const fine = ranking.freschezzaFineGiorno ?? 0.65;
    const freschezza = etaOre <= giorno ? 1 - (1 - fine) * (etaOre / giorno) : fine * Math.pow(2, -(etaOre - giorno) / (ranking.mezzaVitaOre * durata));
    const punteggio = bonusFonti * freschezza * rilevanza.moltiplicatore + (evidenza ? ranking.bonusEvidenza : 0);
    return {
      id: principale.id,
      titolo: principale.titolo,
      sottotitolo: principale.sottotitolo,
      // la foto della notizia principale; se manca, quella di un altro articolo dello stesso gruppo
      immagine: foto[0] ?? null,
      // riserve per l'app: se la foto non si carica sul telefono, prova quelle degli altri articoli del gruppo
      ...(foto.length > 1 ? { altreFoto: foto.slice(1) } : {}),
      link: principale.link,
      fonte: principale.fonte,
      data: new Date(piuRecente).toISOString(),
      // quando la storia è uscita la prima volta (il primo articolo): serve all'ultim'ora
      primaUscita: new Date(piuVecchia).toISOString(),
      categoria,
      evidenza,
      punteggio: Math.round(punteggio * 1000) / 1000,
      rilevanza: rilevanza.moltiplicatore,
      motiviRilevanza: rilevanza.motivi,
      localita: rilevanza.localita,
      altreFonti: arts.filter((a) => a.id !== principale.id).sort((a, b) => new Date(b.data) - new Date(a.data)).map((a) => ({ fonte: a.fonte, titolo: a.titolo, link: a.link, data: a.data })),
      ...(controllo?.dubbia ? { categoriaDubbia: { scartata: controllo.scartata, motivo: controllo.motivo } } : {}),
      _primo: piuVecchia,
      _fonti: fonti.length
    };
  });
  return storie.sort((a, b) => b.punteggio - a.punteggio || new Date(b.data) - new Date(a.data));
}

export function trovaUltimaOra(storie, correzioni, ranking, adesso) {
  // Le 6 notizie più NUOVE su Aprilia (qualsiasi categoria), dalla più nuova. Mai solo altri comuni.
  // Conta quando la storia è uscita la prima volta, non l'ultimo articolo arrivato: se un altro giornale
  // riprende il giorno dopo una notizia già uscita, l'articolo va ad aggiungersi alla storia (le "fonti")
  // e non la fa ricomparire in ultim'ora come se fosse nuova. Le storie uscite da più di 'oreMassime' ore non entrano.
  const massimo = ranking.ultimora?.massimo ?? 6;
  const oreMassime = ranking.ultimora?.oreMassime ?? 24;
  const uscita = (s) => new Date(s.primaUscita ?? s.data).getTime();
  const elenco = storie
    .filter((s) => s.localita !== 'altro' && adesso - uscita(s) <= oreMassime * ORA)
    .sort((a, b) => uscita(b) - uscita(a))
    .slice(0, massimo)
    .map((s) => ({ titolo: s.titolo, link: s.link, storiaId: s.id, motivo: 'recente', data: new Date(uscita(s)).toISOString(), categoria: s.categoria }));
  // quella scelta a mano dall'admin sta davanti alle altre finché non scade
  const manuale = correzioni.ultimora?.manuale;
  if (manuale?.titolo && (!manuale.scade || new Date(manuale.scade).getTime() > adesso)) {
    const link = manuale.link ?? null, storia = link && storie.find((s) => s.link === link || s.altreFonti?.some((f) => f.link === link));
    const prima = { titolo: manuale.titolo, link, motivo: 'admin', ...(storia && { storiaId: storia.id, data: new Date(uscita(storia)).toISOString(), categoria: storia.categoria }) };
    return { ...prima, fino: manuale.scade ?? null, elenco: [prima, ...elenco.filter((x) => x.link !== link && (!storia || x.storiaId !== storia.id))].slice(0, massimo) };
  }
  if (!elenco.length) return null;
  return { titolo: elenco[0].titolo, link: elenco[0].link, storiaId: elenco[0].storiaId, motivo: 'recente', fino: null, elenco };
}
