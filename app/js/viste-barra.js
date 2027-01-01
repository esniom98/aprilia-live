// Barra in basso, pannello "Sezioni" (nel codice "altro") e tasti in alto (Cerca e Salvate nelle Notizie, Condividi l'app nel menù). La logica è in barra.js.
import { h, icona, ICONE } from './dom.js';
import { SEZIONI_BARRA, tastiBarra, scelteValide } from './barra.js';
import { BIDONE } from './viste-rifiuti.js';
import { CANDELA, TITOLO_RECENTI } from './viste-necrologi.js';
import { CORNETTA } from './viste-numeri.js';
import { AUTOBUS } from './viste-bus.js';
import { URNA } from './viste-elezioni.js';
import { POMPA } from './viste-carburanti.js';
import { apriCondividiApp, condividiPagina, PAGINE_DA_CONDIVIDERE } from './viste-condividi.js';
import { elezioniVisibili } from './elezioni.js';

export const PERCORSI = {
  menu: 'M3 11l9-7 9 7v9h-6v-6H9v6H3z',
  notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  meteo: 'M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.3 3.3 0 0 0 7 18zM16 3v2M20.5 5.5l-1.4 1.4M22 10h-2',
  farmacie: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  rifiuti: BIDONE,
  necrologi: CANDELA,
  numeri: CORNETTA,
  carburanti: POMPA,
  bus: AUTOBUS,
  elezioni: URNA,
  altro: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  cerca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  salvate: 'M6 3h12v18l-6-4-6 4z',
  impostazioni: 'M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-2.8 1.2v.1a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.9l.1-.1a1.7 1.7 0 0 0-1.2-2.8H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1A2 2 0 1 1 7 4.2l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.8 1.2l.1-.1a2 2 0 1 1 2.9 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z' // ingranaggio
};

// le sezioni con l'oggetto realistico in icone/sezioni (le altre mostrano il simbolo)
const OGGETTI = ['notizie', 'meteo', 'farmacie', 'rifiuti', 'bus', 'necrologi', 'numeri', 'carburanti'];

let foglio = null; // il foglio "Altro" quando è aperto
let ultimoCtx = null;

export const altroAperto = () => foglio?.dataset.tipo === 'altro'; // il foglio "Sezioni/Altro" (non quello delle categorie)

/** Chiude il pannello "Sezioni"; dice se c'era qualcosa da chiudere (serve al tasto Indietro). */
export function chiudiAltro() {
  if (!foglio) return false;
  foglio.remove(); foglio = null;
  if (ultimoCtx) disegnaBarra(ultimoCtx);
  return true;
}

export function disegnaBarra(ctx) {
  ultimoCtx = ctx;
  const nav = document.querySelector('.barra');
  const tasti = tastiBarra(ctx.vista, ctx.impostazioni.barra, altroAperto());
  nav.replaceChildren(...tasti.map((t) => {
    const colore = t.tipo === 'sezione' ? `var(--c-${t.id})` : 'var(--attivo)';
    const clic = () => {
      if (t.tipo === 'altro') return altroAperto() ? chiudiAltro() : apriAltro(ctx);
      chiudiAltro();
      return ctx.vai(t.vista);
    };
    return h('button', { type: 'button', class: t.acceso ? 'attiva' : '', 'aria-current': t.acceso && t.tipo !== 'altro' ? 'page' : null, 'aria-expanded': t.tipo === 'altro' ? String(altroAperto()) : null, style: `--col:${colore}`, onclick: clic },
      h('span', { class: 'pastiglia' }, icona(PERCORSI[t.id])), h('span', { class: 'scritta' }, t.nome));
  }));
}
// la sezione Elezioni si offre solo finché è accesa
const sezioniDi = (ctx) => SEZIONI_BARRA.filter((s) => s.id !== 'elezioni' || elezioniVisibili(ctx.elezioni));

