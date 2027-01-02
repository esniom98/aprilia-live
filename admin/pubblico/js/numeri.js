// Numeri: quanti dispositivi usano l'app. Un solo metodo per tutti i periodi, ogni dispositivo conta una volta (admin/server/totali.mjs).
import { h, testa, scheda, scelte, dataLunga, cifre } from './pezzi.js';
import { titoloLeggibile } from './app/logica.js';
import { barre, giornoPerGiorno } from './grafici.js';
import { sposta, articoliAperti } from './conti.js';

const TIPI = [['Android', ['apk', 'android']], ['iPhone', ['iphone']], ['Computer', ['computer']]];
const SCHEDE = { menu: 'Home', home: 'Notizie', farmacie: 'Farmacie', rifiuti: 'Rifiuti', bus: 'Trasporti', oggi: 'Meteo', necrologi: 'Necrologi', numeri: 'Numeri utili', carburanti: 'Carburanti', elezioni: 'Elezioni', cerca: 'Cerca', salvate: 'Salvate', impostazioni: 'Impostazioni', privacy: 'Privacy', contatti: 'Contatti', fonti: 'Fonti' };
const PERIODI = [['oggi', 'Oggi', 1], ['sette', '7 giorni', 7], ['trenta', '30 giorni', 30]], ARTICOLI = 10;
const DOVE = [[null, 'App e sito'], ['app', 'Solo app'], ['sito', 'Solo sito']];
const FASCE = { mattina: 'Mattina, 6-13', pomeriggio: 'Pomeriggio, 13-19', sera: 'Sera, 19-24', notte: 'Notte, 0-6' };
const telefoni = (n) => (n === 1 ? 'dispositivo ha usato l\'app' : 'dispositivi hanno usato l\'app');
const riga = (nome, sotto, n, altro) => h('div', { class: 'riga', ...altro }, h('div', { class: 'testi' }, h('b', {}, nome), sotto && h('small', {}, sotto)), h('strong', {}, n === null ? '-' : typeof n === 'string' ? n : cifre(n)));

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

/** Quanti dispositivi, arrivati negli ultimi 30 giorni, sono tornati dopo il primo giorno. Chi è arrivato oggi non ha ancora potuto. */
function tornano(c) {
  const f = { da: sposta(c.oggi, -30), a: c.ieri };
  return h('section', { class: 'scheda', 'aria-label': 'Tornano dopo il primo giorno' }, h('h2', {}, 'Tornano dopo il primo giorno'), [['App', 'app'], ['Solo il sito', 'sito']].map(([nome, dove]) => {
    const nuovi = c.totale('nuovi', { ...f, dove }), tornati = c.totale('tornati', { ...f, dove });
    return nuovi ? riga(nome, `${cifre(tornati)} su ${cifre(nuovi)} arrivati negli ultimi 30 giorni`, `${Math.round((tornati / nuovi) * 100)}%`) : riga(nome, 'si vede dal giorno dopo i primi arrivi', null);
  }));
}

