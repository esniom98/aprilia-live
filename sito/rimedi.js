// Solo per i browser vecchi (TV, computer non aggiornati): le funzioni della pagina che lì mancano. Lo carica sito/vecchi.mjs prima di tutto il resto.
// Quelle del linguaggio (Promise.allSettled, Object.fromEntries, ...) le aggiunge core-js nei file js/ tradotti.
const E = Element.prototype;
if (!E.replaceChildren) E.replaceChildren = DocumentFragment.prototype.replaceChildren = function (...figli) { while (this.lastChild) this.removeChild(this.lastChild); this.append(...figli); };
if (!E.toggleAttribute) E.toggleAttribute = function (nome, metti = !this.hasAttribute(nome)) { if (metti) this.setAttribute(nome, ''); else this.removeAttribute(nome); return metti; };
if (!('isConnected' in Node.prototype)) Object.defineProperty(Node.prototype, 'isConnected', { get() { return document.contains(this); } });
if (!('inert' in HTMLElement.prototype)) Object.defineProperty(HTMLElement.prototype, 'inert', { get() { return this.hasAttribute('inert'); }, set(v) { this.toggleAttribute('inert', Boolean(v)); } });
if (!window.AbortController) window.AbortSignal = function () {};
if (!AbortSignal.timeout) AbortSignal.timeout = (ms) => { if (!window.AbortController) return undefined; const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
if (!window.ResizeObserver) window.ResizeObserver = class { constructor(azione) { this.azione = azione; } observe() { requestAnimationFrame(() => requestAnimationFrame(() => this.azione([]))); addEventListener('resize', () => this.azione([])); } disconnect() {} };
if (!('scrollBehavior' in document.documentElement.style)) { // scrollTo({ top }) e scrollIntoView({ ... }): prima accettavano solo numeri
  const vai = window.scrollTo, mostra = E.scrollIntoView;
  window.scrollTo = (x, y) => (typeof x === 'object' ? vai.call(window, x.left || 0, x.top || 0) : vai.call(window, x, y));
  E.scrollIntoView = function (come) { mostra.call(this, typeof come === 'object' ? come.block !== 'end' : come); };
}

// ---------- colori mescolati (color-mix) ----------
// vecchi.mjs scrive in MESCOLE le mescole fatte con i colori generali della pagina: si calcolano qui e si rifanno quando cambiano tema o stile.
const MESCOLE = window.MESCOLE || [];
const rgb = (c) => { const m = /^#(\w{6})$/.exec(c.trim()); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); const n = c.match(/[\d.]+/g); return n ? n.slice(0, 3).map(Number) : null; };
let foglio;
function mescola() {
  const stile = getComputedStyle(document.documentElement), leggi = (x) => rgb(x.replace(/var\((--[\w-]+)\)/, (_, v) => stile.getPropertyValue(v)));
  const righe = MESCOLE.map(([nome, a, parte, b]) => {
    const uno = leggi(a), due = b !== 'transparent' && leggi(b);
    if (!uno || due === null) return '';
    return `${nome}:${due ? `rgb(${uno.map((x, i) => Math.round(x * parte + due[i] * (1 - parte))).join()})` : `rgba(${uno.concat(parte).join()})`};`;
  }).join('');
  if (!foglio) foglio = document.head.appendChild(document.createElement('style'));
  const testo = `:root{${righe}}`;
  if (foglio.textContent !== testo) foglio.textContent = testo;
}

// ---------- spazi tra gli elementi (gap nei contenitori flex) ----------
// Prima di Chrome 84 "gap" vale solo nelle griglie: si mettono margini agli elementi, misurando quello che il foglio di stile chiedeva.
function conSpazi() {
  const prova = document.createElement('div');
  prova.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute';
  prova.append(document.createElement('i'), document.createElement('i'));
  document.documentElement.appendChild(prova);
  const si = prova.scrollHeight === 1;
  prova.remove();
  return si;
}
// Prima di Chrome 83 un tasto non può essere una griglia (i giorni del meteo): la griglia si fa dentro il tasto
function griglieNeiTasti(radici) {
  for (const r of radici) for (const b of [r, ...r.querySelectorAll('button')]) {
    if (b.tagName !== 'BUTTON' || b.querySelector('[data-griglia]')) continue;
    const s = getComputedStyle(b);
    if (!/grid/.test(s.display)) continue;
    const dentro = document.createElement('span');
    dentro.setAttribute('data-griglia', '');
    for (const p of ['gridTemplateColumns', 'gridTemplateRows', 'gridAutoFlow', 'gridColumnGap', 'gridRowGap', 'alignItems', 'justifyItems']) dentro.style[p] = s[p];
    dentro.style.display = 'grid';
    dentro.style.width = '100%';
    dentro.append(...b.childNodes);
    b.append(dentro);
  }
}
const origine = new WeakMap(); // elemento -> i margini scritti nella pagina, prima dei nostri
const LATI = ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'];
function misura(box, scritture, righe) {
  const s = getComputedStyle(box);
  if (!/flex/.test(s.display)) { for (const f of box.children) if (origine.has(f)) scritture.push([f, {}]); return; }
  const riga = parseFloat(s.rowGap) || parseFloat(s.gridRowGap) || 0, colonna = parseFloat(s.columnGap) || parseFloat(s.gridColumnGap) || 0;
  if (!riga && !colonna) return;
  const inColonna = /column/.test(s.flexDirection), aCapo = s.flexWrap !== 'nowrap';
  // anche una scritta sciolta accanto a un'icona è un elemento della fila, ma i margini si possono dare solo all'icona
  const figli = [...box.childNodes].filter((f) => (f.nodeType === 3 ? f.data.trim() : f.nodeType === 1)).map((f) => [f, f.nodeType === 1 && getComputedStyle(f)]).filter(([, c]) => !c || (c.display !== 'none' && c.position !== 'absolute' && c.position !== 'fixed'));
  if (aCapo && riga) righe.push([figli.filter(([, c]) => c).map(([f]) => f), riga]);
  figli.forEach(([f, c], i) => {
    if (!c) return;
    const primaDiScritta = figli[i + 1] && !figli[i + 1][1];
    if (!origine.has(f)) { const scritto = f.computedStyleMap && f.computedStyleMap(); origine.set(f, LATI.map((l, n) => (scritto && String(scritto.get(['margin-top', 'margin-right', 'margin-bottom', 'margin-left'][n])) === 'auto' ? null : parseFloat(c[l]) || 0))); }
    const [su, destra, giu, sinistra] = origine.get(f), nuovi = {};
    if (aCapo) {
      if (destra !== null && i < figli.length - 1) nuovi.marginRight = destra + colonna;
      if (sinistra !== null && i && !figli[i - 1][1]) nuovi.marginLeft = sinistra + colonna;
    } else if (inColonna) {
      if (i && su !== null) nuovi.marginTop = su + riga;
      if (primaDiScritta && giu !== null) nuovi.marginBottom = giu + riga;
    } else {
      if (i && sinistra !== null) nuovi.marginLeft = sinistra + colonna;
      if (primaDiScritta && destra !== null) nuovi.marginRight = destra + colonna;
    }
    scritture.push([f, nuovi]);
  });
}
function spazia(radici) {
  griglieNeiTasti(radici);
  const scritture = [], righe = [];
  const visti = new Set();
  for (const r of radici) for (const el of [r, ...r.querySelectorAll('*')]) if (!visti.has(el) && !(el instanceof SVGElement)) { visti.add(el); if (el.children.length) misura(el, scritture, righe); }
  for (const [f, nuovi] of scritture) for (const l of LATI) { const v = l in nuovi ? `${nuovi[l]}px` : ''; if (f.style[l] !== v) f.style[l] = v; }
  // dove si va a capo si vede solo adesso: lo spazio sotto va a tutte le righe tranne l'ultima
  const sotto = [];
  for (const [figli, riga] of righe) { const ultima = figli.length ? figli[figli.length - 1].offsetTop : 0; for (const f of figli) if (f.offsetTop + f.offsetHeight <= ultima && origine.get(f)[2] !== null) sotto.push([f, origine.get(f)[2] + riga]); }
  for (const [f, v] of sotto) f.style.marginBottom = `${v}px`;
}

document.addEventListener('DOMContentLoaded', () => {
  mescola();
  const spazi = !conSpazi();
  if (spazi) spazia([document.body]);
  let daFare = new Set(), atteso = false;
  const dopo = () => { atteso = false; const radici = [...daFare].filter((x) => x.isConnected); daFare = new Set(); spazia(radici); };
  new MutationObserver((cambi) => {
    for (const { type, target } of cambi) {
      if (target === document.documentElement) { if (type === 'attributes') mescola(); continue; }
      if (spazi && target !== document.head && target.nodeType === 1) daFare.add(type === 'attributes' && target.parentElement ? target.parentElement : target);
    }
    if (daFare.size && !atteso) { atteso = true; requestAnimationFrame(dopo); }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'open', 'data-tema', 'data-stile', 'data-testo', 'data-contrasto-alto', 'data-fascia'] });
  if (spazi) addEventListener('resize', () => spazia([document.body]));
});
