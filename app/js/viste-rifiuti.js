// Schermata "Rifiuti": scelta della zona (la prima volta) e poi oggi, domani e i prossimi giorni. Si apre dalla scheda Rifiuti del menù.
import { h, icona, collegamento } from './dom.js';
import { indirizzo } from './indirizzi.js';
import { GLIFI, TIPI, NOMI, ZONE, ECO_SPORTELLO, PAGINA_UFFICIALE, rifiutiValidi, giorniZona, oggiIso, tipoDelGiorno, tipoUsuale, prossimiGiorni, dateDelTipo, avvisoFeste, dataEstesa, nomeGiorno, nomeGiornoBreve, numeroGiorno, giornoEMese, ultimoGiorno, luoghiBrevi } from './rifiuti.js';
import { nomeFesta } from './farmacie.js';
import { nomeMese, settimaneDelMese, preparaPdf } from './pdf-turni.js';
import { mesiPronti, daiPdfRifiuti } from './pdf-rifiuti.js';
import { apriAnteprima } from './anteprima.js';
import { cosaButto } from './viste-rifiuti-butto.js';

export const BIDONE = GLIFI.SR;

/** Tessera colorata con il simbolo del rifiuto. */
export const tessera = (tipo, classe = '') => h('span', { class: `rif-tessera rif-${tipo === '-' ? 'N' : tipo} ${classe}`.trim(), 'aria-hidden': 'true' }, icona(GLIFI[tipo] ?? GLIFI['-']));

