// Il testo delle pagine del sito, scritto con i dati di oggi: serve a Google e a chi apre il sito prima che l'app sia pronta.
// Usa le stesse regole dell'app (app/js), così pagina e app dicono sempre la stessa cosa. Un dato vecchio o mancante non si scrive.
import { PAGINE, indirizzo, titoloZona, titoloCategoria } from '../app/js/indirizzi.js';
import { urlSicuro, scegliStorie, limitaScheda, titoloLeggibile } from '../app/js/logica.js';
import { turniAdesso, quandoTurno, orarioTurno, farmacieValide, testoOrari, testoChiusura, numeroLeggibile } from '../app/js/farmacie.js';
import { ZONE, NOMI, ECO_SPORTELLO, prossimiGiorni, oggiIso, dataEstesa } from '../app/js/rifiuti.js';
import { meteoValido, descrizioneMeteo, nomeGiorno } from '../app/js/meteo.js';
import { gruppiDi } from '../app/js/numeri.js';
import { TIPI_CARBURANTE, carburantiValidi, carburantiRecenti, classifica, euro } from '../app/js/carburanti.js';
import { pezziDi, VISTE_INFO } from '../app/js/pagine-info.js';
import { METE } from '../app/js/bus.js';

export const sicuro = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const p = (...x) => `<p>${x.join('')}</p>`;
const lista = (voci) => `<ul>${voci.map((v) => `<li>${v}</li>`).join('')}</ul>`;
const legame = (link, testo) => `<a href="${sicuro(link)}">${sicuro(testo)}</a>`;
const VIE = ['home', 'farmacie', 'bus', 'rifiuti', 'oggi', 'numeri', 'carburanti'];

const riga = (f) => [f.indirizzo, f.telefono && `tel. ${numeroLeggibile(f.telefono)}`].filter(Boolean).map(sicuro).join(', ');
const diTurno = (voci, frase) => voci.map((t) => `<strong>${sicuro(t.f?.nome ?? t.nome)}</strong>${t.f ? `, ${riga(t.f)}` : ''}${frase(t) ? `. ${sicuro(frase(t))}.` : ''}`);

function farmacie({ turno, farmacie: dati }, quando) {
  const elenco = farmacieValide(dati) ? dati.farmacie : [];
  const t = turniAdesso(turno, elenco, quando);
  return [
    t.ora.length ? `<h2>Farmacia di turno oggi, ${sicuro(dataEstesa(oggiIso(quando)))}</h2>${lista(diTurno(t.ora, (v) => quandoTurno(t, v)))}` : '',
    t.domani.length ? `<h2>${sicuro(t.etichettaDomani)}</h2>${lista(diTurno(t.domani, (v) => orarioTurno(v.turno)))}` : '',
    elenco.length ? `<h2>Tutte le farmacie di Aprilia</h2>${lista(elenco.map((f) => `<strong>${sicuro(f.nome)}</strong>, ${[riga(f), sicuro(testoOrari(f, quando)), sicuro(testoChiusura(f) ?? '')].filter(Boolean).join('. ')}`))}` : ''
  ].join('');
}

const giorniDi = (dati, zona, quando, quanti) => prossimiGiorni(dati, zona, oggiIso(quando), quanti).map((g) => `${sicuro(dataEstesa(g.data))}: <strong>${sicuro(NOMI[g.tipo])}</strong>`);
function rifiuti({ rifiuti: dati }, quando, { zona } = {}) {
  if (zona) {
    const giorni = giorniDi(dati, zona, quando, 14);
    return p(`Località: ${sicuro(ZONE[zona - 1].luoghi)}.`) + (giorni.length ? `<h2>I prossimi ritiri</h2>${lista(giorni)}` : '') + p(legame('/rifiuti', 'Tutte le zone'));
  }
  return ZONE.map((z) => { const g = giorniDi(dati, z.n, quando, 3); return `<h2>${legame(`/rifiuti/zona-${z.n}`, `Zona ${z.n}`)}</h2>${p(sicuro(z.luoghi))}${g.length ? lista(g) : ''}`; }).join('')
    + `<h2>Eco sportello</h2>${p(sicuro(`${ECO_SPORTELLO.indirizzo}. ${ECO_SPORTELLO.orari}. ${ECO_SPORTELLO.nota}`))}`;
}

