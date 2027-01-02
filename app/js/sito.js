// Avvio del sito per computer. È separato dall'app (main.js): index.html sceglie quale dei due caricare.
// La pagina arriva già disegnata dal server (sito/computer.mjs): qui si aggiornano i dati e si fanno funzionare ricerca, scelte e collegamenti.
import { seCambiaLarghezza } from './dom.js';
import { URL_NOTIZIE, URL_METEO, URL_FARMACIE, URL_TURNO, URL_CALENDARIO, URL_RIFIUTI, URL_NECROLOGI, URL_NUMERI, URL_CARBURANTI, URL_COSA_BUTTO, URL_RETI, URL_ELEZIONI, URL_ELEZIONI_NOTIZIE, MINUTI_RICONTROLLO } from './config.js';
import { scaricaJson } from './dati.js';
import { impostazioni as memImp, salvate as memSalvate } from './memoria.js';
import { statoSito } from './pc-stato.js';
import { componi } from './pc.js';
import { indirizzo, leggiIndirizzo, paginaNostra, titoloPagina } from './indirizzi.js';
import { applicaTema } from './stili.js';
import { condividi } from './condividi.js';
import { attivaConteggio, seguiScelta, contaScheda, contaArticolo, contaPrimaDeiDati } from './conta.js';
import { urlSicuro, datiPiuVecchi } from './logica.js';
import { meteoValido } from './meteo.js';
import { rifiutiValidi, cosaButtoValido } from './rifiuti.js';
import { farmacieValide } from './farmacie.js';
import { necrologiValidi } from './necrologi.js';
import { numeriValidi } from './numeri.js';
import { carburantiValidi } from './carburanti.js';
import { busValidi, unisciReti } from './bus.js';
import { statoBus } from './viste-bus.js';
import { elezioniValide } from './elezioni.js';
import { chiudiMappa } from './mappa.js';
import { controllaMessaggio } from './viste-messaggi.js';
import { chiudiFoglio, vistaSalvate } from './viste.js';
import { vistaImpostazioni } from './viste-impostazioni.js';
import { vistaPrivacy, vistaContatti, vistaFonti } from './viste-info.js';
import { vistaElezioni } from './viste-elezioni.js';

const $ = (id) => document.getElementById(id);
const contenuto = $('contenuto');
const COLONNA = { salvate: vistaSalvate, impostazioni: vistaImpostazioni, elezioni: vistaElezioni, privacy: vistaPrivacy, contatti: vistaContatti, fonti: vistaFonti };
const inCima = () => scrollTo(0, 0);
const rifai = (parziale) => { Object.assign(ctx, parziale); disegna(); inCima(); };

const ctx = statoSito({
  apri(storia) { const url = urlSicuro(storia.link); if (!url) return; contaArticolo(storia.link, ctx.dati.storie, storia); window.open(url, '_blank', 'noopener'); },
  async condividi(storia) { const esito = await condividi(storia); if (esito === 'copiata') avviso('Link copiato: incollalo dove vuoi'); else if (esito === 'errore') avviso('Non riesco a condividere'); },
  alternaSalvata(storia) { const ora = memSalvate.alterna(storia); ctx.salvate = memSalvate.leggi(); return ora; },
  cambiaImpostazioni(parziale) {
    const fuoco = document.activeElement?.dataset?.fuoco; // il tasto appena premuto resta "a fuoco" anche dopo il ridisegno
    ctx.impostazioni = { ...memImp.leggi(), ...parziale };
    memImp.scrivi(ctx.impostazioni);
    if ('conteggio' in parziale) seguiScelta(parziale.conteggio, ctx.vista);
    if ('zonaRifiuti' in parziale && ctx.vista === 'rifiuti') { ctx.zona = null; history.replaceState(history.state, '', indirizzo('rifiuti')); } // da /rifiuti/zona-3 scegliendo la 5
    aspetto();
    disegna();
    if (fuoco) document.querySelector(`#app [data-fuoco="${fuoco}"]`)?.focus({ preventScroll: true });
  },
  ridisegna: () => disegna(),
  avviso: (testo) => avviso(testo),
  vai: (vista) => apri(indirizzo(vista)),
  caricaFarmacie: () => carica('farmacie'),
  mostraElezioni: (strumento, solo = null) => rifai({ elStrumento: strumento, elCandidato: null, elSolo: solo }),
  apriCandidato: (id) => rifai({ elCandidato: id })
});

