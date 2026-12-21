// Barra in basso: quali tasti ci sono e quale è acceso. Solo logica (nessuna pagina), provata in test/barra.test.mjs.
// Home · tre sezioni scelte dall'utente (di base Notizie, Meteo, Rifiuti) · Altro (tutte le sezioni, Cerca, Salvate, Impostazioni).

// vista = come si chiama la pagina in main.js; breve = nome che sta sotto il simbolo
export const SEZIONI_BARRA = [
  { id: 'notizie', nome: 'Notizie', breve: 'Notizie', vista: 'home' },
  { id: 'meteo', nome: 'Meteo', breve: 'Meteo', vista: 'oggi' },
  { id: 'farmacie', nome: 'Farmacie', breve: 'Farmacie', vista: 'farmacie' },
  { id: 'rifiuti', nome: 'Rifiuti', breve: 'Rifiuti', vista: 'rifiuti' },
  { id: 'necrologi', nome: 'Necrologi', breve: 'Necrologi', vista: 'necrologi' },
  { id: 'numeri', nome: 'Numeri utili', breve: 'Numeri', vista: 'numeri' }
];
export const BARRA_PREDEFINITA = ['notizie', 'meteo', 'rifiuti'];
export const TASTI_FISSI = 3;
const PAGINE_ALTRO = ['cerca', 'salvate', 'impostazioni']; // pagine che si aprono da "Altro"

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
 * I cinque tasti, con quello acceso.
 * Se si è in una sezione che non sta nella barra (es. Farmacie), il quinto tasto prende il nome e il simbolo di quella sezione.
 */
export function tastiBarra(vista, scelte, altroAperto = false) {
  const fisse = scelteValide(scelte);
  const tasti = [{ id: 'menu', tipo: 'home', nome: 'Home', vista: 'menu', acceso: vista === 'menu' && !altroAperto }];
  for (const id of fisse) { const s = trova(id); tasti.push({ id, tipo: 'sezione', nome: s.breve, vista: s.vista, acceso: sezioneDiVista(vista) === id && !altroAperto }); }
  const sez = sezioneDiVista(vista);
  if (sez && !fisse.includes(sez) && !altroAperto) tasti.push({ id: sez, tipo: 'altro', nome: trova(sez).breve, acceso: true });
  else tasti.push({ id: 'altro', tipo: 'altro', nome: 'Altro', acceso: altroAperto || PAGINE_ALTRO.includes(vista) });
  return tasti;
}
