// Conteggio anonimo: quante persone usano l'app e quali schede. Parte solo se INDIRIZZO_CONTEGGIO (config.js) è scritto.
// Il telefono sa da solo se oggi, in questa settimana o in questo mese è già stato contato: non si manda nessun codice
// della persona o del dispositivo. Dice anche il giorno dell'apertura precedente, da quale sito si arriva (solo il nome) e, finché è sullo schermo, un segnale al minuto. Chi ha chiesto al browser di non essere seguito, o spegne le statistiche, non viene contato.
// Mai testo scritto dalle persone (ricerche): potrebbe contenere nomi.
import { INDIRIZZO_CONTEGGIO, VERSIONE_APP } from './config.js';
import { installata, eIos, eAndroid, numeroApk } from './installa.js';

const CHIAVE = 'al_conta', CHIAVE_PRIMA = 'al_conta_prima'; // la seconda: { giorno, tipo } dell'ultima apertura contata tra i dispositivi in uso
const MINUTO = 60e3, FERMO = 5 * MINUTO; // dopo cinque minuti senza toccare niente non si conta più tra chi c'è adesso
const PAUSA = 30 * 60e3; // tornare dopo mezz'ora vale come una nuova apertura

const giornoDi = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const lunedi = (g) => { const d = new Date(`${g}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
/** Cosa è nuovo rispetto all'ultima volta: { oggi, settimana, mese, nuova }. */
export function novitaDi(ultima, adesso) {
  const g = giornoDi(adesso);
  return { oggi: ultima !== g, settimana: !ultima || lunedi(ultima) !== lunedi(g), mese: ultima?.slice(0, 7) !== g.slice(0, 7), nuova: !ultima };
}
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
  let ultima = null; try { ultima = localStorage.getItem(CHIAVE); } catch { return; /* senza memoria si conterebbe ogni volta la stessa persona */ }
  const adesso = Date.now(), novita = novitaDi(ultima, adesso);
  let prima = null; try { prima = JSON.parse(localStorage.getItem(CHIAVE_PRIMA)); } catch { /* si riparte da capo */ }
  if (!navigator.sendBeacon(INDIRIZZO_CONTEGGIO, JSON.stringify({ tipo: tipo(), versione: VERSIONE_APP, ...novita, ...(novita.oggi && { prima }), ...conto }))) return;
  localStorage.setItem(CHIAVE, giornoDi(adesso));
  if (novita.oggi) localStorage.setItem(CHIAVE_PRIMA, JSON.stringify({ giorno: giornoDi(adesso), tipo: tipo() }));
  conto = vuoto();
}

/** Vero se il conteggio è acceso e il browser non ha chiesto di non essere seguiti. */
export const contaPossibile = () => !!INDIRIZZO_CONTEGGIO && !!navigator.sendBeacon && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';

/** Segue la scelta "Statistiche anonime" (Impostazioni e pagina Privacy). Chi dice di no non manda più niente e la data salvata si cancella. */
export function seguiScelta(vuole, vista) {
  if (vuole === false) {
    attivo = false; conto = vuoto();
    try { localStorage.removeItem(CHIAVE); localStorage.removeItem(CHIAVE_PRIMA); } catch { /* memoria bloccata */ }
  } else if (contaPossibile() && !attivo) {
    attivo = true; conto.aperture = 1;
    // solo sul sito, e solo quando la pagina si apre da un link: non se si ricarica o si torna indietro
    if (tipo().startsWith('sito') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') { const da = arrivaDa(document.referrer, location.hostname); if (da) conto.da = da; }
    contaScheda(vista);
  }
}

export function attivaConteggio(vista, vuole) {
  seguiScelta(vuole, vista);
  if (!contaPossibile()) return;
  let toccata = Date.now(), segnata = 0;
  const presente = () => {
    const ora = Date.now();
    if (!attivo || document.visibilityState !== 'visible' || ora - toccata > FERMO || ora - segnata < MINUTO - 1000) return;
    segnata = ora;
    navigator.sendBeacon(INDIRIZZO_CONTEGGIO, JSON.stringify({ tipo: tipo(), adesso: true }));
  };
  const tocco = () => { const fermo = Date.now() - toccata > FERMO; toccata = Date.now(); if (fermo) presente(); };
  for (const e of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(e, tocco, { passive: true, capture: true });
  presente();
  setInterval(presente, MINUTO);
  document.addEventListener('visibilitychange', () => {
    if (!attivo) return;
    if (document.visibilityState === 'visible') tocco();
    if (document.visibilityState === 'hidden') { nascostaDa = Date.now(); manda(); } else if (Date.now() - nascostaDa > PAUSA) conto.aperture++;
  });
}