// ---------- dati ----------

const recente = (nuovo, vecchio) => !vecchio || !(Date.parse(nuovo.aggiornato) < Date.parse(vecchio.aggiornato)); // la copia di riserva può essere più vecchia di quella che si ha già
const uno = (nome, indirizzi, valido) => async () => { const d = await scaricaJson(indirizzi); if (valido(d) && recente(d, ctx[nome])) ctx[nome] = d; };
const reti = {};
const FILE = {
  notizie: async () => { const d = await scaricaJson(URL_NOTIZIE); if (d?.storie && !datiPiuVecchi(ctx.dati, d)) ctx.dati = d; contaPrimaDeiDati(ctx.dati.storie); },
  meteo: uno('meteo', URL_METEO, meteoValido),
  rifiuti: uno('rifiuti', URL_RIFIUTI, rifiutiValidi),
  necrologi: uno('necrologi', URL_NECROLOGI, necrologiValidi),
  numeri: uno('numeri', URL_NUMERI, numeriValidi),
  carburanti: uno('carburanti', URL_CARBURANTI, carburantiValidi),
  cosaButto: async () => { ctx.cosaButto ??= await scaricaJson(URL_COSA_BUTTO).then((d) => (cosaButtoValido(d) ? d : null)); },
  turno: uno('turno', URL_TURNO, Boolean),
  calendario: uno('calendario', URL_CALENDARIO, (d) => Boolean(d?.giorni)),
  farmacie: async () => { ctx.farmacieErrore = false; await uno('farmacie', URL_FARMACIE, farmacieValide)().catch(() => {}); ctx.farmacieErrore = !ctx.farmacie; },
  elezioni: async () => { await Promise.allSettled([uno('elezioni', URL_ELEZIONI, elezioniValide)(), uno('elNotizie', URL_ELEZIONI_NOTIZIE, (d) => Array.isArray(d?.notizie))()]); ctx.elezioni ??= null; },
  bus: async () => {
    const esiti = await Promise.allSettled(Object.entries(URL_RETI).map(async ([rete, indirizzi]) => { const d = await scaricaJson(indirizzi, 15000); if (!busValidi(d) || Date.parse(d.aggiornato) <= Date.parse(reti[rete]?.aggiornato)) return false; reti[rete] = d; return true; }));
    if (ctx.bus === undefined || esiti.some((e) => e.value)) ctx.bus = unisciReti(reti);
  }
};
// Gli orari di bus e treni sono i file più grandi: solo la pagina Trasporti li aspetta
const SUBITO = Object.keys(FILE).filter((f) => f !== 'bus');
const firma = () => JSON.stringify([ctx.dati, ctx.meteo, ctx.rifiuti, ctx.necrologi, ctx.numeri, ctx.carburanti, ctx.turno, ctx.farmacie, ctx.calendario, ctx.elezioni, ctx.elNotizie, ctx.bus].map((x) => x && (x.aggiornato ?? x.data ?? true)).concat(!!ctx.cosaButto, ctx.farmacieErrore));
/** Scarica i file e ridisegna solo se è arrivato qualcosa di nuovo. Un file che non si scarica lascia quello di prima. */
async function carica(...nomi) {
  const prima = firma();
  await Promise.allSettled(nomi.map((n) => FILE[n]()));
  if (firma() !== prima && pronto && !stoScrivendo()) disegna();
}

// ---------- pagina ----------

