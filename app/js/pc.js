// Versione per computer (schermi larghi almeno 1024 punti): menù in alto, fascia colorata della sezione, pagina, piè di pagina.
// main.js carica questo file solo quando serve: sul telefono non cambia niente. Lo stile è in css/pc.css.
import { h, icona } from './dom.js';
import { descrizioneMeteo, meteoValido } from './meteo.js';
import { chiudiFoglio } from './viste.js';
import { elezioniVisibili } from './elezioni.js';
import { INDIRIZZO_APP } from './config.js';
import { titoloPagina } from './indirizzi.js';
import { home, notizie, cerca } from './pc-home.js';
import { farmacie, rifiuti, meteo, necrologi, numeri } from './pc-servizi.js';
import { trasporti } from './pc-bus.js';
import { vai, segno, tempo, finestra, nota, SEGNI } from './pc-pezzi.js';

const PAGINE = { menu: home, home: notizie, farmacie, rifiuti, oggi: meteo, necrologi, numeri, bus: trasporti, cerca };
// Le pagine uguali al telefono (Salvate, Impostazioni, Elezioni, Privacy, Contatti, Fonti): dentro la cornice del computer, in una colonna
const SEMPLICI = { salvate: 'Notizie salvate', impostazioni: 'Impostazioni', elezioni: 'Elezioni comunali', privacy: 'Informativa sulla privacy', contatti: 'Contatti', fonti: 'Fonti' };
const MENU = [['home', 'Notizie'], ['farmacie', 'Farmacie'], ['bus', 'Trasporti'], ['rifiuti', 'Rifiuti'], ['oggi', 'Meteo'], ['necrologi', 'Necrologi'], ['numeri', 'Numeri utili']];

const marchio = () => vai('menu', { class: 'pc-logo', 'aria-label': 'Aprilia Live, pagina iniziale' }, 'Aprilia', h('span', {}, 'LIVE'));
const accese = (ctx) => MENU.concat(elezioniVisibili(ctx.elezioni) ? [['elezioni', 'Elezioni']] : []);

/** Come mettere Aprilia Live sul telefono. L'app da scaricare (APK) non c'è ancora: per ora si aggiunge dal browser. */
function sulTelefono() {
  const passi = (nome, ...righe) => h('div', {}, h('h3', {}, nome), h('ol', {}, ...righe.map((r) => h('li', {}, r))));
  finestra('Aprilia Live sul telefono', h('div', { class: 'pc-telefono' }, h('img', { src: 'icone/qr.svg', width: 190, height: 190, alt: `Codice da inquadrare: apre ${INDIRIZZO_APP}` }),
    h('div', {}, h('p', {}, 'Inquadra il codice con la fotocamera del telefono, oppure scrivi questo indirizzo nel browser:'), h('p', { class: 'pc-indirizzo' }, INDIRIZZO_APP.replace(/^https:\/\/|\/$/g, '')))),
  h('div', { class: 'pc-due uguali' }, passi('Android', 'Apri la pagina con Chrome', 'Tocca i tre puntini in alto a destra', 'Tocca "Installa app"'), passi('iPhone', 'Apri la pagina con Safari', 'Tocca Condividi, il quadrato con la freccia', 'Tocca "Aggiungi alla schermata Home"')),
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
  const categoria = (c, nome) => vai('home', { onclick: () => { ctx.categoria = c; if (ctx.vista === 'home') { ctx.ridisegna(); document.getElementById('contenuto').scrollTop = 0; } } }, nome);
  const gruppo = (nome, ...voci) => h('div', {}, h('b', {}, nome), ...voci);
  return h('footer', { class: 'pc-piede' }, h('div', {}, marchio(), h('p', {}, 'Tutto sulla città di Aprilia')),
    gruppo('Servizi', vai('farmacie', {}, 'Farmacia di turno'), vai('rifiuti', {}, 'Calendario rifiuti'), vai('bus', {}, 'Autobus e treni'), vai('oggi', {}, 'Meteo')),
    gruppo('Notizie', categoria('cronaca', 'Cronaca'), categoria('politica', 'Politica'), categoria('sport', 'Sport'), vai('salvate', {}, 'Notizie salvate')),
    gruppo('Aprilia Live', vai('impostazioni', {}, 'Impostazioni, colori e testo'), h('button', { type: 'button', onclick: sulTelefono }, 'App sul telefono'), vai('fonti', {}, 'Fonti'), vai('contatti', {}, 'Contatti'), vai('privacy', {}, 'Privacy'), h('p', {}, 'Gli articoli sono dei rispettivi giornali.')));
}

/** I pezzi della pagina da mettere in #contenuto; aggiorna anche il menù in alto e il titolo della scheda. */
export function disegnaPc(ctx, vistaTelefono) {
  // sul dominio la pagina appena aperta ha già il suo titolo, più preciso ("Calendario rifiuti Aprilia, zona 3")
  const titoloGiusto = ctx.pcVista === ctx.vista || (!ctx.pcVista && !location.hash && document.querySelector('meta[name="al-pagine"]'));
  if (ctx.pcVista !== ctx.vista) Object.assign(ctx, { pcVista: ctx.vista, pcCercaNotizie: '', pcCercaNec: '', ...(ctx.vista !== 'farmacie' && { pcFarmacie: null }), ...(ctx.vista !== 'rifiuti' && { pcOggetto: '' }) });
  const p = PAGINE[ctx.vista] ? PAGINE[ctx.vista](ctx) : { titolo: SEMPLICI[ctx.vista], id: 'notizie', corpo: [h('div', { class: 'pc-riga-sola' }, ...vistaTelefono(ctx))] };
  let testa = document.getElementById('pc-testa');
  if (!testa) { testa = h('header', { id: 'pc-testa' }); document.getElementById('contenuto').before(testa); }
  const fuoco = testa.contains(document.activeElement) ? document.activeElement.getAttribute('href') : null;
  testa.replaceChildren(...testata(ctx));
  if (fuoco) testa.querySelector(`[href="${fuoco}"]`)?.focus({ preventScroll: true });
  document.getElementById('app').dataset.fascia = p.id;
  if (!titoloGiusto) document.title = titoloPagina(ctx.vista);
  return [p.testa ? h('div', { class: 'pc-fascia' }, p.testa) : h('div', { class: 'pc-fascia' }, h('div', { class: 'pc-fascia-dentro' }, h('div', {}, h('h1', {}, p.titolo), p.sotto && h('p', {}, p.sotto)), p.destra)),
    h('div', { class: 'pc-corpo' }, ...p.corpo.flat().filter(Boolean),
      ctx.vista === 'menu' && h('section', { class: 'pc-riquadro pc-porta', 'aria-label': 'Sul telefono' }, h('span', { class: 'pc-bollo lime', 'aria-hidden': 'true' }, icona(SEGNI.cellulare)), h('div', { class: 'pc-testi' }, h('b', {}, 'Porta Aprilia Live sul telefono'), h('span', { class: 'pc-sotto' }, 'Un\'icona nella schermata Home, per Android e iPhone. Gratis e senza pubblicità.')), h('button', { type: 'button', class: 'pc-bottone', onclick: sulTelefono }, 'Come si fa')),
      piede(ctx))];
}

// Esc chiude i pannelli (fonti di una notizia, dettagli di un giorno) come la ✕
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiFoglio(); });
