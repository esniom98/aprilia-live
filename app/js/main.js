// Avvio dell'app: carica le notizie, disegna le schermate, gestisce stile e tema, salvate e aggiornamenti.
import { h } from './dom.js';
import { URL_NOTIZIE, URL_METEO, URL_FARMACIE, URL_TURNO, MINUTI_RICONTROLLO } from './config.js';
import { scaricaJson } from './dati.js';
import { impostazioni as memImp, salvate as memSalvate, cache, cacheMeteo, cacheFarmacie } from './memoria.js';
import { descrizioneMeteo, meteoValido, frasePerLettore } from './meteo.js';
import { ordineSchede, urlSicuro, oraAggiornamento, categoriaVicina, datiFermi, datiPiuVecchi } from './logica.js';
import { attivaTira } from './tira.js';
import { attivaIndietro } from './indietro.js';
import { attivaScorrimento } from './scorri.js';
import { vistaHome, vistaCerca, vistaSalvate, vistaImpostazioni, vistaOggi, chiudiFoglio } from './viste.js';
import { vistaFarmacie } from './viste-farmacie.js';
import { farmacieValide } from './farmacie.js';
import { controllaAggiornamento } from './aggiornamento.js';
import { chiudiBanner } from './installa.js';
import { applicaStile } from './stili.js';
import { condividi } from './condividi.js';

const $ = (id) => document.getElementById(id);
const contenuto = $('contenuto');

const ctx = {
  dati: { storie: [], categorie: { ordine: [], nomi: {} }, ultimora: null, aggiornato: null },
  meteo: null,
  farmacie: null,
  farmacieErrore: false,
  vista: 'home',
  categoria: 'top',
  ricerca: '',
  impostazioni: memImp.leggi(),
  salvate: memSalvate.leggi(),
  apri(storia) { apriArticolo(storia.link); },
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
    applicaTema();
    disegna();
    if (fuoco) contenuto.querySelector(`[data-fuoco="${fuoco}"]`)?.focus({ preventScroll: true });
  },
  ridisegna: () => disegna(),
  vaiAlleNotizie: () => vaiAllaHomeTop(),
  caricaFarmacie: () => caricaFarmacie(),
  testaFarmacie(nodi) { const el = $('testa-farmacie'); el.replaceChildren(...nodi); el.hidden = !nodi.length; $('indietro-farmacie').hidden = !nodi.length; }, // titolo e lente della pagina Farmacie stanno in alto, accanto ad Aprilia LIVE
  vaiAInstallazione() { vai('impostazioni'); document.getElementById('installa')?.scrollIntoView({ block: 'start' }); },
  chiudiBannerInstalla() { chiudiBanner(); disegna(); }
};

// Articolo originale: nell'app Android si apre nel browser integrato, su iPhone nella finestra di Safari dentro l'app.
function apriArticolo(link) {
  const url = urlSicuro(link);
  if (!url) return;
  const browser = window.Capacitor?.Plugins?.Browser;
  if (browser) browser.open({ url, presentationStyle: 'fullscreen' });
  else window.open(url, '_blank', 'noopener');
}