function apriAltro(ctx) {
  chiudiAltro();
  const nav = document.querySelector('.barra');
  const app = document.getElementById('app');
  app.style.setProperty('--hbarra', `${nav.offsetHeight}px`);
  const sezioneAttuale = SEZIONI_BARRA.find((s) => s.vista === ctx.vista)?.id;
  if (!['menu', 'cerca', 'salvate', 'impostazioni', 'privacy', 'contatti', 'fonti'].includes(ctx.vista)) app.dataset.scheda = ctx.vista;
  const qui = (id) => (id === sezioneAttuale ? 'page' : null);
  const tessera = (s) => h('button', { type: 'button', class: 'sez-tessera', 'data-sezione': s.id, 'aria-current': qui(s.id), onclick: () => { chiudiAltro(); ctx.vai(s.vista); } },
    OGGETTI.includes(s.id) ? h('img', { src: `icone/sezioni/${s.id}.webp`, alt: '', width: 340, height: 200, draggable: 'false' }) : icona(PERCORSI[s.id]), h('span', {}, s.nome));
  foglio = h('div', { class: 'altro-velo', 'data-tipo': 'altro', onclick: (e) => { if (e.target === e.currentTarget) chiudiAltro(); } },
    h('div', { class: 'altro-foglio', role: 'dialog', 'aria-label': 'Sezioni' },
      h('div', { class: 'altro-maniglia', 'aria-hidden': 'true' }),
      h('div', { class: 'sez-testa' }, h('h2', {}, 'Sezioni'),
        h('button', { type: 'button', class: 'sez-impostazioni', onclick: () => { chiudiAltro(); ctx.vai('impostazioni'); } }, icona(PERCORSI.impostazioni), 'Impostazioni')),
      h('div', { class: 'sez-griglia' }, ...sezioniDi(ctx).map(tessera)),
      h('button', { type: 'button', class: 'sez-condividi', onclick: () => { chiudiAltro(); apriCondividiApp(ctx); } },
        h('span', { class: 'sez-segno' }, icona(ICONE.condividi)), h('span', {}, h('strong', {}, 'Condividi l\'app'), h('small', {}, 'È gratis: mandala ad amici e parenti')))));
  app.append(foglio);
  disegnaBarra(ctx);
}

/** I tasti in alto a destra: lente e segnalibro nelle Notizie, Condividi l'app nel menù (le Impostazioni sono in Sezioni). */
export function tastiTesta(ctx) {
  const tasto = (id, etichetta, vista) => h('button', { type: 'button', class: 'testa-tasto', 'aria-label': etichetta, onclick: () => ctx.vai(vista) }, icona(PERCORSI[id]));
  const invia = (etichetta, onclick, scritta) => h('button', { type: 'button', class: scritta ? 'testa-tasto con-scritta' : 'testa-tasto', 'aria-label': etichetta, onclick }, icona(ICONE.condividi), scritta);
  if (ctx.vista === 'menu') return [invia('Condividi l\'app', () => apriCondividiApp(ctx), 'Condividi')];
  if (ctx.vista === 'home') return [tasto('cerca', 'Cerca nelle notizie', 'cerca'), tasto('salvate', 'Notizie salvate', 'salvate')]; // qui ogni notizia ha già il suo Condividi
  return PAGINE_DA_CONDIVIDERE.includes(ctx.vista) ? [invia('Condividi questa pagina', () => condividiPagina(ctx))] : [];
}

/** Impostazioni > Barra in basso: le sezioni da tenere nella barra (tre). */
export function sceltaBarra(ctx, alterna) {
  const scelte = scelteValide(ctx.impostazioni.barra);
  return sezioniDi(ctx).map((s) => h('button', { type: 'button', class: 'pillola', 'data-fuoco': `barra-${s.id}`, 'aria-pressed': String(scelte.includes(s.id)), onclick: () => ctx.cambiaImpostazioni({ barra: alterna(scelte, s.id) }) }, s.nome));
}
