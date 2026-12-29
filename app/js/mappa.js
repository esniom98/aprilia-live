// Mini mappa con le strade di OpenStreetMap, senza librerie: una piccola ferma dentro la pagina e, toccandola, una grande che si sposta e si ingrandisce.
// I quadratini della mappa si chiedono a tile.openstreetmap.org solo quando la mappa si vede. Senza rete restano i segnaposto su fondo liscio.
// punti = [{ lat, lon, tipo: 'io' | 'fermata' | 'arrivo', nome, scelto, azione }]; linee = [{ punti: [{ lat, lon }], colore, piedi }]
import { h } from './dom.js';

const LATO = 256, ZOOM_MIN = 9, ZOOM_MAX = 18;
const SVG = 'http://www.w3.org/2000/svg';

/** Posizione in pixel sulla mappa del mondo a un certo ingrandimento (proiezione di Mercatore). */
export function pixel({ lat, lon }, zoom) {
  const n = LATO * 2 ** zoom, r = (lat * Math.PI) / 180;
  return { x: ((lon + 180) / 360) * n, y: ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n };
}
const coordinate = ({ x, y }, zoom) => { const n = LATO * 2 ** zoom; return { lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI, lon: (x / n) * 360 - 180 }; };

/** Centro e ingrandimento per vedere tutti i punti in un riquadro largo e alto così (con un margine). */
export function inquadra(punti, larghezza, altezza, margine = 44, massimo = 17) {
  const estremi = (z) => { const p = punti.map((q) => pixel(q, z)), x = p.map((q) => q.x), y = p.map((q) => q.y); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; };
  let zoom = massimo, e = estremi(zoom);
  while (zoom > ZOOM_MIN && (e.x1 - e.x0 > larghezza - margine * 2 || e.y1 - e.y0 > altezza - margine * 2)) e = estremi(--zoom);
  return { zoom, centro: coordinate({ x: (e.x0 + e.x1) / 2, y: (e.y0 + e.y1) / 2 }, zoom) };
}

/** Come inquadra, ma con l'ingrandimento preciso (anche 12,7): i punti riempiono il riquadro. bordi = spazio da lasciare libero sui lati, in pixel. */
export function inquadraPrecisa(punti, larghezza, altezza, bordi = {}, massimo = 16) {
  const { su = 40, giu = 40, sx = 40, dx = 40 } = bordi, p = punti.map((q) => pixel(q, 0)), x = p.map((q) => q.x), y = p.map((q) => q.y);
  const x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
  const scala = Math.min(Math.max(80, larghezza - sx - dx) / (x1 - x0 || 1e-9), Math.max(80, altezza - su - giu) / (y1 - y0 || 1e-9));
  const zoom = Math.min(massimo, Math.max(ZOOM_MIN, Math.log2(scala))), n = 2 ** zoom;
  return { zoom, centro: coordinate({ x: ((x0 + x1) / 2) * n + (dx - sx) / 2, y: ((y0 + y1) / 2) * n + (giu - su) / 2 }, zoom) };
}

/** Allontana i segnaposto che si coprono: a ogni punto { x, y } dà la posizione dove disegnarlo, a non meno di "minimo" pixel dagli altri. */
export function allarga(punti, minimo = 34) {
  const q = punti.map((p) => ({ x: p.x, y: p.y }));
  for (let giro = 0; giro < 60; giro++) {
    let mosso = false;
    for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
      const dx = q[j].x - q[i].x || 0.01 * (j - i), dy = q[j].y - q[i].y, d = Math.hypot(dx, dy);
      if (d >= minimo - 0.5) continue;
      const s = (minimo - d) / 2 / d;
      q[i].x -= dx * s; q[i].y -= dy * s; q[j].x += dx * s; q[j].y += dy * s;
      mosso = true;
    }
    if (!mosso) break;
  }
  return q;
}

