// Barra in basso, foglio "Altro" e tasti in alto (Cerca e Salvate nelle Notizie, Impostazioni nel menù). La logica è in barra.js.
import { h, icona } from './dom.js';
import { SEZIONI_BARRA, tastiBarra, scelteValide } from './barra.js';
// Gli strumenti: ogni scheda ha i suoi (barra.js, STRUMENTI). Qui il simbolo e l'azione di ognuno.
import { BIDONE } from './viste-rifiuti.js';
import { CANDELA, TITOLO_RECENTI } from './viste-necrologi.js';
import { CORNETTA } from './viste-numeri.js';
import { AUTOBUS } from './viste-bus.js';
import { URNA } from './viste-elezioni.js';
import { POMPA, usaCarburanti } from './viste-carburanti.js';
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
  prezzi: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.4 9.3l6-.7z',
  mappa: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  bus: AUTOBUS,
  elezioni: URNA,
  candidati: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6',
  voto: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  altro: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  cerca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  salvate: 'M6 3h12v18l-6-4-6 4z',
  impostazioni: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  // strumenti delle schede (il nome è prima della scheda: "oggi" del meteo e dei rifiuti hanno simboli propri)
  top: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.4 9.3l6-.7z',
  categorie: 'M4 6h16M4 12h16M4 18h10',
  turno: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  aperte: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6',
  viaggio: 'M5 12h14M13 6l6 6-6 6',
  fermate: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  vicino: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  ore: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  giorni: 'M4 19h16M7 16V10M12 16V6M17 16v-4',
  aria: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7',
  oggi: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  recenti: CANDELA,
  funerali: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  calendario: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2',
  cosa: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v6M14 11v6',
  '112': 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  salute: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  comune: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  orari: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2'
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
    necrologi: { recenti: () => ctx.cercaNecrologi(false), funerali: () => { ctx.cercaNecrologi(false); scorriA([...document.querySelectorAll('#contenuto .nec-titolo')].find((e) => !e.textContent.startsWith(TITOLO_RECENTI))); }, cerca: () => { ctx.cercaNecrologi(true); q('input')?.focus(); } },
    numeri: { 112: () => inCima(), salute: () => scorriA(sezione('salute')), comune: () => scorriA(sezione('comune')) },
    elezioni: { candidati: () => ctx.mostraElezioni('candidati'), voto: () => ctx.mostraElezioni('notizie') },
    carburanti: { prezzi: () => usaCarburanti(ctx, 'prezzi'), vicino: () => usaCarburanti(ctx, 'vicino'), mappa: () => usaCarburanti(ctx, 'mappa') },
    bus: { viaggio: () => ctx.mostraBus('viaggio'), fermate: () => ctx.mostraBus('fermate') }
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
  const tasti = tastiBarra(ctx.vista, ctx.impostazioni.barra, altroAperto(), { strumento: ultimo.id, categoriaTop: ctx.categoria === 'top', necCercaAperta: ctx.necCercaAperta, busStrumento: ctx.busStrumento, carbModo: ctx.carb?.modo, carbOrdine: ctx.carb?.ordine, elStrumento: ctx.elStrumento });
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
// la sezione Elezioni si offre solo finché è accesa
const sezioniDi = (ctx) => SEZIONI_BARRA.filter((s) => s.id !== 'elezioni' || elezioniVisibili(ctx.elezioni));
const sezioneDi = (vista) => SEZIONI_BARRA.find((s) => s.vista === vista)?.id ?? 'notizie';

function apriAltro(ctx) {
  chiudiAltro();
  const nav = document.querySelector('.barra');
  const app = document.getElementById('app');
  app.style.setProperty('--hbarra', `${nav.offsetHeight}px`);
  const sezioneAttuale = SEZIONI_BARRA.find((s) => s.vista === ctx.vista)?.id;
  if (!['menu', 'cerca', 'salvate', 'impostazioni', 'privacy', 'contatti', 'fonti'].includes(ctx.vista)) app.dataset.scheda = ctx.vista;
  const tessera = (s) => h('button', { type: 'button', class: `altro-tessera${s.id === sezioneAttuale ? ' attiva' : ''}`, style: `--col:var(--c-${s.id})`, onclick: () => { chiudiAltro(); ctx.vai(s.vista); } },
    h('span', { class: 'simbolo' }, icona(PERCORSI[s.id])), s.nome);
  const riga = (id, testo, vista, nota) => h('button', { type: 'button', class: 'altro-riga', onclick: () => { chiudiAltro(); ctx.vai(vista); } }, icona(PERCORSI[id]), testo, nota && h('small', {}, nota));
  foglio = h('div', { class: 'altro-velo', 'data-tipo': 'altro', onclick: (e) => { if (e.target === e.currentTarget) chiudiAltro(); } },
    h('div', { class: 'altro-foglio', role: 'dialog', 'aria-label': 'Tutte le sezioni' },
      h('div', { class: 'altro-maniglia', 'aria-hidden': 'true' }),
      h('a', { class: 'altro-112', href: 'tel:112' }, h('strong', {}, '112'), h('span', {}, 'Emergenza: apre il telefono, la chiamata parte solo se la fai tu')),
      h('h3', {}, 'Tutte le sezioni'),
      h('div', { class: 'altro-griglia' }, ...sezioniDi(ctx).map(tessera)),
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
  return sezioniDi(ctx).map((s) => h('button', { type: 'button', class: 'pillola', 'data-fuoco': `barra-${s.id}`, 'aria-pressed': String(scelte.includes(s.id)), onclick: () => ctx.cambiaImpostazioni({ barra: alterna(scelte, s.id) }) }, s.nome));
}