function applicaTema() {
  const t = ctx.impostazioni.tema;
  const chiaro = t === 'chiaro' || (t === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  const radice = document.documentElement;
  radice.dataset.tema = chiaro ? 'chiaro' : 'scuro';
  // Testo e tasti (accessibilità): le misure cambiano in stile.css in base a questi attributi
  radice.dataset.testo = ctx.impostazioni.testo ?? 'normale';
  radice.toggleAttribute('data-contrasto-alto', !!ctx.impostazioni.contrastoAlto);
  radice.toggleAttribute('data-tasti-grandi', !!ctx.impostazioni.tastiGrandi);
  const sfondo = applicaStile(radice, ctx.impostazioni.stile, chiaro, !!ctx.impostazioni.contrastoAlto);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sfondo);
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

// Striscia del meteo sotto il titolo (solo nella Home): simbolo, gradi, parole e minima/massima. Un tocco apre "Aprilia oggi".
// Se il meteo manca o è vecchio la striscia non si vede: meglio niente che un meteo sbagliato.
function disegnaMeteo() {
  const box = $('meteo');
  const m = ctx.meteo;
  $('servizi').hidden = ctx.vista !== 'home'; // meteo e tasto Farmacie stanno insieme sotto il titolo, solo nella Home
  if (ctx.vista !== 'home' || !meteoValido(m)) { box.hidden = true; return; }
  const { simbolo, testo } = descrizioneMeteo(m.adesso.codice, m.adesso.giorno);
  box.hidden = false;
  box.setAttribute('aria-label', frasePerLettore(m));
  box.replaceChildren(
    h('span', { class: 'meteo-simbolo', 'aria-hidden': 'true' }, simbolo),
    h('span', { class: 'meteo-testi', 'aria-hidden': 'true' }, [
      h('strong', { class: 'meteo-gradi' }, 'Meteo'),
      h('span', { class: 'meteo-sotto' }, `${m.adesso.temp}° · ${testo}`)]));
}

const schedeAttuali = () => ordineSchede(ctx.dati.categorie, ctx.impostazioni.preferite, ctx.dati.storie);

function disegnaSchede() {
  const nav = $('schede');
  nav.hidden = ctx.vista !== 'home';
  if (nav.hidden) return;
  const ordine = schedeAttuali();
  if (!ordine.includes(ctx.categoria)) ctx.categoria = 'top';
  nav.replaceChildren(...ordine.map((c) => h('button', { type: 'button', class: 'scheda-btn', 'aria-current': String(c === ctx.categoria),
    onclick: () => { cambiaCategoria(c); } }, c === 'top' ? [h('span', { class: 'coppa-top', 'aria-hidden': 'true' }, '🏆'), 'Top'] : ctx.dati.categorie.nomi[c] ?? c)));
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
  if (ctx.vista === 'home' && !pezzi && !schedeAttuali().includes(ctx.categoria)) ctx.categoria = 'top';
  const vista = { home: vistaHome, cerca: vistaCerca, salvate: vistaSalvate, impostazioni: vistaImpostazioni, oggi: vistaOggi, farmacie: vistaFarmacie }[ctx.vista];
  const posizione = contenuto.scrollTop;
  if (ctx.vista !== 'farmacie' && ctx.vista !== 'oggi') ctx.testaFarmacie([]);
  if (ctx.vista !== 'farmacie') ctx.statoFarmacie = undefined; // uscendo dalla pagina, ricerca e filtro si azzerano da soli
  contenuto.replaceChildren(...(pezzi ?? vista(ctx)));
  contenuto.scrollTop = posizione; // si resta dove si era (cambiando schermata ci pensa vai() a tornare in cima)
  disegnaSchede();
  disegnaMeteo();
  disegnaUltimaOra();
  aggiornaStato();
  document.querySelectorAll('.barra button').forEach((b) => {
    b.classList.toggle('attiva', b.dataset.vista === ctx.vista);
    if (b.dataset.vista === ctx.vista) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); // il lettore di schermo dice dove si è
  });
}

