// Impostazioni dell'app. Da cambiare solo qui.
export const VERSIONE_APP = '0.54.0';

// Da dove si leggono le notizie (prima il primo indirizzo, se non risponde il secondo).
export const URL_NOTIZIE = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/notizie.json',
  './dati/notizie.json'
];

// Meteo di Aprilia (lo scrive il raccoglitore con i dati di Open-Meteo): prima GitHub, poi la copia pubblicata con l'app.
export const URL_METEO = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/meteo.json',
  './dati/meteo.json'
];

// Calendario della raccolta differenziata per zona (dati/rifiuti.json, lo scrive il raccoglitore leggendo i PDF del Comune).
export const URL_RIFIUTI = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/rifiuti.json',
  './dati/rifiuti.json'
];

// Elenco delle farmacie di Aprilia (dati/farmacie.json, a mano): prima GitHub, poi la copia pubblicata con l'app.
export const URL_FARMACIE = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/farmacie.json',
  './dati/farmacie.json'
];

// Prezzi dei carburanti (dati/carburanti.json, lo scrive il raccoglitore con i file del Ministero).
export const URL_CARBURANTI = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/carburanti.json',
  './dati/carburanti.json'
];

// Annunci dei necrologi (dati/necrologi.json, lo scrive il raccoglitore): prima GitHub, poi la copia pubblicata con l'app.
export const URL_NECROLOGI = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/necrologi.json',
  './dati/necrologi.json'
];

// Numeri utili di Aprilia (dati/numeri.json, scritto a mano con fonte e data): prima GitHub, poi la copia pubblicata con l'app.
export const URL_NUMERI = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/numeri.json',
  './dati/numeri.json'
];

// "Cosa butto?" (dati/cosa-butto.json, dall'Ecoglossario di Progetto Ambiente): lo usano la pagina Rifiuti e la ricerca per computer.
export const URL_COSA_BUTTO = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/cosa-butto.json',
  './dati/cosa-butto.json'
];

// Orari dei bus urbani (dati/bus.json, lo scrive il raccoglitore dal GTFS di Astral): prima GitHub, poi la copia pubblicata con l'app.
const URL_RETE = (nome) => [`https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/${nome}.json`, `./dati/${nome}.json`];
// Bus urbani, bus Cotral e treni: tre file, uno per fonte (app/js/bus.js li unisce)
export const URL_RETI = { urbani: URL_RETE('bus'), cotral: URL_RETE('cotral'), treni: URL_RETE('treni') };

// Elezioni comunali: candidati scritti a mano (dati/elezioni.json) e notizie raccolte dal raccoglitore (dati/elezioni-notizie.json).
export const URL_ELEZIONI = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/elezioni.json',
  './dati/elezioni.json'
];
export const URL_ELEZIONI_NOTIZIE = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/elezioni-notizie.json',
  './dati/elezioni-notizie.json'
];

// Farmacia di turno di oggi (dati/turno.json, lo scrive il raccoglitore): prima GitHub, poi la copia pubblicata con l'app.
// Farmacia di turno giorno per giorno (dati/calendario-turni.json).
export const URL_CALENDARIO = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/calendario-turni.json',
  './dati/calendario-turni.json'
];
export const URL_TURNO = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/turno.json',
  './dati/turno.json'
];

// Messaggio di aggiornamento deciso dall'admin (stesso sistema delle notizie).
// Prima la copia pubblicata insieme all'app (così la finestra compare solo quando i file nuovi sono già online),
// poi GitHub come riserva.
export const URL_VERSIONE = [
  './dati/versione.json',
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/versione.json'
];

