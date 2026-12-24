// Il testo delle pagine del sito, scritto con i dati di oggi: serve a Google e a chi apre il sito prima che l'app sia pronta.
// Usa le stesse regole dell'app (app/js), così pagina e app dicono sempre la stessa cosa. Un dato vecchio o mancante non si scrive.
import { PAGINE, indirizzo } from '../app/js/indirizzi.js';
import { urlSicuro, scegliStorie, limitaScheda, titoloLeggibile } from '../app/js/logica.js';
import { turniAdesso, quandoTurno, orarioTurno, farmacieValide, testoOrari, testoChiusura, numeroLeggibile } from '../app/js/farmacie.js';
import { ZONE, NOMI, ECO_SPORTELLO, prossimiGiorni, oggiIso, dataEstesa } from '../app/js/rifiuti.js';
import { meteoValido, descrizioneMeteo, nomeGiorno } from '../app/js/meteo.js';
import { gruppiDi } from '../app/js/numeri.js';
import { pezziDi, VISTE_INFO } from '../app/js/pagine-info.js';
import { METE } from '../app/js/bus.js';

export const sicuro = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const p = (...x) => `<p>${x.join('')}</p>`;
const lista = (voci) => `<ul>${voci.map((v) => `<li>${v}</li>`).join('')}</ul>`;
const legame = (link, testo) => `<a href="${sicuro(link)}">${sicuro(testo)}</a>`;
const VIE = ['home', 'farmacie', 'bus', 'rifiuti', 'oggi', 'numeri'];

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

const trasporti = () => p('Autobus urbani AP, autobus Cotral e treni insieme, con gli orari previsti e il percorso passo per passo.')
  + `<h2>Dove puoi andare</h2>${lista(METE.map((m) => sicuro(m.nome)))}`;

// Solo titolo, giornale e collegamento all'articolo: il testo resta dei giornali
function notizie({ notizie: n }, quando, { categoria = 'top' } = {}) {
  const storie = limitaScheda(scegliStorie(n?.storie ?? [], { categoria }), categoria, n?.limiti);
  return lista(storie.filter((s) => urlSicuro(s.link)).map((s) => `${legame(urlSicuro(s.link), titoloLeggibile(s))} (${sicuro(s.fonte)})`));
}

const benvenuto = (dati, quando) => p(sicuro(PAGINE.menu.descrizione)) + lista(VIE.map((v) => legame(indirizzo(v, true), PAGINE[v].titolo)))
  + `<h2>Notizie di oggi</h2>${notizie(dati, quando)}`;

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

const TESTI = { ...Object.fromEntries(VISTE_INFO.map((v) => [v, info(v)])), menu: benvenuto, home: notizie, farmacie, rifiuti, oggi: meteo, numeri, bus: trasporti };

/** Tutte le pagine da scrivere, con i titoli e le descrizioni scritti dal pannello (scritte, da dati/config/pagine-google.json): { via, vista, titolo, descrizione, testo, google }. Google falso: la pagina esiste ma resta fuori dai motori di ricerca. */
export function tutteLePagine(dati, quando = new Date(), scritte = {}) {
  const pagina = (vista, altro = {}, scelta) => ({ vista, via: indirizzo(vista, true), ...PAGINE[vista], ...scritte[vista], google: !!TESTI[vista], testo: TESTI[vista]?.(dati, quando, scelta) ?? '', ...altro });
  const nomi = dati.notizie?.categorie?.nomi ?? {};
  return [
    ...['menu', ...VIE, 'necrologi', 'cerca', 'salvate', 'impostazioni', ...VISTE_INFO].map((v) => pagina(v)),
    ...ZONE.map((z) => pagina('rifiuti', { via: `/rifiuti/zona-${z.n}`, titolo: `Calendario rifiuti Aprilia, zona ${z.n}`, descrizione: `Raccolta differenziata ad Aprilia, zona ${z.n} (${z.luoghi}): cosa si ritira oggi e nei prossimi giorni.` }, { zona: z.n })),
    ...(dati.notizie?.categorie?.ordine ?? []).map((c) => pagina('home', { via: `/notizie/${c}`, titolo: `${nomi[c]}: notizie di Aprilia`, descrizione: `${nomi[c]} ad Aprilia (LT): le ultime notizie dai giornali locali.` }, { categoria: c }))
  ];
}
