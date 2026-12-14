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
  segnalibro: 'M6 3h12v18l-6-4-6 4z',
  scarica: 'M12 4v11M7 10l5 5 5-5M5 20h14'
};
