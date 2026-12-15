// Scorrimento a destra e sinistra tra le categorie, come in Google News: la lista segue il dito e accanto
// compare già la categoria vicina; lasciando il dito la pagina scivola fino in fondo oppure torna al suo posto.
// Lo scroll verticale non viene mai disturbato: si decide nei primi pixel se il gesto è orizzontale o verticale.
import { decidiScorrimento } from './logica.js';

const MARGINE_BORDO = 24; // i gesti che partono dal bordo dello schermo sono del telefono (Indietro): li ignoriamo
const SOGLIA_DIREZIONE = 10; // pixel di movimento prima di decidere se il gesto è orizzontale o verticale
const DURATA = 280; // millisecondi della scivolata finale
const CURVA = 'cubic-bezier(.22,.8,.3,1)'; // parte veloce e rallenta dolcemente
const RESISTENZA = 0.3; // alla prima o all'ultima categoria la lista si muove poco, come un elastico

const movimentoRidotto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sposta = (el, x) => { el.style.translate = x ? `${x}px 0` : ''; };

/**
 * elemento: la lista delle notizie.
 * abilitato(): si può scorrere adesso? vicina(direzione): categoria accanto (+1 dopo, -1 prima) oppure null ai bordi.
 * anteprima(categoria): i pezzi della pagina di quella categoria. alCambio(categoria, pezzi): mostra la nuova categoria.
 * Restituisce scivolaA(categoria, direzione), per far scivolare la pagina anche quando si tocca una scheda del menu.
 */
