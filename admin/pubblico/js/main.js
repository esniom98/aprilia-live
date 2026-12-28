// Avvio del pannello: menù, pagina scelta (#notizie, #fonti...) e ricarica dei dati.
import { h, icona, avviso, tasto } from './pezzi.js';
import { dati, carica } from './dati.js';
import { elencoNotizie, conteggi, scadenzeAccessi, FILTRI } from './conti.js';
import { riepilogo } from './riepilogo.js';
import { notizie } from './notizie.js';
import { fonti, fontiRotte } from './fonti.js';
import { google } from './google.js';
import { carburanti, carburantiFermi } from './carburanti.js';
import { sicurezza } from './sicurezza.js';
import { installazioni, utilizzo } from './persone.js';

const PAGINE = { riepilogo: ['Riepilogo', 'casa', riepilogo], notizie: ['Notizie', 'notizie', notizie], fonti: ['Fonti', 'fonti', fonti], carburanti: ['Carburanti', 'pompa', carburanti], google: ['Google', 'cerca', google], sicurezza: ['Sicurezza', 'scudo', sicurezza], installazioni: ['Installazioni', 'telefono', installazioni], utilizzo: ['Utilizzo', 'grafico', utilizzo] };
const GRUPPI = [[null, ['riepilogo']], ['Contenuti', ['notizie', 'fonti', 'carburanti']], ['Sito', ['google']], ['Persone', ['installazioni', 'utilizzo']], ['Progetto', ['sicurezza']]];
const MINUTI = 5; // ogni quanto si rileggono i dati, se non si sta scrivendo

const pagina = document.getElementById('pagina');
const ctx = { dati, pagina: {}, ridisegna: () => disegna() };

function disegna() {
  const [nome, parte] = location.hash.slice(1).split('/');
  ctx.pagina = { nome: Object.hasOwn(PAGINE, nome) ? nome : 'riepilogo', parte };
  ctx.notizie = elencoNotizie(dati);
  ctx.conti = dati.conteggi?.dal ? conteggi(dati.conteggi) : null;
  const quanti = { notizie: ctx.notizie.filter(FILTRI.dubbie[1]).length, fonti: fontiRotte(dati).length, carburanti: carburantiFermi(dati) ? 1 : 0, sicurezza: scadenzeAccessi(dati.sicurezza, Date.now()).filter((s) => s.urgente).length };
  document.getElementById('menu').replaceChildren(h('div', { class: 'logo' }, 'Aprilia ', h('i', {}, 'LIVE')), h('div', { class: 'chi' }, 'Pannello di Simone'),
    ...GRUPPI.flatMap(([gruppo, voci]) => [gruppo && h('div', { class: 'gruppo' }, gruppo), ...voci.map((p) => h('a', { href: `#${p}`, 'aria-current': p === ctx.pagina.nome ? 'page' : null }, icona(PAGINE[p][1]), PAGINE[p][0], quanti[p] > 0 && h('span', { class: 'quanti', 'aria-label': `${quanti[p]} da guardare` }, quanti[p])))]).filter(Boolean),
    h('div', { class: 'spazio' }), h('a', { href: 'https://aprilialive.it', target: '_blank', rel: 'noopener' }, icona('occhio'), 'Apri il sito'), h('form', { method: 'post', action: '/esci' }, h('button', {}, icona('esci'), 'Esci')));
  document.title = `${PAGINE[ctx.pagina.nome][0]} - Pannello Aprilia Live`;
  const voce = document.querySelector('#menu [aria-current]'); voce.parentNode.scrollLeft = voce.offsetLeft - (voce.parentNode.clientWidth - voce.offsetWidth) / 2; // sul telefono il menù scorre di lato
  pagina.replaceChildren(...PAGINE[ctx.pagina.nome][2](ctx).filter(Boolean));
}

addEventListener('hashchange', () => { if (!dati.notizie) return; disegna(); scrollTo(0, 0); pagina.focus({ preventScroll: true }); });

const staScrivendo = () => pagina.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
async function avvia() {
  try { await carica(); disegna(); } catch (e) { pagina.replaceChildren(h('p', { class: 'attesa' }, e.message), tasto('Riprova', () => location.reload())); }
}
await avvia();
// Si rilegge da solo, ma solo dove non si perde quello che si sta facendo
setInterval(async () => { if (document.hidden || !dati.notizie) return; try { await carica(); if (!staScrivendo() && ['riepilogo', 'installazioni', 'utilizzo', 'sicurezza'].includes(ctx.pagina.nome)) disegna(); } catch (e) { avviso(e.message, true); } }, MINUTI * 60e3);
