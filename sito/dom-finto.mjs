// Il minimo di "pagina" che serve alle funzioni dell'app per disegnare senza un browser: si costruiscono gli elementi e si scrivono come HTML.
const VUOTI = new Set(['img', 'input', 'br', 'hr']);
const pulito = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

class Nodo {}
class Testo extends Nodo {
  constructor(t) { super(); this.testo = String(t); }
  toString() { return pulito(this.testo); }
}
class Elemento extends Nodo {
  constructor(tag) { super(); this.tag = tag; this.attributi = new Map(); this.childNodes = []; this.style = { setProperty() {} }; }
  setAttribute(nome, valore) { this.attributi.set(nome, String(valore)); }
  getAttribute(nome) { return this.attributi.get(nome) ?? null; }
  get className() { return this.getAttribute('class') ?? ''; }
  set className(v) { this.setAttribute('class', v); }
  set hidden(v) { if (v) this.setAttribute('hidden', ''); else this.attributi.delete('hidden'); }
  get hidden() { return this.attributi.has('hidden'); }
  get value() { return this.getAttribute('value') ?? ''; }
  addEventListener() {}
  append(...figli) { this.childNodes.push(...figli.map((f) => (f instanceof Nodo ? f : new Testo(f)))); }
  replaceChildren(...figli) { this.childNodes = []; this.append(...figli); }
  matches(classe) { return this.className.split(' ').includes(classe.slice(1)); } // solo ".classe"
  toString() { return `<${this.tag}${[...this.attributi].map(([k, v]) => ` ${k}="${pulito(v)}"`).join('')}>${VUOTI.has(this.tag) ? '' : `${this.childNodes.join('')}</${this.tag}>`}`; }
}

/** Esegue disegna() con la pagina finta al posto di quella del browser, poi rimette tutto com'era. */
export function senzaBrowser(disegna) {
  const finti = {
    Node: Nodo,
    ResizeObserver: class { observe() {} },
    matchMedia: () => ({ matches: false }),
    document: { createElement: (t) => new Elemento(t), createElementNS: (_, t) => new Elemento(t), createTextNode: (t) => new Testo(t), addEventListener() {}, getElementById: () => null, querySelector: () => null }
  };
  // indirizzi.js usa gli indirizzi veri (/farmacie) solo dove trova questo segno
  finti.document.querySelector = (q) => (q === 'meta[name="al-pagine"]' ? {} : null);
  const prima = Object.keys(finti).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  for (const [k, v] of Object.entries(finti)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  try { return disegna(); } finally { for (const [k, d] of prima) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } }
}
