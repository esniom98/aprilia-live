// Pezzi comuni alle pagine del pannello. I testi arrivano da siti esterni: si mettono sempre come testo semplice (h).
import { h, icona as disegno } from './app/dom.js';
export { h };

const SEGNI = {
  messaggio: 'M4 10v4h3l8 4V6L7 10zM18 9.5a3.5 3.5 0 0 1 0 5M8 14.5V19h2.5v-3.6',
  pompa: 'M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3.5 21h13M7.5 7h5v4h-5zM15 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3',
  scudo: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM9 12l2 2 4-4', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  fonti: 'M5 19a1 1 0 1 0 0-.1M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16', cerca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  telefono: 'M7 2h10v20H7zM11 18.5h2', grafico: 'M4 20V10m6 10V4m6 16v-7m4 7H2', esci: 'M10 4H4v16h6M14 8l4 4-4 4M18 12H9',
  occhio: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', bene: 'M5 13l4 4L19 7', attenzione: 'M12 4L2.5 20h19zM12 10v4M12 17v.1',
  stella: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', orologio: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  unisci: 'M6 4v4a5 5 0 0 0 5 5h7M6 20v-2a5 5 0 0 1 5-5M15 9l4 4-4 4', lampo: 'M13 3L5 14h6l-1 7 8-11h-6z', etichetta: 'M4 4h8l8 8-8 8-8-8zM8 8v.1',
  altro: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', avanti: 'M9 5l7 7-7 7', chiudi: 'M6 6l12 12M18 6L6 18'
};
export const icona = (nome) => disegno(SEGNI[nome]);
export const stato = (tipo, testo) => h('b', { class: `stato ${tipo}` }, icona(tipo === 'bene' ? 'bene' : 'attenzione'), testo);
export const tasto = (testo, fai, { leggero = false, ...altro } = {}) => h('button', { type: 'button', class: `tasto${leggero ? ' leggero' : ''}`, onclick: fai, ...altro }, testo);
export const levetta = (nome, accesa, cambia) => h('button', { type: 'button', class: 'levetta', role: 'switch', 'aria-checked': String(accesa), 'aria-label': nome, onclick: cambia });
export const campo = (nome, controllo, ...sotto) => h('div', {}, h('label', { class: 'campo' }, h('span', {}, nome), controllo), ...sotto);
export const menu = (voci, scelta, attributi = {}) => h('select', attributi, voci.map(([v, nome]) => h('option', { value: v, selected: v === scelta }, nome)));
export const scelte = (voci, scelta, cambia, nome) => h('div', { class: 'scelte', role: 'group', 'aria-label': nome }, voci.map(([v, testo]) => h('button', { type: 'button', 'aria-pressed': String(v === scelta), onclick: () => cambia(v) }, testo)));
export const testa = (titolo, sotto, ...destra) => h('header', { class: 'testa' }, h('div', {}, h('h1', {}, titolo), ...[sotto].flat().map((s) => (typeof s === 'string' ? h('p', { class: 'sotto' }, s) : s))), ...destra);
export const scheda = (titolo, attributi, ...dentro) => h('section', { ...attributi, class: `scheda ${attributi?.class ?? ''}`.trim(), 'aria-label': titolo }, h('h2', {}, titolo), ...dentro);
export const cifre = (n) => n.toLocaleString('it-IT', { useGrouping: true });
export const numero = (nome, valore, sotto) => h('div', { class: 'scheda numero' }, h('span', {}, nome), h('b', { class: valore === null ? 'spento' : null }, valore === null ? 'Non ancora attivo' : typeof valore === 'number' ? cifre(valore) : valore), sotto && h('small', {}, sotto));

let timer;
/** La frase che compare in basso dopo un salvataggio o un errore. */
export function avviso(testo, male = false, annulla = null) {
  const el = document.getElementById('avviso');
  el.className = male ? 'male' : ''; el.replaceChildren(h('span', {}, testo), ...(annulla ? [h('button', { type: 'button', onclick: () => { el.hidden = true; annulla(); } }, 'Annulla')] : [])); el.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, male || annulla ? 9000 : 5000);
}

const giorno = (opzioni) => (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', ...opzioni });
export const dataLunga = giorno({ day: 'numeric', month: 'long' });
export const dataBreve = giorno({ day: 'numeric', month: 'short' });
export const ora = (iso) => new Date(iso).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: 'numeric', minute: '2-digit' });
