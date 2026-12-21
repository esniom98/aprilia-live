// Barra in basso, foglio "Altro" e tasti in alto (Cerca e Salvate nelle Notizie, Impostazioni nel menù). La logica è in barra.js.
import { h, icona } from './dom.js';
import { SEZIONI_BARRA, tastiBarra, scelteValide } from './barra.js';
// Gli strumenti: ogni scheda ha i suoi (barra.js, STRUMENTI). Qui il simbolo e l'azione di ognuno.
import { BIDONE } from './viste-rifiuti.js';
import { CANDELA } from './viste-necrologi.js';
import { CORNETTA } from './viste-numeri.js';
import { AUTOBUS, cercaVicine } from './viste-bus.js';

export const PERCORSI = {
  menu: 'M3 11l9-7 9 7v9h-6v-6H9v6H3z',
  notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  meteo: 'M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.3 3.3 0 0 0 7 18zM16 3v2M20.5 5.5l-1.4 1.4M22 10h-2',
  farmacie: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  rifiuti: BIDONE,
  necrologi: CANDELA,
  numeri: CORNETTA,
  bus: AUTOBUS,
  altro: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  cerca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  salvate: 'M6 3h12v18l-6-4-6 4z',
  impostazioni: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  // strumenti delle schede (il nome è prima della scheda: "oggi" del meteo e dei rifiuti hanno simboli propri)
  top: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.4 9.3l6-.7z',
  categorie: 'M4 6h16M4 12h16M4 18h10',
  turno: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  aperte: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6',
  vicino: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  ore: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  giorni: 'M4 19h16M7 16V10M12 16V6M17 16v-4',
  aria: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7',
  oggi: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  calendario: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2',
  cosa: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v6M14 11v6',
  esequie: 'M12 2.5c1.7 2.1 2.2 3.5 0 5.6-2.2-2.1-1.7-3.5 0-5.6zM8.5 11.5h7V21h-7zM7 21h10',
  decesso: 'M4 6h16v14H4zM4 10h16',
  '112': 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  salute: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  comune: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  fermata: 'M7 3h10v8H7zM12 11v10M9 21h6M10 6h4M10 8.2h4', // palina della fermata
  linee: 'M6 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 16.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 7.5v4a4 4 0 0 0 4 4h6'
};

// Che strumento si è toccato per ultimo (per accendere il tasto); si azzera cambiando pagina.
let ultimo = { vista: null, id: null };

function scorriA(el) {
  if (!el) return;
  const c = document.getElementById('contenuto');
  const fissa = c.querySelector('.farmacie-barra'); // la parte che resta ferma in alto: non deve coprire il punto di arrivo
  const margine = fissa ? fissa.offsetHeight + 8 : 0;
  c.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - margine), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
const sezione = (testo) => [...document.querySelectorAll('#contenuto .rif-sezione, #contenuto .farmacie-sezione')].find((e) => e.textContent.trim().toLowerCase().startsWith(testo));
const inCima = () => document.getElementById('contenuto').scrollTo({ top: 0, behavior: 'smooth' });

// Cosa fa ogni strumento (la pagina c'è già: si va al punto giusto o si usa il comando che ha già).
function usaStrumento(ctx, vista, id) {
  ultimo = { vista, id };
  const q = (sel) => document.querySelector(`#contenuto ${sel}`);
  const azioni = {
    home: { top: () => ctx.vaiAlleNotizie(), categorie: () => apriCategorie(ctx), cerca: () => ctx.vai('cerca') },
    farmacie: { turno: () => inCima(), aperte: () => scorriA(sezione('aperte')), vicino: () => q('.vicino-a-me')?.click() },
    oggi: { ore: () => scorriA(document.querySelectorAll('#contenuto .farmacie-sezione')[0]), giorni: () => scorriA(document.querySelectorAll('#contenuto .farmacie-sezione')[1]), aria: () => scorriA(document.querySelectorAll('#contenuto .farmacie-sezione')[2]) },
    rifiuti: { oggi: () => inCima(), calendario: () => scorriA(q('.rif-riga')?.closest('ul, div') ?? q('.rif-riga')), cosa: () => { const f = q('.rif-filtri'); scorriA(f); f?.querySelector('button')?.focus({ preventScroll: true }); } },
    necrologi: { esequie: () => ctx.impostaOrdineNecrologi('esequie'), decesso: () => ctx.impostaOrdineNecrologi('decesso'), cerca: () => { q('input')?.focus(); inCima(); } },
    numeri: { 112: () => inCima(), salute: () => scorriA(sezione('salute')), comune: () => scorriA(sezione('comune')) },
    bus: { fermata: () => ctx.mostraBus('fermata'), linee: () => ctx.mostraBus('linee'), vicino: () => { ctx.mostraBus('vicino'); cercaVicine(ctx); } }
  };
  azioni[vista]?.[id]?.();
  disegnaBarra(ctx);
}

