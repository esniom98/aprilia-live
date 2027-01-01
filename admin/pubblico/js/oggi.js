// Oggi: chi c'è adesso, l'app nel tempo, cosa c'è da fare e cosa si legge di più.
import { h, icona, stato, testa, scheda, dataLunga, cifre } from './pezzi.js';
import { frase } from './sicurezza.js';
import { proposta } from './impronte.js';
import { FILTRI, scadenzeAccessi, scadenze, servizi, oggiRoma, sposta, piuLette } from './conti.js';
import { fontiRotte, sitiNuovi } from './fonti.js';
import { ultimaScelta } from './ultimora.js';
import { quanti } from './numeri.js';
import { titoloLeggibile, urlSicuro } from './app/logica.js';

const GIORNI_AVVISO = 21; // si segnala da fare quando manca meno di così
const conta = (n, una, tante) => `${n} ${n === 1 ? una : tante}`;

/** Le cose che aspettano l'admin: [{ segno, titolo, sotto, tasto, dove }]. */
export function daFare({ dati, notizie, gruppi = [] }) {
  const ora = Date.now(), oggi = oggiRoma(ora), fine = scadenze(dati);
  const dubbie = notizie.filter(FILTRI.dubbie[1]).length, rotte = fontiRotte(dati), nuovi = sitiNuovi(dati).length;
  const calendari = [['Calendario dei rifiuti', fine.rifiuti], ['Orari delle farmacie', fine.farmacie], ['Orari dei bus urbani', fine.bus], ['Orari Cotral', fine.cotral], ['Orari dei treni', fine.treni]];
  return [
    ...scadenzeAccessi(dati.sicurezza, ora).filter((s) => s.urgente).map((s) => ({ segno: 'scudo', titolo: s.nome, sotto: frase(s), tasto: 'Vedi i passi', dove: '#sicurezza' })),
    ...servizi(dati, ora).filter(([, bene]) => !bene).map(([nome, , perche]) => ({ segno: 'attenzione', titolo: nome, sotto: perche })),
    gruppi.length > 0 && { segno: 'unisci', titolo: conta(gruppi.length, 'gruppo di notizie simili', 'gruppi di notizie simili'), sotto: gruppi.slice(0, 2).map((g) => titoloLeggibile(g.voci[0].notizia)).join(' · '), tasto: 'Unisci', dove: '#notizie/unire' },
    dubbie && { segno: 'notizie', titolo: conta(dubbie, 'notizia con categoria incerta', 'notizie con categoria incerta'), sotto: 'Le ha messe il programma, controlla tu', tasto: 'Controlla', dove: '#notizie/dubbie' },
    rotte.length && { segno: 'fonti', titolo: conta(rotte.length, 'fonte non risponde', 'fonti non rispondono'), sotto: rotte.map((s) => s.nome).join(', '), tasto: 'Vedi', dove: '#fonti' },
    nuovi && { segno: 'fonti', titolo: conta(nuovi, 'sito nuovo da valutare', 'siti nuovi da valutare'), sotto: 'Parlano di Aprilia, trovati da soli', tasto: 'Decidi', dove: '#fonti' },
    ...calendari.filter(([, a]) => a && a >= oggi && a <= sposta(oggi, GIORNI_AVVISO)).map(([nome, a]) => ({ segno: 'calendario', titolo: nome, sotto: `fino al ${dataLunga(a)}, poi serve quello nuovo` }))
  ].filter(Boolean);
}

export function oggi(ctx) {
  const { dati, notizie, conti: c } = ctx, fare = daFare(ctx), va = servizi(dati, Date.now()), guasti = va.filter(([, bene]) => !bene).length;
  const lette = c ? piuLette(c, dati.archivio.articoli, 4) : [];
  const servizio = h('details', { class: 'servizi' }, h('summary', {}, stato(guasti ? 'male' : 'bene', guasti ? conta(guasti, 'servizio da controllare', 'servizi da controllare') : 'Tutto funziona')), h('div', { class: 'scheda piena' }, va.map(([nome, bene]) => stato(bene ? 'bene' : 'male', nome))));
  const riga = (f) => {
    const dentro = [icona(f.segno), h('div', { class: 'testi' }, h('b', {}, f.titolo), h('small', {}, f.sotto))];
    return f.dove ? h('a', { class: 'riga apre', href: f.dove }, ...dentro, h('span', { class: 'tasto leggero' }, f.tasto)) : h('div', { class: 'riga' }, ...dentro);
  };
  const letta = ([a, n]) => {
    const nascosta = !notizie.some((x) => x.id === a.id && !x.scelta.nascondi);
    return h('a', { class: 'riga apre', href: `#notizie/${nascosta ? 'nascoste' : 'tutte'}`, onclick: () => { ctx.notizia = a.id; } },
      urlSicuro(a.immagine) && h('img', { src: urlSicuro(a.immagine), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() }), h('div', { class: 'testi' }, h('b', {}, titoloLeggibile(a)), h('small', {}, conta(cifre(n), 'apertura', 'aperture'))));
  };
  const ultima = dati.notizie.ultimora, scelta = ultimaScelta(dati), attivo = dati.messaggi?.attivo, vivo = attivo && Date.parse(attivo.fino) > Date.now();
  const subito = [
    { segno: 'lampo', titolo: 'Scegli l\'ultim\'ora', sotto: scelta ? `Scelta da te: ${scelta.titolo}` : ultima ? `Adesso: ${titoloLeggibile(ultima)}` : 'Adesso non c\'è', tasto: 'Cambia', dove: '#ultimora' },
    { segno: 'messaggio', titolo: 'Messaggio ai cittadini', sotto: vivo ? `Adesso: ${attivo.titolo}` : 'Adesso non ce n\'è nessuno', tasto: vivo ? 'Apri' : 'Scrivi', dove: '#messaggi' }
  ];
  return [
    testa('Oggi', dataLunga(oggiRoma(Date.now())), servizio), proposta(ctx),
    h('div', { class: 'griglia due' },
      h('section', { class: 'scheda da-fare', 'aria-label': 'Da fare' }, h('h2', {}, 'Da fare ', fare.length > 0 && h('span', { class: 'quanti' }, fare.length)), fare.length ? fare.map(riga) : h('p', { class: 'vuoto' }, 'Niente da fare, tutto a posto.')),
      h('section', { class: 'scheda subito', 'aria-label': 'Fai subito' }, h('h2', {}, 'Fai subito'), subito.map(riga))),
    quanti(ctx),
    scheda('Più lette oggi', {}, lette.length ? lette.map(letta) : h('p', { class: 'vuoto' }, 'Ancora nessun articolo aperto oggi.'))
  ];
}
