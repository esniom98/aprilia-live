// Avvio del pannello: menù (a lato sul computer, in basso sul telefono), pagina scelta (#notizie, #fonti...), ricerca e ricarica dei dati.
import { h, icona, avviso, tasto } from './pezzi.js';
import { dati, carica, caricaAdesso } from './dati.js';
import { elencoNotizie, daUnire, conteggi, scadenzeAccessi, FILTRI } from './conti.js';
import { oggi } from './oggi.js';
import { notizie } from './notizie.js';
import { fonti, fontiRotte } from './fonti.js';
import { google } from './google.js';
import { carburanti, carburantiFermi } from './carburanti.js';
import { sicurezza } from './sicurezza.js';
import { numeri, adesso } from './numeri.js';
import { messaggi } from './messaggi.js';
import { altro, APRI_SITO } from './altro.js';
import { ultimora } from './ultimora.js';
import { storico } from './storico.js';
import { ricerca } from './ricerca.js';

const PAGINE = { oggi: ['Oggi', 'casa', oggi], notizie: ['Notizie', 'notizie', notizie], fonti: ['Fonti', 'fonti', fonti], carburanti: ['Carburanti', 'pompa', carburanti], messaggi: ['Messaggi', 'messaggio', messaggi], ultimora: ['Ultim\'ora', 'lampo', ultimora], storico: ['Storico', 'orologio', storico], numeri: ['Numeri', 'grafico', numeri], google: ['Google', 'cerca', google], sicurezza: ['Sicurezza', 'scudo', sicurezza], altro: ['Altro', 'altro', altro] };
const GRUPPI = [[null, ['oggi', 'numeri']], ['Contenuti', ['notizie', 'ultimora', 'fonti', 'carburanti', 'messaggi']], ['Sito', ['google', 'sicurezza', 'storico']]];
// La barra del telefono: [pagina, nome, segno, pagine che la tengono accesa]
const BARRA = [['oggi', 'Oggi', 'casa', ['oggi']], ['notizie', 'Notizie', 'notizie', ['notizie']], ['numeri', 'Numeri', 'grafico', ['numeri']], ['altro', 'Altro', 'altro', ['altro', 'ultimora', 'storico', 'fonti', 'carburanti', 'messaggi', 'google', 'sicurezza']]];
const MINUTI = 5; // ogni quanto si rileggono i dati, se non si sta scrivendo
const SECONDI_ADESSO = 30;

const pagina = document.getElementById('pagina');
const ctx = { dati, pagina: {}, ridisegna: () => disegna() };
const bollino = (n) => n > 0 && h('span', { class: 'quanti', 'aria-label': `${n} da guardare` }, n);

function disegna() {
  const [nome, parte] = location.hash.slice(1).split('/');
  ctx.pagina = { nome: Object.hasOwn(PAGINE, nome) ? nome : 'oggi', parte };
  if (ctx.pagina.nome !== 'notizie') ctx.unione = null; // cambiando pagina la scelta a mano si lascia
  ctx.notizie = elencoNotizie(dati);
  ctx.gruppi = daUnire(dati, ctx.notizie);
  ctx.conti = dati.conteggi?.dal ? conteggi(dati.conteggi) : null;
  const quanti = ctx.quanti = { notizie: ctx.notizie.filter(FILTRI.dubbie[1]).length + ctx.gruppi.length, fonti: fontiRotte(dati).length, carburanti: carburantiFermi(dati) ? 1 : 0, sicurezza: scadenzeAccessi(dati.sicurezza, Date.now()).filter((s) => s.urgente).length };
  document.getElementById('menu').replaceChildren(h('div', { class: 'logo' }, 'Aprilia ', h('i', {}, 'LIVE')), h('div', { class: 'chi' }, 'Pannello'), ricerca(ctx, PAGINE),
    ...GRUPPI.flatMap(([gruppo, voci]) => [gruppo && h('div', { class: 'gruppo' }, gruppo), ...voci.map((p) => h('a', { href: `#${p}`, 'aria-current': p === ctx.pagina.nome ? 'page' : null }, icona(PAGINE[p][1]), PAGINE[p][0], bollino(quanti[p])))]).filter(Boolean),
    h('div', { class: 'spazio' }), h('a', { href: APRI_SITO, target: '_blank', rel: 'noopener' }, icona('occhio'), 'Apri il sito'), h('form', { method: 'post', action: '/esci' }, h('button', {}, icona('esci'), 'Esci')));
  document.getElementById('barra').replaceChildren(...BARRA.map(([p, nomeBarra, segno, sue]) => h('a', { href: `#${p}`, 'aria-current': sue.includes(ctx.pagina.nome) ? 'page' : null }, icona(segno), nomeBarra, bollino(sue.reduce((n, x) => n + (quanti[x] ?? 0), 0)))));
  document.title = `${PAGINE[ctx.pagina.nome][0]} - Pannello Aprilia Live`;
  pagina.replaceChildren(...PAGINE[ctx.pagina.nome][2](ctx).filter(Boolean));
}

addEventListener('hashchange', () => { if (!dati.notizie) return; disegna(); scrollTo(0, 0); pagina.focus({ preventScroll: true }); });

const staScrivendo = () => document.activeElement?.matches('#pagina :is(input, textarea, select), #menu input');
async function avvia() {
  try { await carica(); disegna(); } catch (e) { pagina.replaceChildren(h('p', { class: 'attesa' }, e.message), tasto('Riprova', () => location.reload())); }
}
await avvia();
// Si rilegge da solo, ma solo dove non si perde quello che si sta facendo
setInterval(async () => { if (document.hidden || !dati.notizie) return; try { await carica(); if (!staScrivendo() && ['oggi', 'numeri', 'sicurezza'].includes(ctx.pagina.nome)) disegna(); } catch (e) { avviso(e.message, true); } }, MINUTI * 60e3);
// Chi c'è adesso si aggiorna da solo, senza ridisegnare il resto
async function aggiornaAdesso() {
  if (document.hidden || !document.querySelector('[data-adesso]')) return;
  await caricaAdesso();
  document.querySelector('[data-adesso]')?.replaceWith(adesso(ctx));
}
setInterval(aggiornaAdesso, SECONDI_ADESSO * 1000);
document.addEventListener('visibilitychange', aggiornaAdesso);