const testaRifiuti = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo rif-titolo-icona', 'aria-hidden': 'true' }, icona(BIDONE)), 'Rifiuti')]);
// Riga che si capisce subito che si tocca: simbolo, testo e freccia che esce dall'app (↗ = apre un sito)
const ICONA_PDF = 'M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h5M9.5 15.5h5';
const ICONA_SITO = 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM3.5 12h17M12 3c2.6 2.6 3.6 5.6 3.6 9s-1 6.4-3.6 9c-2.6-2.6-3.6-5.6-3.6-9s1-6.4 3.6-9z';
const rigaLink = (ctx, testo, sotto, link, icona_ = ICONA_SITO) => h('button', { type: 'button', class: 'rif-link', onclick: () => ctx.apri({ link }) },
  h('span', { class: 'rif-link-icona', 'aria-hidden': 'true' }, icona(icona_)),
  h('span', { class: 'rif-link-testi' }, h('strong', {}, testo), sotto && h('small', {}, sotto)),
  h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗'));
const linkSito = (ctx, testo, link = PAGINA_UFFICIALE) => rigaLink(ctx, testo, 'Apre il sito ufficiale', link);

function sceltaZona(ctx, haZona) {
  const attuale = ctx.impostazioni.zonaRifiuti;
  const scegli = (n) => { ctx.scegliZonaRifiuti = false; ctx.cambiaImpostazioni({ zonaRifiuti: n }); };
  return [
    h('h1', { class: 'titolo-vista' }, 'In quale zona abiti?'),
    h('p', { class: 'nota' }, 'Lo scegli una volta sola. La zona resta solo sul tuo telefono.'),
    ...ZONE.map((z) => collegamento(`${indirizzo('rifiuti')}/zona-${z.n}`, { class: 'rif-zona-btn', 'data-fuoco': `zona-${z.n}`, 'aria-current': String(attuale === z.n), 'aria-label': `Zona ${z.n}: ${z.luoghi}` }, () => scegli(z.n),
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

/** L'anteprima del mese: gli stessi giorni del PDF, ma grandi da leggere sul telefono. Da qui si scarica. */
function apriMese(dati, zona, giorno) {
  const oggi = oggiIso();
  const riga = (iso) => {
    const tipo = tipoDelGiorno(dati, zona, iso), niente = tipo === '-', domenica = nomeGiorno(iso) === 'domenica';
    const festa = niente && !domenica, cambia = !niente && tipo !== tipoUsuale(dati, zona, iso);
    const sopra = [iso === oggi && 'Oggi', festa && nomeFesta(iso), cambia && 'Giorno cambiato'].filter(Boolean).join(' · ');
    return h('li', { class: `rif-${niente ? 'N' : tipo}${festa ? ' festa' : ''}${cambia ? ' cambia' : ''}${iso === oggi ? ' oggi' : ''}${iso < oggi ? ' passato' : ''}` },
      h('span', { class: 'ant-data' }, h('small', {}, nomeGiornoBreve(iso)), h('strong', {}, String(numeroGiorno(iso)))),
      h('span', { class: 'ant-testo' }, sopra && h('em', {}, sopra), h('strong', {}, NOMI[tipo])), tessera(tipo));
  };
  apriAnteprima({ classe: 'ant-rif', sopra: 'Raccolta differenziata', titolo: `Zona ${zona} · ${nomeMese(giorno)}`, settimane: settimaneDelMese(giorno).map((s) => s.map(riga)),
    avviso: 'Scioperi e avvisi dell\'ultimo momento sono sul sito di Progetto Ambiente.', dai: () => daiPdfRifiuti(giorno, { dati, zona }) });
}

/** "Calendario Zona 4": un tasto per mese apre l'anteprima. Non c'è se di nessun mese si conoscono tutti i giorni. */
function riquadroMese(dati, zona) {
  const mesi = mesiPronti(dati, zona, oggiIso());
  if (!mesi.length) return null;
  preparaPdf();
  return h('section', { class: 'pdf-turni rif-mese', 'aria-label': `Calendario della zona ${zona}` },
    h('div', { class: 'pdf-testa' }, h('img', { src: 'icone/pdf.svg', alt: '', width: 25, height: 30 }), h('span', {}, h('strong', {}, `Calendario Zona ${zona}`), h('small', {}, 'Tutto il mese, da guardare o scaricare in PDF'))),
    h('div', { class: 'pdf-tasti' }, ...mesi.map(({ giorno, id, quando }) => h('button', { type: 'button', class: 'pdf-tasto', 'data-fuoco': `pdf-${id}`, 'aria-label': `Zona ${zona}, raccolta di ${quando}`, onclick: () => apriMese(dati, zona, giorno) }, quando))));
}

const linguette = (ctx) => h('div', { class: 'segmenti larghi rif-linguette', role: 'group', 'aria-label': 'Che cosa vedere' },
  ...[['calendario', 'Calendario'], ['butto', 'Cosa butto?']].map(([id, nome]) => h('button', { type: 'button', 'data-fuoco': `rif-${id}`, 'aria-pressed': String((ctx.rifScheda ?? 'calendario') === id),
    onclick: () => { Object.assign(ctx, { rifScheda: id, rifCerca: '' }); ctx.ridisegna(); ctx.inCima(); } }, nome)));

export function vistaRifiuti(ctx) {
  testaRifiuti(ctx);
  return [linguette(ctx), ...(ctx.rifScheda === 'butto' ? cosaButto(ctx) : calendarioZona(ctx))];
}

function calendarioZona(ctx) {
  const zona = ctx.impostazioni.zonaRifiuti;
  if (!zona || ctx.scegliZonaRifiuti) return sceltaZona(ctx, !!zona);
  const dati = ctx.rifiuti;
  if (!rifiutiValidi(dati) || !giorniZona(dati, zona)) return nonDisponibile(ctx, 'I giorni di raccolta non sono disponibili in questo momento. Riprova tra poco o guarda il calendario sul sito ufficiale.');
  const oggi = oggiIso();
  const giorni = prossimiGiorni(dati, zona, oggi, 8);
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
  const rigaData = (d) => h('li', { class: 'rif-riga', role: 'group', 'aria-label': `${NOMI[filtro]}: ${d.giorni === 0 ? 'oggi' : d.giorni === 1 ? 'domani' : dataEstesa(d.data)}` },
    h('span', { class: 'rif-giorno', 'aria-hidden': 'true' }, h('b', {}, nomeGiornoBreve(d.data)), ` ${numeroGiorno(d.data)}`),
    tessera(filtro),
    h('span', { class: 'rif-nome', 'aria-hidden': 'true' }, giornoEMese(d.data), h('small', { class: 'rif-tra' }, tra(d.giorni))));
  // un solo filtro in una riga: "Tutti" e un simbolo colorato per ogni rifiuto (il nome si legge nel titolo della lista)
  const chip = (t) => h('button', { type: 'button', class: `rif-filtro${t ? '' : ' testo'}`, 'aria-pressed': String(filtro === t), 'aria-label': t ? `Solo ${NOMI[t].toLowerCase()}` : 'Tutti i rifiuti', onclick: () => { ctx.rifFiltro = t; ctx.ridisegna(); } }, t ? tessera(t, 'mini') : 'Tutti');
  const riga = (g, i) => h('li', { class: `rif-riga${g.tipo === '-' ? ' nessuna' : ''}`, role: 'group', 'aria-label': `${dataEstesa(g.data)}: ${NOMI[g.tipo]}${g.feste ? ', cambiato per le feste' : ''}` },
    h('span', { class: 'rif-giorno', 'aria-hidden': 'true' }, h('b', {}, nomeGiornoBreve(g.data)), ` ${numeroGiorno(g.data)}`),
    tessera(g.tipo),
    h('span', { class: 'rif-nome', 'aria-hidden': 'true' }, NOMI[g.tipo]),
    g.feste && h('span', { class: 'rif-feste', 'aria-hidden': 'true' }, 'FESTE'));
  return [
    h('section', { class: 'rif-zona', 'aria-label': `Zona ${zona}: oggi e domani` }, h('div', { class: 'rif-zonabar' },
      h('h2', { class: 'rif-zona-nome' }, `Zona ${zona}`, h('small', {}, luoghiBrevi(zona))),
      h('button', { type: 'button', class: 'rif-cambia', onclick: () => { ctx.scegliZonaRifiuti = true; ctx.ridisegna(); }, 'aria-label': `Cambia zona: ora è la zona ${zona}` }, 'Cambia')),
    grande(giorni[0].tipo, 'OGGI', giorni[0].data),
    domani && grande(domani.tipo, 'DOMANI', domani.data)),
    riquadroMese(dati, zona),
    h('h2', { class: 'rif-sezione' }, filtro ? `${NOMI[filtro]}: prossime date` : 'I prossimi giorni'),
    h('div', { class: 'rif-filtri', role: 'group', 'aria-label': 'Mostra un solo rifiuto' }, chip(null), ...TIPI.map(chip)),
    h('ul', { class: 'rif-giorni scheda-oggi' }, ...(filtro ? dateDelTipo(dati, zona, oggi, filtro).map(rigaData) : giorni.map(riga))),
    (avviso || cambiati) && h('p', { class: 'avviso-rif' }, h('span', { 'aria-hidden': 'true' }, '⚠'), h('span', {}, avviso && [h('strong', {}, 'Feste: '), avviso, ' '], cambiati && 'Alcuni giorni cambiano: guarda i segni FESTE.')),
    h('h2', { class: 'rif-sezione' }, 'Legenda dei colori'),
    h('div', { class: 'scheda-oggi rif-legenda' }, ...TIPI.map((t) => h('div', { class: 'rif-leg' }, tessera(t), h('span', {}, NOMI[t])))),
    h('section', { class: 'scheda-oggi rif-eco', 'aria-label': 'Eco sportello' },
      h('strong', {}, 'Eco sportello'),
      h('span', { class: 'nota' }, ECO_SPORTELLO.indirizzo),
      h('span', { class: 'nota' }, ECO_SPORTELLO.orari),
      h('span', { class: 'nota' }, ECO_SPORTELLO.nota)),
    pdf && rigaLink(ctx, `Calendario ufficiale · Zona ${zona}`, 'Apre il PDF del Comune', pdf, ICONA_PDF),
    linkSito(ctx, 'Avvisi e novità'),
    h('p', { class: 'nota' }, `Giorni di raccolta dal calendario di Progetto Ambiente${fine ? `, validi fino al ${giornoEMese(fine)}` : ''}. Gli avvisi dell'ultimo momento (scioperi, maltempo) sono sul sito ufficiale.`)
  ].filter(Boolean);
}