let pronto = false; // finché è falso si vede la pagina arrivata dal server, e i collegamenti sono quelli normali
const stoScrivendo = () => document.activeElement?.tagName === 'INPUT';

function disegna() {
  // uscendo da una pagina, le sue scelte del momento si azzerano
  if (ctx.vista !== 'bus') ctx.busStato = statoBus();
  if (ctx.vista !== 'elezioni') Object.assign(ctx, { elStrumento: 'candidati', elCandidato: null, elSolo: null });
  if (ctx.vista !== 'numeri') ctx.numCerca = '';
  if (ctx.vista !== 'carburanti') ctx.pcCarb = null;
  if (ctx.vista !== 'necrologi') ctx.necTutti = false;
  if (ctx.vista === 'home' && ctx.dati.storie.length && ctx.categoria !== 'top' && !ctx.dati.storie.some((s) => s.categoria === ctx.categoria)) ctx.categoria = 'top';
  const { fascia, testata, pagina } = componi(ctx, COLONNA[ctx.vista]), y = scrollY;
  // le foto già caricate si tengono: ridisegnando non lampeggiano
  const foto = new Map([...contenuto.querySelectorAll('img.pc-foto')].filter((i) => i.complete && i.naturalWidth).map((i) => [`${i.getAttribute('src')} ${i.className}`, i]));
  for (const nuova of pagina.flatMap((x) => [...x.querySelectorAll('img.pc-foto')])) { const chiave = `${nuova.getAttribute('src')} ${nuova.className}`, vecchia = foto.get(chiave); if (vecchia) { nuova.replaceWith(vecchia); foto.delete(chiave); } }
  let testa = $('pc-testa');
  if (!testa) { testa = document.createElement('header'); testa.id = 'pc-testa'; contenuto.before(testa); }
  const fuoco = testa.contains(document.activeElement) ? document.activeElement.getAttribute('href') : null;
  testa.replaceChildren(...testata);
  if (fuoco) testa.querySelector(`[href="${fuoco}"]`)?.focus({ preventScroll: true });
  $('app').dataset.fascia = fascia;
  // gli elenchi che scorrono nel loro riquadro restano dov'erano
  const scorsi = [...contenuto.querySelectorAll('[data-scorre]')].map((x) => [x.dataset.scorre, x.scrollTop]);
  contenuto.replaceChildren(...pagina);
  for (const [nome, su] of scorsi) { const x = su && contenuto.querySelector(`[data-scorre="${nome}"]`); if (x) x.scrollTop = su; }
  if (scrollY !== y) scrollTo(0, y);
}

function leggiPagina() {
  const { vista, zona, categoria } = leggiIndirizzo(location);
  if (!vista) return false;
  ctx.vista = vista;
  ctx.categoria = categoria ?? 'top';
  ctx.zona = zona;
  ctx.impostazioni = { ...memImp.leggi(), ...(zona && { zonaRifiuti: zona }) }; // da /rifiuti/zona-3 si vede la zona 3, ma non si salva finché non la si sceglie
  return true;
}