/** Quante volte si apre ogni pagina e ogni articolo, e quanti dispositivi leggono. */
function visualizzazioni(ctx) {
  const c = ctx.conti, dove = ctx.dove ?? null, di = (x) => (dove ? x[dove] : x.app + x.sito), [periodo, , giorni] = PERIODI.find(([p]) => p === ctx.periodo) ?? PERIODI[1], da = sposta(c.oggi, 1 - giorni);
  const volte = new Map(c.classifica('scheda', { da, dove })), pagine = Object.entries(SCHEDE).map(([k, nome]) => [nome, volte.get(k) ?? 0]).sort((a, b) => b[1] - a[1]);
  const { totale, daLink, elenco } = articoliAperti(c, ctx.dati.archivio.articoli, da, dove), quanti = di(c.dispositivi[periodo]), lettori = c.lettoriDal ? di(c.lettori[periodo]) : null, interi = c.lettoriDal && c.lettoriDal < da, mostrati = elenco.filter(([a]) => a), visti = ctx.tuttiArticoli ? mostrati : mostrati.slice(0, ARTICOLI);
  const media = quanti > 0 && (totale - daLink) / quanti; // chi arriva da un link condiviso non è tra i dispositivi
  return h('section', { class: 'visualizzazioni', 'aria-label': 'Visualizzazioni' }, h('h2', {}, 'Visualizzazioni'), h('p', { class: 'sotto' }, 'Quante volte si apre ogni pagina e ogni articolo'),
    scelte(PERIODI.map(([p, nome]) => [p, nome]), periodo, (p) => { ctx.periodo = p; ctx.ridisegna(); }, 'Periodo'),
    scelte(DOVE, dove, (x) => { ctx.dove = x; ctx.ridisegna(); }, 'App o sito'),
    h('div', { class: 'griglia pari' },
      scheda('Pagine', { class: 'piena' }, barre(pagine)),
      h('section', { class: 'scheda', 'aria-label': 'Articoli' }, h('h2', {}, 'Articoli'),
        riga('Articoli aperti', quanti > 0 && `in media ${media.toLocaleString('it-IT', { maximumFractionDigits: 1 })} per dispositivo`, totale), dove !== 'app' && riga('Da un link condiviso', 'compresi nel totale', daLink),
        riga('Dispositivi che hanno letto', lettori === null ? 'almeno un articolo: si conta appena arriva la versione nuova' : interi && quanti > 0 ? `almeno un articolo: ${Math.round((lettori / quanti) * 100)}% di ${cifre(quanti)}` : `almeno un articolo: si conta dal ${dataLunga(c.lettoriDal)}`, lettori),
        visti.map(([a, n]) => h('div', { class: 'riga letto' }, h('div', { class: 'testi' }, h('b', {}, titoloLeggibile(a)), h('small', {}, a.fonte)), h('strong', {}, cifre(n)))),
        mostrati.length > ARTICOLI && h('div', { class: 'riga' }, h('button', { type: 'button', class: 'testo-tasto', onclick: () => { ctx.tuttiArticoli = !ctx.tuttiArticoli; ctx.ridisegna(); } }, ctx.tuttiArticoli ? 'Mostra solo i primi' : `Mostra tutti (${cifre(mostrati.length)})`)))));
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
    visualizzazioni(ctx),
    h('div', { class: 'griglia pari' }, h('div', { class: 'griglia colonna' }, scheda('Con che cosa la aprono, 30 giorni', { class: 'piena' }, barre(TIPI.map(([nome, tipi]) => [nome, tipi.reduce((n, t) => n + (d.trenta.tipi[t] ?? 0), 0)]))), tornano(c)),
      h('section', { class: 'scheda', 'aria-label': 'Solo il sito' }, h('h2', {}, 'Solo il sito, senza app'), riga('Oggi', null, d.oggi.sito), riga('Ultimi 7 giorni', null, d.sette.sito), riga('Ultimi 30 giorni', null, d.trenta.sito))),
    h('details', { class: 'scheda piena altri-numeri' }, h('summary', {}, 'Giornali e orari'), h('p', { class: 'sotto' }, 'Quante volte, negli ultimi 30 giorni, app e sito insieme'),
      h('div', { class: 'griglia pari' }, [['Articoli aperti, per giornale', c.classifica('giornale', f).slice(0, 8)], ['Quando si apre', conNomi(Object.keys(FASCE).map((k) => [k, c.totale('fascia', { ...f, chiave: k })]), FASCE)]].map(([nome, voci]) => h('div', {}, h('h3', {}, nome), barre(voci))))),
    h('details', { class: 'scheda piena altri-numeri' }, h('summary', {}, 'Come contiamo'), h('ul', {},
      ['Un dispositivo è un telefono o un computer, non una persona: chi usa l\'app su due telefoni conta due.', 'Chi ha l\'app conta solo nell\'app. Con iPhone e con l\'app Android scaricata dal sito, però, chi apre anche il sito nel browser compare pure tra "Solo il sito".', 'Chi ha spento le statistiche, o ha un browser che chiede di non essere seguito, non c\'è: i numeri veri sono un po\' più alti.', 'Chi cancella i dati del browser o reinstalla l\'app conta come un dispositivo nuovo.', 'Un articolo conta ogni volta che si apre, anche se è la stessa persona. Dal 2 gennaio 2027 contano anche i link condivisi; quello che si legge poi sul sito del giornale non lo vediamo.', '"Dispositivi che hanno letto" non comprende chi apre solo un link condiviso. "Tornano" guarda solo chi è arrivato dopo il 2 gennaio 2027.', 'Le nostre prove automatiche e i motori di ricerca non sono contati.'].map((t) => h('li', {}, t))))
  ];
}