/** Disegna la mappa dentro un elemento già pronto. */
function disegna(box, { centro, zoom, larghezza, altezza, punti, linee }) {
  const c = pixel(centro, zoom), x0 = c.x - larghezza / 2, y0 = c.y - altezza / 2;
  // con un ingrandimento a metà (12,7) si usano i quadratini del livello sopra, rimpiccioliti: restano nitidi
  const livello = Math.min(ZOOM_MAX, Math.ceil(zoom - 0.001)), lato = LATO * 2 ** (zoom - livello), n = 2 ** livello;
  const dove = (p) => { const q = pixel(p, zoom); return { x: q.x - x0, y: q.y - y0 }; };
  const quadri = [];
  for (let i = Math.floor(x0 / lato); i * lato < x0 + larghezza; i++) for (let j = Math.floor(y0 / lato); j * lato < y0 + altezza; j++) {
    if (j < 0 || j >= n) continue;
    const src = `https://tile.openstreetmap.org/${livello}/${((i % n) + n) % n}/${j}.png`;
    // i quadratini già presenti si riusano: spostando la mappa non lampeggia
    const vecchio = box.quadri?.get(src);
    const img = vecchio ?? h('img', { src, alt: '', width: LATO, height: LATO, draggable: 'false', decoding: 'async', onerror: (e) => { e.target.hidden = true; } });
    const sx = Math.round(i * lato - x0), su = Math.round(j * lato - y0);
    img.style.transform = `translate(${sx}px, ${su}px)`;
    img.style.width = `${Math.round((i + 1) * lato - x0) - sx}px`; img.style.height = `${Math.round((j + 1) * lato - y0) - su}px`;
    quadri.push([src, img]);
  }
  box.quadri = new Map(quadri);
  const strade = document.createElementNS(SVG, 'svg');
  strade.setAttribute('class', 'mappa-linee');
  for (const l of linee ?? []) {
    const p = document.createElementNS(SVG, 'polyline');
    p.setAttribute('points', l.punti.map((q) => { const d = dove(q); return `${d.x.toFixed(1)},${d.y.toFixed(1)}`; }).join(' '));
    p.setAttribute('class', l.piedi ? 'piedi' : 'corsa');
    if (l.colore) p.style.stroke = l.colore;
    strade.append(p);
  }
  // chi è scelto e la propria posizione si disegnano per ultimi, sopra gli altri
  const ordine = [...punti].sort((a, b) => Number(!!a.scelto) - Number(!!b.scelto));
  const segni = ordine.map((p) => {
    const d = dove(p);
    const el = p.tipo === 'io' ? h('span', { class: 'mappa-io', role: 'img', 'aria-label': 'Tu sei qui' }, h('b', { 'aria-hidden': 'true' }, 'Tu sei qui'))
      : h(p.azione ? 'button' : 'span', { type: p.azione ? 'button' : null, class: `mappa-segno${p.scelto ? ' scelto' : ''}`, onclick: p.azione && ((e) => { e.stopPropagation(); p.azione(); }) }, p.nome);
    el.style.left = `${d.x}px`; el.style.top = `${d.y}px`;
    return el;
  });
  box.replaceChildren(h('div', { class: 'mappa-quadri', 'aria-hidden': 'true' }, ...quadri.map(([, i]) => i)), strade, ...segni);
}

