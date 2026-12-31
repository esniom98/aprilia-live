// Il foglio che sale dal basso e, dentro, l'anteprima di un mese da scaricare in PDF. Non sa cosa mostra: righe, titolo e file li dà chi lo apre
// (i turni delle farmacie in viste-farmacie-parti.js, la raccolta differenziata in viste-rifiuti.js).
import { h } from './dom.js';
import { daPulsante } from './consegna.js';
import { eIos } from './installa.js';

// ---------- foglio che sale dal basso ----------

let foglio = null;
/** Chiude il foglio aperto; dice se c'era (serve al tasto Indietro). */
export function chiudiFoglio() {
  if (!foglio) return false;
  foglio.velo.remove(); foglio.prima?.focus?.({ preventScroll: true }); foglio = null;
  return true;
}
export function apriFoglio(nome, ...contenuto) {
  const prima = foglio?.prima ?? document.activeElement;
  chiudiFoglio();
  const app = document.getElementById('app');
  app.style.setProperty('--hbarra', `${document.querySelector('.barra').offsetHeight}px`);
  const chiudi = h('button', { type: 'button', class: 'foglio-maniglia', 'aria-label': 'Chiudi', onclick: chiudiFoglio }, h('span', { class: 'altro-maniglia', 'aria-hidden': 'true' }));
  const velo = h('div', { class: 'altro-velo farm-velo', onclick: (e) => { if (e.target === e.currentTarget) chiudiFoglio(); }, onkeydown: (e) => { if (e.key === 'Escape') chiudiFoglio(); } },
    h('div', { class: 'altro-foglio', role: 'dialog', 'aria-label': nome }, chiudi, ...contenuto));
  app.append(velo);
  foglio = { velo, prima };
  chiudi.focus({ preventScroll: true });
}

/**
 * Un mese a tutto schermo, grande da leggere, con il tasto per il PDF.
 * classe: i colori del foglio (vuota: verde farmacie; "ant-rif": viola rifiuti, in stile.css).
 * settimane: elenchi di <li> (classi festa, oggi, passato; dentro ant-data, ant-testo, ant-chiama). dai: consegna il PDF (consegna.js) e ne dice l'esito.
 */
export function apriAnteprima({ sopra, titolo, settimane, avviso, dai, classe = '' }) {
  const parola = h('span', {}, eIos() ? 'Stampa o salva il PDF' : 'Scarica il PDF');
  const scarica = h('button', { type: 'button', class: 'ant-scarica', onclick: () => daPulsante(scarica, parola, dai) }, h('img', { src: 'icone/pdf.svg', alt: '', width: 25, height: 30 }), parola);
  apriFoglio(`${sopra}, ${titolo}`, h('div', { class: `ant ${classe}`.trim() },
    h('header', {}, h('div', {}, h('small', {}, sopra), h('h2', {}, titolo)), h('button', { type: 'button', class: 'ant-chiudi', 'aria-label': 'Chiudi', onclick: chiudiFoglio }, '✕')),
    h('div', { class: 'ant-giorni' }, ...settimane.map((s) => h('ul', {}, ...s)), avviso && h('p', {}, avviso)),
    h('footer', {}, scarica)));
  document.querySelector('.ant .oggi')?.scrollIntoView({ block: 'center' });
}
