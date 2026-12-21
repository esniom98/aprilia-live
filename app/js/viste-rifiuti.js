// Schermata "Rifiuti": scelta della zona (la prima volta) e poi oggi, domani e i prossimi giorni. Si apre dalla scheda Rifiuti del menù.
import { h, icona } from './dom.js';
import { TIPI, NOMI, ZONE, ECO_SPORTELLO, PAGINA_UFFICIALE, rifiutiValidi, giorniZona, oggiIso, prossimiGiorni, prossimoPerTipo, dateDelTipo, titoloGruppo, lunediDi, avvisoFeste, dataEstesa, nomeGiorno, nomeGiornoBreve, numeroGiorno, giornoEMese, ultimoGiorno, luoghiBrevi } from './rifiuti.js';

// Un simbolo per rifiuto, scelto per riconoscerlo a colpo d'occhio (e il nome è sempre scritto accanto: il colore da solo non basta).
export const GLIFI = {
  O: 'M12 8c-1.2-1.6-4.8-1.8-6 1.2-1.4 3.6.8 9.8 3.6 9.8 1.2 0 1.7-.7 2.4-.7s1.2.7 2.4.7c2.8 0 5-6.2 3.6-9.8-1.2-3-4.8-2.8-6-1.2zM12 8c0-2 .8-3.4 2.4-4', // mela
  C: 'M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h5M9.5 15.5h5', // foglio
  PM: 'M9.5 3h5M10 3v3l-1.8 2.4V20a1 1 0 0 0 1 1h5.6a1 1 0 0 0 1-1V8.4L14 6V3M8.2 12h7.6M8.2 16h7.6', // bottiglia
  V: 'M8 3.5h8v3H8zM6.5 6.5h11v14a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1zM9.5 11v6', // barattolo
  SR: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v6M14 11v6', // bidone
  '-': 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16zM6.5 6.5l11 11' // cerchio barrato
};
export const BIDONE = GLIFI.SR;

/** Tessera colorata con il simbolo del rifiuto. */
export const tessera = (tipo, classe = '') => h('span', { class: `rif-tessera rif-${tipo === '-' ? 'N' : tipo} ${classe}`.trim(), 'aria-hidden': 'true' }, icona(GLIFI[tipo] ?? GLIFI['-']));

const testaRifiuti = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo rif-titolo-icona', 'aria-hidden': 'true' }, icona(BIDONE)), 'Rifiuti')]);
const linkSito = (ctx, testo, link = PAGINA_UFFICIALE) => h('button', { type: 'button', class: 'pulsante secondario', onclick: () => ctx.apri({ link }) }, testo);

function sceltaZona(ctx, haZona) {
  const attuale = ctx.impostazioni.zonaRifiuti;
  const scegli = (n) => { ctx.scegliZonaRifiuti = false; ctx.cambiaImpostazioni({ zonaRifiuti: n }); };
  return [
    h('h1', { class: 'titolo-vista' }, 'In quale zona abiti?'),
    h('p', { class: 'nota' }, 'Lo scegli una volta sola. La zona resta solo sul tuo telefono.'),
    ...ZONE.map((z) => h('button', { type: 'button', class: 'rif-zona-btn', 'data-fuoco': `zona-${z.n}`, 'aria-pressed': String(attuale === z.n), 'aria-label': `Zona ${z.n}: ${z.luoghi}`, onclick: () => scegli(z.n) },
      h('span', { class: 'rif-zona-num', 'aria-hidden': 'true' }, String(z.n)),
      h('span', { class: 'rif-zona-testi', 'aria-hidden': 'true' }, h('strong', {}, `Zona ${z.n}`), h('span', {}, z.luoghi)),
      h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'))),
    h('p', { class: 'avviso-rif' }, h('span', { 'aria-hidden': 'true' }, '⚠'), 'Non sei sicuro? Nel calendario di questo semestre le zone 1 e 2, 3 e 4, 5 e 6 hanno gli stessi giorni di raccolta.'),
    linkSito(ctx, 'Mappa delle zone sul sito ufficiale'),
    haZona && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { ctx.scegliZonaRifiuti = false; ctx.ridisegna(); } }, 'Annulla')
  ].filter(Boolean);
}

function nonDisponibile(ctx, testo) {
  return [h('p', { class: 'vuoto' }, testo), linkSito(ctx, 'Calendario sul sito ufficiale'), cambiaZona(ctx)];
}
const cambiaZona = (ctx) => h('button', { type: 'button', class: 'nota-link', onclick: () => { ctx.scegliZonaRifiuti = true; ctx.ridisegna(); } }, 'Cambia zona');

