// Stili dell'app che l'utente sceglie dalle Impostazioni. Ogni stile ha una versione scura e una chiara
// (il tema Scuro / Chiaro / Auto resta una scelta a parte). I colori diventano variabili CSS (--sfondo, --accento, ...).
// Per aggiungere uno stile basta aggiungere una voce qui: le prove automatiche controllano che i testi si leggano bene.

export const STILE_PREDEFINITO = 'live';

// I primi sette sono le proposte grafiche iniziali (lo stile scelto per l'app e le proposte A-F), poi tre stili in più.
export const STILI = [
  {
    id: 'live', nome: 'Aprilia Live', descrizione: "Blu notte e verde lime: lo stile scelto per l'app",
    scuro: { sfondo: '#0E1A33', scheda: '#16264A', testo: '#EEF3FF', secondario: '#A9B8D6', linea: '#22345E', immagine: '#2A4072', accento: '#C6F432', 'su-accento': '#0A0F1E', numero: '#4A5F8F', 'cat-colore': '#B4E05C', 'ora-colore': '#8DB8FF', etichetta: '#C6F432', 'etichetta-foto': '#C6F432', attivo: '#C6F432' },
    chiaro: { sfondo: '#F3F6FB', scheda: '#FFFFFF', testo: '#0E1A33', secondario: '#4A5878', linea: '#DDE3EE', immagine: '#CDD8EC', accento: '#0E1A33', 'su-accento': '#FFFFFF', numero: '#9FB0D2', 'cat-colore': '#3C7A12', 'ora-colore': '#2B5CB8', etichetta: '#2A5BD0', 'etichetta-foto': '#C6F432', attivo: '#0E1A33' }
  },
  {
    id: 'giornale', nome: 'Giornale', descrizione: "Proposta A: carta, rosso e titoli classici", fontTitoli: 'Georgia, "Times New Roman", serif', raggio: '8px',
    scuro: { sfondo: '#141414', scheda: '#1F1F1F', testo: '#F2EFE8', secondario: '#ABA59A', linea: '#2E2E2E', immagine: '#333333', accento: '#FF5A4E', 'su-accento': '#141414', numero: '#5A5650', 'cat-colore': '#FF8A80', 'ora-colore': '#C9C2B5', etichetta: '#FF6F66', 'etichetta-foto': '#FF8A80', attivo: '#FF5A4E' },
    chiaro: { sfondo: '#EFEBE3', scheda: '#FBFAF7', testo: '#1A1A1A', secondario: '#5C584F', linea: '#DDD6C7', immagine: '#D9D5CC', accento: '#B3261E', 'su-accento': '#FFFFFF', numero: '#CFC8B8', 'cat-colore': '#B3261E', 'ora-colore': '#4A4740', etichetta: '#B3261E', 'etichetta-foto': '#FF8A80', attivo: '#B3261E' }
  },
  {
    id: 'schede', nome: 'Schede moderne', descrizione: "Proposta B: schede chiare e blu",
    scuro: { sfondo: '#0F1724', scheda: '#1A2436', testo: '#EEF2F8', secondario: '#A3B0C6', linea: '#2A3650', immagine: '#2A3A58', accento: '#5B8DEF', 'su-accento': '#0A1020', numero: '#3F4E6B', 'cat-colore': '#8FB6FF', 'ora-colore': '#C9D6EA', etichetta: '#7FA8F5', 'etichetta-foto': '#8FB6FF', attivo: '#7FA8F5' },
    chiaro: { sfondo: '#F2F4F7', scheda: '#FFFFFF', testo: '#10203A', secondario: '#55627A', linea: '#DDE3EC', immagine: '#D5DFEE', accento: '#1F5FD1', 'su-accento': '#FFFFFF', numero: '#C9D6EA', 'cat-colore': '#1F5FD1', 'ora-colore': '#3D4C63', etichetta: '#1F5FD1', 'etichetta-foto': '#8FB6FF', attivo: '#1F5FD1' }
  },
  {
    id: 'notte', nome: 'Notte', descrizione: "Proposta C: nero e verde lime",
    scuro: { sfondo: '#0B0D10', scheda: '#121519', testo: '#EEF1F4', secondario: '#A7B0BB', linea: '#242A32', immagine: '#1E232A', accento: '#C6F432', 'su-accento': '#0B0D10', numero: '#3A424D', 'cat-colore': '#C6F432', 'ora-colore': '#A7B0BB', etichetta: '#C6F432', 'etichetta-foto': '#C6F432', attivo: '#C6F432' },
    chiaro: { sfondo: '#EEF1F4', scheda: '#FFFFFF', testo: '#0B0D10', secondario: '#4F5761', linea: '#DCE1E6', immagine: '#D3D9DF', accento: '#0B0D10', 'su-accento': '#C6F432', numero: '#A7B0BB', 'cat-colore': '#4D7A00', 'ora-colore': '#3D4650', etichetta: '#4D7A00', 'etichetta-foto': '#C6F432', attivo: '#0B0D10' }
  },
  {
    id: 'blunotte', nome: 'Blu notte', descrizione: "Proposta D: blu notte, blu elettrico e corallo",
    scuro: { sfondo: '#0E1A33', scheda: '#16264A', testo: '#EEF3FF', secondario: '#A9B8D6', linea: '#22345E', immagine: '#2A4072', accento: '#2F6BEB', 'su-accento': '#FFFFFF', numero: '#4A5F8F', 'cat-colore': '#FF8A80', 'ora-colore': '#8DB8FF', etichetta: '#7FA6FF', 'etichetta-foto': '#FF8A80', attivo: '#6E9BFF' },
    chiaro: { sfondo: '#F3F6FB', scheda: '#FFFFFF', testo: '#0E1A33', secondario: '#4A5878', linea: '#DDE3EE', immagine: '#CDD8EC', accento: '#2A5BD0', 'su-accento': '#FFFFFF', numero: '#9FB0D2', 'cat-colore': '#D63A2F', 'ora-colore': '#2A5BD0', etichetta: '#2A5BD0', 'etichetta-foto': '#FF8A80', attivo: '#2A5BD0' }
  },
  {
    id: 'riquadri', nome: 'Riquadri', descrizione: "Proposta E: toni caldi e rosso acceso", raggio: '12px',
    scuro: { sfondo: '#141519', scheda: '#24252B', testo: '#F4F2EF', secondario: '#A9A7B0', linea: '#2E2F36', immagine: '#2A2B31', accento: '#FF4D6D', 'su-accento': '#141519', numero: '#4B4A52', 'cat-colore': '#FF7A92', 'ora-colore': '#CFCBC6', etichetta: '#FF7A92', 'etichetta-foto': '#FF7A92', attivo: '#FF4D6D' },
    chiaro: { sfondo: '#FAF8F6', scheda: '#EFEBE7', testo: '#141519', secondario: '#4B4A52', linea: '#DCD5CF', immagine: '#DCD5CF', accento: '#E0244A', 'su-accento': '#FFFFFF', numero: '#A3A1AB', 'cat-colore': '#C41E3F', 'ora-colore': '#4B4A52', etichetta: '#C41E3F', 'etichetta-foto': '#FF6F8A', attivo: '#C41E3F' }
  },
  {
    id: 'colori', nome: 'Colori', descrizione: "Proposta F: ogni categoria ha il suo colore", coloriCategorie: true,
    scuro: { sfondo: '#121019', scheda: '#1E1B29', testo: '#F3F1FA', secondario: '#A9A4BB', linea: '#2D2940', immagine: '#2D2940', accento: '#9775FA', 'su-accento': '#121019', numero: '#4A4659', 'cat-colore': '#B197FC', 'ora-colore': '#A9A4BB', etichetta: '#B197FC', 'etichetta-foto': '#B197FC', attivo: '#9775FA' },
    chiaro: { sfondo: '#F6F5FA', scheda: '#FFFFFF', testo: '#17151F', secondario: '#4A4659', linea: '#E9E7F0', immagine: '#E0DDEA', accento: '#7048E8', 'su-accento': '#FFFFFF', numero: '#B9B4CB', 'cat-colore': '#7048E8', 'ora-colore': '#4A4659', etichetta: '#7048E8', 'etichetta-foto': '#C2B0FF', attivo: '#7048E8' }
  },
  {
    id: 'cielo', nome: 'Cielo', descrizione: "Azzurro e arancione, come l'icona",
    scuro: { sfondo: '#0A1C2E', scheda: '#12304C', testo: '#EEF6FF', secondario: '#9DB9D3', linea: '#1D4466', immagine: '#1F4A70', accento: '#3AA9EE', 'su-accento': '#04192B', numero: '#3F6A92', 'cat-colore': '#FFA14D', 'ora-colore': '#7CC4F5', etichetta: '#FF9A3D', 'etichetta-foto': '#FFA14D', attivo: '#4DB3F0' },
    chiaro: { sfondo: '#EEF6FD', scheda: '#FFFFFF', testo: '#0E3E66', secondario: '#4D6A85', linea: '#D3E5F4', immagine: '#C6E0F5', accento: '#0F72B5', 'su-accento': '#FFFFFF', numero: '#9CC3E3', 'cat-colore': '#B5520A', 'ora-colore': '#0F72B5', etichetta: '#C2570A', 'etichetta-foto': '#FFA14D', attivo: '#0F72B5' }
  },
  {
    id: 'tramonto', nome: 'Tramonto', descrizione: "Arancione caldo",
    scuro: { sfondo: '#1C1411', scheda: '#2A1E19', testo: '#FFF3EC', secondario: '#C9AFA2', linea: '#3D2C25', immagine: '#4A3329', accento: '#FF8A3D', 'su-accento': '#1C1411', numero: '#7A5A4B', 'cat-colore': '#FFB36B', 'ora-colore': '#FFD08A', etichetta: '#FF9A52', 'etichetta-foto': '#FFB36B', attivo: '#FF8A3D' },
    chiaro: { sfondo: '#FFF7F0', scheda: '#FFFFFF', testo: '#2A1A12', secondario: '#7A5E50', linea: '#F1DFD2', immagine: '#F3D9C6', accento: '#C2410C', 'su-accento': '#FFFFFF', numero: '#E0BBA2', 'cat-colore': '#B4440E', 'ora-colore': '#8A5200', etichetta: '#C2410C', 'etichetta-foto': '#FFB36B', attivo: '#C2410C' }
  },
  {
    id: 'bosco', nome: 'Bosco', descrizione: "Verde natura",
    scuro: { sfondo: '#0D1C16', scheda: '#142A21', testo: '#EAF7F0', secondario: '#9FC2B1', linea: '#1F3B2F', immagine: '#24473A', accento: '#3DDC97', 'su-accento': '#06140E', numero: '#3F6B58', 'cat-colore': '#8FE3B8', 'ora-colore': '#9CD3F0', etichetta: '#4FE0A0', 'etichetta-foto': '#6FF0B5', attivo: '#3DDC97' },
    chiaro: { sfondo: '#F0F7F3', scheda: '#FFFFFF', testo: '#0F2A1E', secondario: '#4B6B5C', linea: '#D5E7DC', immagine: '#CBE3D5', accento: '#17804F', 'su-accento': '#FFFFFF', numero: '#A3C9B4', 'cat-colore': '#17804F', 'ora-colore': '#2B62A8', etichetta: '#17804F', 'etichetta-foto': '#6FF0B5', attivo: '#17804F' }
  }
];

