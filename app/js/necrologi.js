// Necrologi: logica pura. Dati da dati/necrologi.json (li scrive il raccoglitore leggendo Aprilia News).
// Argomento delicato: solo nome, età, decesso, esequie e il link all'annuncio originale. Niente foto, niente testi copiati.
import { oggiIso, piuGiorni, dataEstesa } from './rifiuti.js';
import { adessoAprilia } from './farmacie.js';

export const GIORNI_TENUTI = 30;
export const MINUTI_ESEQUIE = 120; // le esequie restano "prossime" fino a 2 ore dopo l'ora scritta, poi passano tra quelle già svolte
export const PAGINA_ANNUNCI = 'https://www.aprilianews.it/servizi/necrologi/';
export const PAGINA_FUNER24 = 'https://www.funer24.com/necrologi/aprilia/';
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const LINK = /^https:\/\/www\.aprilianews\.it\/servizi\/necrologi\/[a-z0-9-]+\/$/;

/** Una voce è usabile se ha nome, data di decesso e il link all'annuncio sul sito della fonte. */
const annuncioValido = (a) => !!a && typeof a.nome === 'string' && a.nome.trim() !== '' && DATA.test(a.decesso?.data ?? '') && LINK.test(a.link ?? '')
  && (a.funerale == null || (DATA.test(a.funerale.data ?? '') && /^\d{2}:\d{2}$/.test(a.funerale.ora ?? '')));

export const necrologiValidi = (dati) => Array.isArray(dati?.annunci) && typeof dati.aggiornato === 'string';

/** Le esequie sono già finite? Giorno passato, oppure oggi ma più di 2 ore dopo l'ora scritta (minuti = minuti trascorsi da mezzanotte, ora italiana; senza, conta solo il giorno). */
export function esequieFinite(f, oggi = oggiIso(), minuti = null) {
  if (!f) return true;
  if (f.data !== oggi) return f.data < oggi;
  if (minuti == null) return false;
  const [h, m] = f.ora.split(':').map(Number);
  return minuti > h * 60 + m + MINUTI_ESEQUIE;
}

/** Annunci con decesso negli ultimi 30 giorni, divisi in: prossime esequie (da oggi in poi, la più vicina per prima) e altri (decesso più recente per primo). */
export function annunciDi(dati, oggi = oggiIso(), minuti = null) {
  if (!necrologiValidi(dati)) return { prossime: [], altri: [] };
  const limite = piuGiorni(oggi, -GIORNI_TENUTI);
  const buoni = dati.annunci.filter(annuncioValido).filter((a) => a.decesso.data >= limite && a.decesso.data <= oggi);
  const ha = (a) => a.funerale && !esequieFinite(a.funerale, oggi, minuti);
  const prossime = buoni.filter(ha).sort((x, y) => `${x.funerale.data}${x.funerale.ora}`.localeCompare(`${y.funerale.data}${y.funerale.ora}`) || x.nome.localeCompare(y.nome));
  const altri = buoni.filter((a) => !ha(a)).sort((x, y) => y.decesso.data.localeCompare(x.decesso.data) || x.nome.localeCompare(y.nome));
  return { prossime, altri };
}

const gruppi = (lista, chiave) => [...new Set(lista.map(chiave))].map((data) => ({ data, annunci: lista.filter((a) => chiave(a) === data) }));

/** Ultimi scomparsi: annunci recenti divisi per giorno del decesso, il più recente per primo. */
export function perGiornoDecesso(dati, oggi = oggiIso(), minuti = null) {
  const { prossime, altri } = annunciDi(dati, oggi, minuti);
  const tutti = [...prossime, ...altri].sort((x, y) => y.decesso.data.localeCompare(x.decesso.data) || x.nome.localeCompare(y.nome));
  return gruppi(tutti, (a) => a.decesso.data);
}

/** Funerali ancora da fare, divisi per giorno, dal più vicino. */
export const perGiornoFunerale = (dati, oggi = oggiIso(), minuti = null) => gruppi(annunciDi(dati, oggi, minuti).prossime, (a) => a.funerale.data);

const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Titolo di un giorno: ['Ieri', 'lunedì 21 dicembre'] oppure ['Sabato', '19 dicembre']. */
export function titoloGiorno(data, oggi = oggiIso()) {
  const esteso = dataEstesa(data).toLowerCase();
  const nome = data === oggi ? 'Oggi' : data === piuGiorni(oggi, -1) ? 'Ieri' : data === piuGiorni(oggi, 1) ? 'Domani' : null;
  if (nome) return [nome, esteso];
  const [settimana, ...resto] = esteso.split(' ');
  return [maiuscola(settimana), resto.join(' ')];
}

/** La riga del funerale sotto il nome: "Funerale domani alle 10:30", "Funerale già svolto", "Funerale da confermare". */
export function rigaFunerale(a, oggi = oggiIso(), minuti = null) {
  const f = a.funerale;
  if (!f) return 'Funerale da confermare';
  if (esequieFinite(f, oggi, minuti)) return 'Funerale già svolto';
  const giorno = f.data === oggi ? 'oggi' : f.data === piuGiorni(oggi, 1) ? 'domani' : dataEstesa(f.data).toLowerCase();
  return `Funerale ${giorno} alle ${f.ora}`;
}

/** Per il menù: quante esequie ci sono oggi e quante nei prossimi giorni. */
export function riassuntoNecrologi(dati, oggi = oggiIso(), minuti = null) {
  const { prossime, altri } = annunciDi(dati, oggi, minuti);
  return { oggi: prossime.filter((a) => a.funerale.data === oggi).length, prossime: prossime.length, totale: prossime.length + altri.length };
}
