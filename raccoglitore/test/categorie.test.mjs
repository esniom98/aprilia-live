// Prove delle categorie e dei raggruppamenti con i casi VERI trovati nel controllo del 15/12/2026
// (titoli, sottotitoli e indirizzi presi dall'archivio). Regole vere di dati/config/categorie.json e ranking.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spiegaCategoria, categorizzaTutti, sezioniDaIndirizzo, puntiCategorie, stessoArgomento, paroleChiave } from '../src/categorie.mjs';
import { raggruppa } from '../src/raggruppa.mjs';
import { costruisciStorie, categoriaDellaStoria } from '../src/classifica.mjs';
import { controllaCategoria, elencoDubbie, controlliDaGuardare } from '../src/coerenza.mjs';
import { suggerisciSezioni, casiDaImparare } from '../src/impara.mjs';
import { scegliTop } from '../src/top.mjs';
import { creaDizionario, nomiPropri } from '../src/testo.mjs';

const leggi = async (f) => JSON.parse(await readFile(new URL(`../../dati/config/${f}`, import.meta.url), 'utf8'));
const categorie = await leggi('categorie.json');
const ranking = await leggi('ranking.json');
const rilevanzaCfg = await leggi('rilevanza.json');
// Banco di prova: tutte le notizie vere dall'11 al 15/12/2026 (83 articoli) più i casi segnalati dopo (88 dal 17/12 pomeriggio), con la categoria giusta controllata a mano
// (campo "attesa"). Ogni modifica alle regole deve lasciarle tutte giuste. Per aggiungere un caso: copiarlo da
// dati/archivio.json con titolo, sottotitolo, link, fonte, data, sezioniSito e la categoria giusta in "attesa".
// le notizie vere dal 10 al 17/12 con la categoria giusta decisa a mano (banco di prova delle categorie, vedi categorie-banco-di-prova.test.mjs)
const VERIFICATE = JSON.parse(await readFile(new URL('./fixture/categorie-banco-di-prova.json', import.meta.url), 'utf8')).articoli.map(({ ancheBene, ...a }) => a);
const LUOGHI = [...(rilevanzaCfg.luogo?.citta ?? []), ...(rilevanzaCfg.luogo?.altriComuni ?? [])];

let n = 0;
const art = (titolo, sottotitolo = '', link = `https://esempio.test/${++n}`, extra = {}) => ({
  id: `a${++n}`, titolo, sottotitolo, link, immagine: null, data: '2026-12-14T10:00:00.000Z', sezioniSito: [], fonte: `Testata${n}`, ...extra
});
const GN = 'https://news.google.com/rss/articles/xyz?oc=5';

// [titolo, sottotitolo, indirizzo, categoria giusta]
const CASI_REALI = [
  // il caso segnalato da Simone: arrivato da Google Notizie, senza sottotitolo, prima finiva in Cronaca "per difetto"
  ['Antonino, il tour «Christmas» da Aprilia a La Maddalena e in Puglia', '', GN, 'eventi'],
  ['Antonino canta il Natale al Teatro Europa di Aprilia. Il ricavato alle scuole di Still I Rise.', 'Martedì 15 dicembre il cantante salirà sul palco con la sua band per un evento a scopo benefico.', 'https://www.studio93.it/antonino-canta-il-natale', 'eventi'],
  ['Aprilia: Domani sera al teatro Europa il concerto di Natale di Antonino', 'APRILIA – Antonino canta il Natale ad Aprilia per le scuole di Still I Rise. Il 15...', 'https://www.aprilianews.it/eventi/aprilia-domani-sera-al-teatro-europa/', 'eventi'],
  ['Aprilia - In scena all\'ex Claudia "Pionieri", tratto dal diario di Anna Ridolfi', 'Un viaggio nella memoria per celebrare il presente e il futuro del nostro teatro. In scena nel fine settimana', 'https://www.studio93.it/aprilia-in-scena', 'eventi'],
  ['Meteo Aprilia, 15 dicembre 2026: nuvole in transito e schiarite, ecco quando', 'Ad Aprilia il 15 dicembre 2026 il cielo cambierà volto nel corso della giornata: scopri temperature, vento e visibilità.', 'https://www.studio93.it/meteo-aprilia', 'annunci'],
  ['Progetto civico Italia, la delegazione di Aprilia alla presentazione del movimento', 'APRILIA – Si è tenuta sabato 12 dicembre 2026, alle 17:30, presso la Sala Conferenze del...', 'https://www.aprilianews.it/politica/progetto-civico-italia/', 'politica'],
  ['Aprilia presente a Fiano Romano: cresce la rete di “Progetto Civico Italia” nel Lazio', 'Si è tenuta sabato 12 dicembre 2026 presso la Sala Conferenze del Castello Ducale Orsini a Fiano Romano, l’assemblea di presentazione del movimento “Progetto Civico Italia”.', 'https://www.studio93.it/aprilia-presente-a-fiano-romano', 'politica'],
  ['APRILIA | Progetto Civico Italia, si rafforza la rete regionale con il nuovo comitato di Fiano Romano', '', GN, 'politica'],
  ['Acqua - Primo ciclo di lettura dei contatori del 2027 ad Anzio, Aprilia, Sezze e Terracina', '', 'https://www.studio93.it/acqua-contatori', 'annunci'],
  ['Acqualatina – INIZIA IL PRIMO CICLO DI LETTURA DEI CONTATORI PER IL 2027 ad APRILIA', 'Nei Comuni di Anzio, Aprilia, Fondi, Formia, Sezze e Terracina è in corso il primo ciclo di...', 'https://www.aprilianews.it/attualita/acqualatina-contatori/', 'annunci'],
  ['Acqua pubblica, il ruolo dei Comuni nell’assemblea di Aprilia', '', GN, 'politica'],
  ['Experience Barber Shop! A Natale regala un’emozione', 'Il Natale è il momento perfetto per dedicare un pensiero speciale alle persone a cui vogliamo...', 'https://www.aprilianews.it/attualita/experience-barber-shop/', 'annunci'],
  ['Aprilia, scarichi nel Fosso Carrocetello: controlli dei Forestali e sanzioni per uno stabilimento', 'I cattivi odori provenienti dal Fosso Carrocetello, nella zona di via F. Baracca ad Aprilia, hanno fatto scattare i controlli dei Carabinieri Forestali.', 'https://www.h24notizie.com/2026/12/11/aprilia-scarichi/', 'ambiente'],
  ['Aprilia - Lezioni al freddo anche alla "Da Vinci", i genitori: "Inviata diffida e chiesto sopralluogo alla Asl"', '"Non è possibile che, ancora oggi, siano i genitori a doversi attivare per cercare risposte"', 'https://www.studio93.it/aprilia-lezioni-al-freddo', 'eventi'],
  // casi che erano già giusti e devono restarlo
  ['Fabbrica clandestina di sigarette scoperta ad Aprilia dalla Guardia di finanza, 17 arresti', '', GN, 'cronaca'],
  ['Aprilia - Controlli ad Alto Impatto in corso a Toscanini', 'Importante spiegamento di militari in viale Europa, in ausilio anche un elicottero che sta sorvolando la città', 'https://www.studio93.it/controlli', 'cronaca'],
  ['Giacomo Fabris, da 17 mesi non si trova: nuove ricerche nelle campagne tra Ardea e Aprilia', 'Proseguono le ricerche di Giacomo Fabris, il ragazzo scomparso da Ardea il 21 luglio 2025.', 'https://ilcaffe.tv/articolo/268944/giacomo-fabris', 'cronaca'],
  ['Aprilia, tentati omicidi e narcotraffico: il sistema di Demce & Co.', '', GN, 'cronaca'],
  ['Aprilia, open day all\'Istituto Comprensivo "Pascoli": tappa a Montarelli', 'Un’occasione preziosa per visitare i diversi plessi, conoscere i docenti e scoprire le attività didattiche dell’istituto.', 'https://www.studio93.it/open-day-pascoli', 'eventi'],
  ['Aprilia: “Acqua bene comune”, l’incontro pubblico del PD il 18 dicembre', '', 'https://www.aprilianews.it/politica/acqua-bene-comune/', 'politica'],
  ['Tabellino partita Virtus Gavignano C5 vs Campus Aprilia', '', GN, 'sport'],
  ['“SPAZIO alla Musica”, 5 concerti di Musica classica e Opera', '', 'https://www.aprilianews.it/eventi/spazio-alla-musica/', 'eventi'],
  // dal controllo del 15/12 pomeriggio (dopo la rubrica sui chili)
  ['Terracina - Minacce di morte e botte alla moglie, 45enne allontanato da casa', 'Disposta l\'applicazione del braccialetto elettronico nei confronti di un 45enne', GN, 'cronaca'],
  ['Tangenziale di Grottaferrata salta-Squarciarelli: dopo 3 rinvii finalmente arriva un segnale', 'Appena diciassette giorni fa il nostro giornale aveva parlato della gara per la tangenziale', GN, 'viabilita'],
  ['Fondi celebra l’Infiorata, Patrimonio Unesco', 'La città ha partecipato all’Infiorata nazionale diffusa', GN, 'eventi'],
  ['OBIETTIVO TERRA 2027: al via le iscrizioni al concorso fotografico dedicato alle Aree Protette', 'Cerimonia di premiazione a Roma il 24 maggio 2027', GN, 'eventi'],
  // segnalato da Simone il 15/12 sera: il presepe del Comitato di Quartiere era in Politica per la parola "comitato"
  ['Aprilia, si rinnova la magia del Presepe al quartiere Carroceto.', 'Un progetto comunitario del Comitato di Quartiere, dove ognuno ha contribuito come ha potuto, per realizzare un presepe rappresentativo di idee e sentimenti.', 'https://www.studio93.it/aprilia-si-rinnova-la-magia-del-presepe-al-quartiere-carroceto', 'eventi'],
  // un concorso di presepi vinto da una scuola: Eventi e cultura (dentro c'è anche la scuola)
  ['Presepi della Regione Lazio, vince l\'Istituto Matteotti di Aprilia', 'Gran parte del lavoro presepiale è stato realizzato con materiale riciclato dagli alunni della scuola: un lavoro scolastico.', 'https://www.studio93.it/presepi-regione-lazio', 'eventi'],
  ['Aprilia, una cittadina pignora il Comune: se l’assicurazione non paga devono farlo le casse pubbliche', 'Una vicenda iniziata oltre quattro anni fa', 'https://ilcaffe.tv/articolo/268985/pignora', 'politica']
];

