// Avvio dell'app del telefono (il sito per computer parte da sito.js): carica le notizie, disegna le schermate, gestisce stile e tema, salvate e aggiornamenti.
import { h, collegamento, seCambiaLarghezza } from './dom.js';
import { URL_NOTIZIE, URL_METEO, URL_FARMACIE, URL_TURNO, URL_CALENDARIO, URL_COSA_BUTTO, URL_RIFIUTI, URL_NECROLOGI, URL_NUMERI, URL_CARBURANTI, URL_RETI, URL_ELEZIONI, URL_ELEZIONI_NOTIZIE, MINUTI_RICONTROLLO } from './config.js';
import { scaricaJson } from './dati.js';
import { impostazioni as memImp, salvate as memSalvate, cache, cacheMeteo, cacheFarmacie, cacheRifiuti, cacheTurno, cacheCalendario, cacheNecrologi, cacheNumeri, cacheCarburanti, cacheReti, cacheElezioni, cacheElNotizie, pannello } from './memoria.js';
import { meteoValido } from './meteo.js';
import { ordineSchede, urlSicuro, storiaDelLink, oraAggiornamento, categoriaVicina, datiFermi, datiPiuVecchi } from './logica.js';
import { indirizzo, leggiIndirizzo, paginaNostra } from './indirizzi.js';
import { attivaTira } from './tira.js';
import { attivaIndietro } from './indietro.js';
import { attivaScorrimento } from './scorri.js';
import { vistaHome, vistaCerca, vistaSalvate, vistaOggi, chiudiFoglio } from './viste.js';
import { vistaImpostazioni } from './viste-impostazioni.js';
import { vistaFarmacie, statoPaginaFarmacie } from './viste-farmacie.js';
import { chiudiFoglio as chiudiFoglioBasso } from './anteprima.js';
import { vistaMenu } from './viste-menu.js';
import { vistaRifiuti } from './viste-rifiuti.js';
import { vistaNecrologi } from './viste-necrologi.js';
import { necrologiValidi } from './necrologi.js';
import { disegnaBarra, chiudiAltro, tastiTesta } from './viste-barra.js';
import { vistaNumeri } from './viste-numeri.js';
import { numeriValidi } from './numeri.js';
import { vistaCarburanti, statoCarburanti } from './viste-carburanti.js';
import { carburantiValidi } from './carburanti.js';
import { vistaBus, indietroBus, statoBus } from './viste-bus.js';
import { busValidi, unisciReti } from './bus.js';
import { chiudiMappa } from './mappa.js';
import { vistaElezioni } from './viste-elezioni.js';
import { elezioniValide } from './elezioni.js';
import { rifiutiValidi, cosaButtoValido, oggiIso } from './rifiuti.js';
import { farmacieValide } from './farmacie.js';
import { controllaAggiornamento } from './aggiornamento.js';
import { controllaMessaggio, chiudiMessaggio } from './viste-messaggi.js';
import { applicaTema } from './stili.js';
import { VISTE_INFO } from './pagine-info.js';
import { condividi, comandoArticolo, condivideDallArticolo } from './condividi.js';
import { vistaPrivacy, vistaContatti, vistaFonti } from './viste-info.js';
import { attivaConteggio, seguiScelta, contaScheda, contaArticolo } from './conta.js';

const $ = (id) => document.getElementById(id);
const contenuto = $('contenuto');