function meteo({ meteo: m }, quando) {
  if (!meteoValido(m, quando.getTime())) return '';
  const oggi = oggiIso(quando);
  return `<h2>Adesso</h2>${p(`${m.adesso.temp}°, ${sicuro(descrizioneMeteo(m.adesso.codice, m.adesso.giorno).testo.toLowerCase())}.`)}<h2>Prossimi giorni</h2>`
    + lista(m.giorni.filter((g) => g.data >= oggi).map((g) => `<strong>${sicuro(nomeGiorno(g.data, oggi))}</strong>: ${sicuro(descrizioneMeteo(g.codice).testo.toLowerCase())}, minima ${g.min}°, massima ${g.max}°${typeof g.pioggia === 'number' ? `, pioggia ${g.pioggia}%` : ''}`));
}

const numeri = ({ numeri: dati }) => (gruppiDi(dati).length ? p(`<strong>${sicuro(dati.emergenza.nome)}: ${sicuro(dati.emergenza.numero)}</strong>`) : '')
  + gruppiDi(dati).map((g) => `<h2>${sicuro(g.nome)}</h2>${lista(g.voci.map((v) => `<strong>${sicuro(v.nome)}</strong>${v.numero ? `: ${sicuro(v.numero)}` : ''}${v.descrizione ? `. ${sicuro(v.descrizione)}` : ''}`))}`).join('');

function carburanti({ carburanti: dati }, quando) {
  if (!carburantiValidi(dati) || !carburantiRecenti(dati, oggiIso(quando))) return p('I prezzi di benzina, gasolio, GPL e metano dei distributori di Aprilia, dal più economico.');
  return p(`Prezzi in vigore alle 8 di ${sicuro(dataEstesa(dati.estrazione))}, fonte Ministero delle Imprese e del Made in Italy (IODL 2.0).`)
    + TIPI_CARBURANTE.map(([tipo, nome]) => { const voci = classifica(dati, tipo); return voci.length ? `<h2>${sicuro(nome)}</h2>${lista(voci.map((x) => `<strong>${euro(x.prezzo)} €</strong> ${sicuro(x.nome)}, ${sicuro(x.indirizzo)}`))}` : ''; }).join('');
}

const trasporti = () => p('Autobus urbani AP, autobus Cotral e treni insieme, con gli orari previsti e il percorso passo per passo.')
  + `<h2>Dove puoi andare</h2>${lista(METE.map((m) => sicuro(m.nome)))}`;

// Solo titolo, giornale e collegamento all'articolo: il testo resta dei giornali
function titoli({ notizie: n }, categoria = 'top') {
  const storie = limitaScheda(scegliStorie(n?.storie ?? [], { categoria }), categoria, n?.limiti).filter((s) => urlSicuro(s.link));
  return storie.length ? lista(storie.map((s) => `${legame(urlSicuro(s.link), titoloLeggibile(s))} (${sicuro(s.fonte)})`)) : '';
}
// La pagina Notizie porta a tutte le categorie che hanno notizie, e ogni categoria riporta alle Notizie
function notizie(dati, quando, { categoria } = {}) {
  if (categoria) { const t = titoli(dati, categoria); return t && t + p(legame('/notizie', 'Tutte le notizie di Aprilia')); }
  const { ordine = [], nomi = {} } = dati.notizie?.categorie ?? {}, piene = ordine.filter((c) => titoli(dati, c));
  return titoli(dati) + (piene.length ? `<h2>Per argomento</h2>${lista(piene.map((c) => legame(`/notizie/${c}`, nomi[c])))}` : '');
}

const benvenuto = (dati) => p(sicuro(PAGINE.menu.descrizione)) + lista(VIE.map((v) => legame(indirizzo(v, true), PAGINE[v].titolo)))
  + `<h2>Notizie di oggi</h2>${titoli(dati)}`;