test('casi reali: ogni notizia controllata il 15/12 va nella categoria giusta', () => {
  const sbagliati = [];
  for (const [titolo, sotto, link, attesa] of CASI_REALI) {
    const r = spiegaCategoria(art(titolo, sotto, link), categorie);
    if (r.categoria !== attesa) sbagliati.push(`${titolo} → ${r.categoria} (attesa ${attesa}; ${r.motivo})`);
  }
  assert.deepEqual(sbagliati, []);
});

test('un evento non finisce più in Cronaca: "tour", "concerto", "in scena", "sul palco" sono indizi forti', () => {
  for (const t of ['Il tour di Natale fa tappa ad Aprilia', 'Concerto gospel in piazza Roma', 'Sul palco del Teatro Europa la compagnia di Aprilia']) {
    assert.equal(spiegaCategoria(art(t), categorie).categoria, 'eventi', t);
  }
  // ma un fatto di cronaca durante un concerto resta cronaca
  assert.equal(spiegaCategoria(art('Rissa dopo il concerto: arrestati due giovani'), categorie).categoria, 'cronaca');
});

test('la sezione nell\'indirizzo conta (aprilianews.it/eventi/...), quella di Google Notizie no', () => {
  assert.deepEqual(sezioniDaIndirizzo('https://www.aprilianews.it/eventi/un-titolo/'), ['eventi']);
  assert.deepEqual(sezioniDaIndirizzo(GN), []);
  const r = spiegaCategoria(art('Un’ondata di magia travolge Aprilia', '', 'https://www.aprilianews.it/eventi/unondata-di-magia/'), categorie);
  assert.equal(r.categoria, 'eventi');
  assert.equal(r.certezza, 'sezione');
});

test('nessun indizio: la categoria predefinita, ma segnata come "predefinita" (non sicura)', () => {
  const r = spiegaCategoria(art('Aprilia, ecco cosa è successo oggi'), categorie);
  assert.equal(r.certezza, 'predefinita');
});

// Segnalazione di Simone del 15/12: la rubrica del cardiologo sui chili delle feste era finita in Cronaca "per difetto"
const CHILI = ['Come ripresentarsi l’8 gennaio senza troppi chili in eccesso?',
  'Aprilia – Una nuova interessate puntata della rubrica curata dal Dottor Greci cardiologo presso Centro Sana...',
  'https://www.aprilianews.it/attualita/come-ripresentarsi-l8-gennaio-senza-troppi-chili-in-eccesso/'];

test('caso reale: la rubrica sui chili in eccesso va in Info utili (scelta di Simone), non in Cronaca', () => {
  const r = spiegaCategoria(art(...CHILI, { sezioniSito: ['attualità'] }), categorie);
  assert.equal(r.categoria, 'annunci');
  assert.equal(r.certezza, 'parole');
});

test('consigli, benessere, ricette, oroscopo: in Info utili, mai in Cronaca', () => {
  for (const [t, attesa] of [
    ['Dieta dopo le feste: i consigli del nutrizionista', 'annunci'],
    ['Perdere peso senza rinunce, cosa dice il dietologo', 'annunci'],
    ['Oroscopo della settimana', 'annunci'],
    ['La ricetta del giorno: tortellini in brodo', 'annunci'],
    // anche la salute sta in Info utili
    ['Pronto soccorso dell\'ospedale, lunghe attese', 'annunci']
  ]) assert.equal(spiegaCategoria(art(t), categorie).categoria, attesa, t);
});