/** Apre una pagina del sito senza ricaricare tutto. Con nuova falso (Avanti e Indietro del browser) si torna dove si era. */
function apri(url, nuova = true) {
  if (!pronto) { location.href = url; return; }
  if (nuova) {
    if (new URL(url, document.baseURI).href !== location.href) { ricorda(); history.pushState(null, '', new URL(url, document.baseURI.replace(/#.*/, ''))); }
  }
  chiudiMappa(); chiudiFoglio(); document.querySelectorAll('dialog.pc-finestra').forEach((d) => d.close());
  document.querySelectorAll('dialog').forEach((d) => d.close());
  if (!leggiPagina()) { location.reload(); return; }
  if (ctx.vista !== 'cerca') ctx.ricerca = '';
  contaScheda(ctx.vista);
  disegna();
  document.title = titolo();
  scrollTo(0, nuova ? 0 : history.state?.y ?? 0);
  if (nuova) (ctx.vista === 'cerca' ? $('pc-cerca-tutto') : contenuto)?.focus({ preventScroll: true });
}
const titolo = () => titoloPagina(ctx.vista, { zona: ctx.zona, categoria: ctx.categoria !== 'top' && ctx.dati.categorie.nomi[ctx.categoria] });
const ricorda = () => history.replaceState({ ...history.state, y: scrollY }, '');

/** Colori e misure scelti. Chi ha cambiato le Impostazioni ne tiene una copia pronta: index.html la usa prima di mostrare la pagina. */
function aspetto() {
  applicaTema(ctx.impostazioni);
  try { if (localStorage.getItem('al_impostazioni')) localStorage.setItem('al_aspetto', JSON.stringify([...document.documentElement.attributes].filter((a) => /^(data-|style$)/.test(a.name) && a.name !== 'data-largo').map((a) => [a.name, a.value]))); } catch { /* memoria bloccata */ }
}

let timerAvviso;
function avviso(testo) {
  const el = $('avviso');
  el.textContent = testo;
  el.classList.add('visibile');
  clearTimeout(timerAvviso);
  timerAvviso = setTimeout(() => el.classList.remove('visibile'), 2200);
}

/** La prima volta che la pagina diventa viva: quello che si stava scrivendo nella ricerca non si perde. */
function prendiVita() {
  const scritto = stoScrivendo() && document.activeElement, { id, value } = scritto || {};
  pronto = true;
  disegna();
  history.scrollRestoration = 'manual';
  if (!scritto) return;
  const campo = $(id);
  campo?.focus({ preventScroll: true });
  if (campo && value !== scritto.defaultValue) { campo.value = value; campo.dispatchEvent(new Event('input', { bubbles: true })); }
}

// ---------- avvio ----------

aspetto();
if (!leggiPagina()) ctx.vista = 'menu';
if (history.state?.y) scrollTo(0, history.state.y);
attivaConteggio(ctx.vista, ctx.impostazioni.conteggio);

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented) return;
  if (a.target === '_blank') { contaArticolo(a.href, ctx.dati.storie); return; }
  if (!pronto || !a.dataset.vai || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  apri(a.getAttribute('href'));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiFoglio(); }); // come la ✕ dei pannelli
addEventListener('popstate', () => apri(location.href, false));
addEventListener('pagehide', ricorda);
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', aspetto);
document.addEventListener('al-installabile', () => { if (pronto && ctx.vista === 'impostazioni') disegna(); });

// Se la finestra diventa stretta si passa all'app (main.js), sulla stessa pagina
seCambiaLarghezza(() => location.reload());

if (!contenuto.querySelector('.pc-corpo')) { document.title = titolo(); prendiVita(); } // indirizzo di riserva, senza pagine già pronte: si disegna subito e si riempie
(async function comincia() {
  await carica(...SUBITO, ...(ctx.vista === 'bus' ? ['bus'] : []));
  if (!pronto) {
    // senza rete resta la pagina arrivata dal server, che è completa: si riprova più tardi
    if (!ctx.dati.storie.length) { setTimeout(comincia, 30e3); return; }
    prendiVita();
  }
  carica('bus');
})();

const riguarda = () => { if (!document.hidden && pronto) carica(...Object.keys(FILE)); };
setInterval(riguarda, MINUTI_RICONTROLLO * 60e3);
document.addEventListener('visibilitychange', riguarda);
const messaggio = () => { if (!document.hidden) controllaMessaggio($('aggiornamento'), (url) => { const vista = paginaNostra(url); if (vista) apri(indirizzo(vista)); else window.open(url, '_blank', 'noopener'); }); };
messaggio();
document.addEventListener('visibilitychange', messaggio);
// "tra 7 min", "22 min fa", farmacie aperte: restano veri anche se la pagina è aperta da un po'
setInterval(() => { if (!document.hidden && pronto && !stoScrivendo() && !document.querySelector('dialog, .velo-foglio')) disegna(); }, 60e3);
