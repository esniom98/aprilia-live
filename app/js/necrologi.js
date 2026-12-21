// Necrologi: logica pura. Dati da dati/necrologi.json (li scrive il raccoglitore leggendo Aprilia News).
// Argomento delicato: solo nome, età, decesso, esequie e il link all'annuncio originale. Niente foto, niente testi copiati.
import { oggiIso, piuGiorni, dataEstesa, giornoEMese } from './rifiuti.js';

export const GIORNI_TENUTI = 30;
export const PAGINA_ANNUNCI = 'https://www.aprilianews.it/servizi/necrologi/';
export const PAGINA_FUNER24 = 'https://www.funer24.com/necrologi/aprilia/';
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const LINK = /^https:\/\/www\.aprilianews\.it\/servizi\/necrologi\/[a-z0-9-]+\/$/;

/** Una voce è usabile se ha nome, data di decesso e il link all'annuncio sul sito della fonte. */
const annuncioValido = (a) => !!a && typeof a.nome === 'string' && a.nome.trim() !== '' && DATA.test(a.decesso?.data ?? '') && LINK.test(a.link ?? '')
  && (a.funerale == null || (DATA.test(a.funerale.data ?? '') && /^\d{2}:\d{2}$/.test(a.funerale.ora ?? '')));

export const necrologiValidi = (dati) => Array.isArray(dati?.annunci) && typeof dati.aggiornato === 'string';

/** Annunci con decesso negli ultimi 30 giorni, divisi in: prossime esequie (da oggi in poi, la più vicina per prima) e altri (decesso più recente per primo). */
export function annunciDi(dati, oggi = oggiIso()) {
  if (!necrologiValidi(dati)) return { prossime: [], altri: [] };
  const limite = piuGiorni(oggi, -GIORNI_TENUTI);
  const buoni = dati.annunci.filter(annuncioValido).filter((a) => a.decesso.data >= limite && a.decesso.data <= oggi);
  const ha = (a) => a.funerale && a.funerale.data >= oggi;
  const prossime = buoni.filter(ha).sort((x, y) => `${x.funerale.data}${x.funerale.ora}`.localeCompare(`${y.funerale.data}${y.funerale.ora}`) || x.nome.localeCompare(y.nome));
  const altri = buoni.filter((a) => !ha(a)).sort((x, y) => y.decesso.data.localeCompare(x.decesso.data) || x.nome.localeCompare(y.nome));
  return { prossime, altri };
}

/** Tutti gli annunci recenti in un solo elenco, decesso più recente per primo. */
export function annunciPerDecesso(dati, oggi = oggiIso()) {
  const { prossime, altri } = annunciDi(dati, oggi);
  return [...prossime, ...altri].sort((x, y) => y.decesso.data.localeCompare(x.decesso.data) || x.nome.localeCompare(y.nome));
}

export const TIPI_RICORRENZA = [['ottavario', 'Ottavari'], ['mensile', 'Mensili'], ['annuale', 'Annuali']];
export const SPIEGA_RICORRENZA = { ottavario: '8 giorni dopo il decesso', mensile: 'un mese dopo il decesso', annuale: 'un anno dopo il decesso' };

/** Ricorrenze valide (nome, link all'annuncio sul sito della fonte, tipo noto), divise per tipo; i gruppi vuoti non compaiono. */
export function ricorrenzeDi(dati) {
  const lista = Array.isArray(dati?.ricorrenze) ? dati.ricorrenze : [];
  return TIPI_RICORRENZA.map(([tipo, nome]) => ({ tipo, nome, voci: lista.filter((r) => r?.tipo === tipo && typeof r.nome === 'string' && r.nome.trim() !== '' && LINK.test(r.link ?? '')) })).filter((g) => g.voci.length > 0);
}

const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** "Oggi", "Domani" oppure "Lunedì 21 dicembre". */
export function quandoEsequie(data, oggi = oggiIso()) {
  if (data === oggi) return 'Oggi';
  if (data === piuGiorni(oggi, 1)) return 'Domani';
  return maiuscola(dataEstesa(data));
}

/** "Oggi · ore 10:30" */
export const testoEsequie = (f, oggi = oggiIso()) => `${quandoEsequie(f.data, oggi)} · ore ${f.ora}`;

/** "84 anni · decesso il 20 dicembre · Aprilia" (le parti mancanti si saltano). */
export function rigaDecesso(a) {
  const parti = [];
  if (Number.isInteger(a.eta) && a.eta > 0 && a.eta < 125) parti.push(`${a.eta} anni`);
  parti.push(`decesso il ${giornoEMese(a.decesso.data)}`);
  if (a.decesso.luogo) parti.push(a.decesso.luogo.replace(/\s*\(LT\)$/i, ''));
  return parti.join(' · ');
}

/** Per il menù: quante esequie ci sono oggi e quante nei prossimi giorni. */
export function riassuntoNecrologi(dati, oggi = oggiIso()) {
  const { prossime, altri } = annunciDi(dati, oggi);
  return { oggi: prossime.filter((a) => a.funerale.data === oggi).length, prossime: prossime.length, totale: prossime.length + altri.length };
}