// Privacy, Contatti e Fonti: gli stessi testi dell'app
const parole = (testo) => [testo].flat().map((t) => (typeof t === 'string' ? sicuro(t) : legame(t.link ?? indirizzo(t.vista, true), t.nome))).join('');
const nomeETesto = (voci) => lista(voci.map((r) => `<strong>${r.link ? legame(r.link, r.nome) : sicuro(r.nome)}</strong>: ${parole(r.testo)}`));
const pezzoInfo = (x) => {
  if (x.indice || x.scelta) return ''; // servono solo nell'app
  if (x.titolo) return `<h2>${sicuro(x.titolo)}</h2>`;
  if (x.schede) return x.schede.map((s) => `<h3>${sicuro(s.nome)}</h3>${nomeETesto(s.righe)}`).join('');
  if (x.tessere || x.righe) return nomeETesto(x.tessere ?? x.righe);
  if (x.voci || x.siti) return lista((x.voci ?? x.siti.map((s) => [s])).map(parole));
  return p(parole(x.email ? [{ nome: x.email, link: x.link }] : x.tasto ? [x.tasto] : x.testo));
};
const info = (vista) => ({ notizie: n }) => pezziDi(vista, { giornali: n?.fonti }).map(pezzoInfo).join('');

const TESTI = { ...Object.fromEntries(VISTE_INFO.map((v) => [v, info(v)])), menu: benvenuto, home: notizie, farmacie, rifiuti, oggi: meteo, numeri, carburanti, bus: trasporti };

// Cosa si trova in ogni categoria, per la descrizione su Google; una categoria nuova usa una frase semplice
const DESCRIZIONI = {
  cronaca: 'Cronaca di Aprilia (LT): incidenti, interventi delle forze dell\'ordine e fatti del giorno, dai giornali locali.',
  politica: 'Politica ad Aprilia (LT): Comune, giunta, consiglio comunale e partiti, con le ultime notizie dai giornali locali.',
  sport: 'Sport ad Aprilia (LT): squadre, partite e risultati della città, con le ultime notizie dai giornali locali.',
  ambiente: 'Ambiente ad Aprilia (LT): rifiuti, discariche, aria, acqua e verde, con le ultime notizie dai giornali locali.',
  eventi: 'Eventi e cultura ad Aprilia (LT): concerti, spettacoli, mostre, feste e incontri in città, dai giornali locali.',
  viabilita: 'Viabilità ad Aprilia (LT): strade chiuse, lavori, traffico sulla Pontina e sulla Nettunense, treni e autobus.',
  annunci: 'Info utili per chi vive ad Aprilia (LT): avvisi, servizi, scadenze e bandi, dai giornali locali.'
};

/** Tutte le pagine da scrivere, con i titoli e le descrizioni scritti dal pannello (scritte, da dati/config/pagine-google.json): { via, vista, titolo, descrizione, testo, google }. Google falso: la pagina esiste ma resta fuori dai motori di ricerca. */
export function tutteLePagine(dati, quando = new Date(), scritte = {}) {
  const pagina = (vista, altro = {}, scelta) => ({ vista, via: indirizzo(vista, true), ...PAGINE[vista], ...scritte[vista], google: !!TESTI[vista], testo: TESTI[vista]?.(dati, quando, scelta) ?? '', ...altro });
  const nomi = dati.notizie?.categorie?.nomi ?? {};
  return [
    ...['menu', ...VIE, 'necrologi', 'cerca', 'salvate', 'impostazioni', 'elezioni', ...VISTE_INFO].map((v) => pagina(v)),
    ...ZONE.map((z) => pagina('rifiuti', { via: `/rifiuti/zona-${z.n}`, breve: `Zona ${z.n}`, titolo: titoloZona(z.n), descrizione: `Cosa si ritira oggi e nei prossimi giorni nella zona ${z.n} di Aprilia: ${z.luoghi}.` }, { zona: z.n })),
    ...(dati.notizie?.categorie?.ordine ?? []).map((c) => pagina('home', { via: `/notizie/${c}`, breve: nomi[c], titolo: titoloCategoria(nomi[c]), descrizione: DESCRIZIONI[c] ?? `${nomi[c]} ad Aprilia (LT): le ultime notizie dai giornali locali.` }, { categoria: c }))
  ];
}
