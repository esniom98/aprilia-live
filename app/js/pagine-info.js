// I testi delle pagine Privacy, Contatti e Fonti: li usano l'app (viste-info.js) e il sito (sito/pagine.mjs), così dicono sempre la stessa cosa.
// Ogni pagina è un elenco di pezzi: { titolo }, { testo }, { voci }, { tessere: [{ segno, nome, testo }] }, { siti: [collegamenti] }, { righe: [{ nome, testo }] } o { tasto: collegamento }. Un testo è una stringa, oppure un elenco di stringhe e collegamenti { nome, link } o { nome, vista }.
// Se cambia cosa fa l'app con i dati (un servizio nuovo, un accesso, le notifiche) si aggiorna PRIMA l'informativa, con la sua data.
import { INDIRIZZO_CONTEGGIO } from './config.js';

export const EMAIL = 'info@aprilialive.it';
export const TITOLARE = 'NOME E COGNOME'; // chi risponde dei dati: la legge vuole il nome vero. Finché è così le prove non passano e il sito non si pubblica.
export const DATA_PRIVACY = '24 dicembre 2026';

const posta = (oggetto) => ({ nome: EMAIL, link: `mailto:${EMAIL}${oggetto ? `?subject=${encodeURIComponent(oggetto)}` : ''}` });
const sito = (nome, link) => ({ nome, link });

/** Il conteggio anonimo si descrive solo se è acceso (config.js, INDIRIZZO_CONTEGGIO): così la pagina dice sempre com'è adesso. */
function conteggio(acceso) {
  if (!acceso) return [{ titolo: 'Statistiche' }, { testo: 'Oggi l\'app non conta né chi la usa né cosa apre. Se un giorno lo farà, sarà un conteggio anonimo e prima lo scriveremo qui.' }];
  return [
    { titolo: 'Il conteggio anonimo' },
    { testo: 'Per sapere se l\'app serve e cosa migliorare, contiamo quante persone la usano. Il telefono si ricorda la data dell\'ultima volta e ci dice solo se è la prima apertura del giorno, della settimana, del mese o in assoluto. Non mandiamo nessun codice che riconosca te o il tuo telefono.' },
    { testo: 'Il conteggio comprende:' },
    { voci: ['il tipo di dispositivo (Android, iPhone o computer; app o sito) e la versione dell\'app;', 'quante volte la apri, in che parte della giornata e quali schede guardi;', 'di quali giornali apri gli articoli, ma non quali articoli;', 'le parole cercate che non hanno dato risultati, mai quelle con numeri. Le leggiamo solo se cercate almeno tre volte; le altre si cancellano dopo la settimana.'] },
    { testo: 'Conserviamo solo i totali, senza indirizzi di rete. Se nel browser hai chiesto di non essere seguito ("Do Not Track" o "Global Privacy Control"), non ti contiamo.' }
  ];
}

