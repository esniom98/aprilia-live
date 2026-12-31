// Dà un PDF nel modo giusto per ogni dispositivo. Non sa cosa c'è dentro: lo usano i turni delle farmacie (pdf-turni.js) e la raccolta differenziata (pdf-rifiuti.js).
import { INDIRIZZO_APP } from './config.js';
import { nellApp, eIos } from './installa.js';

/** Cosa scrivere nel pulsante dopo il tocco. Niente messaggi sopra la pagina (Simone, 31/12). 'annullato' lascia tutto com'era. */
export const ESITI = { scaricato: 'Scaricato nei download ✓', condiviso: 'Fatto ✓', notifica: 'Tocca la notifica per aprirlo', errore: 'Non riuscito: riprova' };

/**
 * nome: il nome del file. crea: una funzione che ne dà i byte. Restituisce una chiave di ESITI oppure 'annullato'.
 * - App Android: non può salvare un file fatto dalla pagina, quindi scarica quello già pronto sul sito (sito/genera.mjs, cartella pdf).
 * - iPhone e iPad: il menù di condivisione, con Stampa, Salva su File e WhatsApp.
 * - Tutti gli altri: tra i download.
 */
export async function consegna(nome, crea) {
  try {
    if (nellApp()) {
      const pronto = `${INDIRIZZO_APP}pdf/${nome}`;
      if (!(await fetch(pronto, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000) })).ok) return 'errore';
      location.href = pronto;
      return 'notifica';
    }
    const file = new File([await crea()], nome, { type: 'application/pdf' });
    if (eIos() && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return 'condiviso'; } catch (e) { if (e?.name === 'AbortError') return 'annullato'; } // altri errori: si scarica
    }
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: nome });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    return 'scaricato';
  } catch { return 'errore'; }
}

/** Fa partire la consegna da un pulsante: scrive l'esito in "scritta" e dopo qualche secondo rimette le parole di prima. */
export async function daPulsante(pulsante, scritta, dai) {
  if (pulsante.dataset.esito) return; // sta già lavorando, o sta ancora dicendo com'è andata
  const prima = scritta.textContent;
  pulsante.dataset.esito = 'attesa'; pulsante.setAttribute('aria-busy', 'true');
  const esito = ESITI[await dai()];
  pulsante.removeAttribute('aria-busy');
  if (esito) { scritta.textContent = esito; await new Promise((ok) => setTimeout(ok, 3500)); scritta.textContent = prima; }
  delete pulsante.dataset.esito;
}