function vai(vista) {
  chiudiFoglio();
  if (vista === 'farmacie') { if (!ctx.farmacie) { const c = cacheFarmacie.leggi(); if (farmacieValide(c)) ctx.farmacie = c; } caricaFarmacie(); }
  if (vista !== 'cerca') ctx.ricerca = ''; // lasciando "Cerca" il testo e i risultati si svuotano
  ctx.vista = vista;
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

// "● Ultimo aggiornamento 12:45": l'orario in cui il raccoglitore ha letto i siti l'ultima volta
function aggiornaStato() {
  const box = $('stato-agg');
  const ora = ctx.dati.aggiornato ? oraAggiornamento(ctx.dati.aggiornato) : '';
  box.hidden = !ora || ctx.vista === 'farmacie' || ctx.vista === 'oggi'; // nelle pagine Farmacie e Meteo l'orario di aggiornamento delle notizie non serve
  $('ora-agg').textContent = ora;
  // se i dati sono vecchi (oltre 45 minuti) il pallino diventa grigio e lo dice
  const fermo = datiFermi(ctx.dati.aggiornato);
  box.classList.toggle('fermo', fermo);
  $('testo-agg').textContent = fermo ? 'Dati fermi dalle' : 'Ultimo aggiornamento';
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

// Elenco delle farmacie: si scarica quando si apre la schermata (poche volte, è un file piccolo e cambia di rado).
async function caricaFarmacie() {
  ctx.farmacieErrore = false;
  try {
    const dati = await scaricaJson(URL_FARMACIE);
    if (!farmacieValide(dati)) throw new Error('elenco incompleto');
    ctx.farmacie = dati;
    cacheFarmacie.scrivi(dati);
  } catch {
    ctx.farmacieErrore = !ctx.farmacie; // se c'è già l'ultimo elenco buono si tiene quello
  }
  try { ctx.turno = await scaricaJson(URL_TURNO); } catch { /* senza il turno la pagina funziona lo stesso */ }
  if (ctx.vista === 'farmacie') disegna();
}

// Il tasto Home in basso e il titolo portano alla scheda Top, in cima, da qualsiasi schermata.
function vaiAllaHomeTop() {
  ctx.categoria = 'top';
  ctx.ricerca = '';
  vai('home');
  $('schede').scrollLeft = 0;
}
document.querySelectorAll('.barra button').forEach((b) => b.addEventListener('click', () => (b.dataset.vista === 'home' ? vaiAllaHomeTop() : vai(b.dataset.vista))));
// Toccando "Aprilia Live" si torna alla Home, scheda Top, in cima alla lista
$('logo').addEventListener('click', vaiAllaHomeTop);
$('indietro-farmacie').addEventListener('click', vaiAllaHomeTop);
$('meteo').addEventListener('click', () => vai('oggi'));
$('farmacie').addEventListener('click', () => vai('farmacie'));
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applicaTema);
document.addEventListener('al-installabile', () => { if (ctx.vista === 'impostazioni') disegna(); });

const daIndirizzo = location.hash.slice(1);
if (['cerca', 'salvate', 'impostazioni', 'oggi', 'farmacie'].includes(daIndirizzo)) { ctx.vista = daIndirizzo; if (daIndirizzo === 'farmacie') { const c = cacheFarmacie.leggi(); if (farmacieValide(c)) ctx.farmacie = c; caricaFarmacie(); } } // collegamenti diretti, es. #cerca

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

applicaTema();
usaDati(cache.leggi()); // subito le ultime notizie viste, anche senza rete
if (meteoValido(cacheMeteo.leggi())) { ctx.meteo = cacheMeteo.leggi(); disegna(); }
caricaMeteo();
if (ctx.dati.storie.length) chiudiAvvio(); // notizie già in memoria: si parte subito
caricaNotizie().finally(chiudiAvvio); // prima apertura: si aspetta la rete (o l'errore)
setTimeout(chiudiAvvio, 4000); // mai più di 4 secondi
controllaAggiornamento($('aggiornamento'));
setInterval(() => { if (!document.hidden) { caricaNotizie(); caricaMeteo(); } }, MINUTI_RICONTROLLO * 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { caricaNotizie(); caricaMeteo(); controllaAggiornamento($('aggiornamento')); } });

// Indietro del telefono nella pagina Farmacie con la ricerca attiva: la azzera e mostra di nuovo tutte le farmacie
function azzeraFarmacie() {
  const st = ctx.statoFarmacie;
  if (ctx.vista !== 'farmacie' || !st || !st.cerca) return false;
  st.cerca = ''; disegna(); contenuto.scrollTop = 0;
  return true;
}
attivaIndietro({
  chiudiSovrapposto: () => chiudiFoglio() || azzeraFarmacie(), // Indietro chiude prima i pannelli, poi azzera la ricerca delle Farmacie
  siTrovaInTop: () => ctx.vista === 'home' && ctx.categoria === 'top' && contenuto.scrollTop < 40,
  vaiInTop: () => { ctx.categoria = 'top'; ctx.ricerca = ''; vai('home'); $('schede').scrollLeft = 0; },
  bloccato: () => !$('aggiornamento').hidden,
  avvisa: mostraAvviso
});
scivolaA = attivaScorrimento(contenuto, {
  abilitato: () => ctx.vista === 'home' && $('aggiornamento').hidden && contenuto.style.transform === '',
  vicina: (direzione) => { const c = categoriaVicina(schedeAttuali(), ctx.categoria, direzione); return c === ctx.categoria ? null : c; },
  anteprima: anteprimaCategoria,
  alCambio: mostraCategoria
});
attivaTira(contenuto, $('tira'), () => { caricaMeteo(); return caricaNotizie({ conAvviso: true }); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
