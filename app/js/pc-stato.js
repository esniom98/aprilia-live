// Lo stato del sito per computer (dati, pagina aperta, scelte di chi legge), uguale nel browser (sito.js) e quando si preparano le pagine (sito/computer.mjs).
import { impostazioni, salvate } from './memoria.js';
import { statoBus } from './viste-bus.js';

/** azioni: quello che le pagine possono chiedere (vai, ridisegna, apri...). */
export const statoSito = (azioni) => ({
  dati: { storie: [], categorie: { ordine: [], nomi: {} }, ultimora: null, aggiornato: null },
  meteo: null, rifiuti: null, necrologi: null, numeri: null, carburanti: null, cosaButto: null, turno: null, farmacie: null, farmacieErrore: false, calendario: undefined,
  bus: undefined, busStrumento: 'viaggio', busStato: statoBus(), // undefined = non ancora caricato; null = non disponibile
  elezioni: undefined, elNotizie: null, elStrumento: 'candidati', elCandidato: null, elSolo: null,
  largo: true, vista: 'menu', categoria: 'top', ricerca: '',
  impostazioni: impostazioni.leggi(), salvate: salvate.leggi(),
  testaFarmacie() {}, // il titolo in alto delle pagine del telefono: qui c'è la fascia
  ...azioni
});
