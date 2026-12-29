// Grafici semplici, disegnati senza librerie.
import { h, dataBreve, cifre as it } from './pezzi.js';
const s = (tag, attributi, ...dentro) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attributi)) if (v != null) el.setAttribute(k, v); el.append(...dentro); return el; };

/** Barre orizzontali: [[nome, numero]]. */
export function barre(voci) {
  if (!voci.length) return h('p', { class: 'sotto' }, 'Ancora nessun dato.');
  const massimo = Math.max(...voci.map(([, n]) => n), 1);
  return h('dl', { class: 'barre' }, voci.flatMap(([nome, n]) => [h('dt', {}, nome), h('dd', { 'aria-hidden': 'true' }, s('svg', { viewBox: '0 0 100 18', preserveAspectRatio: 'none' }, s('rect', { width: Math.max(1, (n / massimo) * 100), height: 18 }))), h('dd', {}, it(n))]));
}

/** Il primo numero tondo sopra il massimo, pari: così anche la metà è intera. */
export const tondo = (n) => { const p = 10 ** Math.floor(Math.log10(Math.max(n, 2))); return [2, 4, 6, 8, 10].map((x) => x * p).find((x) => x >= n) ?? 10 * p; };

/** Una linea nel tempo: [[giorno, numero]]. */
export function linea(punti, titolo, larghezza = 900) {
  if (punti.length < 2) return h('p', { class: 'sotto' }, 'Il grafico compare dopo i primi giorni di conteggio.');
  const L = larghezza, A = 260, sx = 52, dx = 26, su = 24, giu = 34, massimo = tondo(Math.max(...punti.map(([, n]) => n)));
  const x = (i) => sx + (i / (punti.length - 1)) * (L - sx - dx), y = (n) => su + (1 - n / massimo) * (A - su - giu);
  const ogni = Math.ceil(punti.length / (L < 700 ? 4 : 7)), ultimo = punti.length - 1;
  return s('svg', { class: 'linea', viewBox: `0 0 ${L} ${A}`, role: 'img', 'aria-label': `${titolo}: da ${it(punti[0][1])} a ${it(punti[ultimo][1])}` },
    ...[0, massimo / 2, massimo].flatMap((n) => [s('line', { class: 'griglia-riga', x1: sx, x2: L - dx, y1: y(n), y2: y(n) }), s('text', { x: sx - 10, y: y(n) + 4, 'text-anchor': 'end' }, it(n))]),
    ...punti.map(([g], i) => ((ultimo - i) % ogni === 0 ? s('text', { x: x(i), y: A - 8, 'text-anchor': i === ultimo ? 'end' : 'middle' }, dataBreve(g)) : '')),
    s('polygon', { class: 'sotto-linea', points: `${sx},${y(0)} ${punti.map(([, n], i) => `${x(i)},${y(n)}`).join(' ')} ${L - dx},${y(0)}` }),
    s('polyline', { points: punti.map(([, n], i) => `${x(i)},${y(n)}`).join(' ') }),
    s('circle', { cx: x(ultimo), cy: y(punti[ultimo][1]), r: 5 }), s('text', { class: 'ultimo', x: x(ultimo), y: y(punti[ultimo][1]) - 12, 'text-anchor': 'end' }, it(punti[ultimo][1])));
}

/** Colonnine senza numeri, per vedere l'andamento. L'ultima è accesa. */
export function colonne(valori, titolo, inizio, fine, alto = 84) {
  const L = 300, massimo = Math.max(...valori, 1), w = (L - (valori.length - 1) * 4) / valori.length;
  return h('div', { class: 'colonne' }, s('svg', { viewBox: `0 0 ${L} ${alto}`, role: 'img', 'aria-label': `${titolo}: massimo ${it(Math.max(...valori))}, adesso ${it(valori.at(-1))}` },
    ...valori.map((n, i) => { const a = Math.max(2, (n / massimo) * alto); return s('rect', { x: i * (w + 4), y: alto - a, width: w, height: a, rx: 2.5, class: i === valori.length - 1 ? 'ultima' : null }); })), h('div', { 'aria-hidden': 'true' }, h('small', {}, inizio), h('small', {}, fine)));
}

/** Una barra divisa in parti: [[colore, numero]]. */
export const parti = (voci, classe = '') => h('div', { class: `divisa ${classe}`.trim(), 'aria-hidden': 'true' }, voci.filter(([, n]) => n > 0).map(([colore, n]) => { const i = h('i', { class: colore }); i.style.flexGrow = n; return i; }));

/** La stessa barra con la legenda sotto: [[nome, numero]]. */
export function divisa(voci) {
  if (!voci.some(([, n]) => n > 0)) return h('p', { class: 'sotto' }, 'Ancora nessun dato.');
  return h('div', {}, parti(voci.map(([, n], i) => [`p${i}`, n])), h('dl', { class: 'legenda' }, voci.flatMap(([nome, n], i) => [h('dt', {}, h('i', { class: `p${i}` }), nome), h('dd', {}, it(n))])));
}
