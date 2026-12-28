// Barra in basso: quali tasti ci sono e quale è acceso. Solo logica (nessuna pagina), provata in test/barra.test.mjs.
// Home · tre sezioni scelte dall'utente (di base Notizie, Meteo, Rifiuti) · Altro (tutte le sezioni, Cerca, Salvate, Impostazioni).

// vista = come si chiama la pagina in main.js; breve = nome che sta sotto il simbolo
export const SEZIONI_BARRA = [
  { id: 'notizie', nome: 'Notizie', breve: 'Notizie', vista: 'home' },
  { id: 'meteo', nome: 'Meteo', breve: 'Meteo', vista: 'oggi' },
  { id: 'farmacie', nome: 'Farmacie', breve: 'Farmacie', vista: 'farmacie' },
  { id: 'rifiuti', nome: 'Rifiuti', breve: 'Rifiuti', vista: 'rifiuti' },
  { id: 'bus', nome: 'Trasporti', breve: 'Trasporti', vista: 'bus' },
  { id: 'necrologi', nome: 'Necrologi', breve: 'Necrologi', vista: 'necrologi' },
  { id: 'numeri', nome: 'Numeri utili', breve: 'Numeri', vista: 'numeri' },
  { id: 'carburanti', nome: 'Carburanti', breve: 'Benzina', vista: 'carburanti' },
  { id: 'elezioni', nome: 'Elezioni', breve: 'Elezioni', vista: 'elezioni' } // solo nei mesi prima del voto
];
export const BARRA_PREDEFINITA = ['notizie', 'meteo', 'rifiuti'];
export const TASTI_FISSI = 3;
const PAGINE_ALTRO = ['cerca', 'salvate', 'impostazioni', 'privacy', 'contatti', 'fonti']; // pagine che si aprono da "Altro"

const trova = (id) => SEZIONI_BARRA.find((s) => s.id === id);

/** Le tre sezioni scelte: solo quelle che esistono, senza doppioni, al massimo tre; se non ne resta nessuna, quelle di base. */
export function scelteValide(scelte) {
  const ok = [];
  for (const id of Array.isArray(scelte) ? scelte : []) if (trova(id) && !ok.includes(id)) ok.push(id);
  const tagliate = ok.slice(0, TASTI_FISSI);
  return tagliate.length ? tagliate : [...BARRA_PREDEFINITA];
}

/** Tocco su una sezione nelle Impostazioni: la toglie se c'è (ne resta sempre almeno una), altrimenti la aggiunge; con tre già scelte esce la più vecchia. */
export function alternaScelta(scelte, id) {
  const ora = scelteValide(scelte);
  if (!trova(id)) return ora;
  if (ora.includes(id)) return ora.length > 1 ? ora.filter((x) => x !== id) : ora;
  return [...ora, id].slice(-TASTI_FISSI);
}

/** La sezione a cui appartiene la pagina, se ce l'ha ("home" sono le Notizie, "oggi" il Meteo). */
export function sezioneDiVista(vista) {
  return SEZIONI_BARRA.find((s) => s.vista === vista)?.id ?? null;
}

// Gli strumenti di ogni scheda (barra P1: Home · 2 o 3 strumenti · Sezioni). Il nome della pagina è quello di main.js.
export const STRUMENTI = {
  home: [{ id: 'top', nome: 'Top' }, { id: 'categorie', nome: 'Categorie' }, { id: 'cerca', nome: 'Cerca' }],
  farmacie: [{ id: 'turno', nome: 'Di turno' }, { id: 'aperte', nome: 'Aperte ora' }, { id: 'vicino', nome: 'Vicino a me' }],
  oggi: [{ id: 'ore', nome: 'Ore' }, { id: 'giorni', nome: 'Giorni' }, { id: 'aria', nome: 'Aria' }],
  rifiuti: [{ id: 'oggi', nome: 'Oggi' }, { id: 'calendario', nome: 'Calendario' }, { id: 'cosa', nome: 'Cosa butto?' }],
  necrologi: [{ id: 'recenti', nome: 'Recenti' }, { id: 'funerali', nome: 'Funerali' }, { id: 'cerca', nome: 'Cerca' }],
  numeri: [{ id: '112', nome: '112' }, { id: 'salute', nome: 'Salute' }, { id: 'comune', nome: 'Comune' }],
  carburanti: [{ id: 'prezzi', nome: 'Prezzi' }, { id: 'vicino', nome: 'Vicino a me' }, { id: 'mappa', nome: 'Mappa' }],
  bus: [{ id: 'viaggio', nome: 'Viaggio' }, { id: 'fermate', nome: 'Fermate' }],
  elezioni: [{ id: 'candidati', nome: 'Candidati' }, { id: 'voto', nome: 'Notizie' }]
};

/**
 * I cinque tasti, con quello acceso.
 * - In una scheda (Notizie, Meteo, Farmacie, Rifiuti, Necrologi, Numeri utili): Home · 3 strumenti della scheda · Sezioni.
 *   stato = { strumento: l'ultimo toccato, categoriaTop: si è in "Top", necCercaAperta, busStrumento: 'viaggio' | 'fermate' }
 * - Nel menù e nelle pagine Cerca, Salvate, Impostazioni: Home · 3 sezioni scelte · Altro.
 */
export function tastiBarra(vista, scelte, altroAperto = false, stato = {}) {
  const strumenti = STRUMENTI[vista];
  if (strumenti) {
    let acceso = stato.strumento && strumenti.some((t) => t.id === stato.strumento) ? stato.strumento : strumenti[0].id;
    if (vista === 'home' && acceso !== 'cerca') acceso = stato.categoriaTop === false ? 'categorie' : 'top';
    if (vista === 'necrologi') acceso = stato.necCercaAperta ? 'cerca' : stato.strumento === 'funerali' ? 'funerali' : 'recenti';
    if (vista === 'bus') acceso = strumenti.some((t) => t.id === stato.busStrumento) ? stato.busStrumento : 'viaggio';
    if (vista === 'carburanti') acceso = stato.carbModo === 'mappa' ? 'mappa' : stato.carbOrdine === 'vicino' ? 'vicino' : 'prezzi';
    if (vista === 'elezioni') acceso = stato.elStrumento === 'notizie' ? 'voto' : 'candidati';
    return [
      { id: 'menu', tipo: 'home', nome: 'Home', vista: 'menu', acceso: false },
      ...strumenti.map((t) => ({ id: t.id, tipo: 'strumento', nome: t.nome, acceso: !altroAperto && t.id === acceso })),
      { id: 'altro', tipo: 'altro', nome: 'Sezioni', acceso: altroAperto }
    ];
  }
  const fisse = scelteValide(scelte);
  const tasti = [{ id: 'menu', tipo: 'home', nome: 'Home', vista: 'menu', acceso: vista === 'menu' && !altroAperto }];
  for (const id of fisse) { const s = trova(id); tasti.push({ id, tipo: 'sezione', nome: s.breve, vista: s.vista, acceso: false }); }
  tasti.push({ id: 'altro', tipo: 'altro', nome: 'Altro', acceso: altroAperto || PAGINE_ALTRO.includes(vista) });
  return tasti;
}
