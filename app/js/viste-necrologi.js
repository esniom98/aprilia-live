// Schermata "Necrologi": prossime esequie e annunci recenti, sempre con il link all'annuncio originale. Niente foto, niente testi copiati.
import { h, icona } from './dom.js';
import { annunciDi, annunciPerDecesso, necrologiValidi, testoEsequie, rigaDecesso, quandoEsequie, PAGINA_ANNUNCI, PAGINA_FUNER24, GIORNI_TENUTI } from './necrologi.js';
import { oggiIso } from './rifiuti.js';

// Una candela accesa: sobria, adatta all'argomento
export const CANDELA = 'M12 2.5c1.700 2.100 2.200 3.500 0 5.600-2.200-2.100-1.700-3.500 0-5.600zM8.500 11.500h7V21h-7zM7 21h10';

export const testaNecrologi = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo nec-titolo-icona', 'aria-hidden': 'true' }, icona(CANDELA)), 'Necrologi')]);

const ICONA_SITO = 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM3.5 12h17M12 3c2.6 2.6 3.6 5.6 3.6 9s-1 6.4-3.6 9c-2.6-2.6-3.6-5.6-3.6-9s1-6.4 3.6-9z';
const linkFonte = (ctx) => h('button', { type: 'button', class: 'rif-link nec-fonte', onclick: () => ctx.apri({ link: PAGINA_ANNUNCI }) },
  h('span', { class: 'rif-link-icona', 'aria-hidden': 'true' }, icona(ICONA_SITO)),
  h('span', { class: 'rif-link-testi' }, h('strong', {}, 'Tutti gli annunci su Aprilia News'), h('small', {}, 'Apre il sito')),
  h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗'));

const linkFuner24 = (ctx) => h('button', { type: 'button', class: 'rif-link nec-fonte', onclick: () => ctx.apri({ link: PAGINA_FUNER24 }) },
  h('span', { class: 'rif-link-icona', 'aria-hidden': 'true' }, icona(ICONA_SITO)),
  h('span', { class: 'rif-link-testi' }, h('strong', {}, 'Annunci su Funer24'), h('small', {}, 'Altri annunci di Aprilia, apre il sito')),
  h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗'));

function scheda(ctx, a, oggi) {
  const f = a.funerale && a.funerale.data >= oggi ? a.funerale : null;
  return h('article', { class: 'nec-scheda', 'aria-label': `${a.nome}. ${rigaDecesso(a)}.${f ? ` Esequie: ${quandoEsequie(f.data, oggi).toLowerCase()} alle ${f.ora}${f.luogo ? `, ${f.luogo}` : ''}.` : ''}` },
    h('h3', {}, a.nome),
    h('p', { class: 'nec-decesso' }, rigaDecesso(a)),
    f && h('div', { class: `nec-esequie${f.data === oggi ? ' oggi' : ''}` },
      h('span', { class: 'nec-etichetta' }, 'ESEQUIE'),
      h('strong', {}, testoEsequie(f, oggi)),
      f.luogo && h('span', { class: 'nec-luogo' }, f.luogo)),
    h('button', { type: 'button', class: 'nec-annuncio', onclick: () => ctx.apri({ link: a.link }) }, 'Leggi l\u2019annuncio', h('span', { 'aria-hidden': 'true' }, ' ↗')));
}

// Due modi di ordinare, sempre scritti: per esequie (le più vicine per prime) o per decesso (il più recente per primo)
const ordine = (ctx) => h('div', { class: 'nec-ordine', role: 'group', 'aria-label': 'Ordina gli annunci' },
  h('span', { class: 'nec-ordine-titolo' }, 'Ordina per'),
  ...[['esequie', 'Esequie'], ['decesso', 'Decesso']].map(([k, nome]) => h('button', { type: 'button', 'aria-pressed': String((ctx.necOrdine ?? 'esequie') === k), onclick: () => { ctx.necOrdine = k; ctx.ridisegna(); } }, nome)));

export function vistaNecrologi(ctx) {
  testaNecrologi(ctx);
  const oggi = oggiIso();
  const { prossime, altri } = annunciDi(ctx.necrologi, oggi);
  const nota = h('p', { class: 'nota' }, `Annunci pubblicati dalle agenzie funebri su Aprilia News. Qui restano ${GIORNI_TENUTI} giorni. L'app non copia testi né foto: per ogni annuncio si apre la pagina originale.`);
  if (!necrologiValidi(ctx.necrologi) || (!prossime.length && !altri.length)) {
    return [h('p', { class: 'vuoto' }, necrologiValidi(ctx.necrologi) ? 'Nessun annuncio recente.' : 'Gli annunci non sono disponibili in questo momento.'), linkFonte(ctx), linkFuner24(ctx), nota];
  }
  if (ctx.necOrdine === 'decesso') {
    return [ordine(ctx), h('h2', { class: 'rif-sezione' }, 'Dal decesso più recente'), ...annunciPerDecesso(ctx.necrologi, oggi).map((a) => scheda(ctx, a, oggi)), linkFonte(ctx), linkFuner24(ctx), nota];
  }
  return [
    ordine(ctx),
    prossime.length > 0 && h('h2', { class: 'rif-sezione' }, 'Prossime esequie'),
    ...prossime.map((a) => scheda(ctx, a, oggi)),
    altri.length > 0 && h('h2', { class: 'rif-sezione' }, prossime.length ? 'Altri annunci (esequie già svolte o non indicate)' : 'Annunci recenti'),
    ...altri.map((a) => scheda(ctx, a, oggi)),
    linkFonte(ctx),
    linkFuner24(ctx),
    nota
  ].filter(Boolean);
}