const ctx = {
  dati: { storie: [], categorie: { ordine: [], nomi: {} }, ultimora: null, aggiornato: null },
  meteo: null,
  rifiuti: null,
  cosaButto: undefined, rifScheda: 'calendario', // undefined = non ancora caricato; null = non disponibile
  necrologi: null,
  numeri: null,
  carburanti: undefined, // undefined = non ancora caricati; null = non disponibili
  carb: statoCarburanti(),
  bus: undefined, // undefined = non ancora caricato; null = non disponibile
  busStrumento: 'viaggio', // 'viaggio' | 'fermate'
  busStato: statoBus(),
  elezioni: undefined, // undefined = non ancora caricate
  elNotizie: null,
  elStrumento: 'candidati', // 'candidati' | 'notizie'
  elCandidato: null, // la scheda aperta
  elSolo: null, // notizie di un solo candidato
  scegliZonaRifiuti: false,
  farmacie: null,
  farmacieErrore: false,
  impPagina: null, // la pagina aperta dentro le Impostazioni (viste-impostazioni.js)
  daImpostazioni: false, // Privacy, Contatti o Fonti aperte da lì: ‹ ci riporta
  vista: 'menu', // si apre sul menù (o sulle notizie, se l'utente lo sceglie nelle Impostazioni)
  categoria: 'top',
  ricerca: '',
  impostazioni: memImp.leggi(),
  salvate: memSalvate.leggi(),
  apri(storia) { apriArticolo(storia.link, storia); },
  async condividi(storia) {
    const esito = await condividi(storia);
    if (esito === 'copiata') mostraAvviso('Link copiato: incollalo dove vuoi');
    else if (esito === 'errore') mostraAvviso('Non riesco a condividere');
  },
  alternaSalvata(storia) { const ora = memSalvate.alterna(storia); ctx.salvate = memSalvate.leggi(); return ora; },
  cambiaImpostazioni(parziale) {
    // il tasto appena toccato resta "a fuoco" anche dopo il ridisegno (importante per chi usa il lettore di schermo)
    const fuoco = document.activeElement?.dataset?.fuoco;
    ctx.impostazioni = { ...ctx.impostazioni, ...parziale };
    memImp.scrivi(ctx.impostazioni);
    if ('conteggio' in parziale) seguiScelta(parziale.conteggio, ctx.vista);
    applicaTema(ctx.impostazioni);
    disegna();
    if (fuoco) contenuto.querySelector(`[data-fuoco="${fuoco}"]`)?.focus({ preventScroll: true });
  },
  ridisegna: () => disegna(),
  avviso: (testo) => mostraAvviso(testo),
  vai: (vista) => (vista === 'home' ? vaiAllaHomeTop() : vista === 'menu' ? vaiAlMenu() : vai(vista)),
  vaiAlleNotizie: () => vaiAllaHomeTop(),
  vaiCategoria: (c) => cambiaCategoria(c),
  mostraBus(strumento) { Object.assign(ctx, { busStrumento: strumento, busStato: { ...statoBus(), posizione: ctx.busStato.posizione } }); disegna(); contenuto.scrollTop = 0; },
  mostraElezioni(strumento, solo = null) { Object.assign(ctx, { elStrumento: strumento, elCandidato: null, elSolo: solo }); disegna(); contenuto.scrollTop = 0; },
  apriCandidato(id) { ctx.elCandidato = id; disegna(); contenuto.scrollTop = 0; },
  apriImpostazione(pagina) { ctx.impPagina = pagina; disegna(); contenuto.scrollTop = 0; },
  cercaNecrologi(aperta) { Object.assign(ctx, { necCercaAperta: aperta, necCerca: '' }); disegna(); contenuto.scrollTop = 0; },
  caricaFarmacie: () => caricaFarmacie(),
  caricaCosaButto: () => caricaCosaButto(),
  inCima() { contenuto.scrollTop = 0; },
  avvisa: (testo) => mostraAvviso(testo),
  apriCalendario(giorno) { Object.assign(ctx.statoFarmacie ??= statoPaginaFarmacie(), { vista: 'calendario', giorno }); disegna(); contenuto.scrollTop = 0; },
  testaFarmacie(nodi) { const el = $('testa-farmacie'); el.replaceChildren(...nodi); el.hidden = !nodi.length; }, // titolo delle pagine (Farmacie, Meteo, Rifiuti) e data del menù stanno in alto, accanto ad Aprilia LIVE
};

// Articolo originale: nell'app Android si apre nel browser integrato, su iPhone nella finestra di Safari dentro l'app.
function apriArticolo(link, storia = null) {
  const url = urlSicuro(link);
  if (!url) return;
  contaArticolo(link, ctx.dati.storie, storia);
  const browser = window.Capacitor?.Plugins?.Browser;
  if (condivideDallArticolo()) location.href = comandoArticolo(url, storiaDelLink(link, ctx.dati));
  else if (browser) browser.open({ url, presentationStyle: 'fullscreen' });
  else window.open(url, '_blank', 'noopener');
}

// La striscia si ridisegna solo se le notizie cambiano: cambiando scheda non riparte da capo.
// Il giro è doppio (la stessa serie due volte) così scorre continuo, senza vuoti, e si ripete.
let firmaUltimaOra = '';
const PIXEL_AL_SECONDO = 55;
function disegnaUltimaOra() {
  const box = $('ultimora');
  const u = ctx.dati.ultimora;
  const elenco = (u?.elenco?.length ? u.elenco : u?.titolo ? [u] : []).filter((x) => x.titolo);
  const nomi = ctx.dati.categorie.nomi ?? {};
  const parti = (x) => {
    const cat = x.categoria ?? ctx.dati.storie.find((s) => s.id === x.storiaId)?.categoria;
    return [nomi[cat], x.data && oraAggiornamento(x.data)];
  };
  const etichetta = (x) => parti(x).filter(Boolean).join(' · ');
  const firma = JSON.stringify(elenco.map((x) => [x.titolo, x.link, etichetta(x)]));
  // la striscia si vede solo nella Home
  if (ctx.vista !== 'home') { box.hidden = true; return; }
  if (firma === firmaUltimaOra && box.isConnected && box.childElementCount) { box.hidden = false; return; }
  firmaUltimaOra = firma;
  if (!elenco.length) { box.hidden = true; box.replaceChildren(); return; }
  const serie = (nascosta) => h('span', { class: 'serie', 'aria-hidden': nascosta ? 'true' : null },
    ...elenco.map((x) => h(x.link ? 'button' : 'span', { type: x.link ? 'button' : null, class: 'voce', tabindex: nascosta ? '-1' : null, onclick: x.link ? () => apriArticolo(x.link) : null },
      etichetta(x) && h('span', { class: 'meta' }, ...(([c, o]) => [c && h('span', { class: 'cat' }, c), c && o && h('span', { class: 'punto' }, '·'), o && h('span', { class: 'ora' }, o)].filter(Boolean))(parti(x))), x.titolo)));
  const testo = h('span', { class: 'testo' }, serie(false), serie(true));
  box.hidden = false;
  box.replaceChildren(h('span', { class: 'etichetta' }, h('span', { class: 'puntino' }), "ULTIM'ORA"), h('span', { class: 'corsa' }, testo));
  // all'inizio la striscia parte da metà larghezza, poi il giro è continuo senza buchi
  const meta = Math.round(box.querySelector('.corsa').clientWidth / 2);
  testo.style.setProperty('--meta', `${meta}px`);
  const giro = Math.max(10, Math.round(testo.scrollWidth / 2 / PIXEL_AL_SECONDO));
  const entrata = Math.max(1, +(meta / PIXEL_AL_SECONDO).toFixed(1));
  testo.style.animation = `entra ${entrata}s linear 1 both, scorri ${giro}s linear ${entrata}s infinite`;
}

