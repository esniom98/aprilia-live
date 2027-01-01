// Barra in basso: quali tasti ci sono e quale è acceso. Solo logica (nessuna pagina), provata in test/barra.test.mjs.
// Uguale in ogni pagina: Home · tre sezioni scelte dall'utente (di base Notizie, Farmacie, Rifiuti) · Sezioni (tutte, Impostazioni, Condividi l'app).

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
export const BARRA_PREDEFINITA = ['notizie', 'farmacie', 'rifiuti'];
export const TASTI_FISSI = 3;
const PAGINE_ALTRO = ['cerca', 'salvate', 'impostazioni', 'privacy', 'contatti', 'fonti']; // pagine senza un tasto loro: si accende "Sezioni"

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

/**
 * I cinque tasti, uguali in tutta l'app: Home · tre sezioni scelte · Sezioni. Acceso quello della pagina in cui si è;
 * se la sezione non è tra le tre (o si è in Cerca, Salvate, Impostazioni) si accende "Sezioni".
 */
export function tastiBarra(vista, scelte, altroAperto = false) {
  const fisse = scelteValide(scelte);
  const qui = sezioneDiVista(vista);
  const tasti = [{ id: 'menu', tipo: 'home', nome: 'Home', vista: 'menu', acceso: vista === 'menu' && !altroAperto }];
  for (const id of fisse) { const s = trova(id); tasti.push({ id, tipo: 'sezione', nome: s.breve, vista: s.vista, acceso: !altroAperto && id === qui }); }
  tasti.push({ id: 'altro', tipo: 'altro', nome: 'Sezioni', acceso: altroAperto || PAGINE_ALTRO.includes(vista) || Boolean(qui && !fisse.includes(qui)) });
  return tasti;
}
