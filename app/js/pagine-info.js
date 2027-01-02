// I testi delle pagine Privacy, Contatti e Fonti: li usano l'app (viste-info.js) e il sito (sito/pagine.mjs), così dicono sempre la stessa cosa.
// Ogni pagina è un elenco di pezzi (li disegnano viste-info.js e sito/pagine.mjs): { titolo } apre un riquadro nuovo; { testo }; { voci }; { tessere: [{ segno, nome, testo, link }] };
// { siti: [collegamenti] }; { righe: [{ nome, testo }] }; { schede: [{ nome, righe }] }; { tasto: collegamento }; { email, link }; { indice: true }; { scelta: true } (l'interruttore delle statistiche).
// Un testo è una stringa, oppure un elenco di stringhe e collegamenti { nome, link } o { nome, vista }.
// Se cambia cosa fa l'app con i dati (un servizio nuovo, un accesso, le notifiche) si aggiorna PRIMA l'informativa, con la sua data.
import { INDIRIZZO_CONTEGGIO } from './config.js';

export const EMAIL = 'info@aprilialive.it';
export const TITOLARE = 'Simone Tedeschi'; // chi risponde dei dati: la legge vuole il nome vero
export const DATA_PRIVACY = '2 gennaio 2027';

const posta = (oggetto) => ({ nome: EMAIL, link: `mailto:${EMAIL}${oggetto ? `?subject=${encodeURIComponent(oggetto)}` : ''}` });
const sito = (nome, link) => ({ nome, link });

/** L'avviso legale: uguale nel piè di pagina del computer (pc.js) e nelle pagine Fonti e Contatti. Ogni frase deve restare vera (docs/NORME-E-PRIVACY.md, 1). */
export const AVVISO = [
  { forte: 'Aprilia Live non è una testata giornalistica.', testo: ['È un aggregatore automatico di notizie: non ha una redazione, non produce articoli e non rientra tra i quotidiani online (art. 1, comma 3-bis, legge 7 marzo 2001, n. 62).'] },
  { forte: 'Articoli, foto e marchi appartengono ai rispettivi giornali, responsabili di ciò che pubblicano.', testo: ['Aprilia Live mostra l\'anteprima della foto e, nei limiti dell\'art. 43-bis della legge 22 aprile 1941, n. 633, il titolo e un estratto molto breve, sempre con il collegamento all\'articolo originale. Segnalazioni e richieste di rimozione: ', posta('Richiesta di rimozione')] }
];
const avviso = [{ titolo: 'Avviso legale' }, ...AVVISO.map((a) => ({ testo: [`${a.forte} `, ...a.testo] }))];

/** Il conteggio anonimo si descrive solo se è acceso (config.js, INDIRIZZO_CONTEGGIO): così la pagina dice sempre com'è adesso. */
function conteggio(acceso) {
  if (!acceso) return [{ titolo: 'Statistiche' }, { testo: 'Oggi l\'app non conta né chi la usa né cosa apre. Se in futuro useremo delle statistiche, saranno anonime e le descriveremo qui prima di attivarle.' }];
  return [
    { titolo: 'Statistiche anonime' },
    { testo: 'Contiamo quanti dispositivi usano l\'app, per capire se serve e cosa migliorare. Una volta al giorno il telefono ci dice che è stato usato e che giorno era la volta prima, così non lo contiamo due volte. Finché usi l\'app manda anche un segnale al minuto, con l\'ora di quello precedente, per sapere quanti ci sono in quel momento. Non mandiamo nessun codice che riconosca te o il tuo dispositivo.' },
    { testo: 'Il conteggio comprende:' },
    { voci: ['il tipo di dispositivo (Android, iPhone o computer; app o sito);', 'quante volte la apri, in che parte della giornata e quali schede guardi;', 'quante volte viene aperto ogni articolo, anche da un link condiviso, e di quale giornale è, senza sapere chi lo ha aperto;', 'su quanti dispositivi è stato aperto almeno un articolo e quanti sono tornati dopo il primo giorno;', 'su quanti dispositivi è stato letto ogni nostro messaggio, una volta sola per dispositivo.'] },
    { testo: 'Non contiamo quello che scrivi o cerchi, la posizione e le notizie salvate. Sul server restano solo i totali, senza indirizzi di rete: da quei numeri non si può risalire a nessuno. Non li passiamo ad altri e non usiamo servizi di statistica esterni come Google Analytics.' },
    { testo: 'Sono statistiche nostre, anonime e riferite a un solo servizio: per le regole del Garante valgono come strumenti tecnici e non serve il banner. Puoi comunque spegnerle qui. Se il tuo browser chiede di non essere seguiti ("Do Not Track" o "Global Privacy Control"), sono già spente.' },
    { scelta: true }
  ];
}

