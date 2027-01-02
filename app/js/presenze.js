// Quanti dispositivi usano l'app: ognuno conta una volta sola al giorno, negli ultimi 7 e 30 giorni e negli ultimi 5 minuti.
// Come: il dispositivo ricorda l'ultima volta che è stato contato e la dice insieme a quella nuova. Il server toglie uno di là e
// aggiunge uno di qua (admin/server/totali.mjs), quindi non serve nessun codice della persona o del dispositivo.
import { INDIRIZZO_CONTEGGIO } from './config.js';
import { pannello } from './memoria.js';

const GIORNO = 'al_presenza', MINUTO = 'al_presenza_adesso', LETTURA = 'al_presenza_lettura';
export const CHIAVI_PRESENZE = [GIORNO, MINUTO, LETTURA];
const RESTA_APP = 30; // giorni: su Android app e browser hanno la stessa memoria, e chi ha l'app resta "app" anche quando apre il sito

const giornoDi = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const eSito = (tipo) => tipo.startsWith('sito');
const leggi = (chiave) => { try { return JSON.parse(localStorage.getItem(chiave)); } catch { return null; } };

/** I telefoni finti e i programmi che leggono i siti. Serve anche alle pagine delle notizie condivise (sito/condivise.mjs). */
export const FINTI = /sdk_gphone|emulator|headless|lighthouse|(^u?|[^u]|[^c]u)bot[/;) ]|crawl|spider/i;
/** Falso per le prove automatiche, i telefoni finti e i programmi che leggono i siti: non sono persone. */
export const ePersona = ({ webdriver, userAgent } = navigator) => !webdriver && !FINTI.test(userAgent ?? '');
/** Falso anche sui dispositivi dell'admin, quelli con la riga "Pannello" nelle Impostazioni. */
export const daContare = () => ePersona() && !pannello.leggi();

/**
 * Cosa dire dell'apertura di oggi: { segnale, ricorda }, oppure null se questo dispositivo oggi è già contato.
 * nuovo: è il primo giorno. tornato: una volta sola, il primo giorno che torna (la volta prima è quindi il suo primo giorno).
 */
export function apertura(prima, tipo, adesso) {
  const giorno = giornoDi(adesso), limite = giornoDi(adesso - RESTA_APP * 864e5);
  const app = !eSito(tipo) ? { giorno, tipo } : prima?.app?.giorno > limite ? prima.app : null, come = app?.tipo ?? tipo;
  const nuovo = !prima || (prima.nuovo === true && prima.giorno === giorno), tornato = prima?.nuovo === true && prima.giorno < giorno;
  const ricorda = { giorno, tipo: come, ...(app && { app }), ...(nuovo && { nuovo }) };
  // di nuovo lo stesso giorno solo se prima era sul sito e adesso ha l'app: si sposta, non si aggiunge
  if (prima?.giorno === giorno && !(eSito(prima.tipo) && !eSito(come))) return null;
  return { ricorda, segnale: { presenza: giorno, tipo: come, prima: prima ? { giorno: prima.giorno, tipo: prima.tipo } : null, ...(nuovo && { nuovo }), ...(tornato && { tornato }) } };
}
/** Il primo articolo aperto oggi, per sapere quanti dispositivi leggono: stesso metodo, un'altra data. */
export function lettura(prima, tipo, adesso) {
  const fatto = apertura(prima, tipo, adesso); if (!fatto) return null;
  const { presenza, tipo: come, prima: volta } = fatto.segnale, { nuovo, ...ricorda } = fatto.ricorda;
  return { ricorda, segnale: { lettura: presenza, tipo: come, prima: volta } };
}
/** Lo stesso, minuto per minuto, per chi c'è adesso. */
export function momento(prima, tipo, adesso) {
  const minuto = Math.floor(adesso / 60e3);
  if (prima?.minuto === minuto) return null;
  return { ricorda: { minuto, tipo }, segnale: { adesso: minuto, tipo, prima: prima?.minuto < minuto ? prima : null } };
}

/** Si ricorda subito, così due schede aperte insieme non contano due volte; se il segnale non parte (senza rete) si torna com'era. */
async function segna(chiave, fatto) {
  if (!fatto || !globalThis.localStorage) return;
  const comera = localStorage.getItem(chiave);
  localStorage.setItem(chiave, JSON.stringify(fatto.ricorda));
  try { await fetch(INDIRIZZO_CONTEGGIO, { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify(fatto.segnale) }); }
  catch { if (comera === null) localStorage.removeItem(chiave); else localStorage.setItem(chiave, comera); }
}
export function segnaPresenza(tipo, adesso = Date.now()) {
  try {
    segna(GIORNO, apertura(leggi(GIORNO), tipo, adesso));
    segna(MINUTO, momento(leggi(MINUTO), leggi(GIORNO)?.tipo ?? tipo, adesso));
  } catch { /* senza memoria si conterebbe ogni volta la stessa persona: meglio niente */ }
}
/** Si è aperto un articolo. Il tipo è quello con cui il dispositivo è già contato oggi, così i due numeri si possono confrontare. */
export function segnaLettura(tipo, adesso = Date.now()) {
  try { segna(LETTURA, lettura(leggi(LETTURA), leggi(GIORNO)?.tipo ?? tipo, adesso)); } catch { /* come sopra */ }
}
