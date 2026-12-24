// Le pagine Privacy, Contatti e Fonti dentro l'app. I testi stanno in pagine-info.js.
import { h } from './dom.js';
import { indirizzo, PAGINE } from './indirizzi.js';
import { VISTE_INFO, pezziDi } from './pagine-info.js';

const NOMI = { privacy: 'Privacy', contatti: 'Contatti', fonti: 'Fonti' };

/** Collegamento a una pagina dell'app, buono sul telefono e sul computer. */
const interno = (ctx, vista, nome) => h('a', { href: indirizzo(vista), onclick: (e) => { e.preventDefault(); e.stopPropagation(); ctx.vai(vista); } }, nome);
const parole = (ctx, testo) => [testo].flat().map((t) => (typeof t === 'string' ? t : t.vista ? interno(ctx, t.vista, t.nome)
  : h('a', { href: t.link, ...(t.link.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' }) }, t.nome)));

function vista(nome, ctx) {
  const pezzi = pezziDi(nome, { giornali: ctx.dati.fonti });
  return [h('h1', { class: 'titolo-vista' }, PAGINE[nome].titolo),
    h('section', { class: 'gruppo info' }, pezzi.map((p) => (p.titolo ? h('h2', {}, p.titolo) : p.voci ? h('ul', {}, p.voci.map((v) => h('li', {}, parole(ctx, v)))) : h('p', {}, parole(ctx, p.testo))))),
    h('nav', { class: 'info-altre', 'aria-label': 'Altre pagine' }, VISTE_INFO.filter((v) => v !== nome).map((v) => interno(ctx, v, NOMI[v])))];
}
export const vistaPrivacy = (ctx) => vista('privacy', ctx);
export const vistaContatti = (ctx) => vista('contatti', ctx);
export const vistaFonti = (ctx) => vista('fonti', ctx);

/** Le tre righe in fondo alle Impostazioni. */
export const righeInfo = (ctx) => VISTE_INFO.map((v) => h('button', { type: 'button', class: 'riga-info', onclick: () => ctx.vai(v) }, NOMI[v]));