test('senza indizi la categoria di riserva è Info utili, mai Cronaca; Varie non c\'è più', () => {
  assert.equal(categorie.predefinita, 'annunci');
  assert.equal(categorie.categorie.varie, undefined);
  assert.ok(!categorie.ordine.includes('varie'));
  for (const t of ['Aprilia, ecco cosa è successo oggi', 'Gli auguri di fine anno ai lettori']) {
    assert.notEqual(spiegaCategoria(art(t), categorie).categoria, 'cronaca', t);
  }
});

test('casi reali del controllo del 15/12 che finivano in Cronaca per difetto o per un nome di città', () => {
  const luoghi = [...rilevanzaCfg.luogo.citta, ...rilevanzaCfg.luogo.altriComuni];
  const articoli = [
    art('Aprilia e Cisterna, fabbrica clandestina di sigarette: la Guardia di Finanza arresta 17 persone', 'Sequestrate oltre 23 tonnellate di tabacchi.'),
    art('Superlega - Cisterna torna a vincere in casa', 'Piegata d\'autorità un\'Acqua Sant\'Anna Cuneo che ha provato fino in fondo'),
    art('Analisi della competitività del sistema produttivo dei Castelli Romani, la conferenza', 'Qual è lo stato di salute dell\'economia dei Castelli Romani?'),
    art('Tentato omicidio, sequestro di persona e mafia, 4 arresti ai Castelli', ''),
    art('Gli agricoltori italiani guidano la protesta a Bruxelles: no al “Solein” e no ai soldi all\'agricoltura', 'Oltre duemila agricoltori italiani hanno riempito giovedì 10 dicembre le strade.'),
    art('Latina - In Prefettura la talea dell\'Albero di Giovanni Falcone, consegnate 12 onorificenze', 'A seguire, nella Sala Cambellotti, sono stati consegnati i diplomi.')
  ];
  categorizzaTutti(articoli, categorie, { luoghi });
  assert.deepEqual(articoli.slice(1).map((a) => a.categoria), ['sport', 'cronaca', 'cronaca', 'cronaca', 'annunci']);
  // dal 17/12 Economia e lavoro non c'è più: la conferenza sull'economia dei Castelli e la protesta degli agricoltori
  // hanno solo parole deboli di Cronaca, ma più di una e diverse (competitività + sistema produttivo + economia;
  // protesta + agricoltori + agricoltura), senza indizi di altre categorie: dal 17/12 sera valgono come sicure
  for (const a of [articoli[2], articoli[4]]) {
    assert.equal(a.categoriaCertezza, 'parole', a.titolo);
    const c = controllaCategoria([a], a.categoria, categorie);
    assert.equal(c.categoria, 'cronaca', a.titolo);
    assert.equal(c.dubbia, false, a.titolo);
  }
  for (const a of [articoli[1], articoli[2]]) assert.doesNotMatch(a.categoriaMotivo, /stesso nome: (cisterna|castelli)/);
});

test('contesto: due notizie dallo stesso comune non sono "lo stesso argomento"', () => {
  const luoghi = [...rilevanzaCfg.luogo.citta, ...rilevanzaCfg.luogo.altriComuni];
  const articoli = [
    art('Terracina, arrestato spacciatore dai Carabinieri'),
    art('Terracina, la nuova piazza è pronta')
  ];
  categorizzaTutti(articoli, categorie, { luoghi });
  assert.notEqual(articoli[1].categoria, 'cronaca');
  assert.notEqual(articoli[1].categoriaCertezza, 'contesto');
});

test('contesto: una notizia senza indizi prende la categoria delle notizie sullo stesso argomento (stesso nome proprio raro)', () => {
  const articoli = [
    art('Aprilia: Domani sera al teatro Europa il concerto di Natale di Antonino', '', 'https://www.aprilianews.it/eventi/antonino/'),
    art('Antonino canta il Natale al Teatro Europa di Aprilia', 'Il cantante salirà sul palco con la sua band.'),
    art('Antonino, a Natale da Aprilia a La Maddalena e in Puglia', '', GN, { data: '2026-12-15T08:14:52.000Z' }),
    art('Il sindaco incontra i commercianti di piazza Roma')
  ];
  categorizzaTutti(articoli, categorie);
  assert.equal(articoli[2].categoria, 'eventi');
  assert.equal(articoli[2].categoriaCertezza, 'contesto');
  assert.match(articoli[2].categoriaMotivo, /antonino/);
});

test('contesto più severo (17/12): un nome in comune da solo non basta, serve un\'altra parola in comune', () => {
  // caso reale: il Gratta e Vinci era finito in Eventi e cultura per la parola "Vinci" della scuola "Da Vinci"
  const senzaLotterie = structuredClone(categorie);
  for (const c of Object.values(senzaLotterie.categorie)) {
    for (const l of ['forti', 'parole']) c[l] = (c[l] ?? []).filter((p) => !/gratta|lotteri|vincit|vinci/.test(p));
    delete c.maiCon;
  }
  const articoli = [
    art('Aprilia – Scuola Da Vinci al freddo, i genitori degli studenti diffidano il Comune', '', 'https://www.aprilianews.it/eventi/da-vinci/'),
    art('Gratta e Vinci, 600mila euro in provincia di Latina: 500mila a Fondi e 100mila ad Aprilia', '', GN),
    // "Primo" dopo il trattino è solo la prima parola di una frase, non un nome
    art('Acqua - Primo ciclo di lettura dei contatori ad Aprilia', '', 'https://www.aprilianews.it/avvisi/contatori/'),
    art('Primo Maggio a Roma: al via le iscrizioni per i nuovi artisti', '', GN)
  ];
  categorizzaTutti(articoli, senzaLotterie);
  assert.notEqual(articoli[1].categoriaCertezza, 'contesto', articoli[1].categoriaMotivo);
  assert.notEqual(articoli[1].categoria, 'eventi');
  assert.notEqual(articoli[3].categoriaCertezza, 'contesto', articoli[3].categoriaMotivo);
  // "Vinci" è anche una parola chiave (gratta e vinci): non vale mai come nome proprio
  assert.equal(stessoArgomento(articoli[0], articoli[1], { dizionario: creaDizionario(articoli), chiave: paroleChiave(categorie) }), null);
});

test('la frase più lunga vince: "polizia stradale", "spettacolo viaggiante", "partita da", "consiglio" non ingannano', () => {
  const casi = [
    ['Autovelox mobili, le postazioni attive sulle strade del Lazio', 'La Polizia Stradale ha diffuso il calendario delle postazioni', 'viabilita'],
    ['Avviso agli operatori dello spettacolo viaggiante e dei circhi equestri', 'Approvazione del regolamento dello spettacolo viaggiante', 'annunci'],
    ['Inchiesta kartodromi partita da Aprilia: dissequestrata la pista di Ferrara', '', 'cronaca'],
    ['Provincia – Il Consiglio approva il bilancio di previsione', '', 'politica'],
    ['Il presidente della Pro Loco presenta il calendario', '', 'annunci']
  ];
  for (const [t, s, attesa] of casi) assert.equal(spiegaCategoria(art(t, s, GN), categorie).categoria, attesa, t);
  // parole trappola: la radice non prende più parole che non c'entrano
  for (const [t, non] of [['Ricettazione di auto rubate', 'annunci'], ['Il presidente del Consiglio comunale', 'eventi'], ['Nuova bottega in centro', 'cronaca'],
    ['Negoziati con i sindacati per lo stabilimento', 'annunci'], ['Acqualatina, nuove tariffe', 'ambiente'], ['Mostrato il nuovo progetto', 'eventi']]) {
    assert.ok(!puntiCategorie(art(t, '', GN), categorie).punti[non], `${t}: non deve dare punti a ${non}`);
  }
});