// Notizie > Categorie: elenco di tutte le categorie in un foglio
function apriCategorie(ctx) {
  chiudiAltro();
  const app = document.getElementById('app');
  app.style.setProperty('--hbarra', `${document.querySelector('.barra').offsetHeight}px`);
  const { ordine, nomi } = ctx.dati.categorie;
  const voci = ['top', ...ordine.filter((c) => c !== 'top')];
  foglio = h('div', { class: 'altro-velo', 'data-tipo': 'categorie', onclick: (e) => { if (e.target === e.currentTarget) chiudiAltro(); } },
    h('div', { class: 'altro-foglio', role: 'dialog', 'aria-label': 'Categorie' }, h('div', { class: 'altro-maniglia', 'aria-hidden': 'true' }), h('h3', {}, 'Categorie'),
      h('div', { class: 'pillole' }, ...voci.map((c) => h('button', { type: 'button', class: 'pillola', 'aria-pressed': String(c === ctx.categoria), onclick: () => { chiudiAltro(); ctx.vaiCategoria(c); } }, c === 'top' ? 'Top' : nomi[c] ?? c)))));
  app.append(foglio);
  disegnaBarra(ctx);
}

let foglio = null; // il foglio "Altro" quando è aperto
let ultimoCtx = null;

export const altroAperto = () => foglio?.dataset.tipo === 'altro'; // il foglio "Sezioni/Altro" (non quello delle categorie)

/** Chiude il foglio "Altro"; dice se c'era qualcosa da chiudere (serve al tasto Indietro). */
export function chiudiAltro() {
  if (!foglio) return false;
  foglio.remove(); foglio = null;
  if (ultimoCtx) disegnaBarra(ultimoCtx);
  return true;
}

export function disegnaBarra(ctx) {
  ultimoCtx = ctx;
  if (ultimo.vista !== ctx.vista) ultimo = { vista: ctx.vista, id: null };
  const nav = document.querySelector('.barra');
  const tasti = tastiBarra(ctx.vista, ctx.impostazioni.barra, altroAperto(), { strumento: ultimo.id, categoriaTop: ctx.categoria === 'top', necOrdine: ctx.necOrdine, busStrumento: ctx.vista === 'bus' && ctx.busScegli && ctx.busStrumento !== 'linee' && ctx.busVicine ? 'vicino' : ctx.busStrumento });
  nav.replaceChildren(...tasti.map((t) => {
    const colore = t.tipo === 'home' || t.id === 'altro' ? 'var(--attivo)' : t.tipo === 'strumento' ? `var(--c-${sezioneDi(ctx.vista)})` : `var(--c-${t.id})`;
    const percorso = t.tipo === 'home' ? PERCORSI.menu : t.tipo === 'strumento' ? (t.id === 'cerca' ? PERCORSI.cerca : ctx.vista === 'oggi' && t.id === 'oggi' ? PERCORSI.oggi : PERCORSI[t.id]) : PERCORSI[t.id];
    const clic = () => {
      if (t.tipo === 'altro') return altroAperto() ? chiudiAltro() : apriAltro(ctx);
      chiudiAltro();
      if (t.tipo === 'strumento') return usaStrumento(ctx, ctx.vista, t.id);
      return ctx.vai(t.vista);
    };
    return h('button', { type: 'button', class: t.acceso ? 'attiva' : '', 'aria-current': t.acceso && t.tipo === 'home' ? 'page' : null, 'aria-pressed': t.tipo === 'strumento' ? String(t.acceso) : null, 'aria-expanded': t.tipo === 'altro' ? String(altroAperto()) : null, style: `--col:${colore}`, onclick: clic },
      h('span', { class: 'pastiglia' }, icona(percorso)), h('span', { class: 'scritta' }, t.nome));
  }));
}
const sezioneDi = (vista) => SEZIONI_BARRA.find((s) => s.vista === vista)?.id ?? 'notizie';