const INTERESSE = 'legittimo interesse (articolo 6, paragrafo 1, lettera f)';
function privacy({ conta }) {
  return [
    { testo: `Questa informativa spiega quali dati personali tratta Aprilia Live, perché e per quanto tempo, come previsto dagli articoli 13 e 14 del Regolamento europeo 2016/679 (GDPR). Vale per l'app e per il sito aprilialive.it. Ultimo aggiornamento: ${DATA_PRIVACY}.` },
    { tessere: [
      { segno: 'persona', nome: 'Nessuna registrazione', testo: 'Non ti chiediamo nome, email o telefono.' },
      { segno: 'scudo', nome: 'Niente cookie né pubblicità', testo: 'Non ti seguiamo e non vendiamo dati.' },
      { segno: 'luogo', nome: 'La posizione resta a te', testo: 'La usa solo il tuo telefono, con il tuo permesso.' },
      { segno: 'ordine', nome: conta ? 'Statistiche anonime' : 'Nessuna statistica', testo: conta ? 'Conosciamo solo i totali, non le persone.' : 'Oggi non contiamo chi usa l\'app.' }] },
    { indice: true },
    { titolo: 'Titolare del trattamento' },
    { righe: [
      { nome: 'Titolare', testo: TITOLARE },
      { nome: 'Email', testo: [posta('Privacy')] },
      { nome: 'Servizio', testo: 'App Aprilia Live e sito aprilialive.it' }] },
    { titolo: 'Quali dati trattiamo e perché' },
    { schede: [
      { nome: 'Dati di collegamento', righe: [
        { nome: 'Quali', testo: 'L\'indirizzo di rete (IP) e le informazioni tecniche che ogni dispositivo manda quando apre un sito' },
        { nome: 'A cosa servono', testo: 'A farti arrivare l\'app e a proteggerla dagli attacchi. Non li usiamo per riconoscerti' },
        { nome: 'Base giuridica', testo: `Il nostro ${INTERESSE}` },
        { nome: 'Per quanto', testo: 'Li conservano i fornitori, per i tempi scritti nelle loro informative' }] },
      { nome: 'Posizione', righe: [
        { nome: 'A cosa serve', testo: 'A trovare le fermate vicine nei Trasporti, i distributori vicini nei Carburanti e le farmacie vicine. Se dici di no, l\'app funziona lo stesso' },
        { nome: 'Base giuridica', testo: 'Il tuo permesso, che puoi togliere quando vuoi dalle impostazioni del telefono' },
        { nome: 'Per quanto', testo: 'Non la riceviamo e non la salviamo' }] },
      { nome: 'Messaggi che ci scrivi', righe: [
        { nome: 'Quali', testo: 'Il tuo indirizzo email e quello che scrivi' },
        { nome: 'A cosa servono', testo: 'Solo a risponderti' },
        { nome: 'Base giuridica', testo: `Il nostro ${INTERESSE} a rispondere a chi ci contatta` },
        { nome: 'Per quanto', testo: 'Finché servono, al massimo 12 mesi' }] },
      { nome: 'Persone nominate nelle notizie e nei necrologi', righe: [
        { nome: 'Quali', testo: ['Nomi, foto e fatti già pubblicati dai siti elencati nella pagina ', { nome: 'Fonti', vista: 'fonti' }] },
        { nome: 'A cosa servono', testo: 'A informare i cittadini e a portarli all\'articolo o all\'annuncio originale' },
        { nome: 'Base giuridica', testo: `Il ${INTERESSE} a informare la città, nel rispetto della libertà di informazione (articolo 85)` },
        { nome: 'Per quanto', testo: 'Le notizie si vedono per 7 giorni e restano 30 giorni in archivio; i necrologi si vedono per 30 giorni. Qualche copia tecnica può durare di più' }] },
      ...(conta ? [{ nome: 'Sondaggi', righe: [
        { nome: 'Quali', testo: 'La risposta che scegli, solo se tocchi "Vota". In quel momento il server legge anche l\'indirizzo di rete e il tipo di browser, e li trasforma in un codice che non contiene l\'indirizzo. Il codice non è collegato alla tua risposta' },
        { nome: 'A cosa servono', testo: 'A sapere cosa pensa chi usa l\'app. I risultati li vediamo solo noi. Il codice serve solo a fermare i voti ripetuti' },
        { nome: 'Base giuridica', testo: `Il nostro ${INTERESSE}` },
        { nome: 'Per quanto', testo: 'Il codice si cancella entro un giorno dalla chiusura del sondaggio. Restano solo i totali di ogni risposta, che non riguardano nessuna persona' }] }, { nome: 'Statistiche', righe: [
        { nome: 'A cosa servono', testo: 'A sapere quanto si usa l\'app, quanti leggono i nostri messaggi e cosa migliorare' },
        { nome: 'Base giuridica', testo: `Il nostro ${INTERESSE}` },
        { nome: 'Per quanto', testo: 'Restano solo i totali, che non riguardano nessuna persona' }] }] : [])] },
    { testo: 'Non sei obbligato a darci nessun dato: senza posizione e senza scriverci, l\'app funziona lo stesso. Non prendiamo decisioni automatiche che ti riguardano e non creiamo profili.' },
    { titolo: 'Cosa resta sul tuo dispositivo' },
    { testo: 'Per funzionare, l\'app salva nella memoria del telefono o del computer:' },
    { voci: ['le tue scelte: colori, dimensione del testo, categorie preferite, zona dei rifiuti, barra in basso;', 'le notizie salvate e l\'ultimo viaggio cercato nei Trasporti;', 'quale nostro messaggio hai già letto, per non mostrartelo di nuovo;', 'una copia delle ultime informazioni, per aprirsi anche senza rete.', ...(conta ? ['la data e l\'ora dell\'ultimo conteggio, il giorno dell\'ultimo articolo contato, se è il tuo primo giorno e il tipo di dispositivo.'] : [])] },
    { testo: `Noi non vediamo ${conta ? 'le tue scelte, le notizie salvate e i viaggi' : 'niente di tutto questo'}. Sono memorie tecniche, necessarie al funzionamento: per questo non trovi il banner dei cookie. Per cancellarle togli l'app o cancella i dati del sito dal browser.` },
    ...conteggio(conta),
    { titolo: 'A chi arrivano i dati' },
    { testo: 'Non vendiamo e non cediamo dati. Per funzionare, l\'app si collega a questi servizi, che ricevono il tuo indirizzo di rete:' },
    { righe: [
      { nome: 'Cloudflare', testo: ['Ospita e protegge il sito. ', sito('Informativa di Cloudflare', 'https://www.cloudflare.com/privacypolicy/')] },
      { nome: 'GitHub', testo: ['Ospita l\'app e i suoi dati. ', sito('Informativa di GitHub', 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement')] },
      { nome: 'OpenStreetMap', testo: ['Manda le immagini della zona di mappa che guardi nei Trasporti. ', sito('Informativa di OpenStreetMap', 'https://osmfoundation.org/wiki/Privacy_Policy')] },
      { nome: 'Siti dei giornali', testo: 'Mandano le foto delle notizie e vedono che la richiesta arriva da Aprilia Live' }] },
    { testo: 'I messaggi che ci scrivi passano da Aruba, l\'azienda italiana che ospita la nostra casella email.' },
    { titolo: 'Dati fuori dall\'Unione europea' },
    { testo: 'Cloudflare e GitHub sono aziende americane: i dati di collegamento possono essere trattati anche negli Stati Uniti, con le garanzie previste dal GDPR per i trasferimenti fuori dall\'Unione europea.' },
    { titolo: 'Come proteggiamo i dati' },
    { testo: 'I collegamenti con l\'app e con il sito sono cifrati (https). Chiediamo il minimo: quello che non raccogliamo non può essere perso o rubato. Alla casella email accede solo il titolare.' },
    { titolo: 'Siti esterni' },
    { testo: 'Gli articoli si aprono sul sito del giornale e le indicazioni stradali su Google Maps. Lì valgono le loro regole e i loro cookie, che non dipendono da noi.' },
    { titolo: 'I tuoi diritti' },
    { testo: 'In ogni momento puoi chiederci di:' },
    { voci: ['sapere quali dati abbiamo su di te e averne una copia;', 'correggerli o cancellarli;', 'limitarne l\'uso;', 'smettere di usarli: puoi opporti in ogni momento quando la base è il legittimo interesse;', 'togliere dall\'app una notizia o un annuncio che riguarda te o un tuo familiare.'] },
    { testo: ['Scrivi a ', posta('Privacy'), ': rispondiamo entro un mese. Se pensi che i tuoi dati non siano trattati bene, puoi fare reclamo al ', sito('Garante per la protezione dei dati personali', 'https://www.garanteprivacy.it/'), '.'] },
    { titolo: 'Modifiche a questa informativa' },
    { testo: 'Se cambia il modo in cui trattiamo i dati, aggiorniamo questa pagina e la data in alto prima che il cambiamento parta.' }
  ];
}

const contatti = () => [
  { testo: 'Segnalazioni, richieste e idee arrivano tutte allo stesso indirizzo. Leggiamo ogni messaggio.' },
  { email: EMAIL, link: posta().link },
  { titolo: 'Di cosa hai bisogno?' },
  { testo: 'Tocca un riquadro: si apre un\'email con l\'oggetto già scritto.' },
  { tessere: [
    { segno: 'errore', nome: 'Segnala un errore', testo: 'Un orario, un numero o un giorno di raccolta sbagliato. Scrivi in quale scheda l\'hai visto.', link: posta('Errore nell\'app').link },
    { segno: 'togli', nome: 'Chiedi una rimozione', testo: 'Una notizia o un necrologio che riguarda te o un tuo familiare. Aggiungi il titolo: ha la precedenza.', link: posta('Richiesta di rimozione').link },
    { segno: 'titolo', nome: 'Sei un giornale', testo: 'Per essere aggiunto o tolto, o per dirci come usare i tuoi articoli e le tue foto.', link: posta('Giornale').link },
    { segno: 'scudo', nome: 'I tuoi dati', testo: 'Domande e richieste sulla privacy. Rispondiamo entro un mese.', link: posta('Privacy').link },
    { segno: 'idea', nome: 'Proponi un\'idea', testo: 'Cosa vorresti trovare in Aprilia Live?', link: posta('Idea').link }] },
  { titolo: 'Chi siamo' },
  { testo: 'Aprilia Live è un progetto indipendente e gratuito per chi vive ad Aprilia.' },
  { voci: ['Non è il Comune di Aprilia e non lo rappresenta.', 'Per correggere un articolo bisogna scrivere al giornale che l\'ha pubblicato.'] },
  { testo: ['Chi gestisce il servizio e risponde dei dati è indicato nell\'', { nome: 'Informativa sulla privacy', vista: 'privacy' }, '.'] },
  ...avviso,
  { titolo: 'Per le emergenze chiama il 112' },
  { testo: ['Questo indirizzo non è un servizio di emergenza. Per il Comune, la guardia medica e i guasti guarda i ', { nome: 'Numeri utili', vista: 'numeri' }, '.'] }
];

/** I giornali letti adesso li scrive il raccoglitore in notizie.json (campo fonti). Quello che si dice qui su articoli e foto deve restare vero: se cambia il raccoglitore, si cambia anche il testo. */
function fonti({ giornali }) {
  const elenco = (Array.isArray(giornali) ? giornali : []).filter((g) => g?.nome && /^https?:\/\//.test(g.sito ?? ''))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((g) => sito(g.nome, g.sito));
  return [
    { testo: 'Aprilia Live non scrive le notizie: le raccoglie dai giornali e ti porta da loro. Ecco come, e da dove arriva ogni informazione.' },
    { titolo: 'Come usiamo gli articoli' },
    { tessere: [
      { segno: 'titolo', nome: 'Solo un assaggio', testo: 'Titolo, al massimo 140 caratteri di presentazione, foto e nome del giornale. Non riscriviamo gli articoli.' },
      { segno: 'apri', nome: 'Si legge dal giornale', testo: 'Se tocchi una notizia si apre l\'articolo originale, sul sito che l\'ha scritto.' },
      { segno: 'foto', nome: 'Foto non copiate', testo: 'Il telefono le carica dal sito del giornale. Se il sito le blocca, non le mostriamo.' },
      { segno: 'ordine', nome: 'Nessuno paga', testo: 'L\'ordine lo fa un programma: conta quanto la notizia è recente e importante e quanti giornali ne parlano.' }] },
    { testo: 'Per capire se due giornali parlano dello stesso fatto, il programma legge anche l\'inizio degli articoli. Quel testo non si pubblica e dopo pochi giorni si cancella.' },
    ...avviso,
    { titolo: 'Le regole che seguiamo' },
    { voci: [
      ['Mostriamo solo collegamenti ed estratti molto brevi, che non sostituiscono la lettura dell\'articolo (', sito('articolo 43-bis della legge 633/1941', 'https://www.brocardi.it/legge-diritto-autore/titolo-i/capo-iv/sezione-ii/art43bis.html'), ').'],
      ['Non aggiriamo i blocchi messi dai siti sulle foto e sulla lettura automatica.'],
      ['Rispettiamo quello che ogni sito scrive per i programmi (robots.txt). Se si riserva l\'analisi dei testi con il segnale previsto, non li leggiamo (', sito('articolo 70-quater', 'https://www.brocardi.it/legge-diritto-autore/titolo-i/capo-v/sezione-i/art70quater.html'), ').'],
      ['Il nostro programma si presenta sempre con il suo nome: AprilialiveBot.']] },
    ...(elenco.length ? [{ titolo: 'I siti che leggiamo' }, { siti: elenco }, { testo: 'Articoli e foto sono dei rispettivi giornali.' }] : []),
    { titolo: 'Sei un giornale?' },
    { testo: 'Puoi chiederci di essere aggiunto o tolto, o dirci come usare i tuoi articoli e le tue foto. Se non vuoi comparire, o vuoi comparire senza foto, lo facciamo.' },
    { tasto: { nome: 'Scrivici per il tuo giornale', link: posta('Giornale').link } },
    { titolo: 'Da dove arrivano i servizi' },
    { righe: [
      { nome: 'Meteo', testo: [sito('Open-Meteo', 'https://open-meteo.com/'), ', licenza ', sito('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.it'), '. Media di più modelli.'] },
      { nome: 'Farmacia di turno', testo: [sito('farmaciediturno.org', 'https://www.farmaciediturno.org/comune.asp?cod=59001')] },
      { nome: 'Orari delle farmacie', testo: [sito('Federfarma Latina', 'https://www.federfarmalatina.it/farmacie-di-turno'), ' e Asl Latina'] },
      { nome: 'Prezzi dei carburanti', testo: [sito('Ministero delle Imprese e del Made in Italy', 'https://www.mimit.gov.it/it/open-data/elenco-dataset/carburanti-prezzi-praticati-e-anagrafica-degli-impianti'), ', licenza ', sito('IODL 2.0', 'https://www.dati.gov.it/content/italian-open-data-license-v20'), '. I prezzi più recenti arrivano dall\'', sito('Osservaprezzi carburanti', 'https://carburanti.mise.gov.it/ospzSearch/home'), ' dello stesso Ministero. Scartiamo quelli troppo vecchi o impossibili.'] },
      { nome: 'Rifiuti', testo: [sito('Progetto Ambiente', 'https://www.progettoambientespa.it/zone/')] },
      { nome: 'Autobus e treni', testo: [sito('Astral', 'https://udr10.astralspa.it/'), ' (linee urbane), ', sito('Cotral', 'https://www.cotralspa.it/'), ', ', sito('Trenitalia', 'https://www.trenitalia.com/')] },
      { nome: 'Mappe', testo: ['© ', sito('OpenStreetMap', 'https://www.openstreetmap.org/copyright'), ' e chi ci collabora'] },
      { nome: 'Necrologi', testo: [sito('Aprilia News', 'https://www.aprilianews.it/servizi/necrologi/'), ', ', sito('Fantini Zanettini', 'https://fantinizanettini.it/perdite-recenti'), ' e ', sito('Carosi Funeral Service', 'https://carosifuneralservices.it/blogs/necrologi')] },
      { nome: 'Numeri utili', testo: 'Controllati a mano sui siti di Comune, Regione Lazio, ospedale, associazioni e gestori dei servizi' }] },
    { testo: ['Se un dato non coincide, vale quello della fonte. Hai trovato un errore? ', { nome: 'Segnalalo', link: posta('Errore nell\'app').link }, '.'] }
  ];
}

const PAGINE_INFO = { privacy, contatti, fonti };
export const VISTE_INFO = Object.keys(PAGINE_INFO);
/** I pezzi di una pagina. giornali: [{ nome, sito }]; conta: se il conteggio anonimo è acceso. */
export const pezziDi = (vista, { giornali, conta = !!INDIRIZZO_CONTEGGIO } = {}) => PAGINE_INFO[vista]({ giornali, conta });
