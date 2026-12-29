// Chi c'è adesso, Installazioni e Utilizzo: i totali anonimi mandati dall'app e dal sito (admin/server/totali.mjs).
import { h, testa, scheda, scelte, numero, dataLunga, cifre } from './pezzi.js';
import { barre, linea, colonne, divisa, parti } from './grafici.js';
import { sposta } from './conti.js';

export const TIPI = [['apk', 'Android, file dal sito'], ['iphone', 'iPhone'], ['android', 'Android, dal browser'], ['computer', 'Computer']];
const SCHEDE = { menu: 'Home', home: 'Notizie', farmacie: 'Farmacie', rifiuti: 'Rifiuti', bus: 'Trasporti', oggi: 'Meteo', necrologi: 'Necrologi', numeri: 'Numeri utili', carburanti: 'Carburanti', elezioni: 'Elezioni', cerca: 'Cerca', salvate: 'Salvate' };
const FASCE = { mattina: 'Mattina, 6-13', pomeriggio: 'Pomeriggio, 13-19', sera: 'Sera, 19-24', notte: 'Notte, 0-6' };
const stretto = () => (innerWidth < 700 ? 420 : 900);
const conNomi = (voci, nomi) => voci.filter(([k]) => nomi[k]).map(([k, n]) => [nomi[k], n]);

const spento = (titolo, sotto) => [testa(titolo, sotto), h('div', { class: 'scheda piena modulo' }, h('h2', {}, 'Il conteggio non è ancora attivo'),
  h('p', {}, 'I numeri compaiono appena la prima persona apre l\'app o il sito.'), h('p', { class: 'sotto' }, 'Si salvano solo totali. Nessun nome, nessun codice del dispositivo, nessuna posizione.'))];

/** Sul telefono le due pagine dei numeri stanno sotto lo stesso tasto della barra: qui si passa dall'una all'altra. */
const linguette = (qui) => h('nav', { class: 'linguette', 'aria-label': 'Numeri' }, [['installazioni', 'App'], ['utilizzo', 'Persone']].map(([p, nome]) => h('a', { href: `#${p}`, 'aria-current': p === qui ? 'page' : null }, nome)));

/** La scheda con chi ha l'app o il sito aperto adesso. main.js la rifà da sola ogni mezzo minuto (data-adesso). */
export function adesso(ctx) {
  const a = ctx.dati.adesso, n = (...tipi) => tipi.reduce((t, k) => t + (a?.tipi[k] ?? 0), 0);
  const totale = a ? Object.values(a.tipi).reduce((t, x) => t + x, 0) : 0;
  const chi = [['Android', n('apk', 'android')], ['iPhone', n('iphone')], ['Computer', n('computer', 'sito-computer')], ['Sito dal telefono', n('sito-telefono')]].filter(([, x]) => x);
  return h('section', { class: 'scheda piena adesso', 'data-adesso': '', 'aria-label': 'Adesso' }, h('h2', {}, h('span', { class: 'punto' }), 'Adesso'),
    a ? [h('div', { class: 'quante' }, h('b', {}, cifre(totale)), h('span', {}, totale === 1 ? 'persona con l\'app o il sito aperto' : 'persone con l\'app o il sito aperto')), colonne(a.storia, 'Presenze nelle ultime due ore', 'due ore fa', 'ora'),
      h('small', {}, chi.length ? chi.map(([nome, x]) => `${nome} ${x}`).join(', ') : 'Si aggiorna ogni minuto')] : h('p', { class: 'sotto' }, 'Non riesco a leggere le presenze.'));
}

/** Il numero grande con quanto è cresciuto in una settimana. */
export function crescita(c) {
  const prima = c.inUso.filter(([g]) => g <= sposta(c.oggi, -7)).at(-1)?.[1], piu = prima === undefined ? null : c.dispositivi.inUso - prima;
  return h('p', { class: 'crescita' }, h('b', {}, cifre(c.dispositivi.inUso)), piu !== null && h('span', { class: piu > 0 ? 'su' : null }, `${piu > 0 ? '+' : ''}${piu} in 7 giorni`));
}