export function attivaScorrimento(elemento, { abilitato, vicina, anteprima, alCambio }) {
  let gesto = null; // { x, y, stato: 'attesa' | 'orizzontale', dx, campioni, verso, pannello, categoria }
  let occupato = false; // durante la scivolata finale non si parte con un altro gesto

  // La pagina vicina: un pannello con le stesse regole di stile della lista, messo esattamente accanto.
  function creaPannello(categoria) {
    const p = document.createElement('div');
    p.className = 'contenuto pannello-vicino';
    p.setAttribute('aria-hidden', 'true');
    p.append(...anteprima(categoria));
    p.style.top = `${elemento.offsetTop}px`;
    p.style.height = `${elemento.offsetHeight}px`;
    p.style.left = `${elemento.offsetLeft}px`;
    p.style.width = `${elemento.offsetWidth}px`;
    elemento.after(p);
    return p;
  }
  const togliPannello = () => { gesto?.pannello?.remove(); };

  // Muove lista e pannello insieme: dx = quanto si è spostato il dito (negativo = verso sinistra).
  function disegnaSpostamento(dx) {
    const verso = dx < 0 ? 1 : dx > 0 ? -1 : 0; // dito a sinistra = categoria dopo
    if (verso !== gesto.verso) {
      togliPannello();
      gesto.verso = verso;
      gesto.categoria = verso ? vicina(verso) : null;
      gesto.pannello = gesto.categoria ? creaPannello(gesto.categoria) : null;
    }
    const largo = elemento.offsetWidth;
    const x = gesto.categoria ? Math.max(-largo, Math.min(largo, dx)) : dx * RESISTENZA;
    sposta(elemento, x);
    if (gesto.pannello) sposta(gesto.pannello, x + verso * largo);
  }

  // Scivolata finale con un'animazione morbida; poi tutto torna al suo posto senza salti.
  function scivola(elementi, durata) {
    if (!durata) { elementi.forEach(([el, x]) => sposta(el, x)); return Promise.resolve(); }
    return Promise.all(elementi.map(([el, x]) => new Promise((fatto) => {
      el.style.transition = `translate ${durata}ms ${CURVA}`;
      el.getBoundingClientRect(); // il telefono registra la posizione di partenza, poi parte l'animazione
      sposta(el, x);
      setTimeout(() => { el.style.transition = ''; fatto(); }, durata + 30);
    })));
  }

  async function concludi(direzione, velocita) {
    occupato = true;
    const { pannello, categoria } = gesto;
    const largo = elemento.offsetWidth;
    // più è veloce il dito, più è rapida la scivolata (ma sempre visibile)
    const durata = movimentoRidotto() ? 0 : Math.round(Math.max(160, Math.min(DURATA, DURATA / Math.max(1, Math.abs(velocita) * 1.5))));
    if (direzione && categoria) {
      await scivola([[elemento, -direzione * largo], [pannello, 0]], durata);
      const pezzi = [...pannello.childNodes];
      pannello.remove();
      alCambio(categoria, pezzi); // la nuova pagina prende i pezzi già disegnati: niente lampi, foto già caricate
      sposta(elemento, 0);
    } else {
      await scivola([[elemento, 0], ...(pannello ? [[pannello, (gesto.verso || 1) * largo]] : [])], movimentoRidotto() ? 0 : 220);
      pannello?.remove();
    }
    gesto = null;
    occupato = false;
  }

  elemento.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    const larghezza = document.documentElement.clientWidth;
    const dalBordo = t.clientX < MARGINE_BORDO || t.clientX > larghezza - MARGINE_BORDO;
    if (occupato) return;
    if (gesto) { togliPannello(); sposta(elemento, 0); }
    gesto = e.touches.length === 1 && abilitato() && !dalBordo
      ? { x: t.clientX, y: t.clientY, stato: 'attesa', dx: 0, verso: 0, campioni: [[t.clientX, e.timeStamp]] }
      : null;
  }, { passive: true });

  elemento.addEventListener('touchmove', (e) => {
    if (!gesto || occupato) return;
    if (e.touches.length > 1) { annulla(); return; }
    const t = e.touches[0];
    const dx = t.clientX - gesto.x;
    const dy = t.clientY - gesto.y;
    if (gesto.stato === 'attesa') {
      if (Math.abs(dx) < SOGLIA_DIREZIONE && Math.abs(dy) < SOGLIA_DIREZIONE) return;
      // più verticale che orizzontale: è uno scroll normale della lista, non ce ne occupiamo
      if (Math.abs(dy) >= Math.abs(dx)) { gesto = null; return; }
      gesto.stato = 'orizzontale';
      gesto.x = t.clientX; // si parte da qui, così la pagina non fa un salto di 10 pixel
    }
    if (e.cancelable) e.preventDefault(); // mentre si scorre di lato la lista non si muove in verticale
    gesto.dx = t.clientX - gesto.x;
    gesto.campioni.push([t.clientX, e.timeStamp]);
    if (gesto.campioni.length > 5) gesto.campioni.shift();
    disegnaSpostamento(gesto.dx);
  }, { passive: false });

  function annulla() {
    if (!gesto) return;
    if (gesto.stato === 'orizzontale') concludi(0, 0);
    else gesto = null;
  }

  elemento.addEventListener('touchend', () => {
    if (!gesto || occupato) return;
    if (gesto.stato !== 'orizzontale') { gesto = null; return; }
    const [primo, ultimo] = [gesto.campioni[0], gesto.campioni[gesto.campioni.length - 1]];
    const velocita = ultimo[1] > primo[1] ? (ultimo[0] - primo[0]) / (ultimo[1] - primo[1]) : 0; // pixel al millisecondo
    const direzione = gesto.categoria ? decidiScorrimento({ dx: gesto.dx, velocita, larghezza: elemento.offsetWidth }) : 0;
    concludi(direzione === gesto.verso ? direzione : 0, velocita);
  });
  elemento.addEventListener('touchcancel', annulla);

  // Tocco su una scheda del menu: la pagina scivola nello stesso modo, dalla parte giusta.
  return function scivolaA(categoria, direzione) {
    if (occupato || gesto || movimentoRidotto() || !direzione) return false;
    gesto = { verso: direzione, categoria, pannello: creaPannello(categoria) };
    sposta(gesto.pannello, direzione * elemento.offsetWidth);
    concludi(direzione, 0);
    return true;
  };
}
