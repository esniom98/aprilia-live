// Quello che è già pronto per i messaggi: immagini, pagine dell'app e modelli.
// Immagini: [file in dati/messaggi/ senza .jpg, nome]. Per aggiungerne una basta il file (1000x563) e una riga qui.
const SEZIONI = [['notizie', 'Notizie'], ['meteo', 'Meteo'], ['farmacie', 'Farmacie'], ['rifiuti', 'Rifiuti'], ['trasporti', 'Trasporti'], ['carburanti', 'Carburanti'], ['numeriutili', 'Numeri utili', 'numeri-utili'], ['necrologi', 'Necrologi']];
export const RACCOLTA = {
  Generiche: [['aprilialive', 'Novità'], ['avviso', 'Avviso'], ['evento', 'Evento'], ['sondaggio', 'Sondaggio'], ['auguri', 'Auguri'], ['lavori', 'Lavori in corso']],
  Sezioni: SEZIONI
};

/** Le pagine dell'app a cui può portare il tasto di un messaggio: { url: { nome, immagine } }. */
export const PAGINE = Object.fromEntries(SEZIONI.map(([file, nome, via = file]) => [`https://aprilialive.it/${via}`, { nome, immagine: `${file}.jpg` }]));

/** I modelli: le parti tra parentesi quadre vanno completate, altrimenti il messaggio non si pubblica. [sezione] si riempie scegliendo la pagina. */
export const MODELLI = {
  avviso: { nome: 'Avviso', titolo: 'Attenzione: [cosa succede]', testo: '[Dove e quando]. [Cosa conviene fare].', immagine: 'avviso.jpg' },
  novita: { nome: 'Novità in una sezione', titolo: 'Novità nella sezione [sezione]', testo: 'Da oggi [cosa si può fare]. Dacci un\'occhiata!', immagine: null },
  evento: { nome: 'Evento', titolo: '[Nome dell\'evento]', testo: '[Giorno] alle [ora], [luogo].', immagine: 'evento.jpg' },
  sondaggio: { nome: 'Sondaggio', titolo: '[La tua domanda]', testo: 'Ci aiuti a scegliere? Basta un tocco.', immagine: 'sondaggio.jpg', risposte: ['', ''] },
  lavori: { nome: 'Lavori in corso', titolo: 'Lavori in corso', testo: '[Cosa non funziona] fino a [quando]. Ci scusiamo per il disagio.', immagine: 'lavori.jpg' },
  auguri: { nome: 'Auguri', titolo: '[Buone feste]!', testo: 'Tanti auguri a tutti da Aprilia Live.', immagine: 'auguri.jpg', chiudi: 'Grazie!' }
};
export const daCompletare = (testo) => /\[[^\]]+\]/.exec(testo)?.[0] ?? null;
