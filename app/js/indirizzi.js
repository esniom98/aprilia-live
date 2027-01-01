// Gli indirizzi delle pagine, con titolo e descrizione per Google.
// Sul dominio (cartella sito/) ogni pagina ha un indirizzo vero, come /farmacie; dove le pagine vere non ci sono si usa #farmacie.
const NOMI = { menu: '', home: 'notizie', oggi: 'meteo', bus: 'trasporti', farmacie: 'farmacie', rifiuti: 'rifiuti', necrologi: 'necrologi', numeri: 'numeri-utili', carburanti: 'carburanti', cerca: 'cerca', salvate: 'salvate', impostazioni: 'impostazioni', elezioni: 'elezioni', privacy: 'privacy', contatti: 'contatti', fonti: 'fonti' };
const VISTE = { ...Object.fromEntries(Object.entries(NOMI).map(([vista, nome]) => [nome || 'menu', vista])), numeri: 'numeri' };

export const NOME_SITO = 'Aprilia Live - Tutto sulla città di Aprilia';
/** Titolo e descrizione di ogni pagina. */
export const PAGINE = {
  menu: { titolo: NOME_SITO, descrizione: 'Tutto sulla città di Aprilia (LT): notizie, farmacia di turno, autobus e treni, raccolta differenziata, meteo, necrologi e numeri utili.' },
  home: { titolo: 'Notizie di Aprilia oggi', descrizione: 'Le notizie di Aprilia (LT) di oggi raccolte dai giornali locali: cronaca, politica, sport, eventi e viabilità.' },
  farmacie: { titolo: 'Farmacia di turno oggi ad Aprilia', descrizione: 'Qual è la farmacia di turno oggi e stanotte ad Aprilia, con indirizzo e telefono, e gli orari di tutte le farmacie della città.' },
  bus: { titolo: 'Autobus e treni ad Aprilia: orari', descrizione: 'Orari di autobus urbani, Cotral e treni ad Aprilia: scrivi dove vuoi andare e vedi il primo che parte.' },
  rifiuti: { titolo: 'Raccolta differenziata Aprilia: calendario', descrizione: 'Calendario della raccolta differenziata ad Aprilia, zona per zona: cosa si ritira oggi e nei prossimi giorni.' },
  oggi: { titolo: 'Meteo Aprilia oggi e domani', descrizione: 'Previsioni del tempo ad Aprilia (LT): adesso, nelle prossime ore e nei prossimi giorni, con pioggia, vento e qualità dell\'aria.' },
  numeri: { titolo: 'Numeri utili di Aprilia', descrizione: 'I numeri di telefono che servono ad Aprilia: emergenze, guardia medica, Comune, Polizia Locale, rifiuti e guasti.' },
  carburanti: { titolo: 'Prezzi benzina e gasolio ad Aprilia', descrizione: 'I prezzi di benzina, gasolio, GPL e metano dei distributori di Aprilia (LT), dal più economico, con la mappa. Dati del Ministero, aggiornati ogni giorno.' },
  privacy: { titolo: 'Informativa sulla privacy', descrizione: 'Quali dati tratta Aprilia Live, perché e per quanto tempo. Niente registrazione, niente pubblicità, niente cookie.' },
  contatti: { titolo: 'Contatti', descrizione: 'Come scrivere ad Aprilia Live: segnala un errore, chiedi di togliere una notizia, proponi un\'idea.' },
  fonti: { titolo: 'Fonti', descrizione: 'Da dove arrivano le notizie e le informazioni di Aprilia Live: giornali locali, farmacie, trasporti, rifiuti e meteo.' },
  necrologi: { titolo: 'Necrologi' }, cerca: { titolo: 'Cerca' }, salvate: { titolo: 'Notizie salvate' }, impostazioni: { titolo: 'Impostazioni' }, elezioni: { titolo: 'Elezioni comunali' }
};
export const titoloCompleto = (titolo) => (titolo === NOME_SITO ? titolo : `${titolo} - Aprilia Live`);

export const titoloZona = (n) => `Calendario rifiuti Aprilia, zona ${n}`;
export const titoloCategoria = (nome) => `${nome}: notizie di Aprilia`;

/** Il titolo di una pagina: quello scritto dal pannello (sito/genera.mjs lo mette nella pagina) o quello di qui sopra. categoria: il nome. */
export function titoloPagina(vista, { zona, categoria } = {}) {
  if (zona || categoria) return titoloCompleto(zona ? titoloZona(zona) : titoloCategoria(categoria));
  let scritti; try { scritti = JSON.parse(document.querySelector('meta[name="al-titoli"]').content); } catch { /* nessun titolo cambiato */ }
  return titoloCompleto(scritti?.[vista] ?? PAGINE[vista].titolo);
}

/** Vero solo sul sito preparato da sito/genera.mjs, dove ogni pagina esiste davvero. */
const pagineVere = () => !!globalThis.document?.querySelector('meta[name="al-pagine"]');

/** L'indirizzo di una pagina. */
export const indirizzo = (vista, vere = pagineVere()) => (vere ? `/${NOMI[vista]}` : `#${NOMI[vista]}`);

/** Da un indirizzo alla pagina: { vista, zona, categoria }. Vista è null se l'indirizzo non si conosce. */
export function leggiIndirizzo({ pathname, hash }, vere = pagineVere()) {
  const [nome, resto] = (vere && hash.length < 2 ? pathname : hash.slice(1)).split('/').filter(Boolean);
  const vista = nome ? (Object.hasOwn(VISTE, nome) ? VISTE[nome] : Object.hasOwn(NOMI, nome) ? nome : null) : 'menu';
  const zona = vista === 'rifiuti' ? Number(/^zona-([1-6])$/.exec(resto ?? '')?.[1]) || null : null;
  return { vista, zona, categoria: vista === 'home' && /^[a-z]+$/.test(resto ?? '') ? resto : null };
}

/** La pagina dell'app a cui porta un indirizzo di aprilialive.it; null se è un altro sito o una pagina che nell'app non c'è. */
export function paginaNostra(url) {
  try { const u = new URL(url); return u.hostname === 'aprilialive.it' ? leggiIndirizzo({ pathname: u.pathname, hash: '' }, true).vista : null; } catch { return null; }
}
