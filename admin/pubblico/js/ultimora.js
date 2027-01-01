// Ultim'ora: la notizia che scorre per prima nell'app. Di solito è la più nuova; qui l'admin può metterne una davanti per qualche ora.
import { h, testa, scheda, campo, menu, tasto, ora, dataBreve } from './pezzi.js';
import { salva } from './dati.js';
import { oggiRoma } from './conti.js';
import { titoloLeggibile, tempoFa } from './app/logica.js';

const ORE = [[3, '3 ore'], [6, '6 ore'], [12, '12 ore'], [24, 'Un giorno']];
/** Quella scelta a mano, se vale ancora. */
export const ultimaScelta = (dati, adesso = Date.now()) => { const m = dati.correzioni?.ultimora?.manuale; return m?.titolo && (!m.scade || Date.parse(m.scade) > adesso) ? m : null; };

export function ultimora(ctx) {
  const { dati, notizie } = ctx, scelta = ultimaScelta(dati), adesso = dati.notizie.ultimora;
  const durata = menu(ORE.map(([n, nome]) => [n, nome]), 6, { 'aria-label': 'Per quanto tempo' });
  const manda = async (valori, fatto) => { await salva('ultimora', valori, fatto, ctx.ridisegna); ctx.ridisegna(); };
  const quando = (iso) => { const g = oggiRoma(Date.parse(iso)); return g === oggiRoma(Date.now()) ? `alle ${ora(iso)}` : `alle ${ora(iso)} del ${dataBreve(g)}`; };
  const voci = notizie.filter((n) => !n.scelta.nascondi && n.link !== scelta?.link).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 20);
  return [
    testa('Ultim\'ora', 'La notizia che scorre per prima in cima all\'app'),
    h('div', { class: 'griglia' },
      scheda('Adesso', { class: 'piena modulo' }, h('div', {}, h('b', {}, scelta?.titolo ?? (adesso ? titoloLeggibile(adesso) : 'Nessuna notizia nelle ultime ore')),
        h('p', { class: 'sotto' }, scelta ? `Scelta da te, fino ${quando(scelta.scade)}. Poi torna a scegliere il programma` : 'Scelta dal programma: è la più nuova')),
      scelta && h('div', {}, tasto('Torna a quella automatica', () => manda({}, 'Torna a scegliere il programma'), { leggero: true }))),
      h('section', { class: 'scheda', 'aria-label': 'Mettine un\'altra' }, h('h2', {}, 'Mettine un\'altra'), h('div', { class: 'durata' }, campo('Per quanto tempo', durata)),
        voci.map((n) => h('div', { class: 'riga' }, h('div', { class: 'testi' }, h('b', {}, titoloLeggibile(n)), h('small', {}, `${n.fonte} · ${tempoFa(n.data)}`)),
          tasto('Metti', () => manda({ titolo: titoloLeggibile(n), link: n.link, ore: Number(durata.value) }, 'Messa in cima. Nell\'app arriva tra pochi minuti'), { leggero: true, 'aria-label': `Metti in cima: ${titoloLeggibile(n)}` })))))
  ];
}