test('un articolo in archivio con una categoria che non esiste più (es. "varie") prende quella di oggi', () => {
  const a = { ...art('Aprilia, ecco cosa è successo oggi'), categoria: 'varie', categoriaCertezza: 'parole', categoriaMotivo: 'vecchia' };
  categorizzaTutti([a], categorie);
  assert.equal(a.categoria, 'annunci');
});

test('un articolo già in archivio che oggi non ha indizi tiene la categoria sicura che aveva', () => {
  const a = { ...art('Aprilia, ecco cosa è successo oggi'), categoria: 'eventi', categoriaCertezza: 'sezione', categoriaMotivo: 'sezione del sito' };
  categorizzaTutti([a], categorie);
  assert.equal(a.categoria, 'eventi');
});

test('nomi propri: Antonino sì, Teatro Europa no (è un luogo), parole comuni no', () => {
  const testi = [{ titolo: 'il concerto di natale in teatro', sottotitolo: '' }];
  const diz = creaDizionario(testi);
  assert.deepEqual([...nomiPropri('Domani sera al teatro Europa il concerto di Natale di Antonino', diz)], ['antonino']);
  assert.deepEqual([...nomiPropri('Open day dell\'Istituto Comprensivo "Pascoli"', diz)], ['pascoli']);
});

const conCategorie = (lista) => categorizzaTutti(lista.map(([titolo, sotto, link, fonte, data]) => art(titolo, sotto, link, { fonte, data })), categorie);

test('raggruppa: open day di scuole diverse restano notizie diverse (prima una spariva)', () => {
  const lista = conCategorie([
    ['OPEN DAY dell’Istituto Comprensivo Gianni Orzini di Aprilia', '', 'https://www.aprilianews.it/scuola/open-day-orzini/', 'Aprilia News', '2026-12-13T10:42:11Z'],
    ['Aprilia, open day all\'Istituto Comprensivo "Pascoli": tappa a Montarelli', '', 'https://www.studio93.it/pascoli', 'Studio 93', '2026-12-14T08:42:00Z'],
    ['Aprilia - Open day presso le scuole "Orzini" e "Toscanini"', '', 'https://www.studio93.it/orzini', 'Studio 93', '2026-12-14T10:30:00Z'],
    ['Aprilia, Open Day dell\'Istituto “Giacomo Matteotti”: oggi porte aperte alla Deledda', '', 'https://www.studio93.it/matteotti', 'Studio 93', '2026-12-15T08:00:00Z']
  ]);
  const gruppi = raggruppa(lista, ranking).map((g) => g.articoli.map((a) => a.link).sort());
  assert.equal(gruppi.length, 3);
  assert.ok(gruppi.some((g) => g.length === 2 && g.includes('https://www.studio93.it/orzini')));
  // e nessun articolo sparisce dalle storie
  const storie = costruisciStorie(lista, { notizie: {} }, ranking, Date.parse('2026-12-15T09:00:00Z'), rilevanzaCfg);
  const link = new Set(storie.flatMap((s) => [s.link, ...s.altreFonti.map((x) => x.link)]));
  for (const a of lista) assert.ok(link.has(a.link), a.titolo);
});

test('raggruppa: i tre articoli su Antonino diventano una storia sola in Eventi, lo spettacolo "Aladin" allo stesso teatro no', () => {
  const lista = conCategorie([
    ['Un’ondata di magia travolge Aprilia: il Teatro Europa applaude il successo di “Aladin”', '', 'https://www.aprilianews.it/eventi/aladin/', 'Aprilia News', '2026-12-13T10:40:11Z'],
    ['Antonino canta il Natale al Teatro Europa di Aprilia. Il ricavato alle scuole di Still I Rise.', 'Martedì 15 dicembre il cantante salirà sul palco con la sua band per un evento a scopo benefico.', 'https://www.studio93.it/antonino', 'Studio 93', '2026-12-13T15:00:00Z'],
    ['Aprilia: Domani sera al teatro Europa il concerto di Natale di Antonino', '', 'https://www.aprilianews.it/eventi/antonino/', 'Aprilia News', '2026-12-14T10:08:23Z'],
    ['Antonino, il tour «Christmas» da Aprilia a La Maddalena e in Puglia', '', GN, 'latestata.it', '2026-12-15T08:14:52Z']
  ]);
  const storie = costruisciStorie(lista, { notizie: {} }, ranking, Date.parse('2026-12-15T09:30:00Z'), rilevanzaCfg);
  assert.equal(storie.length, 2);
  const antonino = storie.find((s) => /Antonino/.test(s.titolo));
  assert.equal(antonino.categoria, 'eventi');
  assert.equal(antonino.altreFonti.length, 2);
  assert.ok(storie.find((s) => /Aladin/.test(s.titolo)).altreFonti.length === 0);
});

test('categoria della storia: chi dichiara la sezione pesa più di chi ha solo parole chiave', () => {
  const a = { categoria: 'sport', categoriaCertezza: 'parole' };
  const b = { categoria: 'eventi', categoriaCertezza: 'sezione' };
  assert.equal(categoriaDellaStoria([a, b], a), 'eventi');
  // la categoria "per difetto" non vince contro una sicura
  assert.equal(categoriaDellaStoria([{ categoria: 'cronaca', categoriaCertezza: 'predefinita' }, b], b), 'eventi');
});

test('Top: due notizie con lo stesso protagonista (nome raro) non occupano due posti pieni', () => {
  const st = (id, titolo, categoria, punteggio) => ({ id, titolo, sottotitolo: '', categoria, punteggio, fonte: id, motiviRilevanza: [], rilevanza: 1, localita: 'aprilia' });
  const storie = [
    st('x1', 'Antonino canta il Natale al Teatro Europa', 'eventi', 3),
    st('x2', 'Il nuovo disco di Antonino presentato in libreria', 'eventi', 2.9),
    st('x3', 'Buche pericolose sulla Nettunense', 'viabilita', 2.5)
  ];
  const r = scegliTop(storie, { ...ranking.top, posti: 2, riservati: [] });
  assert.deepEqual(r.scelte.map((s) => s.id), ['x1', 'x3']);
  assert.match(r.motivi.x2, /argomento vicino/);
});

