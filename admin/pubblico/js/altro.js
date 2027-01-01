// Altro: sul telefono, le pagine che non stanno nella barra in basso. E la riga "Pannello" da mettere nelle Impostazioni dell'app.
import { h, icona, testa, scheda } from './pezzi.js';

export const APRI_SITO = 'https://aprilialive.it';
const nuova = { target: '_blank', rel: 'noopener' };
const riga = (segno, titolo, sotto, href, quanti, altro) => h('a', { class: 'riga apre', href, ...altro }, icona(segno), h('div', { class: 'testi' }, h('b', {}, titolo), sotto && h('small', {}, sotto)), quanti > 0 && h('span', { class: 'quanti' }, quanti), icona('avanti'));

export const altro = ({ quanti }) => [
  testa('Altro'),
  h('div', { class: 'griglia' },
    scheda('Contenuti', {}, riga('lampo', 'Ultim\'ora', 'La notizia che scorre per prima', '#ultimora'), riga('fonti', 'Fonti', 'I siti da cui arrivano le notizie', '#fonti', quanti.fonti), riga('pompa', 'Carburanti', 'I distributori di Aprilia', '#carburanti', quanti.carburanti), riga('messaggio', 'Messaggi', 'Quello che si legge aprendo l\'app', '#messaggi'), riga('cerca', 'Google', 'Titoli e descrizioni delle pagine', '#google')),
    scheda('Progetto', {}, riga('scudo', 'Sicurezza', 'Chiavi, dominio e copie', '#sicurezza', quanti.sicurezza), riga('orologio', 'Storico', 'Quello che hai cambiato, e come annullarlo', '#storico'), riga('occhio', 'Apri il sito', 'Come lo vedono i cittadini', APRI_SITO, 0, nuova)),
    scheda('Nell\'app', {}, riga('telefono', 'Metti il pannello nelle Impostazioni', 'Aggiunge una riga all\'app su questo telefono. Gli altri non la vedono', `${APRI_SITO}/impostazioni?pannello=si`, 0, nuova),
      riga('chiudi', 'Togli la riga da questo telefono', null, `${APRI_SITO}/impostazioni?pannello=no`, 0, nuova)),
    h('form', { method: 'post', action: '/esci' }, h('button', { class: 'tasto leggero' }, icona('esci'), 'Esci')))
];
