// Cosa mostrano WhatsApp, Telegram e Facebook quando si condivide il link di una pagina: immagine, titolo e didascalia.
// Testi corti, fatti per le chat; quelli per Google restano in app/js/indirizzi.js e nel pannello. Le immagini sono in app/icone/link/ (1200x630).
const SEZIONI = {
  farmacie: { immagine: 'farmacie', titolo: 'Farmacia di turno ad Aprilia', descrizione: 'Chi è aperto oggi e stanotte, con indirizzo e telefono.' },
  oggi: { immagine: 'meteo', titolo: 'Meteo Aprilia', descrizione: 'Che tempo fa adesso, oggi e nei prossimi giorni.' },
  carburanti: { immagine: 'carburanti', titolo: 'Benzina e gasolio ad Aprilia', descrizione: 'I prezzi dei distributori, dal più basso.' },
  rifiuti: { immagine: 'rifiuti', titolo: 'Raccolta rifiuti ad Aprilia', descrizione: 'Cosa si ritira oggi e domani nella tua zona.' },
  bus: { immagine: 'trasporti', titolo: 'Autobus e treni ad Aprilia', descrizione: 'Scrivi dove vai e vedi il primo che parte.' },
  home: { immagine: 'notizie', titolo: 'Notizie di Aprilia', descrizione: 'Le ultime notizie dai giornali locali.' },
  numeri: { immagine: 'numeri', titolo: 'Numeri utili di Aprilia', descrizione: 'Emergenze, guardia medica, Comune e guasti.' },
  necrologi: { immagine: 'necrologi', titolo: 'Necrologi di Aprilia', descrizione: 'Annunci e orari dei funerali.' }
};

/** L'anteprima di una pagina, o null se usa quella generale. Zone dei rifiuti e categorie (breve) tengono titolo e descrizione loro. */
export function anteprima({ vista, breve, titolo, descrizione }) {
  const s = SEZIONI[vista];
  if (!s) return null;
  return { ...s, ...(breve && { titolo, descrizione }), immagine: `/icone/link/${s.immagine}.jpg` };
}