const SEZIONI = ['home', 'oggi', 'farmacie', 'rifiuti', 'bus', 'elezioni', 'necrologi', 'numeri', 'carburanti']; // le pagine che si aprono dal menù
const schedeAttuali = () => ordineSchede(ctx.dati.categorie, ctx.impostazioni.preferite, ctx.dati.storie);

function disegnaSchede() {
  const nav = $('schede');
  nav.hidden = ctx.vista !== 'home';
  if (nav.hidden) return;
  const ordine = schedeAttuali();
  if (ctx.dati.storie.length && !ordine.includes(ctx.categoria)) ctx.categoria = 'top';
  nav.replaceChildren(...ordine.map((c) => collegamento(c === 'top' ? indirizzo('home') : `${indirizzo('home')}/${c}`, { class: 'scheda-btn', 'aria-current': String(c === ctx.categoria) }, () => cambiaCategoria(c),
    c === 'top' ? [h('span', { class: 'coppa-top', 'aria-hidden': 'true' }, '🏆'), 'Top'] : ctx.dati.categorie.nomi[c] ?? c)));
  // la scheda attiva resta sempre visibile al centro del menu
  const attiva = nav.querySelector('[aria-current="true"]');
  if (attiva) nav.scrollLeft = attiva.offsetLeft - (nav.clientWidth - attiva.offsetWidth) / 2;
}

// Cambio di categoria toccando il menu: la pagina scivola di lato, dalla parte della scheda scelta.
let scivolaA = null; // pronto dopo l'avvio (vedi attivaScorrimento in fondo)
function cambiaCategoria(nuova) {
  if (nuova === ctx.categoria) return;
  const ordine = schedeAttuali();
  const direzione = Math.sign(ordine.indexOf(nuova) - ordine.indexOf(ctx.categoria));
  // la scheda scelta si accende subito, mentre la pagina scivola
  document.querySelectorAll('#schede .scheda-btn').forEach((b, i) => b.setAttribute('aria-current', String(ordine[i] === nuova)));
  if (scivolaA?.(nuova, direzione)) return;
  mostraCategoria(nuova);
}

// Mostra una categoria in cima alla lista. "pezzi" sono quelli già disegnati durante lo scorrimento (se ci sono).
function mostraCategoria(nuova, pezzi) {
  ctx.categoria = nuova;
  disegna(pezzi);
  contenuto.scrollTop = 0;
}

// Pezzi della Home di un'altra categoria, per la pagina vicina che compare scorrendo di lato.
function anteprimaCategoria(categoria) {
  const prima = ctx.categoria;
  ctx.categoria = categoria;
  try { return vistaHome(ctx); } finally { ctx.categoria = prima; }
}

