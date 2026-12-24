// Conteggio anonimo: quante persone usano l'app e quali schede. Parte solo se INDIRIZZO_CONTEGGIO (config.js) è scritto.
// Il telefono sa da solo se oggi, in questa settimana o in questo mese è già stato contato: non si manda nessun codice
// della persona o del dispositivo. Chi ha chiesto al browser di non essere seguito non viene contato.
import { INDIRIZZO_CONTEGGIO, VERSIONE_APP } from './config.js';
import { installata, eIos, eAndroid } from './installa.js';

const CHIAVE = 'al_conta';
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

const vuoto = () => ({ aperture: 0, schede: {}, giornali: {}, nonTrovate: [] });
let attivo = false, conto = vuoto(), nascostaDa = 0, attesa;
const piu = (gruppo, chiave) => { if (attivo && chiave) conto[gruppo][chiave] = (conto[gruppo][chiave] ?? 0) + 1; };

export const contaScheda = (vista) => piu('schede', vista);
export const contaGiornale = (link, storie) => piu('giornali', attivo && nomeTestata(link, storie));
/** Una ricerca senza risposte, quando chi scrive si è fermato. Con risposte si passa null. */
export function contaNonTrovata(testo) {
  clearTimeout(attesa);
  if (attivo && testo) attesa = setTimeout(() => { if (conto.nonTrovate.length < 3) conto.nonTrovate.push(testo.trim().slice(0, 30)); }, 2500);
}

const tipo = () => (globalThis.Capacitor?.isNativePlatform?.() ? 'apk' : installata() ? (eIos() ? 'iphone' : eAndroid() ? 'android' : 'computer') : eIos() || eAndroid() ? 'sito-telefono' : 'sito-computer');
function manda() {
  if (!conto.aperture && !Object.keys(conto.schede).length && !Object.keys(conto.giornali).length && !conto.nonTrovate.length) return;
  let ultima = null; try { ultima = localStorage.getItem(CHIAVE); } catch { return; /* senza memoria si conterebbe ogni volta la stessa persona */ }
  const adesso = Date.now();
  if (!navigator.sendBeacon(INDIRIZZO_CONTEGGIO, JSON.stringify({ tipo: tipo(), versione: VERSIONE_APP, ...novitaDi(ultima, adesso), ...conto }))) return;
  localStorage.setItem(CHIAVE, giornoDi(adesso));
  conto = vuoto();
}

export function attivaConteggio(vista) {
  if (!INDIRIZZO_CONTEGGIO || !navigator.sendBeacon || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  attivo = true;
  conto.aperture = 1;
  contaScheda(vista);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { nascostaDa = Date.now(); manda(); } else if (Date.now() - nascostaDa > PAUSA) conto.aperture++;
  });
}
