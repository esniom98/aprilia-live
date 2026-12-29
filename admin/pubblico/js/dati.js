// Legge i file dal server del pannello e manda le modifiche.
import { avviso } from './pezzi.js';

const FILE = ['notizie', 'archivio', 'stato', 'correzioni', 'siti', 'siti-ignorati', 'suggerimenti-siti', 'pagine-google', 'meteo', 'turno', 'farmacie', 'rifiuti', 'necrologi', 'bus', 'cotral', 'treni', 'versione', 'carburanti', 'distributori'];
const NECESSARI = ['notizie', 'archivio', 'stato', 'correzioni', 'siti'];
export const dati = {};

const SCADUTO = 'L\'accesso è scaduto. Ricarica la pagina per rientrare';
export async function chiedi(via, altro) {
  let r; try { r = await fetch(via, { ...altro, redirect: 'error' }); } catch { throw new Error(navigator.onLine ? 'Il pannello non risponde, riprova tra poco' : 'Manca la connessione'); }
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 403 ? SCADUTO : corpo.errore ?? 'Qualcosa non ha funzionato, riprova');
  return corpo;
}

/** Chi ha l'app aperta adesso; se non si legge, null. */
export async function caricaAdesso() { dati.adesso = await chiedi('/api/adesso').catch(() => null); }

/** I numeri di Search Console; se non si leggono restano quelli di prima. */
export async function caricaGoogle() { dati.google = await chiedi('/api/google').catch(() => dati.google ?? null); }
/** 'collega', 'aggiorna' o 'scollega'. */
export async function cambiaGoogle(azione) {
  const r = await chiedi('/api/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ azione }) });
  if (r.vai) location.href = r.vai; else dati.google = r;
}

/** I dispositivi che entrano con l'impronta; se non si leggono, null. */
export async function caricaImpronte() { dati.impronte = await chiedi('/api/impronte').catch(() => null); }

export async function carica(nomi = FILE) {
  const esiti = await Promise.allSettled([...nomi.map((n) => chiedi(`/api/file/${n}`)), caricaGoogle(), chiedi('/api/conteggi'), chiedi('/api/sicurezza'), caricaAdesso(), caricaImpronte()]);
  nomi.forEach((n, i) => { if (esiti[i].status === 'fulfilled') dati[n] = esiti[i].value; });
  dati.conteggi = esiti.at(-4).value ?? dati.conteggi ?? null;
  dati.sicurezza = esiti.at(-3).value ?? dati.sicurezza ?? null;
  const manca = NECESSARI.findIndex((n) => !dati[n]);
  if (manca >= 0) throw esiti[nomi.indexOf(NECESSARI[manca])].reason;
}

/** Manda una modifica; vero se è salvata. La copia del pannello si aggiorna con quello che è stato scritto davvero. */
export async function salva(operazione, valori, fatto) {
  try {
    const { file, dati: nuovi } = await chiedi('/api/salva', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operazione, ...valori }) });
    dati[file] = nuovi;
    avviso(fatto);
    return true;
  } catch (e) { avviso(e.message, true); return false; }
}
