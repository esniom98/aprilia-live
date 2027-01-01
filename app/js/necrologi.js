// Necrologi: logica pura. Dati da dati/necrologi.json (li scrive il raccoglitore leggendo Aprilia News, Fantini Zanettini e Carosi).
// Argomento delicato: solo nome, età, decesso, esequie e il link all'annuncio originale. Niente foto, niente testi copiati.
import { oggiIso, piuGiorni, dataEstesa, giornoEMese } from './rifiuti.js';
import { adessoAprilia } from './farmacie.js';

export const GIORNI_TENUTI = 30;
export const GIORNI_RECENTI = 3; // "Ci hanno lasciato di recente": decessi di oggi, di ieri e dell'altro ieri
export const MINUTI_ESEQUIE = 120; // le esequie restano "prossime" fino a 2 ore dopo l'ora scritta, poi passano tra quelle già svolte
export const PAGINA_ANNUNCI = 'https://www.aprilianews.it/servizi/necrologi/';
export const PAGINA_FUNER24 = 'https://www.funer24.com/necrologi/aprilia/';
export const PAGINA_FANTINI = 'https://fantinizanettini.it/perdite-recenti';
export const PAGINA_CAROSI = 'https://carosifuneralservices.it/blogs/necrologi';
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const LINK = /^https:\/\/(?:www\.aprilianews\.it\/servizi\/necrologi\/[a-z0-9-]+\/|fantinizanettini\.it\/perdite-recenti\/leggi\/[a-z0-9-]+|carosifuneralservices\.it\/blogs\/necrologi\/[a-z0-9-]+)$/;

/** Il giorno di un annuncio: il decesso oppure, se la fonte non lo scrive (Carosi), il giorno di pubblicazione. */
const dataAnnuncio = (a) => a.decesso?.data ?? a.pubblicato ?? '';

/** Una voce è usabile se ha nome, data (decesso o pubblicazione) e il link all'annuncio sul sito della fonte. */
const annuncioValido = (a) => !!a && typeof a.nome === 'string' && a.nome.trim() !== '' && DATA.test(dataAnnuncio(a)) && LINK.test(a.link ?? '')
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
  const buoni = dati.annunci.filter(annuncioValido).filter((a) => dataAnnuncio(a) >= limite && dataAnnuncio(a) <= oggi);
  const ha = (a) => a.funerale && !esequieFinite(a.funerale, oggi, minuti);
  const prossime = buoni.filter(ha).sort((x, y) => `${x.funerale.data}${x.funerale.ora}`.localeCompare(`${y.funerale.data}${y.funerale.ora}`) || x.nome.localeCompare(y.nome));
  const altri = buoni.filter((a) => !ha(a)).sort(perDecesso);
  return { prossime, altri };
}

const gruppi = (lista, chiave) => [...new Set(lista.map(chiave))].map((data) => ({ data, annunci: lista.filter((a) => chiave(a) === data) }));
const perFunerale = (x, y) => `${y.funerale.data}${y.funerale.ora}`.localeCompare(`${x.funerale.data}${x.funerale.ora}`) || x.nome.localeCompare(y.nome);
const perDecesso = (x, y) => dataAnnuncio(y).localeCompare(dataAnnuncio(x)) || x.nome.localeCompare(y.nome);

/**
 * La pagina dei necrologi:
 * recenti = decessi degli ultimi 3 giorni, per giorno, dal più vicino; funerali = quelli ancora da fare, per giorno;
 * daConfermare = più vecchi e senza funerale indicato; svolti = tutti i funerali già fatti, anche di chi è mancato da poco
 * (che resta pure tra i recenti), dal funerale più recente.
 */
export function elencoPerGiorno(dati, oggi = oggiIso(), minuti = null) {
  const { prossime, altri } = annunciDi(dati, oggi, minuti);
  const dal = piuGiorni(oggi, 1 - GIORNI_RECENTI);
  return {
    recenti: gruppi([...prossime, ...altri].filter((a) => dataAnnuncio(a) >= dal).sort(perDecesso), dataAnnuncio),
    funerali: gruppi(prossime, (a) => a.funerale.data),
    daConfermare: altri.filter((a) => !a.funerale && dataAnnuncio(a) < dal),
    svolti: altri.filter((a) => a.funerale).sort(perFunerale)
  };
}

/** Tutti gli annunci recenti, decesso più recente per primo (per la ricerca). */
export function tuttiRecenti(dati, oggi = oggiIso()) {
  const { prossime, altri } = annunciDi(dati, oggi);
  return [...prossime, ...altri].sort(perDecesso);
}

const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Titolo di un giorno di funerali: ['Funerali di oggi', 'martedì 22 dicembre'], ['Domani', ...], ['Giovedì', '24 dicembre']. */
export function titoloGiorno(data, oggi = oggiIso()) {
  const esteso = dataEstesa(data).toLowerCase();
  if (data === oggi) return ['Oggi', esteso];
  if (data === piuGiorni(oggi, 1)) return ['Domani', esteso];
  const [settimana, ...resto] = esteso.split(' ');
  return [maiuscola(settimana), resto.join(' ')];
}

/** Giorno del decesso come intestazione: ['Oggi', 'mercoledì 23 dicembre'], ['Ieri', ...], ['Lunedì', '21 dicembre']. */
export function giornoDecesso(data, oggi = oggiIso()) {
  const esteso = dataEstesa(data).toLowerCase();
  if (data === oggi) return ['Oggi', esteso];
  if (data === piuGiorni(oggi, -1)) return ['Ieri', esteso];
  const [settimana, ...resto] = esteso.split(' ');
  return [maiuscola(settimana), resto.join(' ')];
}

/** "Chiesa Spirito Santo (Via Francia)" diventa ['Chiesa Spirito Santo', 'Via Francia']: la zona si legge meglio da sola. */
export function luogoDiviso(luogo) {
  const m = /^(.+?)\s*\(([^()]+)\)$/.exec(luogo ?? '');
  return m ? [m[1], m[2]] : [luogo || null, null];
}

/** Il funerale di oggi è già cominciato? (resta in elenco fino a 2 ore dopo) */
export function funeraleIniziato(f, oggi = oggiIso(), minuti = null) {
  if (!f || f.data !== oggi || minuti == null) return false;
  const [h, m] = f.ora.split(':').map(Number);
  return minuti >= h * 60 + m;
}

/** Nome corto di un giorno per i tasti: "Oggi", "Domani", "Sab 26". */
export function giornoBreve(data, oggi = oggiIso()) {
  if (data === oggi) return 'Oggi';
  if (data === piuGiorni(oggi, 1)) return 'Domani';
  const [settimana, numero] = dataEstesa(data).split(' ');
  return `${maiuscola(settimana.toLowerCase()).slice(0, 3)} ${numero}`;
}

/** "Decesso ieri, 21 dicembre" ("Decesso", non "Deceduto", così va bene per uomini e donne). Senza data del decesso: "Annuncio di ieri, 21 dicembre". */
export function rigaMorte(a, oggi = oggiIso()) {
  const d = dataAnnuncio(a);
  const vicino = d === oggi ? 'oggi, ' : d === piuGiorni(oggi, -1) ? 'ieri, ' : null;
  if (!a.decesso?.data) return `Annuncio ${vicino ? `di ${vicino}` : 'del '}${giornoEMese(d)}`;
  return `Decesso ${vicino ?? 'il '}${giornoEMese(d)}`;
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
