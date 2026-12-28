// Schermata "Elezioni": "I candidati sindaco" (elenco, poi la scheda di ognuno) e le notizie sul voto.
// Stesso formato per tutti; le proposte sono frasi del candidato con fonte e data, mai riassunti nostri.
import { h, icona } from './dom.js';
import { elezioniVisibili, candidatiInOrdine, iniziali, giorno, notizieElezioni } from './elezioni.js';

export const URNA = 'M4 12h16v9H4zM8 16.5h8M9 12V4h6v8';

const TEMI = {
  Comune: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  Sanità: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  Sport: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  Ambiente: 'M5 19c0-9 5-14 15-14 0 10-5 15-14 14zM5 19l8-8',
  Trasparenza: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'
};

export const testaElezioni = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo el-titolo-icona', 'aria-hidden': 'true' }, icona(URNA)), 'Elezioni')]);

const volto = (c) => (c.foto ? h('img', { class: 'el-volto', src: c.foto, alt: '' }) : h('span', { class: 'el-volto', 'aria-hidden': 'true' }, iniziali(c.nome)));
const titolo = (testo, extra) => h('h3', { class: 'el-tit' }, testo, extra);

function riga(ctx, x) {
  return h('button', { type: 'button', class: 'el-news', onclick: () => ctx.apri({ link: x.link }) },
    h('span', {}, h('strong', {}, x.titolo), h('small', {}, [x.fonte, giorno(x.data)].filter(Boolean).join(' · '))), h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'));
}

function elenco(ctx, d) {
  return [
    h('h2', { class: 'el-pagina' }, 'I candidati sindaco'),
    ...candidatiInOrdine(d).map((c) => h('button', { type: 'button', class: 'el-candidato', onclick: () => ctx.apriCandidato(c.id) },
      volto(c), h('span', {}, h('strong', {}, c.nome), h('small', {}, c.lista)), h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›')))
  ];
}

// Le proposte si scorrono di lato; i pallini dicono a quale si è arrivati.
function proposte(ctx, c) {
  if (!c.proposte.length) return [h('p', { class: 'el-vuoto' }, 'Non ha ancora pubblicato proposte.')];
  const carte = c.proposte.map((p) => h('article', { class: 'el-carta' },
    h('span', { class: 'el-tema' }, icona(TEMI[p.tema] ?? URNA), p.tema), h('blockquote', {}, `“${p.frase}”`),
    h('button', { type: 'button', class: 'el-fonte', onclick: () => ctx.apri({ link: p.link }) }, `${p.fonte} ›`)));
  const pallini = carte.map((_, i) => h('i', { class: i === 0 ? 'si' : '' }));
  const pista = h('div', { class: 'el-pista', tabindex: '0', 'aria-label': 'Proposte: scorri di lato' }, ...carte);
  pista.addEventListener('scroll', () => {
    const passo = carte.length > 1 ? carte[1].offsetLeft - carte[0].offsetLeft : 1;
    const fine = pista.scrollLeft >= pista.scrollWidth - pista.clientWidth - 4;
    const i = fine ? carte.length - 1 : Math.round(pista.scrollLeft / (passo || 1));
    pallini.forEach((p, k) => p.classList.toggle('si', k === i));
  }, { passive: true });
  return [pista, carte.length > 1 && h('div', { class: 'el-pallini', 'aria-hidden': 'true' }, ...pallini)];
}

function scheda(ctx, d, c) {
  const sue = notizieElezioni(ctx.elNotizie, d, c.id);
  return [
    h('div', { class: 'el-chi' }, volto(c), h('div', {}, h('h2', {}, c.nome), h('span', {}, `Candidato sindaco · ${c.lista}`))),
    h('p', { class: 'el-partiti' }, 'Con ', h('b', {}, c.partiti.join(', '))),
    titolo('Cosa propone', c.programma
      ? h('button', { type: 'button', class: 'el-stato', onclick: () => ctx.apri({ link: c.programma }) }, 'Leggi il programma ›')
      : h('span', { class: 'el-stato vuoto' }, 'Programma non ancora uscito')),
    ...proposte(ctx, c),
    titolo('Notizie'),
    h('div', { class: 'el-lista' }, sue.length
      ? [riga(ctx, sue[0]), sue.length > 1 && h('button', { type: 'button', class: 'el-tutte', onclick: () => ctx.mostraElezioni('notizie', c.id) }, 'Tutte le sue notizie ›')]
      : h('p', { class: 'el-vuoto' }, 'Ancora nessuna notizia.')),
    c.fonte && h('button', { type: 'button', class: 'el-nota', onclick: () => ctx.apri({ link: c.fonte.link }) }, `Fonte di candidatura e partiti: ${c.fonte.testo} ›`)
  ];
}

function notizie(ctx, d) {
  const chi = d.candidati.find((c) => c.id === ctx.elSolo);
  const voci = notizieElezioni(ctx.elNotizie, d, chi?.id);
  return [
    h('h2', { class: 'el-pagina' }, chi ? `Notizie su ${chi.nome}` : 'Notizie sul voto'),
    chi && h('button', { type: 'button', class: 'pillola el-pillola', onclick: () => ctx.mostraElezioni('notizie') }, 'Mostra tutte'),
    voci.length ? h('div', { class: 'el-lista' }, ...voci.map((x) => riga(ctx, x))) : h('p', { class: 'el-vuoto' }, 'Ancora nessuna notizia.')
  ];
}

export function vistaElezioni(ctx) {
  testaElezioni(ctx);
  const d = ctx.elezioni;
  if (!elezioniVisibili(d)) return [h('p', { class: 'vuoto' }, d === undefined ? 'Carico le informazioni…' : 'La sezione Elezioni non è disponibile.')];
  const viste = h('div', { class: 'segmenti larghi viste-pagina', role: 'group', 'aria-label': 'Che cosa vedere' },
    ...[['candidati', 'Candidati'], ['notizie', 'Notizie']].map(([id, nome]) => h('button', { type: 'button', 'data-fuoco': `el-vista-${id}`, 'aria-pressed': String(ctx.elStrumento === id), onclick: () => ctx.mostraElezioni(id) }, nome)));
  if (ctx.elStrumento === 'notizie') return [viste, notizie(ctx, d)].flat();
  const c = d.candidati.find((x) => x.id === ctx.elCandidato);
  return c ? scheda(ctx, d, c) : [viste, elenco(ctx, d)].flat();
}
