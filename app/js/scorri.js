// Scorrimento del dito a destra e sinistra: cambia categoria (oltre al menu, che resta).
// Non blocca mai lo scroll verticale: guarda solo dove finisce il gesto.
import { riconosciScorrimento } from './logica.js';

const MARGINE_BORDO = 24; // i gesti che partono dal bordo dello schermo sono del telefono (Indietro): li ignoriamo

export function attivaScorrimento(elemento, { abilitato, alCambio }) {
  let inizio = null;

  elemento.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    const larghezza = document.documentElement.clientWidth;
    const dalBordo = t.clientX < MARGINE_BORDO || t.clientX > larghezza - MARGINE_BORDO;
    inizio = e.touches.length === 1 && abilitato() && !dalBordo ? { x: t.clientX, y: t.clientY, quando: Date.now() } : null;
  }, { passive: true });

  elemento.addEventListener('touchmove', (e) => { if (e.touches.length > 1) inizio = null; }, { passive: true });
  elemento.addEventListener('touchcancel', () => { inizio = null; });

  elemento.addEventListener('touchend', (e) => {
    if (!inizio) return;
    const t = e.changedTouches[0];
    const direzione = riconosciScorrimento({ dx: t.clientX - inizio.x, dy: t.clientY - inizio.y, ms: Date.now() - inizio.quando });
    inizio = null;
    if (direzione) alCambio(direzione);
  });
}
