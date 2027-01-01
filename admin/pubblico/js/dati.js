// Legge i file dal server del pannello e manda le modifiche.
import { avviso } from './pezzi.js';

const FILE = ['notizie', 'archivio', 'stato', 'correzioni', 'siti', 'siti-ignorati', 'suggerimenti-siti', 'pagine-google', 'meteo', 'turno', 'farmacie', 'rifiuti', 'necrologi', 'bus', 'cotral', 'treni', 'versione', 'carburanti', 'distributori', 'messaggi'];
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

/** I dispositivi che entrano con l'impronta; se non si leggono, null. */
export async function caricaImpronte() { dati.impronte = await chiedi('/api/impronte').catch(() => null); }

/** I voti dei sondaggi e quanti hanno letto i messaggi; se non si leggono, null. */
export async function caricaVoti() { const r = await chiedi('/api/voti').catch(() => null); dati.voti = r?.voti ?? null; dati.letture = r?.letture ?? null; }

/** Le modifiche fatte fuori dalle notizie (messaggi, fonti...); se non si leggono, null. */
export const caricaStorico = () => chiedi('/api/storico').catch(() => null);

export async function carica(nomi = FILE) {
  const esiti = await Promise.allSettled([...nomi.map((n) => chiedi(`/api/file/${n}`)), chiedi('/api/conteggi'), chiedi('/api/sicurezza'), caricaAdesso(), caricaImpronte(), caricaVoti()]);
  nomi.forEach((n, i) => { if (esiti[i].status === 'fulfilled') dati[n] = esiti[i].value; });
  dati.conteggi = esiti.at(-5).value ?? dati.conteggi ?? null;
  dati.sicurezza = esiti.at(-4).value ?? dati.sicurezza ?? null;
  const manca = NECESSARI.findIndex((n) => !dati[n]);
  if (manca >= 0) throw esiti[nomi.indexOf(NECESSARI[manca])].reason;
}

/** Manda una modifica; vero se è salvata. La copia del pannello si aggiorna con quello che è stato scritto davvero. */
export async function salva(operazione, valori, fatto, dopoAnnulla = null) {
  try {
    const { file, dati: nuovi } = await chiedi('/api/salva', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operazione, ...valori }) });
    const prima = dati[file]?.storico?.[0]?.codice, codice = nuovi?.storico?.[0]?.codice;
    dati[file] = nuovi;
    // solo se la modifica è finita nello storico si può annullare subito
    const annulla = dopoAnnulla && operazione !== 'annulla' && codice && codice !== prima ? async () => { if (await salva('annulla', { codice }, 'Annullato')) dopoAnnulla(); } : null;
    avviso(fatto, false, annulla);
    return true;
  } catch (e) { avviso(e.message, true); return false; }
}