function disegna(pezzi) {
  // la categoria aperta non ha più notizie (es. dopo un aggiornamento): si torna a Top PRIMA di disegnare la lista,
  // altrimenti si vedeva "Nessuna notizia per ora" con la scheda Top accesa
  if (ctx.vista === 'home' && !pezzi && ctx.dati.storie.length && !schedeAttuali().includes(ctx.categoria)) ctx.categoria = 'top';
  const vista = { menu: vistaMenu, home: vistaHome, cerca: vistaCerca, salvate: vistaSalvate, impostazioni: vistaImpostazioni, oggi: vistaOggi, farmacie: vistaFarmacie, rifiuti: vistaRifiuti, necrologi: vistaNecrologi, numeri: vistaNumeri, carburanti: vistaCarburanti, bus: vistaBus, elezioni: vistaElezioni, privacy: vistaPrivacy, contatti: vistaContatti, fonti: vistaFonti }[ctx.vista];
  const posizione = contenuto.scrollTop;
  if (!['farmacie', 'oggi', 'rifiuti', 'necrologi', 'numeri', 'carburanti', 'bus', 'elezioni', 'menu'].includes(ctx.vista)) ctx.testaFarmacie([]);
  if (ctx.vista !== 'rifiuti') { Object.assign(ctx, { scegliZonaRifiuti: false, rifFiltro: null, rifScheda: 'calendario', rifCerca: '' }); } // uscendo dalla pagina, la scelta della zona si chiude
  if (ctx.vista !== 'necrologi') { ctx.necCercaAperta = false; ctx.necCerca = ''; ctx.necTutti = false; ctx.necGiorno = null; } // uscendo dai necrologi la ricerca e l'elenco lungo si chiudono
  if (ctx.vista !== 'bus') Object.assign(ctx, { busStrumento: 'viaggio', busStato: statoBus() }); // uscendo dalla pagina dei bus si riparte da "Dove vuoi andare?"
  if (ctx.vista !== 'elezioni') Object.assign(ctx, { elStrumento: 'candidati', elCandidato: null, elSolo: null });
  if (ctx.vista !== 'numeri') ctx.numCerca = ''; // uscendo dalla pagina la ricerca dei numeri si azzera
  if (ctx.vista !== 'farmacie') ctx.statoFarmacie = undefined; // uscendo dalla pagina, ricerca e filtro si azzerano da soli
  if (ctx.vista !== 'carburanti') ctx.carb = statoCarburanti(ctx.carb.posizione); // uscendo si riparte dalla classifica
  $('app').dataset.mappa = String((ctx.vista === 'carburanti' && ctx.carb.modo === 'mappa') || (ctx.vista === 'farmacie' && ctx.statoFarmacie?.vista === 'mappa' && !!ctx.farmacie)); // la mappa prende tutta la pagina (stile.css)
  contenuto.replaceChildren(...(pezzi ?? vista(ctx)));
  $('app').dataset.vista = ctx.vista; // il menù ha il cielo dietro la testata (stile.css)
  contenuto.scrollTop = posizione; // si resta dove si era (cambiando schermata ci pensa vai() a tornare in cima)
  disegnaSchede();
  disegnaUltimaOra();
  aggiornaStato();
  // la freccia ‹ torna al menù: c'è in tutte le sezioni (non nel menù e non nelle pagine della barra in basso)
  $('indietro-farmacie').hidden = !SEZIONI.includes(ctx.vista) && !['cerca', 'salvate', 'impostazioni', ...VISTE_INFO].includes(ctx.vista);
  $('indietro-farmacie').setAttribute('aria-label', ctx.daImpostazioni || ctx.impPagina ? 'Torna alle Impostazioni' : 'Torna al menù');
  const tastiAlto = tastiTesta(ctx); // lente e segnalibro nelle Notizie, Condividi l'app nel menù
  $('testa-tasti').replaceChildren(...tastiAlto);
  $('testa-tasti').hidden = !tastiAlto.length;
  disegnaBarra(ctx); // la barra in basso: il tasto acceso dice dove si è
}

// pagina: quella da riaprire dentro le Impostazioni
function vai(vista, pagina = null) {
  chiudiFoglioBasso();
  chiudiMappa();
  chiudiFoglio();
  chiudiAltro();
  if (vista === 'farmacie') { if (!ctx.farmacie) { const c = cacheFarmacie.leggi(); if (farmacieValide(c)) ctx.farmacie = c; } caricaFarmacie(); }
  if (vista === 'rifiuti') { caricaRifiuti(); caricaCosaButto(); caricaNumeri(); }
  if (vista === 'necrologi') caricaNecrologi();
  if (vista === 'numeri') caricaNumeri();
  if (vista === 'carburanti') caricaCarburanti();
  if (vista === 'bus') caricaBus();
  if (vista === 'elezioni') caricaElezioni();
  if (vista !== 'cerca') ctx.ricerca = ''; // lasciando "Cerca" il testo e i risultati si svuotano
  const info = VISTE_INFO.includes(vista);
  ctx.daImpostazioni = info && (ctx.vista === 'impostazioni' || ctx.daImpostazioni);
  if (!ctx.daImpostazioni) ctx.impPagina = pagina;
  ctx.vista = vista;
  contaScheda(vista);
  disegna();
  contenuto.scrollTop = 0;
  if (vista === 'cerca') $('ricerca')?.focus();
}

function usaDati(dati) {
  if (!dati?.storie) return;
  ctx.dati = dati;
  disegna();
}

function mostraAvviso(testo, durataMs = 2200) {
  const el = $('avviso');
  el.textContent = testo;
  el.classList.add('visibile');
  clearTimeout(mostraAvviso.t);
  mostraAvviso.t = setTimeout(() => el.classList.remove('visibile'), durataMs);
}

// "● Aggiornato" e sotto "12:45": l'orario in cui il raccoglitore ha letto i siti l'ultima volta
function aggiornaStato() {
  const box = $('stato-agg');
  const ora = ctx.dati.aggiornato ? oraAggiornamento(ctx.dati.aggiornato) : '';
  box.hidden = !ora || ctx.vista !== 'home'; // l'orario di aggiornamento delle notizie serve solo nelle notizie
  $('ora-agg').textContent = ora;
  // se i dati sono vecchi (oltre 45 minuti) il pallino diventa grigio e lo dice
  const fermo = datiFermi(ctx.dati.aggiornato);
  box.classList.toggle('fermo', fermo);
  $('testo-agg').textContent = fermo ? 'Fermo dalle' : 'Aggiornato';
}

