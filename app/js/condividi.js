// Tasto "Condividi" di ogni notizia: apre il menu di condivisione del telefono (WhatsApp, Telegram, Facebook...).
// Dove il menu non c'è (quasi tutti i computer) copia il testo e lo dice con un avviso.
import { testoCondivisione } from './logica.js';
import { INDIRIZZO_APP } from './config.js';
import { nellApp } from './installa.js';

// Restituisce cosa è successo: 'condivisa', 'annullata', 'copiata' o 'errore'.
export const condividi = (storia) => condividiTesto(testoCondivisione(storia, INDIRIZZO_APP));

export async function condividiTesto({ title, text }) {
  // Nell'app Android navigator.share non c'è: il menu lo apre l'app (Avvio.java)
  if (nellApp()) { location.href = `aprilialive:condividi?titolo=${encodeURIComponent(title ?? '')}&testo=${encodeURIComponent(text)}`; return 'condivisa'; }
  try {
    if (navigator.share && (!navigator.canShare || navigator.canShare({ title, text }))) { await navigator.share({ title, text }); return 'condivisa'; }
  } catch (e) {
    if (e?.name === 'AbortError' || /cancel/i.test(e?.message ?? '')) return 'annullata'; // chiuso il menu senza scegliere
    // altri errori (es. permesso negato): si prova a copiare
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copiata';
  } catch {
    return copiaVecchioModo(text) ? 'copiata' : 'errore';
  }
}

// Per i browser che non permettono navigator.clipboard (pagine non sicure, browser vecchi)
function copiaVecchioModo(testo) {
  const area = document.createElement('textarea');
  area.value = testo;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:-1000px;opacity:0';
  document.body.append(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove();
  return ok;
}