// ---- Stesso comunicato, titoli diversi: i controlli dei Carabinieri del 15/12/2026 ----
const SFERA = 'News di Aprilia in tempo reale';
test('raggruppa: due giornali con titoli diversi ma lo stesso testo del comunicato diventano una storia sola', () => {
  const lista = conCategorie([
    ['Aprilia: Controlli a tappeto dei carabinieri, 24 multe e 2 patenti ritirate', 'APRILIA – Servizio ad “alto impatto” dei Carabinieri sul territorio pontino. Controlli e sanzioni al Codice...', 'https://www.aprilianews.it/cronaca/aprilia-controlli-a-tappeto/', 'Aprilia News', '2026-12-15T14:37:21Z'],
    ['Controlli dei Carabinieri ad Aprilia con il nuovo elicottero “Blue Arma”: raffica di multe, sequestri e segnalazioni.', 'Imponente servizio ad alto impatto del Reparto Territoriale con 15 pattuglie e il supporto aereo da Pratica di Mare.', 'https://www.studio93.it/controlli-blue-arma', 'Studio 93', '2026-12-15T14:41:44Z'],
    ['CONTROLLI STRAORDINARI AD APRILIA: FERMATI 107 SOGGETTI E 91 VEICOLI', 'Servizio ad “alto impatto” dei Carabinieri sul territorio pontino. Controlli e sanzioni al Codice della Strada. Prosegue l’attività di prevenzione attraverso controlli eseguiti…', 'https://latinatu.it/controlli-straordinari/', 'LatinaTu', '2026-12-15T14:51:04Z']
  ]);
  const gruppi = raggruppa(lista, ranking);
  assert.equal(gruppi.length, 1, gruppi.map((g) => g.articoli.map((a) => a.fonte).join('+')).join(' / '));
});

test('raggruppa: lo stesso testo non basta se i titoli non hanno nessuna parola in comune', () => {
  const testo = 'Servizio ad alto impatto dei Carabinieri sul territorio pontino con controlli e sanzioni al Codice della Strada';
  const lista = conCategorie([
    ['Aprilia, controlli a tappeto: 24 multe', testo, 'https://a.test/1', 'Aprilia News', '2026-12-15T10:00:00Z'],
    ['Nettuno, ritirate due patenti sul lungomare', testo, 'https://b.test/2', 'LatinaTu', '2026-12-15T11:00:00Z']
  ]);
  assert.equal(raggruppa(lista, ranking).length, 2);
});

test('raggruppa: la frase fissa di un sito (es. Sfera Magazine) non unisce notizie diverse', () => {
  const lista = conCategorie([
    ['Aprilia Teatro Festival, nel 2027 torna la terza edizione', `Aprilia Teatro Festival, nel 2027 torna la terza edizione ad Aprilia ${SFERA} Aprilia Teatro Festival, dal 10 gennaio`, 'https://www.sferamagazine.it/1', 'Sfera Magazine', '2026-12-15T10:00:00Z'],
    ['Aprilia, il teatro dei ragazzi in piazza', `Il teatro dei ragazzi in piazza ad Aprilia ${SFERA} Aprilia teatro dei ragazzi in piazza Roma`, 'https://www.sferamagazine.it/2', 'Sfera Magazine', '2026-12-15T11:00:00Z'],
    ['Aprilia, evade i domiciliari: 46enne in carcere', `Evade i domiciliari ad Aprilia ${SFERA} Aprilia donna di 46 anni`, 'https://www.sferamagazine.it/3', 'Sfera Magazine', '2026-12-15T12:00:00Z'],
    ['Teatro, a Latina la stagione dei ragazzi', `Teatro a Latina ad Aprilia ${SFERA} Aprilia teatro ragazzi stagione nuova`, 'https://www.sferamagazine.it/4', 'Sfera Magazine', '2026-12-15T13:00:00Z']
  ]);
  assert.equal(raggruppa(lista, ranking).length, 4);
});

// ---- Stesso fatto riscritto con parole diverse (regola del contenuto) ----
// Sfondo: le notizie vere dell'archivio dell'11-15/12/2026, così il peso delle parole (rare o comuni) è realistico.
const sfondo = VERIFICATE.map(({ attesa, ...a }) => ({ ...a, categoria: attesa }));
let k = 0;
const fatto = (titolo, sottotitolo, categoria = 'cronaca') => ({ titolo, sottotitolo, categoria, fonte: `Testata${++k}`, link: `https://prova.test/${k}`, data: '2026-12-15T10:00:00Z' });
const insieme = (x, y) => raggruppa([...sfondo, x, y], ranking).some((g) => g.articoli.some((a) => a.link === x.link) && g.articoli.some((a) => a.link === y.link));

test('contenuto: lo stesso incendio scritto con parole diverse da due giornali diventa una storia sola', () => {
  assert.ok(insieme(
    fatto('Aprilia, incendio in un capannone a Campoverde: intervengono i vigili del fuoco', 'Fiamme nella notte in un deposito di pneumatici in via del Genio Civile, nessun ferito'),
    fatto('Rogo a Campoverde, a fuoco deposito di gomme', 'Nella notte un incendio ha distrutto il magazzino di pneumatici sulla via del Genio Civile. Sul posto i pompieri')));
});

test('contenuto: lo stesso arresto (stessa età, stesso posto) con titoli diversi diventa una storia sola', () => {
  assert.ok(insieme(
    fatto('Aprilia, arrestato spacciatore a Toscanini', 'I carabinieri della stazione di Aprilia hanno arrestato un 35enne trovato con dosi di cocaina in viale Europa'),
    fatto('Toscanini, in manette pusher di 35 anni', 'Bloccato dai militari in viale Europa con dosi di cocaina pronte per lo spaccio, il 35enne è ai domiciliari')));
});

test('contenuto: fatti simili ma diversi restano separati', () => {
  // due arresti nello stesso quartiere: età diverse = persone diverse
  assert.ok(!insieme(
    fatto('Aprilia, arrestato spacciatore a Toscanini', 'I carabinieri della stazione di Aprilia hanno arrestato un 35enne trovato con dosi di cocaina in viale Europa'),
    fatto('Aprilia, arresto a Toscanini: in manette un giovane', 'I carabinieri della stazione di Aprilia hanno fermato un 42enne trovato con dosi di hashish in viale Europa')));
  // due partite: avversari diversi
  assert.ok(!insieme(
    fatto('Aprilia Calcio, vittoria contro il Trastevere', 'I biancocelesti vincono 2 a 1 in casa con i gol nel secondo tempo, classifica migliorata', 'sport'),
    fatto('Aprilia Calcio, sconfitta contro la Cynthialbalonga', 'I biancocelesti perdono 2 a 1 in trasferta con i gol nel secondo tempo, classifica peggiorata', 'sport')));
  // due incidenti: strade diverse
  assert.ok(!insieme(
    fatto('Incidente sulla Pontina ad Aprilia, un ferito', 'Scontro tra due auto all\'altezza del chilometro 46 in direzione Latina, traffico rallentato'),
    fatto('Incidente in via Nettunense ad Aprilia, due feriti', 'Scontro tra un\'auto e uno scooter all\'incrocio con via dei Rutuli, traffico rallentato')));
  // controlli in due quartieri diversi
  assert.ok(!insieme(
    fatto('Controlli dei carabinieri a Campoverde: tre denunce', 'Servizio di controllo del territorio dei militari della stazione, denunciati tre giovani per furto'),
    fatto('Controlli dei carabinieri a Carroceto: sequestrata droga', 'Servizio di controllo del territorio dei carabinieri, trovata cocaina in un\'auto e un arresto')));
});

