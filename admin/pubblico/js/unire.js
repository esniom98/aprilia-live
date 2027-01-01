// Unire le notizie: le proposte della scheda "Da unire" e la scelta a mano dall'elenco.
import { h, icona, campo, menu, tasto, avviso } from './pezzi.js';
import { salva } from './dati.js';
import { titoloLeggibile, tempoFa, urlSicuro } from './app/logica.js';

export const fonti = (n) => (n.altreFonti.length ? `${n.fonte} +${n.altreFonti.length}` : n.fonte);
export const foto = (n) => (urlSicuro(n.immagine) ? h('img', { src: urlSicuro(n.immagine), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() }) : false);
export const spunta = (si) => h('span', { class: 'spunta', 'aria-hidden': 'true' }, si && icona('bene'));

/** Manda l'unione. 'fuori' sono quelle proposte insieme e lasciate senza spunta: non si propongono più con queste. */
async function manda(ctx, scelte, titolo, categoria, fuori = []) {
  const ok = await salva('unisci', { storie: scelte.map((n) => n.ids.slice(0, 40)), principale: titolo.id, categoria, diverse: fuori.map((n) => n.id), nome: titoloLeggibile(titolo) }, `${scelte.length} notizie diventano una. Nell'app arriva tra pochi minuti`, ctx.ridisegna);
  if (ok) ctx.unione = null;
  ctx.ridisegna();
}

function gruppo(ctx, { chiave, voci }) {
  const memoria = (ctx.spunte ??= new Map());
  const s = memoria.get(chiave) ?? { si: new Set(voci.filter((v) => v.si).map((v) => v.notizia.id)), titolo: null };
  memoria.set(chiave, s);
  const notizie = voci.map((v) => v.notizia), el = h('section', { class: 'scheda gruppo', 'aria-label': 'Notizie simili' });
  const disegna = () => {
    const scelte = notizie.filter((n) => s.si.has(n.id)), titolo = scelte.find((n) => n.id === s.titolo) ?? scelte[0];
    const blocca = () => el.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    el.replaceChildren(h('h2', {}, 'Sembrano la stessa notizia'),
      ...notizie.map((n) => {
        const si = s.si.has(n.id), nome = titoloLeggibile(n);
        return h('div', { class: `voce${si ? '' : ' fuori'}` },
          h('button', { type: 'button', class: 'riga', role: 'checkbox', 'aria-checked': String(si), onclick: () => { if (si) s.si.delete(n.id); else s.si.add(n.id); disegna(); } }, spunta(si), h('span', { class: 'testi' }, h('b', {}, nome), h('small', {}, `${fonti(n)} · ${tempoFa(n.data)}`)), foto(n)),
          h('div', { class: 'sotto-voce' }, n === titolo ? h('span', { class: 'resta' }, 'Titolo che resta') : si && h('button', { type: 'button', class: 'testo-tasto', 'aria-label': `Tieni questo titolo: ${nome}`, onclick: () => { s.titolo = n.id; disegna(); } }, 'Tieni questo titolo'),
            h('a', { class: 'testo-tasto', href: urlSicuro(n.link), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Leggi ${nome}` }, 'Leggi ↗')));
      }),
      h('div', { class: 'file' },
        tasto(scelte.length < 2 ? 'Unisci' : `Unisci ${scelte.length} notizie`, () => { blocca(); manda(ctx, scelte, titolo, null, notizie.filter((n) => !s.si.has(n.id))); }, { disabled: scelte.length < 2 }),
        tasto('Sono diverse', async () => { blocca(); await salva('diverse', { ids: notizie.map((n) => n.id), nome: titoloLeggibile(notizie[0]) }, 'Non le propongo più insieme', ctx.ridisegna); ctx.ridisegna(); }, { leggero: true })));
  };
  disegna();
  return el;
}

export const proposte = (ctx) => (ctx.gruppi.length ? h('div', { class: 'gruppi' }, ctx.gruppi.map((g) => gruppo(ctx, g)))
  : h('section', { class: 'scheda' }, h('p', { class: 'vuoto' }, 'Nessuna notizia da unire. Se ne vedi due uguali, tocca "Scegli da unire" e spuntale tu.')));

/** La barra in basso mentre si spuntano le notizie. */
export const barraScelte = (ctx) => h('div', { class: 'barra-scelte', role: 'status' }, h('span', {}, ctx.unione.ids.size === 1 ? '1 scelta' : `${ctx.unione.ids.size} scelte`),
  tasto('Annulla', () => { ctx.unione = null; ctx.ridisegna(); }, { leggero: true }),
  tasto('Avanti', () => { ctx.unione.conferma = true; ctx.ridisegna(); scrollTo(0, 0); }, { disabled: ctx.unione.ids.size < 2 }));

/** Ultimo passo dell'unione a mano: il titolo che resta e la categoria. */
export function conferma(ctx) {
  const u = ctx.unione, scelte = ctx.notizie.filter((n) => u.ids.has(n.id)), categorie = ctx.dati.notizie.categorie;
  if (scelte.length < 2) { u.conferma = false; avviso('Scegli almeno due notizie', true); return null; }
  const titolo = scelte.find((n) => n.id === u.titolo) ?? scelte[0], giornali = new Set(scelte.flatMap((n) => [n.fonte, ...n.altreFonti.map((f) => f.fonte)])).size;
  const categoria = menu([['', 'Falla scegliere al programma'], ...categorie.ordine.map((c) => [c, categorie.nomi[c]])], u.categoria ?? '', { onchange: (e) => { u.categoria = e.target.value; } });
  return [
    h('div', { class: 'scheda elenco', role: 'radiogroup', 'aria-label': 'Titolo che resta' }, scelte.map((n) => h('button', { type: 'button', class: 'riga notizia', role: 'radio', 'aria-checked': String(n === titolo), onclick: () => { u.titolo = n.id; ctx.ridisegna(); } }, spunta(n === titolo), h('span', { class: 'testi' }, h('b', {}, titoloLeggibile(n)), h('small', {}, fonti(n))), foto(n)))),
    h('div', { class: 'scheda piena modulo conferma' }, campo('Categoria', categoria), h('p', { class: 'sotto' }, `${giornali} giornali sotto la stessa notizia`),
      h('div', { class: 'file' }, tasto(`Unisci ${scelte.length} notizie`, (e) => { e.target.disabled = true; manda(ctx, scelte, titolo, u.categoria || null); }), tasto('Indietro', () => { u.conferma = false; ctx.ridisegna(); }, { leggero: true })))
  ];
}