function grande(tipo, etichetta, data) {
  const niente = tipo === '-';
  return h('section', { class: `rif-grande rif-${niente ? 'N rif-nessuna' : tipo}`, 'aria-label': `${etichetta}, ${dataEstesa(data)}: ${NOMI[tipo]}` },
    tessera(tipo, 'tess-grande'),
    h('div', { 'aria-hidden': 'true' }, h('span', { class: 'rif-etichetta' }, `${etichetta}, ${nomeGiorno(data)} ${numeroGiorno(data)}`), h('strong', {}, niente ? `${etichetta === 'OGGI' ? 'Oggi' : 'Domani'} non c'è raccolta` : NOMI[tipo]), niente && h('span', { class: 'rif-niente-sotto' }, 'Non esporre nulla')));
}

/** I giorni divisi per settimana (da lunedì a domenica); il primo gruppo parte da oggi. Ogni gruppo ha il titolo con le date. */
function gruppi(giorni, oggi, riga) {
  const per = new Map();
  giorni.forEach((g, i) => { const k = lunediDi(g.data); if (!per.has(k)) per.set(k, []); per.get(k).push([g, i]); });
  const out = [];
  let primo = true;
  for (const lista of per.values()) {
    out.push(h('h3', { class: 'rif-settimana' }, titoloGruppo(lista[0][0].data, lista[lista.length - 1][0].data, primo)));
    out.push(h('ul', { class: 'rif-giorni scheda-oggi' }, ...lista.map(([g, i]) => riga(g, i))));
    primo = false;
  }
  return out;
}

