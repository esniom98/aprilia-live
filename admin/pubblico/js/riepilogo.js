// Riepilogo: i numeri, cosa ha bisogno di Simone, cosa sta per scadere e se i servizi vanno.
import { h, icona, stato, testa, scheda, numero, dataLunga, ora } from './pezzi.js';
import { frase } from './sicurezza.js';
import { FILTRI, scadenzeAccessi, scadenze, servizi, oggiRoma, sposta } from './conti.js';
import { tempoFa } from './app/logica.js';
import { fontiRotte, sitiNuovi } from './fonti.js';

const GIORNI_AVVISO = 21; // si segnala da fare quando manca meno di così
const quanti = (n, una, tante) => `${n} ${n === 1 ? una : tante}`;

export function riepilogo({ dati, notizie, conti }) {
  const adesso = Date.now(), oraRoma = Number(new Date(adesso).toLocaleString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }));
  const oggi = oggiRoma(adesso), dubbie = notizie.filter(FILTRI.dubbie[1]).length, rotte = fontiRotte(dati).length, nuovi = sitiNuovi(dati).length;
  const fine = scadenze(dati), va = servizi(dati, adesso), guasti = va.filter(([, bene]) => !bene);
  const calendari = [['Calendario dei rifiuti', fine.rifiuti], ['Orari delle farmacie', fine.farmacie], ['Orari dei bus urbani', fine.bus], ['Orari Cotral', fine.cotral], ['Orari dei treni', fine.treni]].filter(([, a]) => a).sort((x, y) => x[1].localeCompare(y[1]));
  const accessi = scadenzeAccessi(dati.sicurezza, adesso);
  const fare = [
    ...accessi.filter((s) => s.urgente).map((s) => [`${s.nome}: ${frase(s)}`, 'Vedi i passi', '#sicurezza']),
    ...guasti.map(([nome, , perche]) => [`${nome}: ${perche}`]),
    dubbie && [quanti(dubbie, 'notizia con categoria incerta', 'notizie con categoria incerta'), 'Controlla', '#notizie/dubbie'],
    rotte && [quanti(rotte, 'fonte non risponde', 'fonti non rispondono'), 'Vedi', '#fonti'],
    nuovi && [quanti(nuovi, 'sito nuovo da valutare', 'siti nuovi da valutare'), 'Decidi', '#fonti'],
    ...calendari.filter(([, a]) => a >= oggi && a <= sposta(oggi, GIORNI_AVVISO)).map(([nome, a]) => [`${nome}: scade il ${dataLunga(a)}`])
  ].filter(Boolean);
  const c = conti, persone = c && c.totale('persone', { da: c.ieri, a: c.ieri });
  const aggiornate = c && c.totale('versione', { da: c.ieri, a: c.ieri });
  const ultima = c && c.classifica('versione', { da: c.ieri, a: c.ieri }).sort((x, y) => y[0].localeCompare(x[0], 'it', { numeric: true }))[0];
  return [
    testa(`${oraRoma >= 5 && oraRoma < 14 ? 'Buongiorno' : oraRoma < 18 && oraRoma >= 14 ? 'Buon pomeriggio' : 'Buonasera'} Simone`, `Ultimo aggiornamento delle notizie: ${ora(dati.notizie.aggiornato)}, ${tempoFa(dati.notizie.aggiornato, adesso)}`,
      h('a', { class: 'tasto leggero', href: 'https://aprilialive.it', target: '_blank', rel: 'noopener' }, icona('occhio'), 'Vedi come cittadino')),
    h('div', { class: 'griglia quattro' },
      numero('Dispositivi con l\'app', c && c.totale('persone_mese', { dove: 'app', da: c.mese }), 'usata questo mese'),
      numero('Persone ieri', persone, 'app e sito'),
      numero('Con l\'ultima versione', c && (aggiornate ? `${Math.round((ultima[1] / aggiornate) * 100)}%` : 'Nessun dato'), aggiornate ? `ieri, versione ${ultima[0]}` : null),
      numero('Articoli aperti', c && c.totale('giornale', { da: sposta(c.oggi, -7) }), 'negli ultimi 7 giorni')),
    h('div', { class: 'griglia due' },
      scheda('Da guardare', {}, fare.length ? fare.map(([testo, cosa, dove]) => h('div', { class: 'riga' }, icona('attenzione'), h('b', { class: 'testi' }, testo), dove && h('a', { class: 'tasto leggero', href: dove }, cosa))) : h('p', { class: 'vuoto' }, 'Niente da fare, tutto a posto.')),
      scheda('Calendari e scadenze', {}, calendari.map(([nome, a]) => h('div', { class: 'riga' }, icona('calendario'), h('div', { class: 'testi' }, h('b', {}, nome), h('small', {}, `${a < oggi ? 'finito' : 'fino'} al ${dataLunga(a)}`)))),
        accessi.filter((s) => s.cosa !== 'copia' && s.data).map((s) => h('div', { class: 'riga' }, icona('scudo'), h('div', { class: 'testi' }, h('b', {}, s.nome), h('small', {}, frase(s))), h('a', { class: 'tasto leggero', href: '#sicurezza' }, 'Passi'))))),
    h('section', { class: 'scheda funziona', 'aria-label': 'Servizi' }, h('h2', {}, guasti.length ? quanti(guasti.length, 'servizio da controllare', 'servizi da controllare') : 'Tutto funziona'), va.map(([nome, bene]) => stato(bene ? 'bene' : 'male', nome)))
  ];
}
