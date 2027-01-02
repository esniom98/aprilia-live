// Conteggio anonimo: quali schede e articoli si aprono, e quanti dispositivi ci sono (presenze.js). Parte solo se INDIRIZZO_CONTEGGIO (config.js) è scritto.
// Non si manda nessun codice della persona o del dispositivo. Chi ha chiesto al browser di non essere seguito, o spegne le statistiche, non viene contato.
// Mai testo scritto dalle persone (ricerche): potrebbe contenere nomi.
import { INDIRIZZO_CONTEGGIO } from './config.js';
import { installata, eIos, eAndroid, numeroApk } from './installa.js';
import { daContare, segnaPresenza, segnaLettura, CHIAVI_PRESENZE } from './presenze.js';

const CHIAVI_VECCHIE = ['al_conta', 'al_conta_prima']; // il conteggio fino al 29/12/2026
const MINUTO = 60e3, FERMO = 5 * MINUTO; // dopo cinque minuti senza toccare niente non si conta più tra chi c'è adesso
const PAUSA = 30 * 60e3; // tornare dopo mezz'ora vale come una nuova apertura

export const nomeTestata = (link, storie) => {
  for (const s of storie) { if (s.link === link) return s.fonte; const f = s.altreFonti?.find((x) => x.link === link); if (f) return f.fonte; }
  return null;
};

export const storiaDi = (link, storie) => storie.find((s) => s.link === link || s.altreFonti?.some((f) => f.link === link))?.id ?? null;

const vuoto = () => ({ aperture: 0, schede: {}, giornali: {}, articoli: {} });
let attivo = false, conto = vuoto(), nascostaDa = 0, primaDeiDati = [];
const piu = (gruppo, chiave) => { if (attivo && chiave) conto[gruppo][chiave] = (conto[gruppo][chiave] ?? 0) + 1; };

export const contaScheda = (vista) => piu('schede', vista);
/** Parte subito, senza aspettare che si esca: aprendo il giornale il telefono può chiudere l'app senza avvisare. storia: serve per le notizie che non sono più nell'elenco (Salvate, Elezioni). */
export function contaArticolo(link, storie, storia = null) {
  if (!attivo) return;
  if (!storie.length && !storia) { primaDeiDati.push(link); return; } // sul computer si può toccare una notizia prima che l'elenco sia arrivato
  piu('giornali', nomeTestata(link, storie) ?? storia?.fonte); piu('articoli', storiaDi(link, storie) ?? storia?.id);
  if (Object.keys(conto.giornali).length || Object.keys(conto.articoli).length) segnaLettura(tipo()); // i collegamenti che non sono notizie non contano
  manda();
}
/** L'elenco delle notizie è arrivato: si contano quelle aperte prima. */
export function contaPrimaDeiDati(storie) { if (storie.length) for (const link of primaDeiDati.splice(0)) contaArticolo(link, storie); }

/** Un messaggio dell'admin chiuso per la prima volta su questo dispositivo: parte solo il numero del messaggio. */
export const contaLetto = (id) => { if (attivo) navigator.sendBeacon(INDIRIZZO_CONTEGGIO, JSON.stringify({ letto: id })); };

const tipo = () => (numeroApk() ? 'apk' : installata() ? (eIos() ? 'iphone' : eAndroid() ? 'android' : 'computer') : eIos() || eAndroid() ? 'sito-telefono' : 'sito-computer');
function manda() {
  if (!conto.aperture && !Object.keys(conto.schede).length && !Object.keys(conto.giornali).length && !Object.keys(conto.articoli).length) return;
  if (!navigator.sendBeacon(INDIRIZZO_CONTEGGIO, JSON.stringify({ tipo: tipo(), ...conto }))) return;
  conto = vuoto();
}

/** Vero se il conteggio è acceso e il browser non ha chiesto di non essere seguiti. */
export const contaPossibile = () => !!INDIRIZZO_CONTEGGIO && !!navigator.sendBeacon && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';

/** Segue la scelta "Statistiche anonime" (Impostazioni e pagina Privacy). Chi dice di no non manda più niente e la data salvata si cancella. */
export function seguiScelta(vuole, vista) {
  if (vuole === false) {
    attivo = false; conto = vuoto(); primaDeiDati = [];
    try { for (const c of CHIAVI_PRESENZE) localStorage.removeItem(c); } catch { /* memoria bloccata */ }
  } else if (contaPossibile() && daContare() && !attivo) {
    attivo = true; conto.aperture = 1;
    contaScheda(vista);
  }
}

export function attivaConteggio(vista, vuole) {
  seguiScelta(vuole, vista);
  if (!contaPossibile()) return;
  try { for (const c of CHIAVI_VECCHIE) localStorage.removeItem(c); } catch { /* memoria bloccata */ }
  let toccata = Date.now();
  const presente = () => { if (attivo && daContare() && document.visibilityState === 'visible' && Date.now() - toccata <= FERMO) segnaPresenza(tipo()); };
  const tocco = () => { const fermo = Date.now() - toccata > FERMO; toccata = Date.now(); if (fermo) presente(); };
  for (const e of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(e, tocco, { passive: true, capture: true });
  presente();
  setInterval(() => { presente(); manda(); }, MINUTO); // le schede guardate partono ogni minuto, non solo uscendo
  document.addEventListener('visibilitychange', () => {
    if (!attivo) return;
    if (document.visibilityState === 'visible') { toccata = Date.now(); presente(); }
    if (document.visibilityState === 'hidden') { nascostaDa = Date.now(); manda(); } else if (Date.now() - nascostaDa > PAUSA) conto.aperture++;
  });
}
