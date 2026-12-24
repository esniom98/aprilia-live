// Installazioni e Utilizzo: i totali anonimi mandati dall'app e dal sito (admin/server/totali.mjs).
import { h, testa, scheda, scelte, numero, dataLunga } from './pezzi.js';
import { barre, linea } from './grafici.js';
import { sposta } from './conti.js';

const TIPI = { apk: 'Android, APK', iphone: 'iPhone', android: 'Android, da Chrome', computer: 'Computer' };
const SCHEDE = { menu: 'Home', home: 'Notizie', farmacie: 'Farmacie', rifiuti: 'Rifiuti', bus: 'Trasporti', oggi: 'Meteo', necrologi: 'Necrologi', numeri: 'Numeri utili', elezioni: 'Elezioni', cerca: 'Cerca', salvate: 'Salvate' };
const FASCE = { mattina: 'Mattina, 6-13', pomeriggio: 'Pomeriggio, 13-19', sera: 'Sera, 19-24', notte: 'Notte, 0-6' };
const stretto = () => (innerWidth < 700 ? 420 : 900);
const conNomi = (voci, nomi) => voci.filter(([k]) => nomi[k]).map(([k, n]) => [nomi[k], n]);

const spento = (titolo, sotto) => [testa(titolo, sotto), h('div', { class: 'scheda piena modulo' }, h('h2', {}, 'Il conteggio non è ancora attivo'),
  h('p', {}, 'Si accende insieme alla pagina sulla privacy, che va pubblicata prima. Da quel giorno qui compaiono i numeri veri: quelli del passato non si possono recuperare.'),
  h('p', { class: 'sotto' }, 'Si salvano solo totali. Nessun nome, nessun codice del dispositivo, nessuna posizione.'))];

export function installazioni({ conti: c }) {
  const sotto = 'Su quanti dispositivi c\'è l\'app. Conteggio anonimo';
  if (!c) return spento('Installazioni', sotto);
  return [
    testa('Installazioni', [sotto, `Si conta dal ${dataLunga(c.dal)}`]),
    h('div', { class: 'griglia quattro' }, numero('Installazioni da sempre', c.installazioni(), 'dal primo giorno di conteggio'), numero('Usate questo mese', c.totale('persone_mese', { dove: 'app', da: c.mese }), 'il numero più affidabile'),
      numero('Usate questa settimana', c.totale('persone_settimana', { dove: 'app', da: c.lunedi }), 'da lunedì'), numero('Nuove', c.totale('nuove', { dove: 'app', da: sposta(c.oggi, -6) }), 'negli ultimi 7 giorni')),
    h('div', { class: 'griglia' }, scheda('Dispositivi che usano l\'app, settimana per settimana', { class: 'piena' }, linea(c.perSettimana('persone_settimana', 8, { dove: 'app' }).slice(0, -1), 'Dispositivi a settimana', stretto()), h('p', { class: 'sotto' }, 'Ogni punto è una settimana intera, con la data del lunedì. Quella in corso non c\'è.'))),
    h('div', { class: 'griglia pari' }, scheda('Tipo di dispositivo, questo mese', { class: 'piena' }, barre(conNomi(c.classifica('persone_mese', { dove: 'app', da: c.mese }), TIPI))),
      scheda('Come leggere questi numeri', { class: 'piena modulo' }, h('p', {}, 'Quando qualcuno disinstalla, l\'app non può avvisarci: quel dispositivo smette solo di comparire. Per questo conta di più "usate questo mese".'), h('p', { class: 'sotto' }, 'Chi reinstalla l\'app viene contato di nuovo. Chi usa sia l\'app sia il sito conta due volte.')))
  ];
}

export function utilizzo(ctx) {
  const c = ctx.conti, sotto = 'Cosa fanno le persone nell\'app e sul sito';
  if (!c) return spento('Utilizzo', sotto);
  const dove = ctx.dove ?? null, f = { dove, da: sposta(c.oggi, -29) };
  const persone = c.totale('persone_settimana', { dove, da: c.lunedi }), aperture = c.totale('aperture', { dove, da: c.lunedi });
  const cercate = c.classifica('non_trovata', f);
  return [
    testa('Utilizzo', [sotto, `Si conta dal ${dataLunga(c.dal)}`], scelte([[null, 'App e sito'], ['app', 'Solo app'], ['sito', 'Solo sito']], dove, (v) => { ctx.dove = v; ctx.ridisegna(); }, 'Dove')),
    h('div', { class: 'griglia quattro' }, numero('Persone ieri', c.totale('persone', { dove, da: c.ieri, a: c.ieri })), numero('Questa settimana', persone, 'da lunedì'), numero('Questo mese', c.totale('persone_mese', { dove, da: c.mese }), 'dal primo del mese'),
      numero('Aperture a persona', persone ? (aperture / persone).toLocaleString('it-IT', { maximumFractionDigits: 1 }) : 'Nessun dato', 'questa settimana')),
    h('div', { class: 'griglia due' }, scheda('Persone al giorno', { class: 'piena' }, linea(c.perGiorno('persone', 30, { dove }), 'Persone al giorno', Math.min(stretto(), 620))), scheda('Schede più aperte, 30 giorni', { class: 'piena' }, barre(conNomi(c.classifica('scheda', f), SCHEDE).slice(0, 8)))),
    h('div', { class: 'griglia tre' }, scheda('Quando si usa', { class: 'piena' }, barre(conNomi(Object.keys(FASCE).map((k) => [k, c.totale('fascia', { ...f, chiave: k })]), FASCE))),
      scheda('Articoli aperti, per giornale', { class: 'piena' }, barre(c.classifica('giornale', f).slice(0, 8))),
      scheda('Cercato e non trovato', { class: 'piena' }, cercate.length ? barre(cercate.slice(0, 8)) : h('p', { class: 'sotto' }, 'Qui compaiono le parole cercate almeno tre volte senza trovare niente.')))
  ];
}
