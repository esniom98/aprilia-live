// La casella in alto nel menù del computer: trova una pagina, una notizia o una fonte.
import { h, icona } from './pezzi.js';
import { titoloLeggibile } from './app/logica.js';

const semplice = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ALTRE_PAROLE = { numeri: 'app telefoni android iphone dispositivi adesso installazioni utilizzo persone statistiche visite schede', sicurezza: 'chiave password dominio scadenza copia', google: 'titolo descrizione ricerca', carburanti: 'benzina distributori prezzi', fonti: 'siti giornali', messaggi: 'avviso comunicazione finestra apertura immagine link sondaggio voti domanda', notizie: 'categoria evidenza nascondi unire doppioni uguali', ultimora: 'ultima ora striscia prima', storico: 'annulla modifiche tornare indietro' };

/** Al massimo otto risultati: { segno, titolo, sotto, vai }. */
export function trova(testo, ctx, pagine) {
  const parole = semplice(testo).split(/\s+/).filter(Boolean);
  if (!parole.length) return [];
  const va = (t) => { const s = semplice(t); return parole.every((p) => s.includes(p)); };
  return [
    ...Object.entries(pagine).filter(([k, [nome]]) => k !== 'altro' && va(`${nome} ${ALTRE_PAROLE[k] ?? ''}`)).map(([k, [nome, segno]]) => ({ segno, titolo: nome, sotto: 'Pagina', dove: `#${k}` })),
    ...ctx.dati.siti.filter((s) => s.tipo !== 'googlenews' && va(s.nome)).slice(0, 3).map((s) => ({ segno: 'fonti', titolo: s.nome, sotto: 'Fonte', dove: '#fonti' })),
    ...ctx.notizie.filter((n) => va(titoloLeggibile(n))).map((n) => ({ segno: 'notizie', titolo: titoloLeggibile(n), sotto: n.fonte, dove: n.scelta.nascondi ? '#notizie/nascoste' : '#notizie/tutte', notizia: n.id }))
  ].slice(0, 8);
}

export function ricerca(ctx, pagine) {
  const lista = h('div', { class: 'trovati', hidden: true });
  const vai = (r) => { if (r.notizia) { ctx.notizia = r.notizia; ctx.cercaNotizie = ''; } campo.value = ''; lista.hidden = true; if (location.hash === r.dove) ctx.ridisegna(); };
  const mostra = () => {
    const voci = trova(campo.value, ctx, pagine);
    lista.hidden = !campo.value.trim();
    lista.replaceChildren(...(voci.length ? voci.map((r) => h('a', { href: r.dove, onclick: () => vai(r) }, icona(r.segno), h('span', {}, h('b', {}, r.titolo), h('small', {}, r.sotto)))) : [h('p', {}, 'Non ho trovato niente.')]));
  };
  const campo = h('input', { type: 'search', placeholder: 'Cerca nel pannello', 'aria-label': 'Cerca nel pannello', autocomplete: 'off', oninput: mostra, onkeydown: (e) => { if (e.key === 'Escape') { campo.value = ''; mostra(); } if (e.key === 'Enter') lista.querySelector('a')?.click(); } });
  return h('div', { class: 'cerca-tutto' }, icona('cerca'), campo, lista);
}