// L'app Android da scaricare (app/app/aprilia-live.apk): il suo numero, uguale a versioneCodice in android/gradle.properties.
// Chi ha un APK con un numero più basso di APK_PER_TUTTI vede l'invito a prendere quello nuovo, con le parole di APK_NOVITA.
// La 5 toglie la scritta "Scarico l'app nuova" quando si scarica un PDF, e ha l'impronta per il pannello arrivata con la 4: serve a tutti (Simone, 31/12).
// La 6 mette Condividi nella barra dell'articolo aperto (Simone, 31/12): serve a tutti.
// La 7 fa scegliere un'immagine dal telefono nel pannello (Simone, 1/1): serve solo all'admin.
export const APK_NUMERO = 7;
export const APK_PER_TUTTI = 6;
export const APK_NOVITA = { titolo: 'C\'è la nuova app', testo: 'Quando leggi una notizia la puoi condividere subito, dalla barra in alto.', nota: 'Si installa sopra quella che hai. Preferenze e notizie salvate restano.' };
export const APK_NOVITA_PANNELLO = { titolo: 'C\'è la nuova app', testo: 'Nel pannello puoi scegliere un\'immagine dal telefono per i tuoi messaggi.', nota: 'Si installa sopra quella che hai. Preferenze e notizie salvate restano.' };
export const APK_FILE = 'app/aprilia-live.apk';

// Indirizzo pubblico dell'app: va nei messaggi del tasto "Condividi" ("Letta su Aprilia LIVE" + questo link).
// Se cambia, va rifatto anche il codice da inquadrare (icone/qr.svg), che apre la pagina /app.
export const INDIRIZZO_APP = 'https://aprilialive.it/';

// Dove si mandano i conteggi anonimi (js/conta.js, admin/server/conta.mjs). Acceso dal 24/12/2026. Vuoto = spento: anche la pagina Privacy cambia da sola.
export const INDIRIZZO_CONTEGGIO = 'https://conta.aprilialive.it/';

// Ogni quanti minuti l'app ricontrolla le notizie mentre è aperta.
export const MINUTI_RICONTROLLO = 5;

// File dell'app: servono per l'aggiornamento (si riscaricano tutti, saltando la memoria del telefono).
export const FILE_APP = ['./', 'index.html', 'css/stile.css', 'css/pc.css', 'font/manrope.woff2', 'manifest.webmanifest', 'js/main.js', 'js/viste.js', 'js/viste-impostazioni.js', 'js/dom.js', 'js/logica.js', 'js/indirizzi.js', 'js/memoria.js', 'js/dati.js', 'js/aggiornamento.js', 'js/novita.js', 'js/messaggi.js', 'js/viste-messaggi.js', 'js/installa.js', 'js/viste-installa.js', 'js/viste-condividi.js', 'js/tira.js', 'js/indietro.js', 'js/scorri.js', 'js/stili.js', 'js/condividi.js', 'js/conta.js', 'js/presenze.js', 'js/pagine-info.js', 'js/viste-info.js', 'js/meteo.js', 'js/farmacie.js', 'js/viste-farmacie.js', 'js/viste-farmacie-parti.js', 'js/viste-farmacie-mappa.js', 'js/rifiuti.js', 'js/viste-rifiuti.js', 'js/viste-rifiuti-butto.js', 'js/viste-menu.js', 'js/necrologi.js', 'js/viste-necrologi.js', 'js/numeri.js', 'js/viste-numeri.js', 'js/carburanti.js', 'js/viste-carburanti.js', 'js/bus.js', 'js/viaggio.js', 'js/mappa.js', 'js/viste-bus.js', 'js/barra.js', 'js/elezioni.js', 'js/viste-elezioni.js', 'js/viste-barra.js', 'js/ricerca.js', 'js/pc.js', 'js/pc-stato.js', 'js/sito.js', 'js/pc-pezzi.js', 'js/pc-home.js', 'js/pc-servizi.js', 'js/pc-farmacie.js', 'js/pdf.js', 'js/pdf-turni.js', 'js/pdf-rifiuti.js', 'js/consegna.js', 'js/anteprima.js', 'js/pc-bus.js', 'icone/qr.svg', 'icone/pdf.svg', 'js/config.js'];
