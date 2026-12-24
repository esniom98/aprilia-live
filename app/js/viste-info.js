// Le pagine Privacy, Contatti e Fonti dentro l'app. I testi stanno in pagine-info.js.
import { h, icona } from './dom.js';
import { indirizzo, PAGINE } from './indirizzi.js';
import { contaPossibile } from './conta.js';
import { VISTE_INFO, pezziDi } from './pagine-info.js';

const NOMI = { privacy: 'Privacy', contatti: 'Contatti', fonti: 'Fonti' };

const SEGNI = {
  titolo: 'M4 6h16M4 11h16M4 16h9',
  apri: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  foto: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01',
  ordine: 'M5 20v-6M12 20V9M19 20V4',
  persona: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6',
  scudo: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  luogo: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  errore: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5v5.5M12 16.5h.01',
  togli: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13',
  idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2h5c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
  busta: 'M3 6h18v13H3zM3 7l9 7 9-7'
};
const dominio = (link) => new URL(link).hostname.replace(/^www\./, '');

/** Collegamento a una pagina dell'app, buono sul telefono e sul computer. */
const interno = (ctx, vista, nome) => h('a', { href: indirizzo(vista), onclick: (e) => { e.preventDefault(); e.stopPropagation(); ctx.vai(vista); } }, nome);
const parole = (ctx, testo) => [testo].flat().map((t) => (typeof t === 'string' ? t : t.vista ? interno(ctx, t.vista, t.nome)
  : h('a', { href: t.link, ...(t.link.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' }) }, t.nome)));

const righe = (ctx, voci) => h('dl', { class: 'info-righe' }, voci.map((r) => h('div', {}, h('dt', {}, r.nome), h('dd', {}, parole(ctx, r.testo)))));
const tessera = (t) => [icona(SEGNI[t.segno]), h('strong', {}, t.nome), h('span', {}, t.testo)];

async function copia(ctx, testo) {
  try { await navigator.clipboard.writeText(testo); ctx.avviso('Indirizzo copiato'); } catch { ctx.avviso('Non riesco a copiare l\'indirizzo'); }
}
const riquadroEmail = (ctx, p) => h('div', { class: 'info-email' }, icona(SEGNI.busta), h('strong', {}, p.email),
  h('div', { class: 'info-tasti' }, h('a', { class: 'pulsante info-tasto', href: p.link }, 'Scrivi un\'email'), h('button', { type: 'button', class: 'pulsante info-copia', onclick: () => copia(ctx, p.email) }, 'Copia l\'indirizzo')));

/** L'indice porta al riquadro senza cambiare l'indirizzo della pagina. */
function vaiAlTitolo(i) {
  const el = document.querySelectorAll('.info h2')[i];
  el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  el.focus({ preventScroll: true });
}
const indice = (titoli) => h('nav', { class: 'info-indice', 'aria-label': 'Indice' }, h('ol', {}, titoli.map((t, i) => h('li', {}, h('button', { type: 'button', onclick: () => vaiAlTitolo(i) }, t)))));

/** Accende e spegne le statistiche anonime, come nelle Impostazioni. */
function sceltaStatistiche(ctx) {
  if (!contaPossibile()) return h('p', {}, h('strong', {}, 'Su questo dispositivo sono spente.'));
  return h('div', { class: 'riga info-scelta' }, h('span', { id: 'info-conteggio' }, 'Statistiche anonime'),
    h('button', { type: 'button', class: 'interruttore', 'data-fuoco': 'info-conteggio', role: 'switch', 'aria-checked': String(ctx.impostazioni.conteggio !== false), 'aria-labelledby': 'info-conteggio', onclick: () => ctx.cambiaImpostazioni({ conteggio: ctx.impostazioni.conteggio === false }) }));
}

function pezzo(ctx, p, titoli) {
  if (p.voci) return h('ul', {}, p.voci.map((v) => h('li', {}, parole(ctx, v))));
  if (p.tessere) return h('ul', { class: 'info-tessere' }, p.tessere.map((t) => h('li', {}, t.link ? h('a', { href: t.link }, tessera(t)) : h('div', {}, tessera(t)))));
  if (p.siti) return h('ul', { class: 'info-siti' }, p.siti.map((s) => h('li', {}, h('a', { href: s.link, target: '_blank', rel: 'noopener' }, s.nome, h('small', {}, dominio(s.link))))));
  if (p.righe) return righe(ctx, p.righe);
  if (p.schede) return h('div', { class: 'info-schede' }, p.schede.map((s) => h('section', {}, h('h3', {}, s.nome), righe(ctx, s.righe))));
  if (p.tasto) return h('a', { class: 'pulsante info-tasto', href: p.tasto.link }, p.tasto.nome);
  if (p.email) return riquadroEmail(ctx, p);
  if (p.indice) return indice(titoli);
  if (p.scelta) return sceltaStatistiche(ctx);
  return h('p', {}, parole(ctx, p.testo));
}

function vista(nome, ctx) {
  const pezzi = pezziDi(nome, { giornali: ctx.dati.fonti });
  const titoli = pezzi.filter((p) => p.titolo).map((p) => p.titolo);
  const numeri = pezzi.some((p) => p.indice); // con l'indice i riquadri sono numerati
  const riquadri = [h('section', { class: 'gruppo info' })];
  for (const p of pezzi) {
    if (p.titolo) riquadri.push(h('section', { class: 'gruppo info' }, h('h2', { tabindex: '-1' }, numeri ? `${titoli.indexOf(p.titolo) + 1}. ${p.titolo}` : p.titolo)));
    else riquadri.at(-1).append(pezzo(ctx, p, titoli));
  }
  return [h('h1', { class: 'titolo-vista' }, PAGINE[nome].titolo), ...riquadri,
    h('nav', { class: 'info-altre', 'aria-label': 'Altre pagine' }, VISTE_INFO.filter((v) => v !== nome).map((v) => interno(ctx, v, NOMI[v])))];
}
export const vistaPrivacy = (ctx) => vista('privacy', ctx);
export const vistaContatti = (ctx) => vista('contatti', ctx);
export const vistaFonti = (ctx) => vista('fonti', ctx);

/** Le tre righe in fondo alle Impostazioni. */
export const righeInfo = (ctx) => VISTE_INFO.map((v) => h('button', { type: 'button', class: 'riga-info', onclick: () => ctx.vai(v) }, NOMI[v]));
