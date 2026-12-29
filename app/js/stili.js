// Stili dell'app che l'utente sceglie dalle Impostazioni. Ogni stile ha una versione scura e una chiara
// (il tema Scuro / Chiaro / Auto resta una scelta a parte). I colori diventano variabili CSS (--sfondo, --accento, ...).
// Per aggiungere uno stile basta aggiungere una voce qui: le prove automatiche controllano che i testi si leggano bene.

export const STILE_PREDEFINITO = 'live';

export const STILI = [
  {
    id: 'live', nome: 'Aprilia Live', descrizione: "Blu notte e verde lime: lo stile dell'app",
    scuro: { sfondo: '#0E1A33', scheda: '#16264A', testo: '#EEF3FF', secondario: '#A9B8D6', linea: '#22345E', immagine: '#2A4072', accento: '#C6F432', 'su-accento': '#0A0F1E', numero: '#4A5F8F', 'cat-colore': '#B4E05C', 'ora-colore': '#8DB8FF', etichetta: '#C6F432', 'etichetta-foto': '#C6F432', attivo: '#C6F432' },
    chiaro: { sfondo: '#F3F6FB', scheda: '#FFFFFF', testo: '#0E1A33', secondario: '#4A5878', linea: '#DDE3EE', immagine: '#CDD8EC', accento: '#0E1A33', 'su-accento': '#FFFFFF', numero: '#9FB0D2', 'cat-colore': '#3C7A12', 'ora-colore': '#2B5CB8', etichetta: '#2A5BD0', 'etichetta-foto': '#C6F432', attivo: '#0E1A33' }
  },
  {
    id: 'cielo', nome: 'Cielo', descrizione: "Azzurro e arancione, come l'icona",
    scuro: { sfondo: '#0A1C2E', scheda: '#12304C', testo: '#EEF6FF', secondario: '#9DB9D3', linea: '#1D4466', immagine: '#1F4A70', accento: '#3AA9EE', 'su-accento': '#04192B', numero: '#3F6A92', 'cat-colore': '#FFA14D', 'ora-colore': '#7CC4F5', etichetta: '#FF9A3D', 'etichetta-foto': '#FFA14D', attivo: '#4DB3F0' },
    chiaro: { sfondo: '#EEF6FD', scheda: '#FFFFFF', testo: '#0E3E66', secondario: '#4D6A85', linea: '#D3E5F4', immagine: '#C6E0F5', accento: '#0F72B5', 'su-accento': '#FFFFFF', numero: '#9CC3E3', 'cat-colore': '#B5520A', 'ora-colore': '#0F72B5', etichetta: '#C2570A', 'etichetta-foto': '#FFA14D', attivo: '#0F72B5' }
  },
  {
    id: 'notte', nome: 'Notte', descrizione: "Nero e verde lime",
    scuro: { sfondo: '#0B0D10', scheda: '#121519', testo: '#EEF1F4', secondario: '#A7B0BB', linea: '#242A32', immagine: '#1E232A', accento: '#C6F432', 'su-accento': '#0B0D10', numero: '#3A424D', 'cat-colore': '#C6F432', 'ora-colore': '#A7B0BB', etichetta: '#C6F432', 'etichetta-foto': '#C6F432', attivo: '#C6F432' },
    chiaro: { sfondo: '#EEF1F4', scheda: '#FFFFFF', testo: '#0B0D10', secondario: '#4F5761', linea: '#DCE1E6', immagine: '#D3D9DF', accento: '#0B0D10', 'su-accento': '#C6F432', numero: '#A7B0BB', 'cat-colore': '#4D7A00', 'ora-colore': '#3D4650', etichetta: '#4D7A00', 'etichetta-foto': '#C6F432', attivo: '#0B0D10' }
  }
];

// Gli stili tolti nella 0.32.0: chi ne usava uno passa a quello che gli somiglia di più.
const SOSTITUITI = { giornale: 'notte', schede: 'cielo', blunotte: 'live', riquadri: 'notte', colori: 'live', tramonto: 'notte', bosco: 'live' };

export const trovaStile = (id) => STILI.find((s) => s.id === (SOSTITUITI[id] ?? id)) ?? STILI.find((s) => s.id === STILE_PREDEFINITO);

// "Contrasto alto" (Impostazioni > Testo e tasti): vale per tutti gli stili. Sfondi nero o bianco, testo pieno,
// testi secondari quasi come il testo, linee ben visibili. Restano i colori dello stile (accento, etichette).
const CONTRASTO_ALTO = {
  scuro: { sfondo: '#000000', scheda: '#141414', testo: '#FFFFFF', secondario: '#E6E6E6', linea: '#8C8C8C', numero: '#BDBDBD' },
  chiaro: { sfondo: '#FFFFFF', scheda: '#FFFFFF', testo: '#000000', secondario: '#1F1F1F', linea: '#595959', numero: '#4D4D4D' }
};

// Colori di uno stile nel tema scelto (scuro o chiaro), con o senza contrasto alto.
export function coloriStile(id, chiaro, contrastoAlto = false) {
  const stile = trovaStile(id);
  const base = chiaro ? stile.chiaro : stile.scuro;
  return contrastoAlto ? { ...base, ...CONTRASTO_ALTO[chiaro ? 'chiaro' : 'scuro'] } : base;
}

// Mette i colori dello stile sulla pagina. Restituisce il colore di sfondo (serve per la barra del telefono).
export function applicaStile(radice, id, chiaro, contrastoAlto = false) {
  const stile = trovaStile(id);
  const colori = coloriStile(id, chiaro, contrastoAlto);
  radice.removeAttribute('style'); // via i colori di prima, anche quelli rimasti da uno stile che non c'è più
  for (const [nome, valore] of Object.entries(colori)) radice.style.setProperty(`--${nome}`, valore);
  radice.dataset.stile = stile.id;
  return colori.sfondo;
}

/** Mette sulla pagina tema, stile e misure scelti nelle Impostazioni. */
export function applicaTema(scelte) {
  const chiaro = scelte.tema === 'chiaro' || (scelte.tema === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  const radice = document.documentElement;
  radice.dataset.tema = chiaro ? 'chiaro' : 'scuro';
  // Testo e tasti (accessibilità): le misure cambiano in stile.css in base a questi attributi
  radice.dataset.testo = scelte.testo ?? 'normale';
  radice.toggleAttribute('data-contrasto-alto', !!scelte.contrastoAlto);
  radice.toggleAttribute('data-tasti-grandi', !!scelte.tastiGrandi);
  const sfondo = applicaStile(radice, scelte.stile, chiaro, !!scelte.contrastoAlto);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sfondo);
}