async function caricaNotizie({ conAvviso = false } = {}) {
  try {
    const dati = await scaricaJson(URL_NOTIZIE);
    // arrivata la copia di riserva, più vecchia di quella che si ha già: si tiene quella più nuova
    if (datiPiuVecchi(ctx.dati, dati)) {
      if (conAvviso) mostraAvviso('Connessione lenta: riprova tra poco');
      return false;
    }
    cache.scrivi(dati);
    usaDati(dati);
    if (conAvviso) mostraAvviso('Notizie aggiornate');
    return true;
  } catch {
    if (!ctx.dati.storie.length) contenuto.replaceChildren(h('p', { class: 'vuoto' }, 'Non riesco a caricare le notizie. Controlla la connessione e riprova.', h('br'), h('br'), h('button', { type: 'button', class: 'pulsante', onclick: () => caricaNotizie() }, 'Riprova')));
    else if (conAvviso) mostraAvviso('Nessuna connessione');
    return false;
  }
}

async function caricaMeteo() {
  try {
    const meteo = await scaricaJson(URL_METEO);
    if (!meteoValido(meteo)) return;
    if (ctx.meteo && Date.parse(meteo.aggiornato) < Date.parse(ctx.meteo.aggiornato)) return; // copia di riserva più vecchia: si tiene la più nuova
    ctx.meteo = meteo;
    cacheMeteo.scrivi(meteo);
    disegna();
  } catch { /* senza rete resta l'ultimo meteo, finché non diventa troppo vecchio */ }
}

// Giorni della raccolta differenziata (dati/rifiuti.json). Un file non valido si ignora: la scheda mostra "non disponibile" e manda al sito.
async function caricaRifiuti() {
  try {
    const dati = await scaricaJson(URL_RIFIUTI);
    if (!rifiutiValidi(dati)) return;
    if (ctx.rifiuti && Date.parse(dati.aggiornato) < Date.parse(ctx.rifiuti.aggiornato)) return; // copia di riserva più vecchia: si tiene la più nuova
    ctx.rifiuti = dati;
    cacheRifiuti.scrivi(dati);
    if (['menu', 'rifiuti'].includes(ctx.vista) && !ctx.scegliZonaRifiuti && !stoScrivendo()) disegna();
  } catch { /* senza rete restano gli ultimi giorni visti: il calendario vale finché copre la data */ }
}

// Elenco di "Cosa butto?" (dati/cosa-butto.json): si scarica quando si apre la pagina Rifiuti.
async function caricaCosaButto() {
  if (ctx.cosaButto) return;
  const d = await scaricaJson(URL_COSA_BUTTO).catch(() => null);
  ctx.cosaButto = cosaButtoValido(d) ? d : null;
  if (ctx.vista === 'rifiuti' && !stoScrivendo()) disegna();
}

const stoScrivendo = () => document.activeElement?.tagName === 'INPUT'; // non si ridisegna mentre si scrive nella ricerca

// Annunci dei necrologi (dati/necrologi.json). Un file non valido si ignora; gli annunci oltre i 30 giorni li nasconde la vista.
async function caricaNecrologi() {
  try {
    const dati = await scaricaJson(URL_NECROLOGI);
    if (!necrologiValidi(dati)) return;
    if (ctx.necrologi && Date.parse(dati.aggiornato) < Date.parse(ctx.necrologi.aggiornato)) return;
    ctx.necrologi = dati;
    cacheNecrologi.scrivi(dati);
    if (['menu', 'necrologi'].includes(ctx.vista) && !stoScrivendo()) disegna();
  } catch { /* senza rete restano gli ultimi annunci visti */ }
}

// Numeri utili (dati/numeri.json, scritto a mano). Un file non valido si ignora: restano gli ultimi numeri visti.
async function caricaNumeri() {
  try {
    const dati = await scaricaJson(URL_NUMERI);
    if (!numeriValidi(dati)) return;
    if (ctx.numeri && Date.parse(dati.aggiornato) < Date.parse(ctx.numeri.aggiornato)) return;
    ctx.numeri = dati;
    cacheNumeri.scrivi(dati);
    if (['numeri', 'rifiuti'].includes(ctx.vista) && !stoScrivendo()) disegna();
  } catch { /* senza rete restano gli ultimi numeri visti */ }
}

// Prezzi dei carburanti (dati/carburanti.json). Un file non valido si ignora: restano gli ultimi prezzi visti, finché sono recenti.
async function caricaCarburanti() {
  try {
    const dati = await scaricaJson(URL_CARBURANTI);
    if (!carburantiValidi(dati) || Date.parse(dati.aggiornato) <= Date.parse(ctx.carburanti?.aggiornato)) return;
    ctx.carburanti = dati;
    cacheCarburanti.scrivi(dati);
    if (['menu', 'carburanti'].includes(ctx.vista)) disegna();
  } catch {
    if (ctx.carburanti === undefined) { ctx.carburanti = null; if (ctx.vista === 'carburanti') disegna(); }
  }
}

