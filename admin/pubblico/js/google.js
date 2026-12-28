// Google: titolo e descrizione delle pagine, con l'anteprima.
import { h, testa, scheda, campo, menu, tasto } from './pezzi.js';
import { salva } from './dati.js';
import { PAGINE, titoloCompleto, indirizzo } from './app/indirizzi.js';

const NOMI = [['menu', 'Home'], ['home', 'Notizie'], ['farmacie', 'Farmacie'], ['bus', 'Trasporti'], ['rifiuti', 'Rifiuti'], ['oggi', 'Meteo'], ['numeri', 'Numeri utili'], ['carburanti', 'Carburanti']];
const lunghezza = (n, buona, massima) => `${n} caratteri, ${n > massima ? 'troppi' : n > buona ? 'Google potrebbe tagliarne una parte' : 'la lunghezza va bene'}`;

export function google(ctx) {
  const scritte = ctx.dati['pagine-google']?.pagine ?? {};
  const pagina = ctx.paginaGoogle ?? 'menu', di = (p) => ({ ...PAGINE[p], ...scritte[p] });
  const v = { titolo: di(pagina).titolo, descrizione: di(pagina).descrizione };
  const quanteT = h('small', {}), quanteD = h('small', {}), titolo = h('p', { class: 'titolo' }), descrizione = h('p', {});
  const mostra = () => {
    const intero = titoloCompleto(v.titolo);
    titolo.textContent = intero; descrizione.textContent = v.descrizione;
    quanteT.textContent = lunghezza(intero.length, 60, 88) + (intero === v.titolo ? '' : ', con "- Aprilia Live" che aggiungo io'); quanteD.textContent = lunghezza(v.descrizione.length, 160, 200);
  };
  mostra();
  const scegli = (p) => { ctx.paginaGoogle = p; ctx.ridisegna(); };
  const manda = async (e, valori, fatto) => { e.target.disabled = true; await salva('google', { pagina, ...valori }, fatto); ctx.ridisegna(); };
  return [
    testa('Google', 'Come si presenta il sito nelle ricerche'),
    h('div', { class: 'griglia due' },
      h('div', { class: 'scheda piena modulo' }, campo('Pagina', menu(NOMI, pagina, { onchange: (e) => scegli(e.target.value) })),
        campo('Titolo', h('input', { value: v.titolo, maxlength: '70', oninput: (e) => { v.titolo = e.target.value; mostra(); } }), quanteT),
        campo('Descrizione', h('textarea', { maxlength: '200', oninput: (e) => { v.descrizione = e.target.value; mostra(); } }, v.descrizione), quanteD),
        h('div', { class: 'file' }, tasto('Salva', (e) => manda(e, v, 'Salvato. Sul sito arriva tra pochi minuti, su Google dopo qualche giorno')), scritte[pagina] && tasto('Torna al testo di prima', (e) => manda(e, { titolo: '', descrizione: '' }, 'Tornato il testo di prima'), { leggero: true }))),
      h('div', {}, h('h2', {}, 'Come può apparire'), h('p', { class: 'sotto' }, 'Google a volte sceglie un testo diverso.'), h('br'),
        h('div', { class: 'scheda anteprima' }, h('div', { class: 'sito' }, h('img', { src: '/icona.png', alt: '' }), h('div', {}, 'Aprilia Live', h('br'), `https://aprilialive.it${indirizzo(pagina, true)}`.replace(/\/$/, ''))), titolo, descrizione))),
    scheda('Tutte le pagine', {}, NOMI.map(([p]) => h('button', { type: 'button', class: 'riga pagina', onclick: () => scegli(p) }, h('b', {}, indirizzo(p, true)), h('span', {}, titoloCompleto(di(p).titolo)))),
      h('p', { class: 'vuoto' }, 'I calendari dei rifiuti per zona e le categorie delle notizie hanno un titolo scritto da solo. ', h('a', { href: 'https://search.google.com/search-console', target: '_blank', rel: 'noopener' }, 'Le visite da Google si vedono in Search Console ↗')))
  ];
}
