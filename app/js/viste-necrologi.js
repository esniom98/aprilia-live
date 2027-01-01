// Schermata "Necrologi": "Ci hanno lasciato di recente" (ultimi 3 giorni), i funerali giorno per giorno e quelli già svolti, sempre con il link all'annuncio originale. Niente foto, niente testi copiati.
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { adessoAprilia } from './farmacie.js';
import { necrologiValidi, elencoPerGiorno, tuttiRecenti, titoloGiorno, giornoDecesso, luogoDiviso, funeraleIniziato, giornoBreve, rigaFunerale, rigaMorte, esequieFinite, PAGINA_ANNUNCI, PAGINA_FANTINI, PAGINA_CAROSI, PAGINA_FUNER24, GIORNI_TENUTI } from './necrologi.js';
import { oggiIso, giornoEMese } from './rifiuti.js';

// Una candela accesa: sobria, adatta all'argomento
export const CANDELA = 'M12 2.5c1.700 2.100 2.200 3.500 0 5.600-2.200-2.100-1.700-3.500 0-5.600zM8.500 11.500h7V21h-7zM7 21h10';

export const testaNecrologi = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo nec-titolo-icona', 'aria-hidden': 'true' }, icona(CANDELA)), 'Necrologi')]);

const ICONA_SITO = 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM3.5 12h17M12 3c2.6 2.6 3.6 5.6 3.6 9s-1 6.4-3.6 9c-2.6-2.6-3.6-5.6-3.6-9s1-6.4 3.6-9z';
const linkSito = (ctx, link, titolo, sotto) => h('button', { type: 'button', class: 'rif-link nec-fonte', onclick: () => ctx.apri({ link }) },
  h('span', { class: 'rif-link-icona', 'aria-hidden': 'true' }, icona(ICONA_SITO)),
  h('span', { class: 'rif-link-testi' }, h('strong', {}, titolo), h('small', {}, sotto)),
  h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗'));
const linkFonti = (ctx) => [
  linkSito(ctx, PAGINA_ANNUNCI, 'Tutti gli annunci su Aprilia News', 'Apre il sito'),
  linkSito(ctx, PAGINA_FANTINI, 'Tutti gli annunci di Fantini Zanettini', 'Apre il sito'),
  linkSito(ctx, PAGINA_CAROSI, 'Tutti gli annunci di Carosi', 'Apre il sito'),
  linkSito(ctx, PAGINA_FUNER24, 'Annunci su Funer24', 'Altri annunci di Aprilia, apre il sito')
];

export const TITOLO_RECENTI = 'Ci hanno lasciato di recente';
const etaDi = (a) => (Number.isInteger(a.eta) && a.eta > 0 && a.eta < 125 ? `${a.eta} anni` : null);

const SEGNAPOSTO = 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z';

/**
 * Tutta la riga apre l'annuncio originale. tipo: 'ora' (orario in evidenza e chiesa), 'recente' (sotto il giorno del decesso: quando è il funerale),
 * 'cerca' (decesso e funerale), 'passato' (decesso e giorno del funerale, senza riquadri).
 */
function riga(ctx, a, oggi, minuti, tipo) {
  const eta = etaDi(a);
  const f = a.funerale;
  const daFare = f && !esequieFinite(f, oggi, minuti);
  const [chiesa, zona] = luogoDiviso(f?.luogo);
  const iniziato = tipo === 'ora' && funeraleIniziato(f, oggi, minuti);
  const passato = f && !daFare ? `Funerale svolto il ${giornoEMese(f.data)}` : 'Funerale da confermare';
  const quando = daFare ? rigaFunerale(a, oggi, minuti) : passato;
  const morte = tipo === 'passato' || tipo === 'cerca' || (tipo === 'recente' && !a.decesso?.data) ? rigaMorte(a, oggi) : null;
  const voce = [`${a.nome}${eta ? `, ${eta}` : ''}`, morte, tipo === 'ora' ? `Funerale alle ${f.ora}${iniziato ? ', già iniziato' : ''}` : quando, tipo === 'ora' ? f.luogo : null].filter(Boolean).join('. ');
  return h('button', { type: 'button', class: `nec-voce nec-riga-${tipo}`, 'aria-label': `${voce}. Leggi l'annuncio`, onclick: () => ctx.apri({ link: a.link }) },
    tipo === 'ora' && h('span', { class: 'nec-ora' }, f.ora, iniziato && h('small', {}, 'iniziato')),
    tipo === 'recente' && h('span', { class: 'nec-candela', 'aria-hidden': 'true' }, icona(CANDELA)),
    h('span', { class: 'nec-testi' },
      h('strong', {}, a.nome, eta && h('small', {}, ` ${eta}`)),
      morte && h('span', {}, morte),
      tipo === 'ora' && chiesa && h('span', {}, chiesa),
      tipo === 'ora' && zona && h('span', { class: 'nec-zona' }, icona(SEGNAPOSTO), zona),
      tipo !== 'ora' && h('span', { class: daFare ? 'nec-quando' : null }, quando)),
    h('span', { class: 'nec-freccia', 'aria-hidden': 'true' }, '›'));
}

// Tasti per scegliere il giorno dei funerali: "Tutti" e i soli giorni che ne hanno (con uno solo non servono)
function sceltaGiorno(ctx, gruppi, scelto, oggi) {
  if (gruppi.length < 2) return null;
  const tasto = (data, nome, quanti) => h('button', { type: 'button', class: 'nec-giorno-tasto', 'data-fuoco': `giorno-${data ?? 'tutti'}`, 'aria-pressed': String(scelto === data),
    onclick: () => { ctx.necGiorno = data; ctx.ridisegna(); document.querySelector(`[data-fuoco="giorno-${data ?? 'tutti'}"]`)?.focus({ preventScroll: true }); } }, nome, h('small', {}, ` ${quanti}`));
  return h('div', { class: 'nec-scelta', role: 'group', 'aria-label': 'Scegli il giorno del funerale' },
    tasto(null, 'Tutti', gruppi.reduce((n, g) => n + g.annunci.length, 0)), ...gruppi.map((g) => tasto(g.data, giornoBreve(g.data, oggi), g.annunci.length)));
}

const foglio = (...figli) => h('div', { class: 'nec-foglio' }, ...figli);
const giorno = (nome, data) => h('h3', { class: 'nec-giorno' }, nome, h('small', {}, ` ${data}`));
const titolo = (nome, data) => h('h2', { class: 'nec-titolo' }, nome, data && h('small', {}, ` ${data}`));

// Cerca per nome, senza badare a maiuscole e accenti
const semplice = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function vistaNecrologi(ctx) {
  testaNecrologi(ctx);
  const oggi = oggiIso();
  const minuti = adessoAprilia().minuti;
  const nota = h('p', { class: 'nota' }, `Annunci pubblicati dalle agenzie funebri su Aprilia News e sui siti di Fantini Zanettini e Carosi Funeral Service. Qui restano ${GIORNI_TENUTI} giorni. Carosi non indica la data del decesso: vale il giorno dell'annuncio. L'app non copia testi né foto: toccando un nome si apre la pagina originale.`);
  const tutti = tuttiRecenti(ctx.necrologi, oggi);
  if (!tutti.length) {
    return [h('p', { class: 'vuoto' }, necrologiValidi(ctx.necrologi) ? 'Nessun annuncio recente.' : 'Gli annunci non sono disponibili in questo momento.'), ...linkFonti(ctx), nota];
  }
  const fondo = [...linkFonti(ctx), nota];

  if (ctx.necCercaAperta) {
    ctx.necCerca ??= '';
    const lista = h('div', { class: 'nec-lista' });
    const mostra = () => {
      const q = semplice(ctx.necCerca).trim();
      const trovati = q ? tutti.filter((a) => semplice(a.nome).includes(q)) : [];
      lista.replaceChildren(...(trovati.length ? [foglio(...trovati.map((a) => riga(ctx, a, oggi, minuti, 'cerca')))] : [h('p', { class: 'vuoto' }, q ? 'Nessun annuncio con questo nome.' : 'Scrivi un nome o un cognome.')]));
    };
    mostra();
    const chiudi = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Chiudi la ricerca', onclick: () => ctx.cercaNecrologi(false) }, '✕');
    const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca nome', 'aria-label': 'Cerca un annuncio per nome', autocomplete: 'off', value: ctx.necCerca,
      oninput: (e) => { ctx.necCerca = e.target.value; mostra(); } });
    return [h('div', { class: 'cerca-box nec-cerca' }, lente(), campo, chiudi), lista, ...fondo];
  }

  const { recenti, funerali, daConfermare, svolti } = elencoPerGiorno(ctx.necrologi, oggi, minuti);
  const GRUPPO = 5; // dei funerali già svolti si mostrano i primi, gli altri dietro "Mostra altri"
  const passati = ctx.necTutti ? svolti : svolti.slice(0, GRUPPO);
  const giornoScelto = funerali.length > 1 && funerali.some((g) => g.data === ctx.necGiorno) ? ctx.necGiorno : null; // un giorno ormai passato torna a "Tutti"
  return [
    h('button', { type: 'button', class: 'turno-link nec-cerca-tasto', onclick: () => { ctx.cercaNecrologi(true); document.querySelector('#contenuto .nec-cerca input')?.focus(); } }, lente(), h('span', {}, 'Cerca un nome')),
    h('p', { class: 'nec-guida' }, "Tocca un nome per leggere l'annuncio."),
    ...(recenti.length ? [titolo(TITOLO_RECENTI), foglio(...recenti.flatMap((g) => [giorno(...giornoDecesso(g.data, oggi)), ...g.annunci.map((a) => riga(ctx, a, oggi, minuti, 'recente'))]))] : []),
    ...(funerali.length ? [titolo('Prossimi funerali'), ...[sceltaGiorno(ctx, funerali, giornoScelto, oggi)].filter(Boolean)] : []),
    ...funerali.filter((g) => !giornoScelto || g.data === giornoScelto).flatMap((g) => [foglio(giorno(...titoloGiorno(g.data, oggi)), ...g.annunci.map((a) => riga(ctx, a, oggi, minuti, 'ora')))]),
    ...(daConfermare.length ? [titolo('Funerale da confermare'), foglio(...daConfermare.map((a) => riga(ctx, a, oggi, minuti, 'passato')))] : []),
    ...(svolti.length ? [titolo('Funerali già svolti'), foglio(...passati.map((a) => riga(ctx, a, oggi, minuti, 'passato')),
      svolti.length > passati.length && h('button', { type: 'button', class: 'nec-altri', onclick: () => { ctx.necTutti = true; ctx.ridisegna(); } }, `Mostra altri ${svolti.length - passati.length}`))] : []),
    ...fondo];
}
