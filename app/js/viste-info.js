// Le pagine Privacy, Contatti e Fonti dentro l'app. I testi stanno in pagine-info.js.
import { h, icona } from './dom.js';
import { indirizzo, PAGINE } from './indirizzi.js';
import { VISTE_INFO, pezziDi } from './pagine-info.js';

const NOMI = { privacy: 'Privacy', contatti: 'Contatti', fonti: 'Fonti' };

const SEGNI = {
  titolo: 'M4 6h16M4 11h16M4 16h9',
  apri: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  foto: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01',
  ordine: 'M5 20v-6M12 20V9M19 20V4'
};
const dominio = (link) => new URL(link).hostname.replace(/^www\./, '');

/** Collegamento a una pagina dell'app, buono sul telefono e sul computer. */
const interno = (ctx, vista, nome) => h('a', { href: indirizzo(vista), onclick: (e) => { e.preventDefault(); e.stopPropagation(); ctx.vai(vista); } }, nome);
const parole = (ctx, testo) => [testo].flat().map((t) => (typeof t === 'string' ? t : t.vista ? interno(ctx, t.vista, t.nome)
  : h('a', { href: t.link, ...(t.link.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' }) }, t.nome)));

const pezzo = (ctx, p) => {
  if (p.titolo) return h('h2', {}, p.titolo);
  if (p.voci) return h('ul', {}, p.voci.map((v) => h('li', {}, parole(ctx, v))));
  if (p.tessere) return h('ul', { class: 'info-tessere' }, p.tessere.map((t) => h('li', {}, icona(SEGNI[t.segno]), h('strong', {}, t.nome), h('span', {}, t.testo))));
  if (p.siti) return h('ul', { class: 'info-siti' }, p.siti.map((s) => h('li', {}, h('a', { href: s.link, target: '_blank', rel: 'noopener' }, s.nome, h('small', {}, dominio(s.link))))));
  if (p.righe) return h('dl', { class: 'info-righe' }, p.righe.map((r) => h('div', {}, h('dt', {}, r.nome), h('dd', {}, parole(ctx, r.testo)))));
  if (p.tasto) return h('a', { class: 'pulsante info-tasto', href: p.tasto.link }, p.tasto.nome);
  return h('p', {}, parole(ctx, p.testo));
};

function vista(nome, ctx) {
  const pezzi = pezziDi(nome, { giornali: ctx.dati.fonti });
  return [h('h1', { class: 'titolo-vista' }, PAGINE[nome].titolo),
    h('section', { class: 'gruppo info' }, pezzi.map((p) => pezzo(ctx, p))),
    h('nav', { class: 'info-altre', 'aria-label': 'Altre pagine' }, VISTE_INFO.filter((v) => v !== nome).map((v) => interno(ctx, v, NOMI[v])))];
}
export const vistaPrivacy = (ctx) => vista('privacy', ctx);
export const vistaContatti = (ctx) => vista('contatti', ctx);
export const vistaFonti = (ctx) => vista('fonti', ctx);

/** Le tre righe in fondo alle Impostazioni. */
export const righeInfo = (ctx) => VISTE_INFO.map((v) => h('button', { type: 'button', class: 'riga-info', onclick: () => ctx.vai(v) }, NOMI[v]));
