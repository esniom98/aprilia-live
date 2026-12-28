// Il sito per computer: menù in alto, fascia colorata della sezione, pagina, piè di pagina. Lo stile è in css/pc.css.
// Lo usano sito.js nel browser e sito/computer.mjs, che scrive le pagine già disegnate.
import { h, icona } from './dom.js';
import { descrizioneMeteo, meteoValido } from './meteo.js';
import { elezioniVisibili } from './elezioni.js';
import { INDIRIZZO_APP } from './config.js';
import { PAGINA_SCARICA } from './viste-installa.js';
import { indirizzo } from './indirizzi.js';
import { home, notizie, cerca } from './pc-home.js';
import { rifiuti, meteo, necrologi, numeri, carburanti } from './pc-servizi.js';
import { farmacie } from './pc-farmacie.js';
import { trasporti } from './pc-bus.js';
import { vai, segno, tempo, finestra, nota, SEGNI } from './pc-pezzi.js';

const PAGINE = { menu: home, home: notizie, farmacie, rifiuti, oggi: meteo, necrologi, numeri, carburanti, bus: trasporti, cerca };
// Le pagine uguali al telefono (Salvate, Impostazioni, Elezioni, Privacy, Contatti, Fonti): dentro la cornice del computer, in una colonna
const SEMPLICI = { salvate: 'Notizie salvate', impostazioni: 'Impostazioni', elezioni: 'Elezioni comunali', privacy: 'Informativa sulla privacy', contatti: 'Contatti', fonti: 'Fonti' };
const MENU = [['home', 'Notizie'], ['farmacie', 'Farmacie'], ['bus', 'Trasporti'], ['rifiuti', 'Rifiuti'], ['oggi', 'Meteo'], ['necrologi', 'Necrologi'], ['numeri', 'Numeri utili'], ['carburanti', 'Carburanti']];

const marchio = () => vai('menu', { class: 'pc-logo', 'aria-label': 'Aprilia Live, pagina iniziale' }, 'Aprilia', h('span', {}, 'LIVE'));
const accese = (ctx) => MENU.concat(elezioniVisibili(ctx.elezioni) ? [['elezioni', 'Elezioni']] : []);

/** Come mettere Aprilia Live sul telefono: il codice apre scarica/, che mostra i passi giusti per quel telefono. */
function sulTelefono() {
  finestra('Aprilia Live sul telefono', h('div', { class: 'pc-telefono' }, h('img', { src: 'icone/qr.svg', width: 190, height: 190, alt: `Codice da inquadrare: apre ${INDIRIZZO_APP}${PAGINA_SCARICA}` }),
    h('div', {}, h('p', {}, 'Inquadra il codice con la fotocamera del telefono: trovi il tasto per installarla su Android e i passi per iPhone.'), h('p', {}, 'Oppure scrivi questo indirizzo nel browser del telefono:'),
      h('p', { class: 'pc-indirizzo' }, `${INDIRIZZO_APP}${PAGINA_SCARICA}`.replace(/^https:\/\/|\/$/g, '')))),
  nota('È gratis e senza pubblicità.'));
}
const tastoTelefono = () => h('button', { type: 'button', class: 'pc-bottone', 'aria-label': 'App sul telefono', onclick: sulTelefono }, segno('cellulare'), h('span', {}, 'App sul telefono'));

/** Il menù in alto: resta fermo mentre la pagina scorre. */
function testata(ctx) {
  const m = meteoValido(ctx.meteo) ? ctx.meteo.adesso : null;
  return [marchio(), h('nav', { 'aria-label': 'Sezioni' }, ...accese(ctx).map(([v, nome]) => vai(v, { 'aria-current': ctx.vista === v ? 'page' : null }, nome))),
    ctx.vista !== 'menu' && vai('cerca', { class: 'pc-tondo', 'aria-label': 'Cerca', title: 'Cerca', 'aria-current': ctx.vista === 'cerca' ? 'page' : null }, segno('cerca')),
    m && ctx.vista !== 'menu' && vai('oggi', { class: 'pc-gradi', 'aria-label': `Meteo: ${m.temp} gradi, ${descrizioneMeteo(m.codice, m.giorno).testo}` }, tempo(m.codice, m.giorno), `${m.temp}°`),
    tastoTelefono()].filter(Boolean);
}

function piede(ctx) {
  const categoria = (c, nome) => vai('home', { href: `${indirizzo('home')}/${c}` }, nome);
  const gruppo = (nome, ...voci) => h('div', {}, h('b', {}, nome), ...voci);
  return h('footer', { class: 'pc-piede' }, h('div', {}, marchio(), h('p', {}, 'Tutto sulla città di Aprilia')),
    gruppo('Servizi', vai('farmacie', {}, 'Farmacia di turno'), vai('rifiuti', {}, 'Calendario rifiuti'), vai('bus', {}, 'Autobus e treni'), vai('carburanti', {}, 'Prezzi carburanti'), vai('oggi', {}, 'Meteo')),
    gruppo('Notizie', categoria('cronaca', 'Cronaca'), categoria('politica', 'Politica'), categoria('sport', 'Sport'), vai('salvate', {}, 'Notizie salvate')),
    gruppo('Aprilia Live', vai('impostazioni', {}, 'Impostazioni, colori e testo'), h('button', { type: 'button', onclick: sulTelefono }, 'App sul telefono'), vai('fonti', {}, 'Fonti'), vai('contatti', {}, 'Contatti'), vai('privacy', {}, 'Privacy'), h('p', {}, 'Gli articoli sono dei rispettivi giornali.')));
}

/** Una pagina intera: { fascia, testata, pagina }. Il telefono presta le pagine a una colonna (vistaTelefono). */
export function componi(ctx, vistaTelefono) {
  if (ctx.pcVista !== ctx.vista) Object.assign(ctx, { pcVista: ctx.vista, pcCercaNotizie: '', pcCercaNec: '', ...(ctx.vista !== 'farmacie' && { pcFarmacie: null }), ...(ctx.vista !== 'rifiuti' && { pcOggetto: '' }) });
  const p = PAGINE[ctx.vista] ? PAGINE[ctx.vista](ctx) : { titolo: SEMPLICI[ctx.vista], id: 'notizie', corpo: [h('div', { class: 'pc-riga-sola' }, ...vistaTelefono(ctx))] };
  return { fascia: p.id, testata: testata(ctx), pagina: [p.testa ? h('div', { class: 'pc-fascia' }, p.testa) : h('div', { class: 'pc-fascia' }, h('div', { class: 'pc-fascia-dentro' }, h('div', {}, h('h1', {}, p.titolo), p.sotto && h('p', {}, p.sotto)), p.destra)),
    h('div', { class: 'pc-corpo' }, ...p.corpo.flat().filter(Boolean),
      ctx.vista === 'menu' && h('section', { class: 'pc-riquadro pc-porta', 'aria-label': 'Sul telefono' }, h('span', { class: 'pc-bollo lime', 'aria-hidden': 'true' }, icona(SEGNI.cellulare)), h('div', { class: 'pc-testi' }, h('b', {}, 'Porta Aprilia Live sul telefono'), h('span', { class: 'pc-sotto' }, 'Un\'icona nella schermata Home, per Android e iPhone. Gratis e senza pubblicità.')), h('button', { type: 'button', class: 'pc-bottone', onclick: sulTelefono }, 'Come si fa')),
      piede(ctx))] };
}
