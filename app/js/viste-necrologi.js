// Schermata "Necrologi": "Nuovi annunci", i funerali giorno per giorno e quelli già svolti, sempre con il link all'annuncio originale. Niente foto, niente testi copiati.
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { adessoAprilia } from './farmacie.js';
import { necrologiValidi, elencoPerGiorno, tuttiRecenti, titoloGiorno, rigaFunerale, rigaMorte, esequieFinite, PAGINA_ANNUNCI, PAGINA_FUNER24, GIORNI_TENUTI } from './necrologi.js';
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

const etaDi = (a) => (Number.isInteger(a.eta) && a.eta > 0 && a.eta < 125 ? `${a.eta} anni` : null);

/**
 * Tutta la riga apre l'annuncio originale. tipo: 'ora' (orario grande e chiesa), 'nuovo' (decesso e quando è il funerale),
 * 'passato' (solo il decesso).
 */
function riga(ctx, a, oggi, minuti, tipo) {
  const eta = etaDi(a);
  const sotto = tipo === 'ora' ? [a.funerale.luogo] : tipo === 'nuovo' ? [rigaMorte(a, oggi), rigaFunerale(a, oggi, minuti)] : [rigaMorte(a, oggi)];
  const voce = [`${a.nome}${eta ? `, ${eta}` : ''}`, tipo === 'ora' ? `Funerale alle ${a.funerale.ora}` : null, ...sotto].filter(Boolean).join('. ');
  return h('button', { type: 'button', class: 'nec-voce', 'aria-label': `${voce}. Leggi l'annuncio`, onclick: () => ctx.apri({ link: a.link }) },
    tipo === 'ora' && h('span', { class: 'nec-ora' }, a.funerale.ora),
    h('span', { class: 'nec-testi' },
      h('strong', {}, a.nome, eta && h('small', {}, ` ${eta}`)),
      ...sotto.map((t, i) => t && h('span', { class: i === 1 ? 'nec-quando' : null }, t))),
    h('span', { class: 'nec-freccia', 'aria-hidden': 'true' }, '›'));
}

const foglio = (...figli) => h('div', { class: 'nec-foglio' }, ...figli);
const titolo = (nome, data) => h('h2', { class: 'nec-titolo' }, nome, data && h('small', {}, ` ${data}`));

// Cerca per nome, senza badare a maiuscole e accenti
const semplice = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function vistaNecrologi(ctx) {
  testaNecrologi(ctx);
  const oggi = oggiIso();
  const minuti = adessoAprilia().minuti;
  const nota = h('p', { class: 'nota' }, `Annunci pubblicati dalle agenzie funebri su Aprilia News. Qui restano ${GIORNI_TENUTI} giorni. L'app non copia testi né foto: toccando un nome si apre la pagina originale.`);
  const tutti = tuttiRecenti(ctx.necrologi, oggi);
  if (!tutti.length) {
    return [h('p', { class: 'vuoto' }, necrologiValidi(ctx.necrologi) ? 'Nessun annuncio recente.' : 'Gli annunci non sono disponibili in questo momento.'), linkFonte(ctx), linkFuner24(ctx), nota];
  }
  const fondo = [linkFonte(ctx), linkFuner24(ctx), nota];

  if (ctx.necCercaAperta) {
    ctx.necCerca ??= '';
    const lista = h('div', { class: 'nec-lista' });
    const mostra = () => {
      const q = semplice(ctx.necCerca).trim();
      const trovati = q ? tutti.filter((a) => semplice(a.nome).includes(q)) : [];
      lista.replaceChildren(...(trovati.length ? [foglio(...trovati.map((a) => riga(ctx, a, oggi, minuti, 'nuovo')))] : [h('p', { class: 'vuoto' }, q ? 'Nessun annuncio con questo nome.' : 'Scrivi un nome o un cognome.')]));
    };
    mostra();
    const chiudi = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Chiudi la ricerca', onclick: () => ctx.cercaNecrologi(false) }, '✕');
    const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca nome', 'aria-label': 'Cerca un annuncio per nome', autocomplete: 'off', value: ctx.necCerca,
      oninput: (e) => { ctx.necCerca = e.target.value; mostra(); } });
    return [h('div', { class: 'cerca-box nec-cerca' }, lente(), campo, chiudi), lista, ...fondo];
  }

  const { nuovi, funerali, daConfermare, svolti } = elencoPerGiorno(ctx.necrologi, oggi, minuti);
  const GRUPPO = 5; // dei funerali già svolti si mostrano i primi, gli altri dietro "Mostra altri"
  const passati = ctx.necTutti ? svolti : svolti.slice(0, GRUPPO);
  return [
    h('p', { class: 'nec-guida' }, "Tocca un nome per leggere l'annuncio."),
    ...(nuovi.length ? [titolo('Nuovi annunci'), foglio(...nuovi.map((a) => riga(ctx, a, oggi, minuti, 'nuovo')))] : []),
    ...funerali.flatMap((g) => [titolo(...titoloGiorno(g.data, oggi)), foglio(...g.annunci.map((a) => riga(ctx, a, oggi, minuti, 'ora')))]),
    ...(daConfermare.length ? [titolo('Funerale da confermare'), foglio(...daConfermare.map((a) => riga(ctx, a, oggi, minuti, 'passato')))] : []),
    ...(svolti.length ? [titolo('Funerali già svolti'), foglio(...passati.map((a) => riga(ctx, a, oggi, minuti, 'passato')),
      svolti.length > passati.length && h('button', { type: 'button', class: 'nec-altri', onclick: () => { ctx.necTutti = true; ctx.ridisegna(); } }, `Mostra altri ${svolti.length - passati.length}`))] : []),
    ...fondo];
}