// Orari di bus urbani, Cotral e treni: tre file, ognuno per conto suo. Un file non valido si ignora: restano gli ultimi orari visti, finché coprono il giorno.
let fileReti = {};
async function caricaBus() {
  const esiti = await Promise.allSettled(Object.entries(URL_RETI).map(async ([rete, indirizzi]) => {
    const dati = await scaricaJson(indirizzi, 15000);
    if (!busValidi(dati) || Date.parse(dati.aggiornato) <= Date.parse(fileReti[rete]?.aggiornato)) return false;
    fileReti = { ...fileReti, [rete]: dati };
    cacheReti.scrivi(rete, dati);
    return true;
  }));
  if (!esiti.some((e) => e.value)) { if (ctx.bus !== undefined) return; }
  ctx.bus = unisciReti(fileReti);
  if (['menu', 'bus'].includes(ctx.vista) && !stoScrivendo()) disegna();
}

// Elezioni (candidati e notizie). Si ridisegna solo se qualcosa è cambiato, così le proposte non tornano all'inizio.
async function caricaElezioni() {
  const [dati, notizie] = await Promise.allSettled([scaricaJson(URL_ELEZIONI), scaricaJson(URL_ELEZIONI_NOTIZIE)]);
  const prima = JSON.stringify([ctx.elezioni, ctx.elNotizie]);
  const piuNuovo = (nuovo, vecchio) => !vecchio || !(Date.parse(nuovo.aggiornato) < Date.parse(vecchio.aggiornato));
  if (dati.status === 'fulfilled' && elezioniValide(dati.value) && piuNuovo(dati.value, ctx.elezioni)) { ctx.elezioni = dati.value; cacheElezioni.scrivi(dati.value); }
  if (notizie.status === 'fulfilled' && Array.isArray(notizie.value?.notizie) && piuNuovo(notizie.value, ctx.elNotizie)) { ctx.elNotizie = notizie.value; cacheElNotizie.scrivi(notizie.value); }
  if (ctx.elezioni === undefined) ctx.elezioni = null;
  if (['menu', 'elezioni'].includes(ctx.vista) && JSON.stringify([ctx.elezioni, ctx.elNotizie]) !== prima) disegna();
}

// Elenco delle farmacie: si scarica quando si apre la schermata (poche volte, è un file piccolo e cambia di rado).
async function caricaFarmacie() {
  ctx.farmacieErrore = false;
  // elenco e turno si scaricano insieme (prima uno dopo l'altro: il menù aspettava il doppio)
  const [elenco, turno, calendario] = await Promise.allSettled([scaricaJson(URL_FARMACIE), scaricaJson(URL_TURNO), scaricaJson(URL_CALENDARIO)]);
  if (calendario.status === 'fulfilled' && calendario.value?.giorni) { ctx.calendario = calendario.value; cacheCalendario.scrivi(calendario.value); }
  else ctx.calendario ??= null;
  if (elenco.status === 'fulfilled' && farmacieValide(elenco.value)) {
    ctx.farmacie = elenco.value;
    cacheFarmacie.scrivi(elenco.value);
  } else {
    ctx.farmacieErrore = !ctx.farmacie; // se c'è già l'ultimo elenco buono si tiene quello
  }
  if (turno.status === 'fulfilled' && turno.value) { ctx.turno = turno.value; cacheTurno.scrivi(turno.value); } // senza il turno la pagina funziona lo stesso
  if ((ctx.vista === 'farmacie' || ctx.vista === 'menu' || ctx.vista === 'numeri') && !stoScrivendo()) disegna();
}

// Le notizie si aprono sempre dalla scheda Top, in cima.
function vaiAllaHomeTop() {
  ctx.categoria = 'top';
  ctx.ricerca = '';
  vai('home');
  $('schede').scrollLeft = 0;
}
// Il tasto Home in basso, il titolo "Aprilia Live" e la freccia ‹ riportano al menù da qualsiasi schermata.
function vaiAlMenu() { ctx.ricerca = ''; vai('menu'); }
$('logo').addEventListener('click', vaiAlMenu);
// dalla scheda di un candidato la freccia ‹ (e Indietro del telefono) torna all'elenco
function chiudiCandidato() {
  if (ctx.vista !== 'elezioni' || !ctx.elCandidato) return false;
  ctx.elCandidato = null; disegna(); contenuto.scrollTop = 0;
  return true;
}
// da una pagina delle Impostazioni si torna all'elenco, sulla riga da cui si era partiti; da Privacy, Contatti e Fonti dove le si era aperte
function indietroImpostazioni() {
  if (ctx.daImpostazioni) { const riga = ctx.vista; vai('impostazioni', ctx.impPagina); fuocoSuRiga(riga); return true; }
  if (ctx.vista !== 'impostazioni' || !ctx.impPagina) return false;
  const riga = ctx.impPagina;
  ctx.apriImpostazione(null); fuocoSuRiga(riga);
  return true;
}
const fuocoSuRiga = (nome) => contenuto.querySelector(`[data-fuoco="riga-${nome}"]`)?.focus();
$('indietro-farmacie').addEventListener('click', () => { if (!indietroImpostazioni() && !chiudiCandidato()) vaiAlMenu(); });
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => applicaTema(ctx.impostazioni));
document.addEventListener('al-installabile', () => { if (ctx.vista === 'impostazioni') disegna(); });

