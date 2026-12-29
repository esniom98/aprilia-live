// L'elenco "Cosa è cambiato" nella finestra di aggiornamento: le voci le scrive l'admin in dati/versione.json.
import { h, icona, ICONE } from './dom.js';
import { AUTOBUS } from './viste-bus.js';
import { BIDONE } from './viste-rifiuti.js';
import { CANDELA } from './viste-necrologi.js';
import { CORNETTA } from './viste-numeri.js';

const TIPI = { novita: 'Novità', migliorato: 'Migliorato', corretto: 'Corretto' };
export const SIMBOLI_SEZIONI = {
  carburanti: 'M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3.5 21h13M7.5 7h5v4h-5zM15 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3',
  notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  meteo: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  computer: 'M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9 20h6M12 16v4',
  farmacie: 'M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z',
  rifiuti: BIDONE, necrologi: CANDELA, numeri: CORNETTA, trasporti: AUTOBUS
};
const MASSIMO = 5; // di più non si leggono, e il tasto deve restare sullo schermo
export const COLORI = ['blu', 'verde', 'petrolio', 'viola', 'rosso'];

/** Le voci scritte bene (servono etichetta e titolo): quelle sbagliate si saltano, così un errore non rovina la finestra. */
export function vociNovita(lista, massimo = MASSIMO) {
  if (!Array.isArray(lista)) return [];
  return lista.filter((v) => v && Object.hasOwn(TIPI, v.tipo) && typeof v.titolo === 'string' && v.titolo.trim()).slice(0, massimo);
}

const simboloDi = (nome) => (Object.hasOwn(SIMBOLI_SEZIONI, nome ?? '') ? SIMBOLI_SEZIONI[nome] : ICONE.stella);

/** La testata colorata della finestra. */
export const testataNovita = (info, titolo) => h('div', { class: 'nov-testata', 'data-colore': COLORI.includes(info.colore) ? info.colore : 'blu' },
  h('span', { class: 'nov-segno', 'aria-hidden': 'true' }, icona(simboloDi(info.simbolo))),
  h('div', {}, `Versione ${info.versione}`),
  h('h2', { id: 'agg-titolo' }, titolo));

/** L'elenco delle voci, ognuna con il simbolo della sua scheda e l'etichetta colorata. */
export const elencoNovita = (voci) => h('ul', { class: 'nov-voci' }, voci.map((v) => h('li', {},
  h('span', { class: 'nov-simbolo', 'data-sezione': v.sezione, 'aria-hidden': 'true' }, icona(simboloDi(v.sezione))),
  h('div', {}, h('span', { class: `nov-tipo ${v.tipo}` }, TIPI[v.tipo]), h('strong', {}, v.titolo), v.testo && h('span', { class: 'nov-testo' }, v.testo)))));
