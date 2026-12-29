// Conteggio anonimo: quali schede e articoli si aprono, da quale sito si arriva (solo il nome) e quanti dispositivi ci sono (presenze.js). Parte solo se INDIRIZZO_CONTEGGIO (config.js) è scritto.
// Non si manda nessun codice della persona o del dispositivo. Chi ha chiesto al browser di non essere seguito, o spegne le statistiche, non viene contato.
// Mai testo scritto dalle persone (ricerche): potrebbe contenere nomi.
import { INDIRIZZO_CONTEGGIO } from './config.js';
import { installata, eIos, eAndroid, numeroApk } from './installa.js';
import { daContare, segnaPresenza, CHIAVI_PRESENZE } from './presenze.js';

const CHIAVI_VECCHIE = ['al_conta', 'al_conta_prima']; // il conteggio fino al 29/12/2026
const MINUTO = 60e3, FERMO = 5 * MINUTO; // dopo cinque minuti senza toccare niente non si conta più tra chi c'è adesso
const PAUSA = 30 * 60e3; // tornare dopo mezz'ora vale come una nuova apertura

export const nomeTestata = (link, storie) => {
  for (const s of storie) { if (s.link === link) return s.fonte; const f = s.altreFonti?.find((x) => x.link === link); if (f) return f.fonte; }
  return null;
};

export const storiaDi = (link, storie) => storie.find((s) => s.link === link || s.altreFonti?.some((f) => f.link === link))?.id ?? null;

/** Da quale sito si arriva: solo il nome, mai la pagina. null se ci si muove dentro il nostro sito. */
export function arrivaDa(precedente, qui) {
  if (!precedente) return 'sconosciuto';
  try {
    const u = new URL(precedente), app = u.protocol === 'android-app:';
    if (!app && (u.hostname === qui || /(^|\.)aprilialive\.it$|^esniom98\.github\.io$/.test(u.hostname))) return null;
    return `${app ? 'app:' : ''}${u.hostname}` || 'sconosciuto';
  } catch { return 'sconosciuto'; }
}

const vuoto = () => ({ aperture: 0, schede: {}, giornali: {}, articoli: {} });
let attivo = false, conto = vuoto(), nascostaDa = 0;
const piu = (gruppo, chiave) => { if (attivo && chiave) conto[gruppo][chiave] = (conto[gruppo][chiave] ?? 0) + 1; };

export const contaScheda = (vista) => piu('schede', vista);
export const contaArticolo = (link, storie) => { if (!attivo) return; piu('giornali', nomeTestata(link, storie)); piu('articoli', storiaDi(link, storie)); };

const tipo = () => (numeroApk() ? 'apk' : installata() ? (eIos() ? 'iphone' : eAndroid() ? 'android' : 'computer') : eIos() || eAndroid() ? 'sito-telefono' : 'sito-computer');
function manda() {
  if (!conto.aperture && !Object.keys(conto.schede).length && !Object.keys(conto.giornali).length) return;
  if (!navigator.sendBeacon(INDIRIZZO_CONTEGGIO, JSON.stringify({ tipo: tipo(), ...conto }))) return;
  conto = vuoto();
}

/** Vero se il conteggio è acceso e il browser non ha chiesto di non essere seguiti. */
export const contaPossibile = () => !!INDIRIZZO_CONTEGGIO && !!navigator.sendBeacon && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';

/** Segue la scelta "Statistiche anonime" (Impostazioni e pagina Privacy). Chi dice di no non manda più niente e la data salvata si cancella. */
export function seguiScelta(vuole, vista) {
  if (vuole === false) {
    attivo = false; conto = vuoto();
    try { for (const c of CHIAVI_PRESENZE) localStorage.removeItem(c); } catch { /* memoria bloccata */ }
  } else if (contaPossibile() && daContare() && !attivo) {
    attivo = true; conto.aperture = 1;
    // solo sul sito, e solo quando la pagina si apre da un link: non se si ricarica o si torna indietro
    if (tipo().startsWith('sito') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') { const da = arrivaDa(document.referrer, location.hostname); if (da) conto.da = da; }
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
  setInterval(presente, MINUTO);
  document.addEventListener('visibilitychange', () => {
    if (!attivo) return;
    if (document.visibilityState === 'visible') { toccata = Date.now(); presente(); }
    if (document.visibilityState === 'hidden') { nascostaDa = Date.now(); manda(); } else if (Date.now() - nascostaDa > PAUSA) conto.aperture++;
  });
}
