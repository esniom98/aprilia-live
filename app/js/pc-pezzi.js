// Versione per computer: i pezzi usati da tutte le pagine (collegamenti, riquadri, simboli, campo di ricerca, finestre).
import { h, icona } from './dom.js';
import { daPulsante } from './consegna.js';
import { urlSicuro } from './logica.js';
import { indirizzo } from './indirizzi.js';
import { copia } from './viste-numeri.js';

export const SEGNI = {
  mappa: 'M12 21s7-6.3 7-11.5a7 7 0 0 0-14 0C5 14.7 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  cerca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  cellulare: 'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM11 18.5h2',
  goccia: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  vento: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7',
  sole: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  luna: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  foglia: 'M5 19C5 9 11 5 20 4c0 9-4 15-12 14M5 20l8-9',
  foglio: 'M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h5M9.5 15.5h5',
  avviso: 'M12 4l9 16H3zM12 10v4.5M12 17.2h.01',
  piedi: 'M13 3.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM12.5 8.5L10 14l3 2.5V21M10.5 13L8 20.5M12.5 8.5L8.5 10.5V13M12.5 8.5l2.5 3 2.5.8',
  qui: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z',
  giornale: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2h-1M7.5 9h6M7.5 12.5h6M7.5 16h4',
  scarica: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  su: 'M12 19V5M6 11l6-6 6 6',
  spunta: 'M5 12.5l4.5 4.5L19 7.5',
  chiudi: 'M6 6l12 12M18 6L6 18'
};
export const segno = (nome) => icona(SEGNI[nome]);

/** Il simbolo del tempo, a linee: giallo se c'è il sole, azzurro la notte e con le nuvole. */
const NUVOLA = 'M7 16.5h10a3.8 3.8 0 0 0 .3-7.6 5.3 5.3 0 0 0-10.2 1.3A3.2 3.2 0 0 0 7 16.5z';
const TEMPO = {
  sereno: SEGNI.sole, notte: SEGNI.luna,
  poco: 'M8 19a3.5 3.5 0 1 1 .5-7 4.8 4.8 0 0 1 9.2 1.3A2.9 2.9 0 0 1 17.2 19zM6 9.5A4 4 0 0 1 13.3 7M9.5 2v1.5M3.5 5l1.1 1.1M2 10h1.5M15.5 5l-1.1 1.1',
  nuvole: 'M7 18h10a4 4 0 0 0 .3-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 18z',
  nebbia: 'M4 8h16M4 12h16M6 16h12M8 20h8M8 4h8',
  pioggia: `${NUVOLA}M8.5 19.5l-.8 2M12.5 19.5l-.8 2M16.5 19.5l-.8 2`,
  neve: `${NUVOLA}M8 20.5h.01M12 20.5h.01M16 20.5h.01M10 22.5h.01M14 22.5h.01`,
  temporale: `${NUVOLA}M12.8 13l-2.6 4.5h3.6L11.2 22`
};
export function tempo(codice, giorno = true) {
  const quale = codice === 0 ? (giorno ? 'sereno' : 'notte') : codice === 1 ? (giorno ? 'poco' : 'notte') : codice === 2 ? (giorno ? 'poco' : 'nuvole') : codice === 45 || codice === 48 ? 'nebbia'
    : codice >= 95 ? 'temporale' : [71, 73, 75, 77, 85, 86].includes(codice) ? 'neve' : codice >= 51 ? 'pioggia' : 'nuvole';
  const s = icona(TEMPO[quale]);
  s.setAttribute('class', `pc-tempo ${quale === 'sereno' || quale === 'poco' ? 'sole' : ''}`.trim());
  return s;
}

/** Collegamento a un'altra pagina: ha un indirizzo vero, così valgono anche il tasto centrale e Indietro. */
export const vai = (vista, attrs, ...figli) => h('a', { href: indirizzo(vista), ...attrs, 'data-vai': vista }, ...figli);

/** Collegamento a un sito esterno, in una scheda nuova. */
export const fuori = (link, attrs, ...figli) => h('a', { ...attrs, href: urlSicuro(link), target: '_blank', rel: 'noopener' }, ...figli);

export const riquadro = (titolo, { aLato, class: classe = '', ...attrs } = {}, ...figli) => h('section', { ...attrs, class: `pc-riquadro ${classe}`.trim(), 'aria-label': titolo },
  h('h2', { class: 'pc-titolo' }, titolo, aLato && h('span', { class: 'pc-lato' }, ...[aLato].flat())), ...figli);

export const pillola = (testo, acceso, azione, fuoco) => h('button', { type: 'button', class: 'pc-pillola', 'aria-pressed': String(!!acceso), 'data-fuoco': fuoco, onclick: azione }, testo);