// collegamenti diretti, es. #cerca, #rifiuti, #meteo; senza collegamento si apre il menù (o le notizie, se l'utente l'ha scelto)
const { vista: daIndirizzo, zona: zonaIndirizzo, categoria: categoriaIndirizzo } = leggiIndirizzo(location);
if (ctx.impostazioni.apriSu === 'notizie') ctx.vista = 'home';
if (zonaIndirizzo) ctx.impostazioni = { ...ctx.impostazioni, zonaRifiuti: zonaIndirizzo }; // da /rifiuti/zona-3 si vede la zona 3 (non si salva finché non la si sceglie)
if (categoriaIndirizzo) ctx.categoria = categoriaIndirizzo;
if (['menu', 'home', 'cerca', 'salvate', 'impostazioni', 'oggi', 'farmacie', 'rifiuti', 'necrologi', 'numeri', 'carburanti', 'bus', 'elezioni', ...VISTE_INFO].includes(daIndirizzo)) { ctx.vista = daIndirizzo; if (daIndirizzo === 'numeri') caricaNumeri(); if (daIndirizzo === 'necrologi') caricaNecrologi(); if (daIndirizzo === 'rifiuti') caricaRifiuti(); if (daIndirizzo === 'farmacie') { const c = cacheFarmacie.leggi(); if (farmacieValide(c)) ctx.farmacie = c; caricaFarmacie(); } } // collegamenti diretti, es. #cerca

// dal pannello admin: mette o toglie la sua riga nelle Impostazioni di questo telefono
const rigaPannello = new URLSearchParams(location.search).get('pannello');
if (rigaPannello === 'si' || rigaPannello === 'no') {
  pannello.scrivi(rigaPannello === 'si');
  history.replaceState(history.state, '', location.pathname + location.hash);
  mostraAvviso(rigaPannello === 'si' ? 'Pannello aggiunto alle Impostazioni' : 'Pannello tolto dalle Impostazioni', 4000);
}

attivaConteggio(ctx.vista, ctx.impostazioni.conteggio);
// gli articoli che sono collegamenti normali
document.addEventListener('click', (e) => { const a = e.target.closest?.('a[target="_blank"]'); if (a) contaArticolo(a.href, ctx.dati.storie); });

// Schermata di avvio (in index.html): sparisce in dissolvenza, senza spostarsi, appena la Home è disegnata.
function chiudiAvvio() {
  const avvio = $('avvio');
  if (!avvio || avvio.classList.contains('via')) return;
  // due fotogrammi: la lista è già sullo schermo sotto il velo quando inizia la dissolvenza
  requestAnimationFrame(() => requestAnimationFrame(() => {
    avvio.classList.add('via');
    setTimeout(() => avvio.remove(), 400);
  }));
}

applicaTema(ctx.impostazioni);
usaDati(cache.leggi()); // subito le ultime notizie viste, anche senza rete
if (meteoValido(cacheMeteo.leggi())) { ctx.meteo = cacheMeteo.leggi(); }
if (rifiutiValidi(cacheRifiuti.leggi())) ctx.rifiuti = cacheRifiuti.leggi();
if (necrologiValidi(cacheNecrologi.leggi())) ctx.necrologi = cacheNecrologi.leggi();
if (numeriValidi(cacheNumeri.leggi())) ctx.numeri = cacheNumeri.leggi();
if (carburantiValidi(cacheCarburanti.leggi())) ctx.carburanti = cacheCarburanti.leggi();
fileReti = Object.fromEntries(Object.entries(cacheReti.leggi()).filter(([, f]) => busValidi(f)));
ctx.bus = unisciReti(fileReti) ?? undefined;
if (farmacieValide(cacheFarmacie.leggi())) ctx.farmacie = cacheFarmacie.leggi();
if (elezioniValide(cacheElezioni.leggi())) ctx.elezioni = cacheElezioni.leggi();
ctx.elNotizie = cacheElNotizie.leggi();
ctx.calendario = cacheCalendario.leggi() ?? undefined;
ctx.turno = cacheTurno.leggi(); // la data si controlla quando si disegna: un turno di ieri non si mostra
disegna();
// All'avvio si scaricano insieme meteo, rifiuti, farmacie e notizie: la schermata di avvio (con la rotellina se serve) resta
// finché il menù è completo, poi sparisce. Se la rete è lenta si parte comunque dopo 1,5 secondi (3 la prima volta) con quello che c'è.
Promise.allSettled([caricaMeteo(), caricaRifiuti(), caricaFarmacie(), caricaNecrologi(), caricaNumeri(), caricaCarburanti(), caricaBus(), caricaElezioni(), caricaNotizie()]).then(chiudiAvvio);
if (ctx.vista === 'rifiuti') caricaCosaButto(); // aperta da un collegamento diretto
const copieComplete = !!(ctx.dati.storie.length && ctx.meteo && ctx.rifiuti && ctx.farmacie && ctx.necrologi);
setTimeout(chiudiAvvio, copieComplete ? 1500 : 3000); // con le ultime copie sul telefono basta poco (si vede già un menù pieno); la prima volta fino a 3 secondi
// prima l'aggiornamento, poi il messaggio dell'admin: una finestra alla volta
const controllaFinestre = async () => { await controllaAggiornamento($('aggiornamento')); controllaMessaggio($('aggiornamento'), (url) => { const vista = paginaNostra(url); if (vista) ctx.vai(vista); else apriArticolo(url); }); };
controllaFinestre();
let giornoVisto = oggiIso();
setInterval(() => { if (!document.hidden) { caricaNotizie(); caricaMeteo(); caricaNecrologi(); caricaNumeri(); caricaCarburanti(); caricaElezioni(); if (oggiIso() !== giornoVisto) { giornoVisto = oggiIso(); if (['menu', 'rifiuti', 'necrologi', 'numeri', 'bus'].includes(ctx.vista)) disegna(); } else if (['menu', 'necrologi', 'numeri', 'bus'].includes(ctx.vista) && !stoScrivendo()) disegna(); /* le esequie passano da sole tra quelle già svolte */ } }, MINUTI_RICONTROLLO * 60000);
// nei Bus "tra 7 min" deve restare vero: la pagina si aggiorna ogni mezzo minuto
setInterval(() => { if (!document.hidden && ctx.vista === 'bus' && !stoScrivendo()) disegna(); }, 30_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { caricaNotizie(); caricaMeteo(); caricaRifiuti(); caricaNecrologi(); caricaNumeri(); caricaCarburanti(); caricaBus(); caricaElezioni(); controllaFinestre(); if (['menu', 'rifiuti', 'necrologi', 'numeri', 'bus'].includes(ctx.vista)) disegna(); } }); // riaprendo l'app il menù si ridisegna con la data e i giorni di oggi

