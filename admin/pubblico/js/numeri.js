// Numeri: quanti dispositivi usano l'app. Un solo metodo per tutti i periodi, ogni dispositivo conta una volta (admin/server/totali.mjs).
import { h, testa, scheda, dataLunga, cifre } from './pezzi.js';
import { barre, giornoPerGiorno } from './grafici.js';
import { sposta } from './conti.js';

const TIPI = [['Android', ['apk', 'android']], ['iPhone', ['iphone']], ['Computer', ['computer']]];
const SCHEDE = { menu: 'Home', home: 'Notizie', farmacie: 'Farmacie', rifiuti: 'Rifiuti', bus: 'Trasporti', oggi: 'Meteo', necrologi: 'Necrologi', numeri: 'Numeri utili', carburanti: 'Carburanti', elezioni: 'Elezioni', cerca: 'Cerca', salvate: 'Salvate' };
const FASCE = { mattina: 'Mattina, 6-13', pomeriggio: 'Pomeriggio, 13-19', sera: 'Sera, 19-24', notte: 'Notte, 0-6' };
const telefoni = (n) => (n === 1 ? 'dispositivo ha usato l\'app' : 'dispositivi hanno usato l\'app');
const riga = (nome, sotto, n, altro) => h('div', { class: 'riga', ...altro }, h('div', { class: 'testi' }, h('b', {}, nome), sotto && h('small', {}, sotto)), h('strong', {}, n === null ? '-' : cifre(n)));

/** Chi ha l'app aperta. main.js rifà questa riga da sola ogni mezzo minuto (data-adesso). */
export const adesso = ({ dati: { adesso: a } }) => riga([h('span', { class: 'punto' }), 'Adesso'], a ? 'negli ultimi 5 minuti' : 'non riesco a leggerlo, riprovo da solo', a ? a.app : null, { 'data-adesso': '' });

/** I due riquadri che rispondono a "quanti usano l'app?": stanno in Numeri e in Oggi. */
export function quanti(ctx) {
  const c = ctx.conti; if (!c) return h('div', { class: 'griglia' }, scheda('Quanti usano l\'app', { class: 'piena' }, h('p', { class: 'sotto' }, 'I numeri compaiono appena la prima persona apre l\'app.')));
  const d = c.dispositivi, ieri = c.totale('dispositivi', { dove: 'app', da: c.ieri, a: c.ieri }), prima = c.settimanaPrima;
  return h('div', { class: 'griglia pari quanti-usano' },
    scheda('Oggi', { class: 'piena' }, h('p', { class: 'grande' }, cifre(d.oggi.app)), h('b', {}, telefoni(d.oggi.app)), c.dal <= c.ieri && h('p', { class: 'sotto' }, `Ieri, in tutto il giorno: ${cifre(ieri)}`)),
    h('section', { class: 'scheda', 'aria-label': 'Altri periodi' }, adesso(ctx), riga('Ultimi 7 giorni', prima === null ? null : `la settimana prima ${cifre(prima)}`, d.sette.app), riga('Ultimi 30 giorni', 'chi usa davvero l\'app', d.trenta.app)));
}

export function numeri(ctx) {
  const c = ctx.conti, titolo = testa('Numeri', 'Ogni dispositivo conta una volta sola. I tuoi, quelli con la riga "Pannello", non sono contati');
  if (!c) return [titolo, quanti(ctx)];
  const d = c.dispositivi, completo = sposta(c.dal, 29), f = { da: sposta(c.oggi, -29) };
  const conNomi = (voci, nomi) => voci.filter(([k]) => nomi[k]).map(([k, n]) => [nomi[k], n]);
  return [
    titolo, quanti(ctx),
    completo > c.oggi && h('p', { class: 'nota avviso-numeri' }, `Conteggio ripartito da zero il ${dataLunga(c.dal)}: il numero degli ultimi 30 giorni sarà completo dal ${dataLunga(completo)}.`),
    h('div', { class: 'griglia' }, scheda('Dispositivi che hanno usato l\'app, giorno per giorno', { class: 'piena' }, giornoPerGiorno([...c.perGiorno('dispositivi', innerWidth < 700 ? 6 : 13, { dove: 'app' }), [c.oggi, d.oggi.app]]))),
    h('div', { class: 'griglia pari' }, scheda('Con che cosa la aprono, 30 giorni', { class: 'piena' }, barre(TIPI.map(([nome, tipi]) => [nome, tipi.reduce((n, t) => n + (d.trenta.tipi[t] ?? 0), 0)]))),
      h('section', { class: 'scheda', 'aria-label': 'Solo il sito' }, h('h2', {}, 'Solo il sito, senza app'), riga('Oggi', null, d.oggi.sito), riga('Ultimi 7 giorni', null, d.sette.sito), riga('Ultimi 30 giorni', null, d.trenta.sito))),
    h('details', { class: 'scheda piena altri-numeri' }, h('summary', {}, 'Cosa guardano e quando'), h('p', { class: 'sotto' }, 'Quante volte, negli ultimi 30 giorni, app e sito insieme'),
      h('div', { class: 'griglia tre' }, [['Schede più aperte', conNomi(c.classifica('scheda', f), SCHEDE).slice(0, 8)], ['Articoli aperti, per giornale', c.classifica('giornale', f).slice(0, 8)], ['Quando si apre', conNomi(Object.keys(FASCE).map((k) => [k, c.totale('fascia', { ...f, chiave: k })]), FASCE)]].map(([nome, voci]) => h('div', {}, h('h3', {}, nome), barre(voci))))),
    h('details', { class: 'scheda piena altri-numeri' }, h('summary', {}, 'Come contiamo'), h('ul', {},
      ['Un dispositivo è un telefono o un computer, non una persona: chi usa l\'app su due telefoni conta due.', 'Chi ha l\'app conta solo nell\'app. Con iPhone e con l\'app Android scaricata dal sito, però, chi apre anche il sito nel browser compare pure tra "Solo il sito".', 'Chi ha spento le statistiche, o ha un browser che chiede di non essere seguito, non c\'è: i numeri veri sono un po\' più alti.', 'Chi cancella i dati del browser o reinstalla l\'app conta come un dispositivo nuovo.', 'Le nostre prove automatiche e i motori di ricerca non sono contati.'].map((t) => h('li', {}, t))))
  ];
}