export function installazioni(ctx) {
  const c = ctx.conti, sotto = 'Conteggio anonimo: solo totali, nessuna persona riconoscibile';
  if (!c) return spento('Installazioni', sotto);
  const d = c.dispositivi, completo = d.dal && sposta(d.dal, 30);
  const versioni = c.classifica('versione', { dove: 'app', da: c.ieri, a: c.ieri }).sort((x, y) => y[0].localeCompare(x[0], 'it', { numeric: true })), ultima = versioni[0];
  const stati = [['bene', `${cifre(d.inUso)} in uso`, 'Aperte negli ultimi 30 giorni'], ['ferme', `${cifre(d.ferme)} ferme`, 'Ultima apertura da 1 a 3 mesi fa'], ['sparite', `${cifre(d.sparite)} forse disinstallate`, 'Ferme da più di 3 mesi: è una stima']];
  return [
    linguette('installazioni'), testa('Installazioni', sotto),
    h('div', { class: 'griglia primo largo' }, adesso(ctx),
      scheda('App installate e in uso', { class: 'piena' }, crescita(c), linea(c.inUso, 'App in uso', stretto()),
        completo > c.oggi && h('p', { class: 'nota' }, `Questo conteggio è partito il ${dataLunga(d.dal)}: ogni telefono entra quando riapre l'app, quindi il numero è completo dal ${dataLunga(completo)}. Fino ad allora guarda anche "Usate questo mese".`))),
    h('div', { class: 'griglia' }, scheda('Chi la usa ancora', { class: 'piena' }, parti([['bene', d.inUso], ['ferme', d.ferme], ['sparite', d.sparite]], 'alta'),
      h('div', { class: 'stati' }, stati.map(([segno, titolo, spiega]) => h('div', {}, h('i', { class: segno }), h('div', {}, h('b', {}, titolo), h('small', {}, spiega))))))),
    h('div', { class: 'griglia quattro' }, numero('Usate oggi', c.totale('persone', { dove: 'app', da: c.oggi })), numero('Usate questa settimana', c.totale('persone_settimana', { dove: 'app', da: c.lunedi }), 'da lunedì'),
      numero('Usate questo mese', c.totale('persone_mese', { dove: 'app', da: c.mese }), 'dal primo del mese'), numero('Installate da sempre', c.installazioni(), `dal ${dataLunga(c.dal)}`)),
    h('div', { class: 'griglia tre' }, scheda('Su quali dispositivi', { class: 'piena' }, divisa(TIPI.map(([k, nome]) => [nome, d.tipi[k] ?? 0]))),
      scheda('Nuove al giorno', { class: 'piena' }, colonne(c.perGiorno('nuove', 14, { dove: 'app' }).concat([[c.oggi, c.totale('nuove', { dove: 'app', da: c.oggi })]]).map(([, n]) => n), 'Nuove installazioni al giorno', 'due settimane fa', 'oggi', 120), h('p', { class: 'sotto' }, `${cifre(c.totale('nuove', { dove: 'app', da: sposta(c.oggi, -6) }))} negli ultimi 7 giorni`)),
      scheda('Versione dell\'app, ieri', { class: 'piena' }, divisa(ultima ? [[`Ultima, ${ultima[0]}`, ultima[1]], ['Più vecchie', versioni.slice(1).reduce((n, [, x]) => n + x, 0)]] : []))),
    h('p', { class: 'sotto' }, 'Quando qualcuno disinstalla, l\'app non può avvisarci: quel dispositivo smette solo di comparire. Chi reinstalla viene contato di nuovo. Chi ha spento le statistiche non c\'è.')
  ];
}

export function utilizzo(ctx) {
  const c = ctx.conti, sotto = 'Cosa fanno le persone nell\'app e sul sito';
  if (!c) return spento('Utilizzo', sotto);
  const dove = ctx.dove ?? null, f = { dove, da: sposta(c.oggi, -29) };
  const persone = c.totale('persone_settimana', { dove, da: c.lunedi }), aperture = c.totale('aperture', { dove, da: c.lunedi });
  return [
    linguette('utilizzo'), testa('Utilizzo', [sotto, `Si conta dal ${dataLunga(c.dal)}`], scelte([[null, 'App e sito'], ['app', 'Solo app'], ['sito', 'Solo sito']], dove, (v) => { ctx.dove = v; ctx.ridisegna(); }, 'Dove')),
    h('div', { class: 'griglia quattro' }, numero('Persone ieri', c.totale('persone', { dove, da: c.ieri, a: c.ieri })), numero('Questa settimana', persone, 'da lunedì'), numero('Questo mese', c.totale('persone_mese', { dove, da: c.mese }), 'dal primo del mese'),
      numero('Aperture a persona', persone ? (aperture / persone).toLocaleString('it-IT', { maximumFractionDigits: 1 }) : 'Nessun dato', 'questa settimana')),
    h('div', { class: 'griglia due' }, scheda('Persone al giorno', { class: 'piena' }, linea(c.perGiorno('persone', 30, { dove }), 'Persone al giorno', Math.min(stretto(), 620))), scheda('Schede più aperte, 30 giorni', { class: 'piena' }, barre(conNomi(c.classifica('scheda', f), SCHEDE).slice(0, 8)))),
    h('div', { class: 'griglia due' }, scheda('Quando si usa', { class: 'piena' }, barre(conNomi(Object.keys(FASCE).map((k) => [k, c.totale('fascia', { ...f, chiave: k })]), FASCE))),
      scheda('Articoli aperti, per giornale', { class: 'piena' }, barre(c.classifica('giornale', f).slice(0, 8))))
  ];
}