// Indietro del telefono nella pagina Farmacie con la ricerca attiva: la azzera e mostra di nuovo tutte le farmacie
function azzeraFarmacie() {
  const st = ctx.statoFarmacie;
  if (ctx.vista !== 'farmacie' || !st || !(st.cerca || st.servizio || st.vista !== 'elenco')) return false;
  if (st.cerca || st.servizio) Object.assign(st, { cerca: '', servizio: null }); else st.vista = 'elenco';
  disegna(); contenuto.scrollTop = 0;
  return true;
}
// Indietro da "Cosa butto?": torna al calendario
function chiudiCosaButto() {
  if (ctx.vista !== 'rifiuti' || ctx.rifScheda !== 'butto') return false;
  Object.assign(ctx, { rifScheda: 'calendario', rifCerca: '' }); disegna(); contenuto.scrollTop = 0;
  return true;
}
// Indietro durante la scelta della zona dei rifiuti (se ne ha già una): torna alla scheda
function chiudiSceltaZona() {
  if (ctx.vista !== 'rifiuti' || !ctx.scegliZonaRifiuti || !ctx.impostazioni.zonaRifiuti) return false;
  ctx.scegliZonaRifiuti = false; disegna(); contenuto.scrollTop = 0;
  return true;
}
attivaIndietro({
  chiudiSovrapposto: () => chiudiMessaggio() || chiudiFoglioBasso() || chiudiMappa() || chiudiAltro() || chiudiFoglio() || azzeraFarmacie() || chiudiCosaButto() || chiudiSceltaZona() || (ctx.vista === 'bus' && indietroBus(ctx)) || chiudiCandidato() || indietroImpostazioni(), // Indietro chiude prima i pannelli, poi azzera la ricerca delle Farmacie
  siTrovaInTop: () => ctx.vista === 'menu' && contenuto.scrollTop < 40, // dal menù Indietro esce dall'app; da ogni altra schermata torna al menù
  vaiInTop: () => { ctx.ricerca = ''; if (ctx.vista === 'home' && ctx.categoria !== 'top') { ctx.categoria = 'top'; vai('home'); $('schede').scrollLeft = 0; } else vai('menu'); },
  bloccato: () => !$('aggiornamento').hidden && !$('aggiornamento').querySelector('.mes'), // il messaggio dell'admin si chiude con Indietro, l'aggiornamento no
  avvisa: mostraAvviso
});
scivolaA = attivaScorrimento(contenuto, {
  abilitato: () => ctx.vista === 'home' && $('aggiornamento').hidden && contenuto.style.transform === '',
  vicina: (direzione) => { const c = categoriaVicina(schedeAttuali(), ctx.categoria, direzione); return c === ctx.categoria ? null : c; },
  anteprima: anteprimaCategoria,
  alCambio: mostraCategoria
});
attivaTira(contenuto, $('tira'), () => { caricaMeteo(); return caricaNotizie({ conAvviso: true }); });

// Se la finestra diventa larga si passa al sito per computer (sito.js), sulla stessa pagina
seCambiaLarghezza(() => { history.replaceState(null, '', indirizzo(ctx.vista)); location.reload(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