// Con il mouse una telefonata non parte: il tasto copia il numero. Su uno schermo che si tocca apre il telefono.
const conDito = () => matchMedia('(hover: none)').matches;
export function numero(ctx, tel, leggibile, nome, classe = 'pc-chiama') {
  const dentro = [classe === 'pc-chiama' && segno('telefono'), h('span', {}, leggibile)];
  if (conDito()) return h('a', { class: classe, href: tel, 'aria-label': `Chiama ${nome}: ${leggibile}` }, ...dentro);
  return h('button', { type: 'button', class: classe, title: 'Copia il numero', 'aria-label': `${nome}: ${leggibile}. Copia il numero`,
    onclick: async () => ctx.avviso(await copia(leggibile) ? `Numero copiato: ${leggibile}` : 'Non riesco a copiare il numero') }, ...dentro);
}
export const mappa = (link, nome, testo = 'Mappa') => h('a', { class: `pc-mappa${testo ? '' : ' solo'}`, href: link, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${nome}`, title: 'Apri la mappa' }, segno('mappa'), testo);

/** Campo di ricerca con la ✕ per azzerare. cambia(testo) a ogni lettera. */
export function campo({ id, invito, valore = '', cambia, invio }) {
  const x = h('button', { type: 'button', class: 'pc-azzera', 'aria-label': 'Azzera la ricerca', hidden: !valore, onclick: () => { testo.value = ''; x.hidden = true; cambia(''); testo.focus(); } }, segno('chiudi'));
  const testo = h('input', { type: 'search', id, placeholder: invito, 'aria-label': invito, autocomplete: 'off', spellcheck: 'false', value: valore,
    oninput: () => { x.hidden = !testo.value; cambia(testo.value); }, onkeydown: (e) => { if (e.key === 'Enter' && invio) { e.preventDefault(); invio(testo.value); } } });
  return h('div', { class: 'pc-campo' }, segno('cerca'), testo, x);
}

/** Finestra al centro: si chiude con ✕, con Esc o cliccando fuori. */
export function finestra(titolo, ...figli) {
  const d = h('dialog', { class: 'pc-finestra', 'aria-label': titolo, onclose: () => d.remove(), onclick: (e) => { if (e.target === d) d.close(); } },
    h('div', { class: 'pc-finestra-dentro' }, h('div', { class: 'pc-finestra-testa' }, h('h2', {}, titolo), h('button', { type: 'button', class: 'pc-azzera', 'aria-label': 'Chiudi', onclick: () => d.close() }, segno('chiudi'))), ...figli));
  document.body.append(d);
  d.showModal();
  return d;
}

/** Un pulsante per scaricare il PDF di un mese: il foglio con scritto PDF, cosa c'è dentro e di quando. Dice da solo com'è andata. dai: consegna il file (consegna.js). */
export function tastoPdfMese({ id, scritta, quando }, dai) {
  const sotto = h('small', {}, quando);
  const tasto = h('button', { type: 'button', class: 'pc-pdf', title: `Scarica il PDF: ${quando}`, 'aria-label': `${scritta}, ${quando}: scarica il PDF`, 'data-fuoco': `pdf-${id}`, onclick: () => daPulsante(tasto, sotto, dai) },
    h('img', { src: 'icone/pdf.svg', alt: '', width: 30, height: 36 }), h('span', {}, h('b', {}, scritta), sotto), segno('scarica'));
  return tasto;
}

export const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const nota = (...figli) => h('p', { class: 'pc-nota' }, ...figli);

// ---------- mappa grande di Farmacie e Carburanti ----------

const CENTRO_CITTA = { lat: 41.5925, lon: 12.6535 }, RAGGIO_CENTRO = 2.3; // km
const inCentro = (p) => Math.hypot((p.lat - CENTRO_CITTA.lat) * 111.2, (p.lon - CENTRO_CITTA.lon) * 83.2) <= RAGGIO_CENTRO;
/** Le due inquadrature: tutti i punti dell'elenco, oppure solo quelli in centro. */
export const vistePunti = (punti) => ({ tutta: () => punti().filter((p) => p.lat != null), centro: () => punti().filter((p) => p.lat != null && inCentro(p)) });
/** Lo spazio da lasciare libero intorno ai segnaposto: ci stanno i tasti della mappa. */
export const BORDI_MAPPA = { su: 74, giu: 44, sx: 46, dx: 96 };
/** I tasti "Tutta Aprilia" e "Solo centro": nessuno dei due è acceso dopo che la mappa si è mossa a mano. */
export function tastiViste(stato, viva) {
  const tasto = (id, nome) => h('button', { type: 'button', 'data-vista': id, 'aria-pressed': String(stato.vedi === id), onclick: () => { stato.vedi = id; viva.mostra(); } }, nome);
  const tasti = [tasto('tutta', 'Tutta Aprilia'), tasto('centro', 'Solo centro')];
  const accendi = () => tasti.forEach((t) => t.setAttribute('aria-pressed', String(stato.vedi === t.dataset.vista)));
  viva.dopo = accendi; // a ogni movimento della mappa
  return h('div', { class: 'pc-viste-mappa', role: 'group', 'aria-label': 'Quanta mappa vedere' }, ...tasti);
}
/** Chi è scelto si deve vedere: se la mappa non mostra già tutto, ci si sposta sopra. */
export function versoIlPunto(stato, p) { if (p?.lat != null && stato.vedi !== 'tutta') Object.assign(stato, { centro: { lat: p.lat, lon: p.lon }, vedi: null }); }
