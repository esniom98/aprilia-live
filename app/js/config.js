// Impostazioni dell'app. Da cambiare solo qui.
export const VERSIONE_APP = '0.1.1';

// Da dove si leggono le notizie (prima il primo indirizzo, se non risponde il secondo).
export const URL_NOTIZIE = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/notizie.json',
  './dati/notizie.json'
];

// Messaggio di aggiornamento deciso dall'admin (stesso sistema delle notizie).
export const URL_VERSIONE = [
  'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/versione.json',
  './dati/versione.json'
];

// Ogni quanti minuti l'app ricontrolla le notizie mentre è aperta.
export const MINUTI_RICONTROLLO = 5;