export function vistaRifiuti(ctx) {
  testaRifiuti(ctx);
  const zona = ctx.impostazioni.zonaRifiuti;
  if (!zona || ctx.scegliZonaRifiuti) return sceltaZona(ctx, !!zona);
  const dati = ctx.rifiuti;
  if (!rifiutiValidi(dati) || !giorniZona(dati, zona)) return nonDisponibile(ctx, 'I giorni di raccolta non sono disponibili in questo momento. Riprova tra poco o guarda il calendario sul sito ufficiale.');
  const oggi = oggiIso();
  const giorni = prossimiGiorni(dati, zona, oggi, 14);
  if (!giorni.length) {
    const fine = ultimoGiorno(dati, zona);
    return nonDisponibile(ctx, `Il calendario${fine ? ` arriva fino al ${giornoEMese(fine)}` : ''} e per oggi non c'è nulla di sicuro. Guarda il calendario nuovo sul sito ufficiale.`);
  }
  const domani = giorni[1] ?? null; // prossimiGiorni si ferma al primo giorno sconosciuto
  const avviso = avvisoFeste(dati, zona, oggi);
  const cambiati = giorni.some((g) => g.feste);
  const pdf = dati.zone[String(zona)].pdf;
  const fine = ultimoGiorno(dati, zona);
  const filtro = ctx.rifFiltro && TIPI.includes(ctx.rifFiltro) ? ctx.rifFiltro : null;
  const tra = (n) => (n === 0 ? 'Oggi' : n === 1 ? 'Domani' : `tra ${n} giorni`);
  const rigaData = (d) => h('li', { class: `rif-riga${d.giorni === 0 ? ' oggi' : ''}`, role: 'group', 'aria-label': `${NOMI[filtro]}: ${d.giorni === 0 ? 'oggi' : d.giorni === 1 ? 'domani' : dataEstesa(d.data)}` },
    h('span', { class: 'rif-giorno', 'aria-hidden': 'true' }, h('b', {}, nomeGiornoBreve(d.data)), ` ${numeroGiorno(d.data)}`),
    tessera(filtro),
    h('span', { class: 'rif-nome', 'aria-hidden': 'true' }, giornoEMese(d.data), h('small', { class: 'rif-tra' }, tra(d.giorni))));
  const chip = (t, testo) => h('button', { type: 'button', class: 'rif-filtro', 'aria-pressed': String(filtro === t), onclick: () => { ctx.rifFiltro = t; ctx.ridisegna(); } }, t && tessera(t, 'mini'), testo);
  const perRifiuto = (ctx.rifVista ?? 'giorni') === 'rifiuti';
  const rigaTipo = (p) => {
    const quando = p.giorni === 0 ? 'Oggi' : p.giorni === 1 ? 'Domani' : `${nomeGiorno(p.data)} ${giornoEMese(p.data)}`;
    return h('li', { class: `rif-riga${p.giorni === 0 ? ' oggi' : ''}`, role: 'group', 'aria-label': `${NOMI[p.tipo]}: ${p.giorni === 0 ? 'oggi' : p.giorni === 1 ? 'domani' : dataEstesa(p.data)}` },
      tessera(p.tipo),
      h('span', { class: 'rif-nome', 'aria-hidden': 'true' }, NOMI[p.tipo]),
      h('span', { class: 'rif-quando', 'aria-hidden': 'true' }, quando));
  };
  const riga = (g, i) => h('li', { class: `rif-riga${i === 0 ? ' oggi' : ''}${g.tipo === '-' ? ' nessuna' : ''}`, role: 'group', 'aria-label': `${dataEstesa(g.data)}${i === 0 ? ' (oggi)' : ''}: ${NOMI[g.tipo]}${g.feste ? ', cambiato per le feste' : ''}` },
    h('span', { class: 'rif-giorno', 'aria-hidden': 'true' }, h('b', {}, nomeGiornoBreve(g.data)), ` ${numeroGiorno(g.data)}`),
    tessera(g.tipo),
    h('span', { class: 'rif-nome', 'aria-hidden': 'true' }, NOMI[g.tipo]),
    i === 0 && h('span', { class: 'rif-oggi-et', 'aria-hidden': 'true' }, 'OGGI'),
    g.feste && h('span', { class: 'rif-feste', 'aria-hidden': 'true' }, 'FESTE'));
  return [
    h('div', { class: 'rif-zonabar' },
      h('span', { class: 'rif-chip' }, `Zona ${zona}`, h('small', {}, luoghiBrevi(zona))),
      h('button', { type: 'button', class: 'rif-cambia', onclick: () => { ctx.scegliZonaRifiuti = true; ctx.ridisegna(); }, 'aria-label': `Cambia zona: ora è la zona ${zona}` }, 'Cambia')),
    grande(giorni[0].tipo, 'OGGI', giorni[0].data),
    domani && grande(domani.tipo, 'DOMANI', domani.data),
    h('div', { class: 'rif-sezione-testa' },
      h('h2', { class: 'rif-sezione' }, perRifiuto ? 'Quando passa' : 'I prossimi giorni'),
      h('div', { class: 'segmenti', role: 'group', 'aria-label': 'Come vedere il calendario' },
        ...[['giorni', 'Per giorno'], ['rifiuti', 'Per rifiuto']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String((ctx.rifVista ?? 'giorni') === v), onclick: () => { ctx.rifVista = v; ctx.ridisegna(); } }, t)))),
    !perRifiuto && h('div', { class: 'rif-filtri', role: 'group', 'aria-label': 'Mostra un solo rifiuto' }, chip(null, 'Tutti'), ...TIPI.map((t) => chip(t, NOMI[t]))),
    ...(perRifiuto ? [h('ul', { class: 'rif-giorni scheda-oggi' }, ...prossimoPerTipo(dati, zona, oggi).map(rigaTipo))] : filtro ? [h('ul', { class: 'rif-giorni scheda-oggi' }, ...dateDelTipo(dati, zona, oggi, filtro).map(rigaData))] : gruppi(giorni, oggi, riga)),
    (avviso || cambiati) && h('p', { class: 'avviso-rif' }, h('span', { 'aria-hidden': 'true' }, '⚠'), h('span', {}, avviso && [h('strong', {}, 'Feste: '), avviso, ' '], cambiati && 'Alcuni giorni cambiano: guarda i segni FESTE.')),
    h('h2', { class: 'rif-sezione' }, 'Cosa significano i colori'),
    h('div', { class: 'scheda-oggi rif-legenda' }, ...TIPI.map((t) => h('div', { class: 'rif-leg' }, tessera(t), h('span', {}, NOMI[t])))),
    h('section', { class: 'scheda-oggi rif-eco', 'aria-label': 'Eco sportello' },
      h('strong', {}, 'Eco sportello'),
      h('span', { class: 'nota' }, ECO_SPORTELLO.indirizzo),
      h('span', { class: 'nota' }, ECO_SPORTELLO.orari),
      h('span', { class: 'nota' }, ECO_SPORTELLO.nota)),
    pdf && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => ctx.apri({ link: pdf }) }, `Calendario ufficiale (PDF) · Zona ${zona}`),
    linkSito(ctx, 'Avvisi e novità sul sito ufficiale'),
    h('p', { class: 'nota' }, `Giorni di raccolta dal calendario di Progetto Ambiente${fine ? `, validi fino al ${giornoEMese(fine)}` : ''}. Gli avvisi dell'ultimo momento (scioperi, maltempo) sono sul sito ufficiale.`)
  ].filter(Boolean);
}
