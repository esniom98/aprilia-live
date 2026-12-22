// Schermata "Necrologi": "Ultimi scomparsi" giorno per giorno e "Funerali" in arrivo, sempre con il link all'annuncio originale. Niente foto, niente testi copiati.
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { adessoAprilia } from './farmacie.js';
import { necrologiValidi, perGiornoDecesso, perGiornoFunerale, titoloGiorno, rigaFunerale, esequieFinite, PAGINA_ANNUNCI, PAGINA_FUNER24, GIORNI_TENUTI } from './necrologi.js';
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

// Tutta la riga apre l'annuncio originale. Con `ora` l'orario sta grande a sinistra (pagina Funerali).
function riga(ctx, a, oggi, minuti, conOra) {
  const eta = etaDi(a);
  const prossimo = a.funerale && !esequieFinite(a.funerale, oggi, minuti);
  const quando = rigaFunerale(a, oggi, minuti);
  const luogo = prossimo ? a.funerale.luogo : null;
  return h('button', { type: 'button', class: 'nec-voce', 'aria-label': `${a.nome}${eta ? `, ${eta}` : ''}. ${quando}${luogo ? `, ${luogo}` : ''}. Leggi l'annuncio`, onclick: () => ctx.apri({ link: a.link }) },
    conOra && h('span', { class: 'nec-ora' }, a.funerale.ora),
    h('span', { class: 'nec-testi' },
      h('strong', {}, a.nome, eta && h('small', {}, ` ${eta}`)),
      !conOra && h('span', { class: prossimo ? 'nec-quando' : null }, quando),
      luogo && h('span', {}, luogo)),
    h('span', { class: 'nec-freccia', 'aria-hidden': 'true' }, '›'));
}

function giorno(ctx, g, oggi, minuti, conOra) {
  const [nome, data] = titoloGiorno(g.data, oggi);
  return [h('h3', { class: 'nec-giorno' }, nome, h('small', {}, ` ${data}`)), h('div', { class: 'nec-foglio' }, ...g.annunci.map((a) => riga(ctx, a, oggi, minuti, conOra)))];
}

// Cerca per nome, senza badare a maiuscole e accenti
const semplice = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function vistaNecrologi(ctx) {
  testaNecrologi(ctx);
  const oggi = oggiIso();
  const minuti = adessoAprilia().minuti;
  const nota = h('p', { class: 'nota' }, `Annunci pubblicati dalle agenzie funebri su Aprilia News. Qui restano ${GIORNI_TENUTI} giorni. L'app non copia testi né foto: toccando un nome si apre la pagina originale.`);
  const giorni = perGiornoDecesso(ctx.necrologi, oggi, minuti);
  if (!giorni.length) {
    return [h('p', { class: 'vuoto' }, necrologiValidi(ctx.necrologi) ? 'Nessun annuncio recente.' : 'Gli annunci non sono disponibili in questo momento.'), linkFonte(ctx), linkFuner24(ctx), nota];
  }
  const fondo = [linkFonte(ctx), linkFuner24(ctx), nota];
  if (ctx.necVista === 'funerali' && !ctx.necCercaAperta) {
    const funerali = perGiornoFunerale(ctx.necrologi, oggi, minuti);
    return [h('h2', { class: 'nec-titolo' }, 'Funerali'),
      ...(funerali.length ? funerali.flatMap((g) => giorno(ctx, g, oggi, minuti, true)) : [h('p', { class: 'vuoto' }, 'Nessun funerale in programma tra gli annunci.')]), ...fondo];
  }

  ctx.necCerca ??= '';
  const lista = h('div', { class: 'nec-lista' });
  const GRUPPO = 10; // si mostrano i giorni interi fino ad almeno 10 annunci, gli altri dietro "Mostra i giorni precedenti"
  const mostra = () => {
    const q = ctx.necCercaAperta ? semplice(ctx.necCerca).trim() : '';
    const trovati = q ? giorni.map((g) => ({ ...g, annunci: g.annunci.filter((a) => semplice(a.nome).includes(q)) })).filter((g) => g.annunci.length) : giorni;
    let visti = 0;
    const scelti = q || ctx.necTutti ? trovati : trovati.filter((g) => { const dentro = visti < GRUPPO; visti += g.annunci.length; return dentro; });
    const pezzi = scelti.flatMap((g) => giorno(ctx, g, oggi, minuti, false));
    if (scelti.length < trovati.length) pezzi.push(h('button', { type: 'button', class: 'pulsante secondario nec-altri', onclick: () => { ctx.necTutti = true; mostra(); } }, 'Mostra i giorni precedenti'));
    if (!pezzi.length) pezzi.push(h('p', { class: 'vuoto' }, 'Nessun annuncio con questo nome.'));
    lista.replaceChildren(...pezzi);
  };
  mostra();

  if (ctx.necCercaAperta) {
    const chiudi = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Chiudi la ricerca', onclick: () => ctx.mostraNecrologi('scomparsi') }, '✕');
    const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca nome', 'aria-label': 'Cerca un annuncio per nome', autocomplete: 'off', value: ctx.necCerca,
      oninput: (e) => { ctx.necCerca = e.target.value; mostra(); } });
    return [h('div', { class: 'cerca-box nec-cerca' }, lente(), campo, chiudi), lista, ...fondo];
  }

  const diOggi = perGiornoFunerale(ctx.necrologi, oggi, minuti).find((g) => g.data === oggi)?.annunci.length ?? 0;
  return [
    diOggi > 0 && h('button', { type: 'button', class: 'nec-oggi', onclick: () => ctx.mostraNecrologi('funerali') }, h('span', {}, diOggi === 1 ? "Oggi c'è 1 funerale" : `Oggi ci sono ${diOggi} funerali`), h('span', { 'aria-hidden': 'true' }, '›')),
    h('h2', { class: 'nec-titolo' }, 'Ultimi scomparsi'), lista, ...fondo].filter(Boolean);
}