// Stile "Colori" (proposta F): ogni categoria ha il suo colore nelle etichette. Prima il colore per il tema scuro, poi per il chiaro.
export const COLORI_CATEGORIE = {
  cronaca: ['#FF8787', '#C92A2A'], politica: ['#B197FC', '#5F3DC4'], sport: ['#69DB7C', '#237A34'], ambiente: ['#66D9E8', '#0B7285'],
  eventi: ['#FFA94D', '#C2410C'], viabilita: ['#FFD43B', '#8A5A00'], scuola: ['#74C0FC', '#1864AB'], cultura: ['#F783AC', '#A61E4D'],
  economia: ['#C0EB75', '#4F6B00'], salute: ['#63E6BE', '#0C7C59'], annunci: ['#E9E98A', '#66661A']
};

export const trovaStile = (id) => STILI.find((s) => s.id === id) ?? STILI.find((s) => s.id === STILE_PREDEFINITO);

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
  for (const [nome, valore] of Object.entries(colori)) radice.style.setProperty(`--${nome}`, valore);
  radice.style.setProperty('--font-titoli', stile.fontTitoli ?? 'var(--font)');
  radice.style.setProperty('--raggio', stile.raggio ?? '18px');
  // colori per categoria (solo stile Colori): variabili --cat-<categoria>, usate dalle etichette delle notizie
  for (const [cat, [scuro, chiaroCat]] of Object.entries(COLORI_CATEGORIE)) {
    if (stile.coloriCategorie) radice.style.setProperty(`--cat-${cat}`, chiaro ? chiaroCat : scuro);
    else radice.style.removeProperty(`--cat-${cat}`);
  }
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