const fonte = () => h('a', { class: 'mappa-fonte', href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener', onclick: (e) => e.stopPropagation() }, '© OpenStreetMap');

/** La mappa piccola: ferma, un tocco la apre grande. vedi = punti da inquadrare (se mancano, tutti). */
export function miniMappa({ punti, linee, vedi, altezza = 180, voce, grande }) {
  const box = h('div', { class: 'mappa-foglio' });
  const larghezza = Math.max(240, (document.getElementById('contenuto')?.clientWidth ?? 390) - 32);
  disegna(box, { ...inquadra(vedi ?? punti, larghezza, altezza), larghezza, altezza, punti, linee });
  return h('div', { class: 'mappa', style: `height:${altezza}px`, onclick: () => apriMappa(grande ?? { punti, linee }) }, box,
    h('button', { type: 'button', class: 'mappa-apri', 'aria-label': voce ?? 'Apri la mappa grande', 'data-fuoco': 'mappa' }, 'Ingrandisci'), fonte());
}

/** La mappa accanto al percorso (versione per computer): prende la misura del suo riquadro, si sposta e si ingrandisce aprendola. */
export function mappaLarga({ punti, linee, voce, classe = '' }) {
  const box = h('div', { class: 'mappa-foglio' }), tutti = [...punti, ...(linee ?? []).flatMap((l) => l.punti)];
  const el = h('div', { class: `mappa ${classe}`.trim(), onclick: () => apriMappa({ punti, linee }) }, box, h('button', { type: 'button', class: 'mappa-apri', 'aria-label': voce ?? 'Apri la mappa grande', 'data-fuoco': 'mappa' }, 'Ingrandisci'), fonte());
  const mostra = () => { const { clientWidth: larghezza, clientHeight: altezza } = el; if (larghezza && altezza) disegna(box, { ...inquadra(tutti, larghezza, altezza, 70), larghezza, altezza, punti, linee }); };
  new ResizeObserver(mostra).observe(el); // parte da solo appena il riquadro ha una misura
  return el;
}

/** Spostare con un dito, ingrandire con due dita o con la rotella. leggi() dà { centro, zoom }, scrivi() la cambia. */
function gesti(area, leggi, scrivi, ingrandisci) {
  const dita = new Map();
  let distanza = 0;
  const lontane = () => { const [a, b] = [...dita.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const via = (e) => { dita.delete(e.pointerId); distanza = 0; };
  area.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a')) return; area.setPointerCapture(e.pointerId); dita.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dita.size === 2) distanza = lontane(); });
  area.addEventListener('pointermove', (e) => {
    const prima = dita.get(e.pointerId);
    if (!prima) return;
    dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dita.size === 1) {
      const vista = leggi(), c = pixel(vista.centro, vista.zoom);
      scrivi({ ...vista, centro: coordinate({ x: c.x - (e.clientX - prima.x), y: c.y - (e.clientY - prima.y) }, vista.zoom) });
    } else if (dita.size === 2 && distanza) {
      const r = lontane() / distanza;
      if (r > 1.5 || r < 0.67) { distanza = lontane(); ingrandisci(r > 1 ? 1 : -1); }
    }
  });
  area.addEventListener('pointerup', via);
  area.addEventListener('pointercancel', via);
  area.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 20) ingrandisci(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  // il dito sulla mappa non deve far partire il "tira per aggiornare" della pagina
  for (const tipo of ['touchstart', 'touchmove']) area.addEventListener(tipo, (e) => e.stopPropagation(), { passive: true });
}

/**
 * Una mappa dentro la pagina, che si sposta e si ingrandisce sul posto (Carburanti).
 * stato = { centro, zoom } e si aggiorna mentre ci si muove; segni(dove, misura) dà gli elementi da mettere sopra,
 * con dove(punto) = posizione in pixel. io() = la propria posizione, per il tasto ◎.
 * viste = { nome: () => punti }: con stato.vedi = nome la mappa inquadra da sola quei punti, anche se il riquadro cambia misura, finché non la si muove. Se c'è, dopo() parte a ogni disegno.
 */
export function mappaViva({ stato, segni, io, viste, bordi }) {
  const box = h('div', { class: 'mappa-foglio' }), area = h('div', { class: 'mappa-area' }, box);
  const mostra = () => {
    const larghezza = area.clientWidth, altezza = area.clientHeight;
    if (!larghezza || !altezza) return;
    const vedi = stato.vedi && viste?.[stato.vedi]?.();
    if (vedi?.length) Object.assign(stato, inquadraPrecisa(vedi, larghezza, altezza, bordi));
    disegna(box, { ...stato, larghezza, altezza, punti: [], linee: [] });
    const c = pixel(stato.centro, stato.zoom);
    box.append(...segni((p) => { const q = pixel(p, stato.zoom); return { x: q.x - c.x + larghezza / 2, y: q.y - c.y + altezza / 2 }; }, { larghezza, altezza }));
    viva.dopo?.();
  };
  const ingrandisci = (passo) => { stato.vedi = null; stato.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, passo > 0 ? Math.floor(stato.zoom + 1.001) : Math.ceil(stato.zoom - 1.001))); mostra(); };
  gesti(area, () => stato, (v) => { Object.assign(stato, v, { vedi: null }); mostra(); }, ingrandisci);
  new ResizeObserver(mostra).observe(area);
  const tasto = (testo, voce, azione) => h('button', { type: 'button', class: 'mappa-tasto', 'aria-label': voce, onclick: azione }, testo);
  const tasti = h('div', { class: 'mappa-tasti' }, tasto('+', 'Ingrandisci', () => ingrandisci(1)), tasto('−', 'Rimpicciolisci', () => ingrandisci(-1)), tasto('◎', 'La mia posizione', io));
  const viva = { elementi: [area, tasti, fonte()], mostra, dopo: null };
  return viva;
}

let aperta = null;
/** Chiude la mappa grande. Dice se era aperta. */
export function chiudiMappa() {
  if (!aperta) return false;
  aperta.finestra.remove();
  document.getElementById('app').inert = false;
  removeEventListener('resize', aperta.ridisegna);
  aperta.prima?.focus?.({ preventScroll: true });
  aperta = null;
  return true;
}

/** La mappa a tutto schermo: si sposta con un dito, si ingrandisce con due dita o con + e −. */
export function apriMappa({ punti, linee }) {
  chiudiMappa();
  const box = h('div', { class: 'mappa-foglio' });
  let vista = inquadra([...punti, ...(linee ?? []).flatMap((l) => l.punti)], innerWidth, innerHeight, 70);
  const mostra = () => disegna(box, { ...vista, larghezza: innerWidth, altezza: innerHeight, punti: punti.map((p) => ({ ...p, azione: p.azione && (() => { chiudiMappa(); p.azione(); }) })), linee });
  const ingrandisci = (passo) => { vista = { ...vista, zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, vista.zoom + passo)) }; mostra(); };
  const io = punti.find((p) => p.tipo === 'io');
  const tasto = (testo, voce, azione) => h('button', { type: 'button', class: 'mappa-tasto', 'aria-label': voce, onclick: azione }, testo);

  const area = h('div', { class: 'mappa-area' }, box);
  gesti(area, () => vista, (v) => { vista = v; mostra(); }, ingrandisci);
  const chiudi = h('button', { type: 'button', class: 'mappa-chiudi', onclick: chiudiMappa }, '✕ Chiudi la mappa');
  const finestra = h('div', { class: 'mappa-grande', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Mappa', onkeydown: (e) => { if (e.key === 'Escape') chiudiMappa(); } }, area, chiudi,
    h('div', { class: 'mappa-tasti' }, tasto('+', 'Ingrandisci', () => ingrandisci(1)), tasto('−', 'Rimpicciolisci', () => ingrandisci(-1)), io && tasto('◎', 'Torna alla mia posizione', () => { vista = { zoom: Math.max(vista.zoom, 16), centro: io }; mostra(); })), fonte());
  aperta = { finestra, ridisegna: mostra, prima: document.activeElement };
  addEventListener('resize', mostra);
  document.body.append(finestra);
  document.getElementById('app').inert = true; // sotto la mappa non si tocca e non si legge niente
  mostra();
  chiudi.focus();
}