function privacy({ conta }) {
  return [
    { testo: ['In breve: Aprilia Live è gratis, senza pubblicità e senza registrazione. Non ti chiede il nome, non usa cookie e non vende dati a nessuno. Le tue scelte restano sul tuo telefono o computer.'] },
    { titolo: 'Chi risponde dei dati' },
    { testo: [`Il titolare del trattamento è ${TITOLARE}, che ha creato e gestisce Aprilia Live. Per ogni domanda sui tuoi dati scrivi a `, posta('Privacy'), '.'] },
    { titolo: 'Cosa resta sul tuo telefono' },
    { testo: 'Per funzionare, l\'app salva nella memoria del telefono o del computer:' },
    { voci: ['le tue scelte: colori, dimensione del testo, categorie preferite, zona dei rifiuti, barra in basso;', 'le notizie salvate e l\'ultimo viaggio cercato nei Trasporti;', 'una copia delle ultime informazioni, per aprirsi anche senza rete.', ...(conta ? ['la data dell\'ultimo conteggio.'] : [])] },
    { testo: `Noi non vediamo ${conta ? 'le tue scelte, le notizie salvate e i viaggi' : 'niente di tutto questo'}. Per cancellare tutto basta togliere l'app o cancellare i dati del sito dal browser. Sono memorie tecniche, che servono a far funzionare l'app: per questo non trovi il banner dei cookie.` },
    { titolo: 'La posizione' },
    { testo: 'Serve solo nei Trasporti, per trovare le fermate vicine, e il telefono ti chiede prima il permesso. Non la riceviamo e non la salviamo. Se dici di no, scegli tu da dove parti. Per disegnare la mappa, l\'app scarica da OpenStreetMap le immagini della zona che stai guardando.' },
    ...conteggio(conta),
    { titolo: 'Chi riceve il tuo indirizzo di rete' },
    { testo: 'Come per ogni sito, quando il telefono scarica qualcosa il suo indirizzo di rete (IP) arriva a chi glielo manda. Succede con:' },
    { voci: [
      [sito('Cloudflare', 'https://www.cloudflare.com/privacypolicy/'), ` e `, sito('GitHub', 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement'), ', che ospitano il sito, l\'app e i suoi dati e li proteggono dagli attacchi. Sono aziende americane: i dati possono essere trattati anche negli Stati Uniti, con le garanzie previste dalle regole europee;'],
      ['i siti dei giornali, da cui arrivano le foto delle notizie;'],
      [sito('OpenStreetMap', 'https://osmfoundation.org/wiki/Privacy_Policy'), ', quando apri una mappa nei Trasporti.']] },
    { testo: 'Noi non usiamo questi indirizzi per riconoscerti.' },
    { titolo: 'Quando esci dall\'app' },
    { testo: 'Gli articoli si aprono sul sito del giornale e le indicazioni stradali su Google Maps. Lì valgono le loro regole e i loro cookie, che non dipendono da noi.' },
    { titolo: 'Se ci scrivi' },
    { testo: 'Usiamo il tuo indirizzo e il tuo messaggio solo per risponderti. La casella è ospitata da Aruba, un\'azienda italiana. Cancelliamo i messaggi quando non servono più, al massimo dopo 12 mesi.' },
    { titolo: 'Le persone nominate nelle notizie e nei necrologi' },
    { testo: ['Titoli, foto e annunci arrivano da siti già pubblici, elencati nella pagina ', { nome: 'Fonti', vista: 'fonti' }, ', e possono contenere nomi di persone. Le notizie si vedono per 7 giorni e restano 30 giorni in archivio; i necrologi si vedono per 30 giorni. Qualche copia tecnica può durare di più. Se una notizia o un annuncio riguarda te o un tuo familiare e vuoi che sparisca dall\'app, ', { nome: 'scrivici', vista: 'contatti' }, '.'] },
    { titolo: 'Perché possiamo farlo' },
    { testo: `La legge ci permette di trattare questi pochi dati per il nostro legittimo interesse a far funzionare l'app in sicurezza${conta ? ', a contarne l\'uso in modo anonimo' : ''} e a informare i cittadini, e per rispondere a chi ci scrive (articolo 6 del Regolamento europeo 2016/679, il GDPR). La posizione si usa solo con il tuo permesso.` },
    { titolo: 'I tuoi diritti' },
    { testo: ['Puoi chiederci quali dati abbiamo su di te, farli correggere o cancellare, limitarne l\'uso oppure opporti. Scrivi a ', posta('Privacy'), ': rispondiamo entro un mese. Puoi anche fare reclamo al ', sito('Garante per la protezione dei dati personali', 'https://www.garanteprivacy.it/'), '.'] },
    { testo: `Se cambia qualcosa aggiorniamo questa pagina. Ultimo aggiornamento: ${DATA_PRIVACY}.` }
  ];
}

const contatti = () => [
  { testo: ['Scrivi a ', posta(), '. Leggiamo tutto, anche se non sempre possiamo rispondere subito.'] },
  { titolo: 'Per cosa scriverci' },
  { voci: [
    ['Un\'informazione sbagliata: un orario, un numero, un giorno di raccolta. ', { nome: 'Segnala un errore', link: posta('Errore nell\'app').link }],
    ['Una notizia o un necrologio da togliere, se riguarda te o un tuo familiare. ', { nome: 'Chiedi di toglierlo', link: posta('Richiesta di rimozione').link }],
    ['Sei un giornale e vuoi essere aggiunto, tolto o mostrato senza foto. ', { nome: 'Scrivi per il tuo giornale', link: posta('Giornale').link }],
    ['Un\'idea per migliorare l\'app. ', { nome: 'Manda un\'idea', link: posta('Idea').link }]] },
  { testo: 'Se segnali un errore, scrivi in quale scheda l\'hai visto: lo troviamo prima.' },
  { titolo: 'Chi siamo' },
  { testo: 'Aprilia Live è un progetto indipendente e gratuito. Non è il Comune di Aprilia e non è un giornale: gli articoli sono dei rispettivi giornali, e per correggerli bisogna scrivere a loro.' },
  { titolo: 'Non per le emergenze' },
  { testo: ['Per un\'emergenza chiama il 112. Per il Comune, la guardia medica e i guasti guarda i ', { nome: 'Numeri utili', vista: 'numeri' }, '.'] }
];

/** I giornali letti adesso li scrive il raccoglitore in notizie.json (campo fonti). Quello che si dice qui su articoli e foto deve restare vero: se cambia il raccoglitore, si cambia anche il testo. */
function fonti({ giornali }) {
  const elenco = (Array.isArray(giornali) ? giornali : []).filter((g) => g?.nome && /^https?:\/\//.test(g.sito ?? ''))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((g) => sito(g.nome, g.sito));
  return [
    { testo: 'Aprilia Live non scrive le notizie: le raccoglie dai giornali e ti porta da loro. Ecco come, e da dove arriva ogni informazione.' },
    { titolo: 'Come usiamo gli articoli' },
    { tessere: [
      { segno: 'titolo', nome: 'Solo un assaggio', testo: 'Titolo, poche parole di presentazione, foto e nome del giornale. Non riscriviamo gli articoli.' },
      { segno: 'apri', nome: 'Si legge dal giornale', testo: 'Se tocchi una notizia si apre l\'articolo originale, sul sito che l\'ha scritto.' },
      { segno: 'foto', nome: 'Foto non copiate', testo: 'Non ne teniamo copie: il telefono le carica dal sito del giornale.' },
      { segno: 'ordine', nome: 'Nessuno paga', testo: 'L\'ordine lo fa un programma: conta quanto la notizia è recente e importante e quanti giornali ne parlano.' }] },
    { testo: 'Per capire se due giornali parlano dello stesso fatto, il programma legge anche l\'inizio degli articoli. Quel testo non si pubblica e dopo pochi giorni si cancella. Seguiamo le regole che ogni sito scrive per i programmi automatici (robots.txt).' },
    ...(elenco.length ? [{ titolo: 'I siti che leggiamo' }, { siti: elenco }, { testo: 'Articoli e foto sono dei rispettivi giornali.' }] : []),
    { titolo: 'Sei un giornale?' },
    { testo: 'Puoi chiederci di essere aggiunto, di comparire senza foto o di essere tolto. Lo facciamo senza discutere.' },
    { tasto: { nome: 'Scrivici per il tuo giornale', link: posta('Giornale').link } },
    { titolo: 'Da dove arrivano i servizi' },
    { righe: [
      { nome: 'Meteo', testo: [sito('Open-Meteo', 'https://open-meteo.com/'), ', licenza ', sito('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.it'), '. Media di più modelli.'] },
      { nome: 'Farmacia di turno', testo: [sito('farmaciediturno.org', 'https://www.farmaciediturno.org/comune.asp?cod=59001')] },
      { nome: 'Orari delle farmacie', testo: [sito('Federfarma Latina', 'https://www.federfarmalatina.it/farmacie-di-turno'), ' e Asl Latina'] },
      { nome: 'Rifiuti', testo: [sito('Progetto Ambiente', 'https://www.progettoambientespa.it/zone/')] },
      { nome: 'Autobus e treni', testo: [sito('Astral', 'https://udr10.astralspa.it/'), ' (linee urbane), ', sito('Cotral', 'https://www.cotralspa.it/'), ', ', sito('Trenitalia', 'https://www.trenitalia.com/')] },
      { nome: 'Mappe', testo: ['© ', sito('OpenStreetMap', 'https://www.openstreetmap.org/copyright'), ' e chi ci collabora'] },
      { nome: 'Necrologi', testo: [sito('Aprilia News', 'https://www.aprilianews.it/servizi/necrologi/'), ' e ', sito('Carosi Funeral Service', 'https://carosifuneralservices.it/blogs/necrologi')] },
      { nome: 'Numeri utili', testo: 'Controllati a mano sui siti di Comune, Regione Lazio, ospedale e gestori dei servizi' }] },
    { testo: ['Se un dato non coincide, vale quello della fonte. Hai trovato un errore? ', { nome: 'Segnalalo', link: posta('Errore nell\'app').link }, '.'] }
  ];
}

const PAGINE_INFO = { privacy, contatti, fonti };
export const VISTE_INFO = Object.keys(PAGINE_INFO);
/** I pezzi di una pagina. giornali: [{ nome, sito }]; conta: se il conteggio anonimo è acceso. */
export const pezziDi = (vista, { giornali, conta = !!INDIRIZZO_CONTEGGIO } = {}) => PAGINE_INFO[vista]({ giornali, conta });