function apriAltro(ctx) {
  chiudiAltro();
  const nav = document.querySelector('.barra');
  const app = document.getElementById('app');
  app.style.setProperty('--hbarra', `${nav.offsetHeight}px`);
  const sezioneAttuale = SEZIONI_BARRA.find((s) => s.vista === ctx.vista)?.id;
  if (!['menu', 'cerca', 'salvate', 'impostazioni'].includes(ctx.vista)) app.dataset.scheda = ctx.vista;
  const tessera = (s) => h('button', { type: 'button', class: `altro-tessera${s.id === sezioneAttuale ? ' attiva' : ''}`, style: `--col:var(--c-${s.id})`, onclick: () => { chiudiAltro(); ctx.vai(s.vista); } },
    h('span', { class: 'simbolo' }, icona(PERCORSI[s.id])), s.nome);
  const riga = (id, testo, vista, nota) => h('button', { type: 'button', class: 'altro-riga', onclick: () => { chiudiAltro(); ctx.vai(vista); } }, icona(PERCORSI[id]), testo, nota && h('small', {}, nota));
  foglio = h('div', { class: 'altro-velo', 'data-tipo': 'altro', onclick: (e) => { if (e.target === e.currentTarget) chiudiAltro(); } },
    h('div', { class: 'altro-foglio', role: 'dialog', 'aria-label': 'Tutte le sezioni' },
      h('div', { class: 'altro-maniglia', 'aria-hidden': 'true' }),
      h('a', { class: 'altro-112', href: 'tel:112' }, h('strong', {}, '112'), h('span', {}, 'Emergenza: apre il telefono, la chiamata parte solo se la fai tu')),
      h('h3', {}, 'Tutte le sezioni'),
      h('div', { class: 'altro-griglia' }, ...SEZIONI_BARRA.map(tessera)),
      h('div', { class: 'altro-righe' }, riga('cerca', 'Cerca nelle notizie', 'cerca'), riga('salvate', 'Notizie salvate', 'salvate'), riga('impostazioni', 'Impostazioni', 'impostazioni', 'testo, colori, barra'))));
  app.append(foglio);
  disegnaBarra(ctx);
}

/** I tasti in alto a destra: lente e segnalibro nelle Notizie, Impostazioni nel menù. */
export function tastiTesta(ctx) {
  const tasto = (id, etichetta, vista) => h('button', { type: 'button', class: 'testa-tasto', 'aria-label': etichetta, onclick: () => ctx.vai(vista) }, icona(PERCORSI[id]));
  if (ctx.vista === 'home') return [tasto('cerca', 'Cerca nelle notizie', 'cerca'), tasto('salvate', 'Notizie salvate', 'salvate')];
  if (ctx.vista === 'menu') return [tasto('impostazioni', 'Impostazioni', 'impostazioni')];
  return [];
}

/** Impostazioni > Barra in basso: le sezioni da tenere nella barra (tre). */
export function sceltaBarra(ctx, alterna) {
  const scelte = scelteValide(ctx.impostazioni.barra);
  return SEZIONI_BARRA.map((s) => h('button', { type: 'button', class: 'pillola', 'data-fuoco': `barra-${s.id}`, 'aria-pressed': String(scelte.includes(s.id)), onclick: () => ctx.cambiaImpostazioni({ barra: alterna(scelte, s.id) }) }, s.nome));
}