test('contenuto: sulle notizie vere del 14-15/12 non cambia nessun raggruppamento giusto', () => {
  const chiavi = (cfg) => raggruppa(sfondo, cfg).map((g) => g.articoli.map((a) => a.link).sort().join('|')).sort();
  assert.deepEqual(chiavi(ranking), chiavi({ ...ranking, raggruppamento: { ...ranking.raggruppamento, sogliaContenuto: 0 } }));
});

test('possibili doppioni: elenca le coppie simili rimaste separate, senza cambiare le storie', async () => {
  const { possibiliDoppioni } = await import('../src/raggruppa.mjs');
  const lista = possibiliDoppioni(sfondo, ranking);
  assert.ok(lista.length > 0);
  assert.ok(lista.every((d) => d.a.link !== d.b.link));
});

// ---- Sezioni del sito scritte per esteso e controllo prima della pubblicazione (caso del presepe, 15/12/2026) ----
test('sezioni del sito: se la sezione intera non è in elenco valgono le sue parole', () => {
  const a = art('Una serata speciale a Carroceto', '', 'https://esempio.test/x', { sezioniSito: ['in primo piano', 'babbo natale in vespa'] });
  const r = spiegaCategoria(a, categorie);
  assert.equal(r.categoria, 'eventi');
  assert.match(r.motivo, /parte della sezione "babbo natale in vespa"/);
  // le sezioni generiche continuano a non contare
  assert.equal(spiegaCategoria(art('Un pomeriggio a Carroceto', '', 'https://esempio.test/y', { sezioniSito: ['in primo piano', 'aprilia'] }), categorie).certezza, 'predefinita');
});

test('controllo prima della pubblicazione: una sola parola debole non basta per mettere una notizia in Politica', () => {
  // con le regole di prima: "comitato" nel sottotitolo (1 punto) → Politica; l'altra fonte senza indizi
  const vecchie = structuredClone(categorie);
  vecchie.categorie.politica.parole.push('comitato');
  vecchie.categorie.politica.escludi = [];
  vecchie.richiedonoIndizioForte = [];
  vecchie.categorie.eventi.parole = vecchie.categorie.eventi.parole.filter((p) => !p.startsWith('presep'));
  vecchie.traduzioneSezioniSito = {};
  const lista = categorizzaTutti([
    art('Si rinnova la magia del Presepe del CdQ Carroceto', 'Presso l’area verde Battaglia di Takrouna in...', 'https://www.aprilianews.it/prima-pagina/presepe-cdq/', { fonte: 'Aprilia News' }),
    art('Aprilia, si rinnova la magia del Presepe al quartiere Carroceto.', 'Un progetto comunitario del Comitato di Quartiere, per realizzare un presepe.', 'https://www.studio93.it/presepe-carroceto', { fonte: 'Studio 93', sezioniSito: ['aprilia', 'in primo piano'] })
  ], vecchie);
  assert.equal(categoriaDellaStoria(lista, lista[0]), 'politica');
  const c = controllaCategoria(lista, 'politica', vecchie);
  assert.equal(c.categoria, 'annunci');
  assert.equal(c.dubbia, true);
  const storie = costruisciStorie(lista, { notizie: {} }, ranking, Date.parse('2026-12-15T18:00:00Z'), rilevanzaCfg, vecchie);
  assert.equal(storie.length, 1);
  assert.equal(storie[0].categoria, 'annunci');
  assert.equal(elencoDubbie(storie)[0].scartata, 'politica');
  // con le regole attuali la stessa storia va in Eventi e non è dubbia
  const nuove = categorizzaTutti(lista.map(({ categoria, categoriaCertezza, categoriaMotivo, ...a }) => a), categorie);
  const giuste = costruisciStorie(nuove, { notizie: {} }, ranking, Date.parse('2026-12-15T18:00:00Z'), rilevanzaCfg, categorie);
  assert.equal(giuste[0].categoria, 'eventi');
  assert.equal(elencoDubbie(giuste).length, 0);
});

test('controllo prima della pubblicazione: indizi deboli di più fonti insieme bastano; la correzione dell\'admin non si tocca', () => {
  const debole = (titolo) => ({ ...art(titolo), categoria: 'sport', categoriaCertezza: 'debole' });
  const lista = [debole('Grande vittoria ieri sera'), debole('La vittoria della squadra di casa')];
  assert.equal(controllaCategoria(lista, 'sport', categorie).categoria, 'sport');
  const storie = costruisciStorie([{ ...art('Una notizia qualsiasi'), id: 'corretta', categoria: 'politica', categoriaCertezza: 'debole' }],
    { notizie: { corretta: { categoria: 'politica' } } }, ranking, Date.parse('2026-12-15T18:00:00Z'), rilevanzaCfg, categorie);
  assert.equal(storie[0].categoria, 'politica');
  assert.equal(storie[0].categoriaDubbia, undefined);
});

// Il banco di prova con le notizie vere controllate a mano è in categorie-banco-di-prova.test.mjs

test('Cronaca e Politica: con le sole parole deboli la categoria non è mai sicura', () => {
  // "assemblea" e "delegazione" sono indizi deboli della Politica: 3 punti, ma nessuna parola forte
  const r = spiegaCategoria(art('Assemblea della delegazione dei genitori', ''), categorie);
  assert.equal(r.categoria, 'politica');
  assert.equal(r.certezza, 'debole');
  assert.match(r.motivo, /nessuna parola forte/);
  // con una parola forte sì
  assert.equal(spiegaCategoria(art('Il sindaco incontra la delegazione', ''), categorie).certezza, 'parole');
  // e il controllo prima della pubblicazione non la mette in Politica
  const sola = categorizzaTutti([art('Assemblea della delegazione dei genitori', '')], categorie);
  assert.equal(controllaCategoria(sola, sola[0].categoria, categorie).categoria, 'annunci');
});

test('frasi che escludono: "comitato di quartiere" annulla le parole deboli della Politica, non quelle forti', () => {
  const r = spiegaCategoria(art('Assemblea del comitato di quartiere', 'Incontro pubblico con i residenti'), categorie);
  assert.notEqual(r.categoria, 'politica');
  const s = spiegaCategoria(art('Il comitato di quartiere incontra il sindaco', ''), categorie);
  assert.equal(s.categoria, 'politica');
});

