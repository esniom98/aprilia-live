// Piccoli aiuti per costruire la pagina SENZA innerHTML: il testo delle notizie viene da siti esterni
// e va sempre inserito come testo semplice.
const SVG = 'http://www.w3.org/2000/svg';

export function h(tag, attrs = {}, ...figli) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const f of figli.flat()) {
    if (f == null || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

/** Un tasto che porta a una pagina: è un collegamento vero (lo segue anche Google e si può aprire in una scheda nuova), ma toccandolo fa "azione" senza ricaricare. */
export const collegamento = (href, attrs, azione, ...figli) => h('a', { ...attrs, class: `${attrs.class} come-tasto`, href, draggable: 'false',
  onclick: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); azione(); } }, ...figli);

export function icona(percorso) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', percorso);
  s.append(p);
  return s;
}

export const ICONE = {
  stella: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  scarica: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  condividi: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4'
};

// La finestra passa da stretta a larga, o al contrario, e ci resta: si cambia versione (app o sito).
// L'attesa serve perché stampa e foto della pagina cambiano la misura solo per un istante.
export function seCambiaLarghezza(azione) {
  const largo = matchMedia(window.SCHERMO_LARGO);
  const prima = largo.matches;
  let attesa;
  largo.addEventListener?.('change', () => {
    clearTimeout(attesa);
    attesa = setTimeout(() => { if (largo.matches !== prima) azione(); }, 400);
  });
}
