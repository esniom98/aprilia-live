// La finestra con il messaggio dell'admin. Usa lo stesso velo dell'aggiornamento: mai due finestre insieme, e l'aggiornamento passa sempre prima.
import { h } from './dom.js';
import { scaricaJson } from './dati.js';
import { urlSicuro } from './logica.js';
import { messaggioLetto } from './memoria.js';
import { URL_MESSAGGI, daMostrare, urlImmagine } from './messaggi.js';

let avvio = true, controllo = false, chiudi = null;

/** Indietro del telefono ed Esc: come "Ho capito". Falso se non c'è nessun messaggio aperto. */
export function chiudiMessaggio() { if (!chiudi) return false; chiudi(); return true; }

function mostra(velo, m, apri) {
  const foto = urlImmagine(m.immagine), link = urlSicuro(m.link?.url), app = document.getElementById('app'), prima = document.activeElement;
  const basta = h('input', { type: 'checkbox', role: 'switch' });
  const finestra = h('div', { class: 'finestra mes', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mes-titolo', 'aria-describedby': 'mes-testo' },
    h('div', { class: 'mes-corpo' }, foto && h('img', { src: foto, alt: '', onerror: (e) => e.target.remove() }),
      h('h2', { id: 'mes-titolo' }, m.titolo), m.testo && h('p', { id: 'mes-testo' }, m.testo)),
    m.volte !== 'una' && h('label', { class: 'mes-basta' }, h('span', {}, 'Non mostrare più'), basta),
    link && h('button', { type: 'button', class: 'pulsante mes-link', onclick: () => { chiudi?.(); apri(link); } }, m.link.nome || 'Leggi tutto'),
    h('button', { type: 'button', class: 'pulsante', onclick: () => chiudi?.() }, 'Ho capito'));
  const tasti = (e) => { if (e.key === 'Escape') chiudiMessaggio(); };
  // l'aggiornamento può prendere il posto del messaggio: allora il messaggio non conta come letto
  const via = () => { guarda.disconnect(); removeEventListener('keydown', tasti); app.inert = false; chiudi = null; };
  const guarda = new MutationObserver(() => { if (!finestra.isConnected) via(); });
  chiudi = () => { messaggioLetto.scrivi({ id: m.id, quando: Date.now(), basta: basta.checked }); via(); velo.hidden = true; velo.replaceChildren(); prima?.focus?.({ preventScroll: true }); };
  velo.replaceChildren(finestra);
  guarda.observe(velo, { childList: true });
  addEventListener('keydown', tasti);
  app.inert = true;
  velo.hidden = false;
  finestra.focus({ preventScroll: true });
}

const libero = (velo) => velo.hidden ? Promise.resolve() : new Promise((fatto) => {
  const o = new MutationObserver(() => { if (velo.hidden) { o.disconnect(); fatto(); } });
  o.observe(velo, { attributes: true, attributeFilter: ['hidden'] });
});

/** All'apertura e quando si torna all'app. apri: come si apre il link. */
export async function controllaMessaggio(velo, apri) {
  if (controllo || chiudi) return;
  controllo = true;
  try {
    await libero(velo); // prima l'aggiornamento
    const m = (await scaricaJson(URL_MESSAGGI))?.attivo;
    await libero(velo);
    if (daMostrare(m, messaggioLetto.leggi(), Date.now(), avvio)) mostra(velo, m, apri);
    avvio = false;
  } catch { /* senza rete niente messaggio: si riprova alla prossima apertura */ } finally { controllo = false; }
}