test('controlli da guardare: categorie quasi alla pari e sezioni dei siti sconosciute', () => {
  const quasi = categorizzaTutti([art('Rifiuti, la giunta approva', '')], categorie);
  const r = controlliDaGuardare(quasi, categorie);
  assert.equal(r.margineStretto.length, 1);
  const ignote = categorizzaTutti([art('Una giornata speciale', '', 'https://esempio.test/z', { sezioniSito: ['in primo piano', 'solidarietà'] })], categorie);
  assert.deepEqual(controlliDaGuardare(ignote, categorie).sezioniSconosciute, [{ sezione: 'solidarietà', volte: 1 }]);
});

// ---- Il programma impara proponendo (src/impara.mjs): niente cambia senza un sì ----
test('impara: propone di collegare una sezione sconosciuta usata sempre per la stessa categoria', () => {
  const lista = ['Arrestato un ladro', 'Rapina in centro, arrestati due giovani', 'Spaccio, arrestato un 30enne']
    .map((t) => art(t, '', `https://esempio.test/s${++n}`, { sezioniSito: ['nera locale', 'in primo piano', 'Nettuno'] }));
  const s = suggerisciSezioni(lista, categorie, { luoghi: LUOGHI });
  assert.deepEqual(s.map((x) => [x.sezione, x.categoria, x.notizie]), [['nera locale', 'cronaca', 3]]);
  // con meno di 3 notizie, o con categorie diverse, nessuna proposta
  assert.equal(suggerisciSezioni(lista.slice(0, 2), categorie, { luoghi: LUOGHI }).length, 0);
});

test('impara: una correzione dell\'admin che le regole non rifanno diventa un caso da imparare', () => {
  const a = { ...art('Grande successo per la tombola solidale del quartiere', ''), id: 'corretto1' };
  const b = { ...art('Tombola solidale a Campoverde', ''), id: 'altro1', categoria: 'eventi' };
  const casi = casiDaImparare([a, b], { notizie: { corretto1: { categoria: 'eventi' } } }, categorie, { luoghi: LUOGHI });
  assert.equal(casi.length, 1);
  assert.equal(casi[0].caso.attesa, 'eventi');
  assert.ok(casi[0].paroleProposte.includes('tombola'));
  // una correzione che le regole già rifanno non serve
  assert.equal(casiDaImparare([b], { notizie: { altro1: { categoria: spiegaCategoria(b, categorie).categoria } } }, categorie).length, 0);
});

test('controllo del 17 dicembre: kartodromo dissequestrato in Cronaca, panchina rossa in Eventi e cultura', () => {
  // casi veri: il Riesame e la Dda sono cronaca giudiziaria (prima "Latina Oggi" finiva in Info utili)
  assert.equal(spiegaCategoria(art('Aprilia, dissequestrato il kartodromo di Campo di Carne: la decisione del Riesame'), categorie).categoria, 'cronaca');
  assert.equal(spiegaCategoria(art('Dissequestrato kartodromo di Ferrara, in inchiesta Dda anche Acerra e Aprilia'), categorie).categoria, 'cronaca');
  // l'inaugurazione di una panchina rossa contro la violenza sulle donne è un'iniziativa, non un fatto di cronaca
  assert.equal(spiegaCategoria(art('Violenza sulle donne, ad Aprilia una panchina rossa nel parco Carroceto', "L'iniziativa dell'ospedale Città di Aprilia"), categorie).categoria, 'eventi');
  // ma una violenza vera resta in Cronaca
  assert.equal(spiegaCategoria(art('Aprilia, violenza sulla compagna: arrestato dai carabinieri'), categorie).categoria, 'cronaca');
});

test('Economia e lavoro non c\'è più (17/12): lavoro in Cronaca, appalti e fondi in Politica, tasse, bandi, concorsi e negozi in Info utili', () => {
  assert.equal(categorie.categorie.economia, undefined);
  assert.ok(!categorie.ordine.includes('economia'));
  for (const s of ['economia', 'lavoro', 'economia e lavoro', 'lavoro e economia']) {
    assert.equal(categorie.traduzioneSezioniSito[s], undefined, s);
    assert.ok(categorie.sezioniGeneriche.includes(s), s);
  }
  const casi = [
    ['Aprilia, 40 licenziamenti alla Catalent: i sindacati proclamano lo sciopero', 'cronaca'],
    ['Cassa integrazione per 120 lavoratori dello stabilimento di Aprilia', 'cronaca'],
    ['Incidente sul lavoro in un\'azienda di via del Commercio: operaio ferito', 'cronaca'],
    ['Caporalato nei campi di Aprilia: denunciato un imprenditore agricolo', 'cronaca'],
    ['Vertenza Corden Pharma, presidio dei lavoratori davanti ai cancelli', 'cronaca'],
    ['Nuova azienda ad Aprilia: 200 posti di lavoro', 'cronaca'],
    ['Rapina in un negozio di via Nettunense, arrestato un 30enne', 'cronaca'],
    ['Appalto della mensa: il Comune affida il servizio per tre anni', 'politica'],
    ['Fondi Pnrr, il Comune di Aprilia ottiene 2 milioni per le strade', 'politica'],
    ['Gara d\'appalto per il nuovo centro sportivo, la giunta approva', 'politica'],
    ['Tasse comunali, il sindaco annuncia: nessun aumento', 'politica'],
    ['Il Comune aumenta la TARI: protesta l\'opposizione in consiglio comunale', 'politica'],
    ['TARI 2027, scadenza della prima rata il 31 gennaio', 'annunci'],
    ['IMU, come pagare l\'acconto: le date', 'annunci'],
    ['Bonus affitti, domande entro il 15 gennaio', 'annunci'],
    ['Bando per i contributi alle associazioni sportive', 'annunci'],
    ['Concorso al Comune di Aprilia: 10 posti di lavoro per istruttori', 'annunci'],
    ['Offerte di lavoro ad Aprilia: le aziende che cercano personale', 'annunci'],
    ['Saldi invernali ad Aprilia: quando iniziano e le regole per i negozi', 'annunci'],
    ['Nuovo negozio in centro: sconti per l\'inaugurazione', 'annunci'],
    ['Asl, il pronto soccorso al collasso: i sindacati chiedono più personale', 'annunci'],
    ['Sciopero dei trasporti venerdì: a rischio bus Cotral e treni', 'viabilita'],
    ['Sciopero della scuola lunedì: lezioni a rischio', 'eventi'],
    ['Raccolta fondi per il canile di Aprilia', 'ambiente'],
    ['Aggiudicato il derby, l\'Aprilia calcio vince 2-1', 'sport']
  ];
  for (const [titolo, attesa] of casi) {
    const a = art(titolo);
    const r = spiegaCategoria(a, categorie);
    // la categoria che si vede nell'app, dopo il controllo prima della pubblicazione
    const finale = controllaCategoria([{ ...a, categoria: r.categoria, categoriaCertezza: r.certezza }], r.categoria, categorie).categoria;
    assert.equal(finale, attesa, `${titolo} (${r.motivo})`);
  }
});

