// Schermata "Necrologi": prossime esequie e annunci recenti, sempre con il link all'annuncio originale. Niente foto, niente testi copiati.
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { annunciDi, annunciPerDecesso, ricorrenzeDi, SPIEGA_RICORRENZA, necrologiValidi, testoEsequie, rigaDecesso, quandoEsequie, PAGINA_ANNUNCI, PAGINA_FUNER24, GIORNI_TENUTI } from './necrologi.js';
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
    h('div', { class: 'nec-riga' },
      h('h3', {}, a.nome),
      h('button', { type: 'button', class: 'nec-annuncio', 'aria-label': `Leggi l'annuncio di ${a.nome}`, onclick: () => ctx.apri({ link: a.link }) }, 'Annuncio', h('span', { 'aria-hidden': 'true' }, ' ↗'))),
    h('p', { class: 'nec-decesso' }, rigaDecesso(a)),
    f && h('div', { class: `nec-esequie${f.data === oggi ? ' oggi' : ''}` },
      h('span', { class: 'nec-quando' }, h('span', { class: 'nec-etichetta' }, 'ESEQUIE'), h('strong', {}, testoEsequie(f, oggi))),
      f.luogo && h('span', { class: 'nec-luogo' }, f.luogo)));
}

// Cerca per nome, senza badare a maiuscole e accenti
const semplice = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function vistaNecrologi(ctx) {
  testaNecrologi(ctx);
  const oggi = oggiIso();
  const nota = h('p', { class: 'nota' }, `Annunci pubblicati dalle agenzie funebri su Aprilia News. Qui restano ${GIORNI_TENUTI} giorni. L'app non copia testi né foto: per ogni annuncio si apre la pagina originale.`);
  const { prossime, altri } = annunciDi(ctx.necrologi, oggi);
  if (!necrologiValidi(ctx.necrologi) || (!prossime.length && !altri.length)) {
    return [h('p', { class: 'vuoto' }, necrologiValidi(ctx.necrologi) ? 'Nessun annuncio recente.' : 'Gli annunci non sono disponibili in questo momento.'), linkFonte(ctx), linkFuner24(ctx), nota];
  }
  ctx.necCerca ??= '';
  ctx.necAperti ??= new Set();
  const perDecesso = ctx.necOrdine === 'decesso';
  const lista = h('div', { class: 'nec-lista' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { ctx.necCerca = ''; campo.value = ''; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca nome', 'aria-label': 'Cerca un annuncio per nome', autocomplete: 'off', value: ctx.necCerca,
    oninput: (e) => { ctx.necCerca = e.target.value; mostra(); } });
  // una sola riga: ricerca e, accanto, i due modi di ordinare (a capo solo con il testo molto grande)
  const barra = h('div', { class: 'nec-barra' },
    h('div', { class: 'cerca-box' }, lente(), campo, x),
    h('div', { class: 'nec-ordine', role: 'group', 'aria-label': 'Ordina gli annunci per' },
      ...[['esequie', 'Esequie'], ['decesso', 'Decesso']].map(([k, nome]) => h('button', { type: 'button', 'aria-pressed': String(perDecesso === (k === 'decesso')), onclick: () => { ctx.necOrdine = k; ctx.necTutti = false; ctx.ridisegna(); } }, nome))));
  const GRUPPO = 10; // la pagina non deve diventare lunghissima: si mostrano i primi 10 annunci, gli altri dietro "Mostra altri"
  const gruppoRicorrenze = (g, cercando, q) => {
    const voci = q ? g.voci.filter((r) => semplice(r.nome).includes(q)) : g.voci;
    if (!voci.length) return null;
    const aperto = cercando || ctx.necAperti.has(g.tipo);
    return h('div', { class: 'nec-gruppo' },
      h('button', { type: 'button', class: 'nec-gruppo-testa', 'aria-expanded': String(aperto), onclick: () => { if (ctx.necAperti.has(g.tipo)) ctx.necAperti.delete(g.tipo); else ctx.necAperti.add(g.tipo); mostra(); } },
        h('span', {}, h('strong', {}, g.nome), h('small', {}, ` · ${voci.length} · ${SPIEGA_RICORRENZA[g.tipo]}`)),
        h('span', { class: 'nec-freccia', 'aria-hidden': 'true' }, aperto ? '⌃' : '⌄')),
      aperto && h('ul', { class: 'nec-ricorrenze' }, ...voci.map((r) => h('li', {},
        h('span', {}, r.nome),
        h('button', { type: 'button', class: 'nec-annuncio', 'aria-label': `Leggi l'annuncio di ${r.nome}`, onclick: () => ctx.apri({ link: r.link }) }, 'Annuncio', h('span', { 'aria-hidden': 'true' }, ' ↗'))))));
  };
  const mostra = () => {
    x.hidden = !ctx.necCerca;
    const q = semplice(ctx.necCerca).trim();
    const dentro = (a) => !q || semplice(a.nome).includes(q);
    let spazio = q || ctx.necTutti ? Infinity : GRUPPO; // cercando si vede tutto quello che corrisponde
    const taglia = (l) => { const p = l.slice(0, spazio); spazio -= p.length; return p; };
    const nascosti = [];
    const pezzi = [];
    const blocco = (titolo, l) => { if (!l.length) return; const p = taglia(l); nascosti.push(l.length - p.length); if (p.length) pezzi.push(h('h2', { class: 'rif-sezione' }, titolo), ...p.map((a) => scheda(ctx, a, oggi))); };
    if (perDecesso) blocco('Dal decesso più recente', annunciPerDecesso(ctx.necrologi, oggi).filter(dentro));
    else {
      const p = prossime.filter(dentro), r = altri.filter(dentro);
      blocco('Prossime esequie', p);
      blocco(p.length ? 'Esequie già svolte o non indicate' : 'Annunci recenti', r);
    }
    const resto = nascosti.reduce((a, b) => a + b, 0);
    if (resto > 0) pezzi.push(h('button', { type: 'button', class: 'pulsante secondario nec-altri', onclick: () => { ctx.necTutti = true; mostra(); } }, `Mostra altri ${resto} annunci`));
    const gruppi = ricorrenzeDi(ctx.necrologi).map((g) => gruppoRicorrenze(g, !!q, q)).filter(Boolean);
    if (!pezzi.length && !gruppi.length) pezzi.push(h('p', { class: 'vuoto' }, 'Nessun annuncio con questo nome.'));
    if (gruppi.length) pezzi.push(h('h2', { class: 'rif-sezione' }, 'Ricorrenze'), ...gruppi);
    lista.replaceChildren(...pezzi);
  };
  mostra();
  return [barra, lista, linkFonte(ctx), linkFuner24(ctx), nota];
}