test('lotterie sempre in Info utili, mai in Eventi e cultura (17/12, segnalazione di Simone)', () => {
  // il caso vero: da Google Notizie, senza sottotitolo; prima finiva in Eventi e cultura per il "contesto"
  // (stessa parola "Vinci" della scuola "Da Vinci")
  const vero = VERIFICATE.find((a) => a.titolo.startsWith('Gratta e Vinci, 600mila euro'));
  assert.ok(vero);
  const sfondo = VERIFICATE.filter((a) => a !== vero).map(({ attesa, ...a }) => ({ ...a }));
  const [r] = categorizzaTutti([{ ...vero }, ...sfondo], categorie, { luoghi: LUOGHI });
  assert.equal(r.categoria, 'annunci', r.categoriaMotivo);
  assert.equal(r.categoriaCertezza, 'parole');
  const casi = [
    // lotterie, giochi e vincite: Info utili, anche quando c'è una festa, un concerto o la sezione "eventi" del sito
    ['Gratta e vinci da 100mila euro in una tabaccheria di Aprilia', '', 'annunci'],
    ['Superenalotto, centrato un 5 ad Aprilia: vincita da 30mila euro', '', 'annunci'],
    ['Lotto, ad Aprilia vinti 50mila euro con un terno', 'Estrazioni del lotto di martedì: la giocata fortunata in una ricevitoria del centro', 'annunci'],
    ['Lotteria Italia, i biglietti vincenti venduti in provincia di Latina', '', 'annunci'],
    ['Lotteria di beneficenza della parrocchia: ecco i numeri estratti', 'I biglietti vincenti della festa di San Michele', 'annunci'],
    ['Festa di Natale con lotteria di beneficenza in piazza Roma', 'Serata con musica e ospiti', 'annunci'],
    ['Concerto di Natale e lotteria per le scuole di Aprilia', '', 'annunci'],
    ['Sagra del carciofo: tutti i biglietti vincenti della lotteria', '', 'annunci'],
    ['MillionDay e 10eLotto, la fortuna bacia Aprilia', '', 'annunci'],
    ['Eurojackpot, il jackpot sale a 60 milioni', '', 'annunci'],
    // cronaca vera con una lotteria resta Cronaca
    ['Rapina alla ricevitoria di via Nettunense, arrestato un 30enne', '', 'cronaca'],
    ['Truffa dei biglietti della lotteria: denunciati due uomini dai carabinieri', '', 'cronaca'],
    // eventi senza lotterie restano Eventi e cultura ("lotto" da solo non conta)
    ['Concerto di Natale al Teatro Europa con il coro della parrocchia', '', 'eventi'],
    ['Festa di San Michele: musica, stand e spettacolo pirotecnico', '', 'eventi'],
    ['Leonardo da Vinci, una mostra in biblioteca', '', 'eventi'],
    ['Torneo di tennis, il vincitore è di Aprilia', '', 'sport'],
    ['Lavori sulla via Nettunense: parte il primo lotto del nuovo marciapiede', '', 'viabilita']
  ];
  for (const [titolo, sottotitolo, attesa] of casi) {
    const a = art(titolo, sottotitolo);
    const r = spiegaCategoria(a, categorie);
    const finale = controllaCategoria([{ ...a, categoria: r.categoria, categoriaCertezza: r.certezza }], r.categoria, categorie).categoria;
    assert.equal(finale, attesa, `${titolo} (${r.motivo})`);
  }
  // anche con la sezione "eventi" del sito la lotteria non va in Eventi e cultura
  const conSezione = art('La lotteria del Carnevale apriliano: estrazione domenica', '', 'https://www.aprilianews.it/eventi/lotteria-carnevale/', { sezioniSito: ['Eventi'] });
  assert.equal(spiegaCategoria(conSezione, categorie).categoria, 'annunci');
});

// 18/12, segnalazione di Simone: "Torneo Città di Aprilia. Argento per D'Amico" (La Nazione, tiro con l'arco) era in
// Cronaca solo perché il giornale mette tutte le notizie della città in /grosseto/cronaca/. "cronaca" ora è una sezione
// larga (vale come una parola forte, non come una sezione sicura) e Sport conosce tornei, medaglie e sport minori
test('sport: tornei, medaglie e sport minori vanno in Sport, anche con la sezione "cronaca" di un giornale grande', () => {
  const vero = art('Torneo Città di Aprilia. Argento per D’Amico', '↪Un saluto sul podio, nel segno delle emozioni e dei risultati. Nadia D’Amico chiude nel migliore dei modi la sua...', 'https://www.lanazione.it/grosseto/cronaca/torneo-citta-di-aprilia-argento-f035fc46');
  assert.equal(spiegaCategoria(vero, categorie).categoria, 'sport');
  const casi = [
    ['Tiro con l’arco, gli arcieri di Aprilia sul podio a Latina', '', 'sport'],
    ['Medaglia d’oro per la giovane schermitrice apriliana', '', 'sport'],
    ['Campionati italiani di pattinaggio, bronzo per Aprilia', '', 'sport'],
    ['Taekwondo, tre atleti dell’Asd Aprilia ai campionati regionali', '', 'sport'],
    ['Pallanuoto e canottaggio, la polisportiva apriliana fa il pieno di medaglie', '', 'sport'],
    ['Ginnastica ritmica, argento per le ragazze di Aprilia', '', 'sport'],
    ['Torneo di burraco per beneficenza al centro anziani', '', 'sport'],
    // la sezione "cronaca" resta Cronaca quando non c'è niente di più preciso
    ['Aprilia, incendio in un capannone: intervengono i vigili del fuoco', '', 'cronaca'],
    // le parole forti della Cronaca vincono comunque sullo sport
    ['Rissa dopo la partita di calcio: arrestati due tifosi', '', 'cronaca'],
    ['Furto nella sede della polisportiva: rubate le medaglie', '', 'cronaca'],
    // oro e argento da soli non bastano per lo sport
    ['Compro oro, controlli della Guardia di Finanza ad Aprilia', '', 'cronaca']
  ];
  for (const [titolo, sottotitolo, attesa] of casi) {
    const a = art(titolo, sottotitolo, `https://www.giornale.test/latina/cronaca/${++n}`);
    const r = spiegaCategoria(a, categorie);
    const finale = controllaCategoria([{ ...a, categoria: r.categoria, categoriaCertezza: r.certezza }], r.categoria, categorie).categoria;
    assert.equal(finale, attesa, `${titolo} (${r.motivo})`);
  }
  // "argento" da solo è un indizio debole: senza altro, il controllo prima della pubblicazione non la mette in Sport
  const nozze = art('Nozze d’argento in Comune per 20 coppie');
  const rn = spiegaCategoria(nozze, categorie);
  assert.notEqual(controllaCategoria([{ ...nozze, categoria: rn.categoria, categoriaCertezza: rn.certezza }], rn.categoria, categorie).categoria, 'sport');
  // una sezione del sito precisa (es. "sport" di Aprilia News) vale ancora tutti i suoi punti
  assert.equal(spiegaCategoria(art('Il Campus Aprilia pareggia', '', 'https://www.aprilianews.it/sport/campus/', { sezioniSito: ['Sport'] }), categorie).certezza, 'sezione');
});
