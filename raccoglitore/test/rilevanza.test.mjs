import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calcolaRilevanza } from '../src/rilevanza.mjs';
import { costruisciStorie } from '../src/classifica.mjs';

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const leggi = async (f) => JSON.parse(await readFile(path.join(radice, 'dati', 'config', f), 'utf8'));
const rilevanzaCfg = await leggi('rilevanza.json');
const ranking = await leggi('ranking.json');
const categorie = await leggi('categorie.json');
const ADESSO = Date.parse('2026-12-14T12:00:00Z');

let n = 0;
const art = (titolo, fonte, oreFa, categoria, sottotitolo = '') => ({
  id: `id${++n}`, titolo, sottotitolo, link: `https://${fonte}.test/${n}`, immagine: null, fonte,
  data: new Date(ADESSO - oreFa * 3600e3).toISOString(), categoria
});
const classifica = (articoli) => costruisciStorie(articoli, { notizie: {}, ultimora: {} }, ranking, ADESSO, rilevanzaCfg);
const posizione = (storie, testo) => storie.findIndex((s) => s.titolo.includes(testo));

test('configurazione: ogni gruppo ha un peso e almeno una frase, le categorie esistono', () => {
  for (const [nome, g] of Object.entries(rilevanzaCfg.gruppi)) {
    assert.equal(typeof g.peso, 'number', nome);
    assert.ok(g.frasi.length > 0, nome);
  }
  for (const c of Object.keys(rilevanzaCfg.categorie)) assert.ok(categorie.categorie[c], `categoria sconosciuta: ${c}`);
});

test('moltiplicatori: importante alto, futile basso, neutro vicino a 1', () => {
  const m = (titolo, cat = 'cronaca', sotto = '') => calcolaRilevanza({ titolo, sottotitolo: sotto }, cat, rilevanzaCfg).moltiplicatore;
  assert.ok(m('Grave incidente sulla Pontina: un morto e due feriti') > 2);
  assert.ok(m('Il sindaco firma l\'ordinanza: scuole chiuse per l\'allerta meteo', 'politica') > 2);
  assert.ok(m('Pronto soccorso al collasso: l\'Asl convoca i sindacati', 'annunci') > 2);
  assert.ok(m('Oroscopo di domani: ecco cosa dicono le stelle', 'eventi') < 0.4);
  assert.ok(m('Gossip: il vip avvistato in centro, ecco chi era con lui', 'cronaca') < 0.4);
  assert.ok(m('Torna la sagra della salsiccia: il programma del weekend', 'eventi') < 0.6);
  const neutro = m('Nuova panchina in via Roma', 'cronaca');
  assert.ok(neutro > 0.8 && neutro < 1.5, `neutro = ${neutro}`);
});

test('tetto: mettere tante parole insieme non fa salire oltre il massimo', () => {
  const t = calcolaRilevanza({ titolo: 'Allerta evacuazione esplosione crollo incendio morto morti omicidio arresto', sottotitolo: 'sindaco ospedale blackout' }, 'cronaca', rilevanzaCfg);
  assert.ok(t.moltiplicatore <= rilevanzaCfg.max);
  const f = calcolaRilevanza({ titolo: 'Oroscopo ricetta quiz gossip vip scopri incredibile clamoroso', sottotitolo: '' }, 'eventi', rilevanzaCfg);
  assert.ok(f.moltiplicatore >= rilevanzaCfg.min);
});

test('CASO DI SIMONE: notizia importante con 1 sola fonte batte una futile ripresa da 4 siti', () => {
  const storie = classifica([
    art('Aprilia, grave incidente sulla Pontina: un morto e due feriti', 'a', 1, 'cronaca'),
    art('Gossip, il vip avvistato in centro ad Aprilia: ecco chi era con lui', 'a', 1, 'cronaca'),
    art('Vip avvistato in centro ad Aprilia, gossip: ecco chi era con lui', 'b', 1, 'cronaca'),
    art('Gossip ad Aprilia: il vip in centro, ecco chi era con lui', 'c', 1, 'cronaca'),
    art('Il vip in centro ad Aprilia: gossip, ecco chi era con lui', 'd', 1, 'cronaca')
  ]);
  assert.equal(storie.find((s) => s.titolo.includes('Gossip') || s.titolo.includes('Vip') || s.titolo.includes('vip'))._fonti, 4);
  assert.equal(posizione(storie, 'incidente'), 0);
});

test('a parità di importanza vince la notizia ripresa da più siti', () => {
  const storie = classifica([
    art('Aprilia, il consiglio comunale approva il bilancio', 'a', 2, 'politica'),
    art('Approvato il bilancio dal consiglio comunale di Aprilia', 'b', 2, 'politica'),
    art('Aprilia, arrestato un uomo per rapina in un negozio', 'c', 2, 'cronaca')
  ]);
  assert.match(storie[0].titolo, /bilancio/i);
});

test('una notizia importante di 10 ore fa batte una futile appena uscita', () => {
  const storie = classifica([
    art('Aprilia, chiusura del reparto all\'ospedale: protestano i medici', 'a', 10, 'annunci'),
    art('Scopri l\'oroscopo di domani: ecco cosa dicono le stelle', 'b', 0.2, 'eventi')
  ]);
  assert.equal(posizione(storie, 'ospedale'), 0);
});

test('una futile molto vecchia non torna mai in cima, una importante resta più a lungo', () => {
  const storie = classifica([
    art('Aprilia, allerta meteo: evacuazione dei quartieri a rischio alluvione', 'a', 20, 'ambiente'),
    art('Sagra della salsiccia: il programma del weekend', 'b', 1, 'eventi')
  ]);
  assert.equal(posizione(storie, 'allerta'), 0);
});

test('il sottotitolo conta ma meno del titolo', () => {
  const inTitolo = calcolaRilevanza({ titolo: 'Traffico in tilt in centro', sottotitolo: '' }, 'viabilita', rilevanzaCfg).moltiplicatore;
  const inSotto = calcolaRilevanza({ titolo: 'Una mattina in centro', sottotitolo: 'Il traffico è in tilt' }, 'viabilita', rilevanzaCfg).moltiplicatore;
  assert.ok(inTitolo > inSotto);
  assert.ok(inSotto > 1);
});

test('"in evidenza" dell\'admin vince sempre', () => {
  const arts = [art('Aprilia, grave incidente sulla Pontina: un morto', 'a', 1, 'cronaca'), art('Nuova panchina in via Roma', 'b', 5, 'cronaca')];
  const storie = costruisciStorie(arts, { notizie: { [arts[1].id]: { evidenza: true } }, ultimora: {} }, ranking, ADESSO, rilevanzaCfg);
  assert.match(storie[0].titolo, /panchina/);
});

test('notizie di altri comuni scendono, anche se "grosse" (mafia a Roma non è una notizia di Aprilia)', () => {
  const m = (t, cat = 'cronaca', s = '') => calcolaRilevanza({ titolo: t, sottotitolo: s }, cat, rilevanzaCfg);
  assert.equal(m('Roma, blitz antimafia: 8 arresti per estorsione').localita, 'altro');
  assert.ok(m('Roma, blitz antimafia: 8 arresti per estorsione').moltiplicatore < 0.5);
  assert.equal(m('Pomezia, sequestrata una discarica abusiva', 'ambiente').localita, 'altro');
  assert.equal(m('Aprilia, arrestati due spacciatori in via Nettunense').localita, 'aprilia');
  assert.ok(m('Aprilia, arrestati due spacciatori in via Nettunense').moltiplicatore > 2);
  // nomina anche altri comuni, ma Aprilia c'è: nessuna penalità
  assert.equal(m('Acqua, lavori ad Anzio, Aprilia e Nettuno: possibili disagi').localita, 'aprilia');
  // "piazza Roma" non è la città di Roma
  assert.notEqual(m('Nuova panchina in piazza Roma').localita, 'altro');
  assert.equal(m('Incidente sulla Pontina, un ferito').localita, 'non-indicata');
});

test('una notizia di Aprilia batte una grossa di un altro comune', () => {
  const storie = classifica([
    art('Roma, blitz antimafia: 8 arresti per estorsione e sequestro di beni', 'a', 1, 'cronaca'),
    art('Aprilia, arrestati due spacciatori in via Nettunense', 'b', 3, 'cronaca')
  ]);
  assert.match(storie[0].titolo, /^Aprilia/);
});

test('ultim\'ora: conta quando la storia è uscita la prima volta; un articolo arrivato dopo non la fa ricomparire (richiesta di Simone 15/12)', async () => {
  const { trovaUltimaOra } = await import('../src/classifica.mjs');
  const a = (t, fonte, oreFa, cat = 'cronaca') => art(t, fonte, oreFa, cat);
  const arts = [
    a('Aprilia, incendio in un capannone di via Carroceto', 'sito1', 6),
    a('Aprilia, incendio capannone via Carroceto: fiamme alte', 'sito2', 5),
    a('Aprilia, incendio al capannone di via Carroceto, indaga la polizia', 'sito3', 0.1), // ripresa 6 minuti fa di una notizia uscita 6 ore fa
    a('Aprilia, nuova rotatoria inaugurata in città', 'sito1', 3),
    a('Aprilia, sagra del carciofo il prossimo fine settimana', 'sito2', 1)
  ];
  const storie = classifica(arts);
  const u = trovaUltimaOra(storie, {}, { ultimora: { massimo: 6 } }, ADESSO);
  const date = u.elenco.map((x) => new Date(x.data).getTime());
  assert.deepEqual(date, [...date].sort((x, y) => y - x)); // sempre dalla più nuova
  assert.match(u.elenco[0].titolo, /sagra/); // la notizia davvero nuova è la prima
  const incendio = u.elenco.find((x) => /incendio/.test(x.titolo));
  assert.equal(incendio.data, new Date(ADESSO - 6 * 3600e3).toISOString()); // ora della prima uscita
  assert.equal(u.elenco.at(-1), incendio);
  // la ripresa resta nella storia, tra le fonti
  assert.equal(storie.find((s) => /incendio/.test(s.titolo)).altreFonti.length, 2);
});

test('ultim\'ora: una notizia uscita ieri e ripresa oggi da un altro giornale non entra (caso Antonino, 15/12)', async () => {
  const { trovaUltimaOra } = await import('../src/classifica.mjs');
  const adesso = Date.parse('2026-12-15T09:30:00Z');
  const s = (id, prima, ultima) => ({ id, titolo: 'T' + id, link: 'https://x/' + id, data: ultima, primaUscita: prima, punteggio: 1, localita: 'aprilia' });
  const storie = [s('antonino', '2026-12-13T15:00:00Z', '2026-12-15T08:14:52Z'), s('meteo', '2026-12-15T07:00:00Z', '2026-12-15T07:00:00Z')];
  const u = trovaUltimaOra(storie, {}, { ultimora: { massimo: 6 } }, adesso);
  assert.deepEqual(u.elenco.map((x) => x.storiaId), ['meteo']);
});

// ---- Filtro del luogo: casi reali trovati nei dati il 14/12/2026 ----
import { ammessa, soloComeFonte } from '../src/omonimie.mjs';
import { luogoPrincipale } from '../src/rilevanza.mjs';
const filtroCfg = await leggi('filtro-aprilia.json');
const luogoCfg = rilevanzaCfg.luogo;
const caso = (titolo, sottotitolo = '', link = 'https://sito.test/x') => ({ titolo, sottotitolo, link });
const entra = (a, ambito = 'provincia') => ammessa(a, ambito, filtroCfg, luogoCfg, luogoPrincipale);

test('filtro luogo: notizie di Latina e di altri comuni NON entrano', () => {
  assert.equal(entra(caso('Basket - Quarto successo consecutivo per Latina', 'Piombino sconfitta in trasferta')), false);
  assert.equal(entra(caso('Calcio - Il Latina scalda i motori per la partita di stasera, trasferta vietata ai tifosi del Livorno')), false);
  assert.equal(entra(caso('Parità di genere nella PA: la Asl Latina è la prima in Italia ad ottenere la certificazione.')), false);
  assert.equal(entra(caso('Autovelox mobili, le postazioni attive sulle strade del Lazio dal 14 al 20 dicembre')), false);
  assert.equal(entra(caso('Latina, bollette Acqualatina più care per il Comune: 99mila € in più')), false);
  assert.equal(entra(caso('Nettuno, il mutuo per i lavori antincendio a scuola finanzia il restyling di via della Liberazione')), false);
  assert.equal(entra(caso('Superlega - Cisterna torna a vincere in casa')), false);
});

test('filtro luogo: un altro comune all\'inizio del titolo prevale su Aprilia nel sottotitolo', () => {
  const a = caso('Cisterna - Cacciava tra i campi di kiwi, sul tesserino nessuna annotazione', 'I Carabinieri di Aprilia sono intervenuti nel Comune di Cisterna di Latina');
  assert.equal(entra(a), false);
  assert.equal(entra(a, 'aprilia'), false);
  assert.equal(entra(caso('Caccia in un campo di kiwi, maxi multa per un cacciatore', 'I Carabinieri di Aprilia hanno sorpreso un uomo a Cisterna di Latina'), 'aprilia'), true); // titolo senza luogo: prevale Aprilia nel sottotitolo
});

test('filtro luogo: "Nettuno, ... arrestato ad Aprilia" non è una notizia a sé ma può essere fonte di una storia su Aprilia (caso Il Caffè 15/12)', () => {
  const caffe = caso('Nettuno, tentato omicidio la notte di Halloween: arrestato ad Aprilia il quinto componente del gruppo', '', 'https://ilcaffe.tv/articolo/269094/x');
  assert.equal(entra(caffe), false);
  assert.equal(soloComeFonte(caffe, filtroCfg, luogoCfg, luogoPrincipale), true);
  // senza Aprilia nel titolo resta fuori del tutto, anche se il sottotitolo cita Aprilia
  assert.equal(soloComeFonte(caso('Cisterna - Cacciava tra i campi di kiwi', 'I Carabinieri di Aprilia sono intervenuti'), filtroCfg, luogoCfg, luogoPrincipale), false);
  // storia: Studio 93 (Aprilia) + Il Caffè (soloFonte) = una storia sola con due fonti, principale Studio 93
  const s93 = { ...art('Tentato omicidio di Halloween a Nettuno: arrestato ad Aprilia il quinto presunto aggressore', 'studio93', 3, 'cronaca') };
  const ic = { ...art('Nettuno, tentato omicidio la notte di Halloween: arrestato ad Aprilia il quinto componente del gruppo', 'ilcaffe', 2, 'cronaca'), soloFonte: true };
  const storie = classifica([s93, ic]);
  assert.equal(storie.length, 1);
  assert.equal(storie[0].fonte, 'studio93');
  assert.deepEqual(storie[0].altreFonti.map((f) => f.fonte), ['ilcaffe']);
  // da solo, un articolo soloFonte non diventa una storia
  assert.equal(classifica([{ ...ic, id: 'solo' }]).length, 0);
});

test('filtro luogo: le notizie su Aprilia entrano, anche da giornali della provincia', () => {
  assert.equal(entra(caso('Aprilia - Controlli ad Alto Impatto in corso a Toscanini')), true);
  assert.equal(entra(caso('Acqua - Primo ciclo di lettura dei contatori del 2027 ad Anzio, Aprilia, Sezze e Terracina')), true);
  assert.equal(entra(caso('Ai domiciliari per stalking, la donna evade', 'arrestata a Campoverde', 'https://www.latinatoday.it/cronaca/evasione-arresto-campoverde-aprilia.html')), true);
  assert.equal(entra(caso('Aprilia presente a Fiano Romano: cresce la rete di Progetto Civico Italia')), true);
});

test('filtro luogo: i giornali dedicati ad Aprilia tengono le notizie senza luogo, ma non quelle di altri comuni', () => {
  assert.equal(entra(caso('Experience Barber Shop! A Natale regala un’emozione'), 'aprilia'), true);
  assert.equal(entra(caso('Experience Barber Shop! A Natale regala un’emozione'), 'provincia'), false);
  assert.equal(entra(caso('Provincia – Il Consiglio approva il bilancio di previsione', 'Latina – Il Consiglio provinciale'), 'aprilia'), false);
});

test('filtro luogo: la moto Aprilia non entra', () => {
  assert.equal(entra(caso('MotoGP, Aprilia conquista il podio in Spagna')), false);
});

// ---- Importanza delle notizie: casi reali del 14/12/2026 (Top 10 sbagliata) ----
const reale = (titolo, sottotitolo, fonte, oreFa, categoria = 'cronaca') => art(titolo, fonte, oreFa, categoria, sottotitolo);

test('Top: ’ndrangheta e blitz delle forze dell\'ordine stanno sopra negozi, attività commerciali e curiosità', () => {
  const arts = [
    reale('Experience Barber Shop! A Natale regala un’emozione', 'Il barbiere ti aspetta con sconti e regali', 'a', 1, 'eventi'),
    reale('La P Arts Academy di Barbara Lavalle trionfa ancora: podi e prestigiose borse di studio', '', 'a', 1, 'eventi'),
    reale('Meteo Aprilia, 15 dicembre: nuvole e schiarite, ecco come sarà', '', 'a', 0.5, 'ambiente'),
    reale('‘NDRANGHETA, DISSEQUESTRATI I KARTODROMI TRA APRILIA, FERRARA E ACERRA', 'Il Riesame dissequestra i kartodromi controllati dal 47enne di Aprilia arrestato lo scorso ottobre', 'b', 6),
    reale('Aprilia - Controlli ad Alto Impatto in corso a Toscanini', 'Importante spiegamento di militari in viale Europa, in ausilio anche un elicottero', 'c', 5),
    reale('Aprilia - Open day all\'Istituto Comprensivo: scopri le scuole', 'Date e orari', 'a', 2, 'eventi')
  ];
  const storie = classifica(arts);
  const pos = (t) => posizione(storie, t);
  assert.ok(pos('NDRANGHETA') < pos('Barber'));
  assert.ok(pos('Controlli ad Alto Impatto') < pos('Barber'));
  assert.ok(pos('Controlli ad Alto Impatto') < pos('Academy'));
  assert.ok(pos('NDRANGHETA') < pos('Meteo'));
  assert.ok(pos('NDRANGHETA') <= 1 && pos('Controlli ad Alto Impatto') <= 1); // le prime due
  assert.equal(pos('Barber'), storie.length - 1 - (pos('Academy') > pos('Barber') ? 1 : 0)); // il barbiere è tra gli ultimi
});

test('rilevanza: parole di criminalità organizzata e operazioni pesano molto, il commerciale poco', () => {
  const m = (t, s = '') => calcolaRilevanza({ titolo: t, sottotitolo: s }, 'cronaca', rilevanzaCfg);
  assert.ok(m('‘NDRANGHETA, nuovo arresto ad Aprilia').moltiplicatore >= 5);
  assert.ok(m('Blitz dei carabinieri ad Aprilia: 4 arresti').moltiplicatore >= 5);
  assert.ok(m('Aprilia, operazione antimafia: sequestro di beni').moltiplicatore >= 5);
  assert.ok(m('Nuovo negozio ad Aprilia: sconti e regali per l\'apertura').moltiplicatore < 1);
  assert.ok(m('Experience Barber Shop! A Natale regala un’emozione').moltiplicatore < 0.3);
  // parole radice: arrestato/arrestati/arresti
  for (const t of ['arrestato', 'arrestati', 'arresti']) assert.ok(m(`Aprilia, ${t} due uomini`).moltiplicatore > 2.5, t);
});

test('copertura: più siti aiutano ma non superano l\'importanza della notizia', () => {
  const lieve = classifica([art('Nuovo negozio: sconti e regali ad Aprilia', 'a', 1, 'eventi'), art('Aprilia, nuovo negozio con sconti e regali per tutti', 'b', 1, 'eventi'), art('Aprilia: nuovo negozio, sconti e regali', 'c', 1, 'eventi')]);
  const seria = classifica([art('Aprilia, arrestato spacciatore in via Nettunense', 'a', 1)]);
  assert.ok(seria[0].punteggio > lieve[0].punteggio, 'una notizia seria su una sola fonte batte una futile su tre');
});

test('freschezza: nelle stesse 24 ore decide l\'importanza, non l\'orario', () => {
  const storie = classifica([
    art('Aprilia, blitz dei carabinieri: 4 arresti per spaccio', 'a', 14),
    art('Aprilia, presentato il programma delle iniziative di Natale', 'b', 0.5, 'eventi')
  ]);
  assert.ok(storie[0].titolo.includes('blitz'), 'il blitz di 14 ore fa batte il programma di mezz\'ora fa');
});

test('freschezza: dopo un giorno una notizia perde peso in fretta', () => {
  const storie = classifica([
    art('Aprilia, blitz dei carabinieri: 4 arresti per spaccio', 'a', 60),
    art('Aprilia, consiglio comunale: approvato il bilancio', 'b', 3, 'politica')
  ]);
  assert.ok(storie[0].titolo.includes('bilancio'));
});

// ---- Notizie simili: la scuola "Da Vinci" su due giornali (14/12/2026) ----
test('raggruppa: la stessa notizia scritta con parole diverse da due giornali diventa una sola storia, con una sola categoria', () => {
  const storie = classifica([
    art('Aprilia – Scuola Da Vinci al freddo, i genitori degli studenti diffidano il Comune', 'aprilianews', 2, 'eventi', 'Siamo preoccupati per la situazione della scuola dell’infanzia Leonardo Da Vinci'),
    art('Aprilia - Lezioni al freddo anche alla "Da Vinci", i genitori: "Inviata diffida al Comune"', 'studio93', 0.5, 'annunci', 'Le lezioni si svolgono al freddo, la Asl è stata informata')
  ]);
  assert.equal(storie.length, 1);
  assert.equal(storie[0].altreFonti.length, 1);
  assert.equal(storie[0].categoria, 'eventi'); // una sola categoria: vince la principale a parità solo se non c'è di meglio
});

// ---- Stessa scuola, notizie diverse: la "Gramsci" (15/12/2026) ----
// Da quando Scuola è dentro Eventi e cultura, il raggruppamento per nome raro (pensato per i concerti) non deve
// unire due notizie diverse sulla stessa scuola: l'una sparirebbe perché viene dallo stesso giornale.
test('raggruppa: due notizie diverse sulla stessa scuola restano due storie', () => {
  const storie = classifica([
    art('La Gramsci di Aprilia conquista il TgR Lazio con il suo progetto sull’IA', 'sfera', 1, 'eventi', 'L’Istituto Comprensivo Antonio Gramsci di Aprilia premiato per l’utilizzo…'),
    art('L’I.C. “Antonio Gramsci” apre le porte della nuova sede di Piazza dei Bersaglieri', 'sfera', 2, 'eventi', 'Inaugurata la nuova sede della scuola')
  ]);
  assert.equal(storie.length, 2);
});

// ---- Stessa testata due volte: la donna evasa dai domiciliari (12-14/12/2026) ----
test('raggruppa: se una testata ripubblica lo stesso fatto, nella storia compare una volta sola', () => {
  const ADESSO_CASO = Date.parse('2026-12-15T06:00:00Z');
  const caso = (titolo, fonte, data, sottotitolo = '') => ({ id: `ev${++n}`, titolo, sottotitolo, link: `https://${fonte.replace(/\W/g, '')}.test/${n}`, immagine: null, fonte, data, categoria: 'cronaca' });
  const articoli = [
    caso('Aprilia: Evade dai domiciliari e preleva con una carta di credito rubata, 46enne arrestata', 'Aprilia News', '2026-12-12T14:17:24.000Z', 'APRILIA – Nella giornata di ieri, i Carabinieri della Stazione di Campoverde hanno arrestato una cittadina...'),
    caso('Ai domiciliari per stalking, la donna evade e fa prelievi con la carta di credito rubata', 'LatinaToday', '2026-12-12T17:43:00.000Z', 'Per la 46enne, di nuovo arrestata dai carabinieri a Campoverde, ora si aprono le porte del carcere'),
    caso('Aprilia, evade dai domiciliari ed effettua prelievi con carta rubata: arrestata una 46enne', 'Il Clandestino Giornale', '2026-12-13T08:52:24.000Z'),
    caso('Aprilia, evade dai domiciliari per effettuare prelievi con una carta di credito rubata: arrestata', 'Il Clandestino Giornale', '2026-12-14T18:23:56.000Z')
  ];
  const storie = costruisciStorie(articoli, { notizie: {}, ultimora: {} }, ranking, ADESSO_CASO, rilevanzaCfg);
  assert.equal(storie.length, 1, 'una sola storia');
  const fonti = [storie[0].fonte, ...storie[0].altreFonti.map((f) => f.fonte)];
  assert.deepEqual([...fonti].sort(), ['Aprilia News', 'Il Clandestino Giornale', 'LatinaToday'], 'ogni testata una volta');
  assert.equal(storie[0].altreFonti.find((f) => f.fonte === 'Il Clandestino Giornale').data, '2026-12-13T08:52:24.000Z', 'resta il primo articolo della testata');
  assert.equal(storie[0].data, '2026-12-13T08:52:24.000Z', 'la ripubblicazione non fa sembrare nuova la notizia');
});

test('raggruppa: notizie diverse non si fondono per una parola in comune', () => {
  const storie = classifica([
    art('Aprilia, open day all\'Istituto Pascoli', 'a', 2, 'eventi'),
    art('Aprilia, il Comune stanzia fondi per le scuole', 'b', 2, 'politica'),
    art('Aprilia, blitz dei carabinieri a Toscanini', 'c', 2)
  ]);
  assert.equal(storie.length, 3);
});

test('rilevanza: politica importante, forze dell\'ordine ed eventi grandi stanno sopra le notizie ordinarie', () => {
  const storie = classifica([
    art('Aprilia, il sindaco si dimette: crisi nella maggioranza', 'a', 3, 'politica'),
    art('Aprilia, arrestati tre uomini: sequestrata droga dalla squadra mobile', 'b', 3),
    art('Aprilia, arriva il festival internazionale con migliaia di persone', 'c', 3, 'eventi'),
    art('Aprilia, aperto un nuovo mercatino di quartiere', 'd', 1, 'eventi'),
    art('Aprilia, presentato il laboratorio di pittura per bambini', 'e', 1, 'eventi'),
    art('Aprilia, passeggiata nel parco con le associazioni', 'f', 1, 'eventi')
  ]);
  const p = (t) => posizione(storie, t);
  for (const grande of ['si dimette', 'arrestati tre', 'festival internazionale']) {
    for (const piccolo of ['mercatino', 'laboratorio', 'passeggiata']) assert.ok(p(grande) < p(piccolo), `${grande} sopra ${piccolo}`);
  }
});

// ---- Vocabolario ampio: forze dell'ordine, fatti gravi, politica importante; e falsi positivi ----
const punteggio = (titolo, sottotitolo = '', cat = 'cronaca') => calcolaRilevanza({ titolo, sottotitolo }, cat, rilevanzaCfg).moltiplicatore;
const neutro = punteggio('Aprilia, una giornata in città');

test('vocabolario: forze dell\'ordine e operazioni pesano molto', () => {
  for (const t of [
    'Aprilia, blitz della polizia di Stato in un appartamento', 'Aprilia, i carabinieri arrestano un 30enne', 'Operazione della guardia di finanza ad Aprilia: sequestrati 2 milioni',
    'Aprilia, perquisizioni della squadra mobile', 'Aprilia, la Dda dispone sequestri e confische', 'Aprilia, controlli dei Nas in un ristorante: sanzioni',
    'Aprilia, la polizia locale ferma due uomini', 'Aprilia, misure cautelari per quattro persone', 'Aprilia, interdittiva antimafia a una ditta', 'Aprilia, Daspo urbano a tre giovani',
    'Aprilia, posti di blocco dei carabinieri sulla Pontina', 'Aprilia, il gip convalida il fermo', 'Aprilia, la Procura indaga sull\'incendio'
  ]) assert.ok(punteggio(t) >= 2.5, t);
});

test('vocabolario: fatti molto gravi pesano molto', () => {
  for (const t of [
    'Aprilia, incidente mortale sulla Nettunense: un morto', 'Aprilia, grave incidente stradale: tre feriti', 'Aprilia, operaio morto sul lavoro', 'Aprilia, strage sfiorata: sparatoria in strada',
    'Aprilia, uomo accoltellato in piazza', 'Aprilia, violenza sessuale su una minorenne', 'Aprilia, femminicidio: uccisa dall\'ex', 'Aprilia, ragazzo annegato in mare',
    'Aprilia, esplosione in un capannone', 'Aprilia, crollo di un palazzo: dispersi', 'Aprilia, overdose: giovane in coma', 'Aprilia, suicidio di un detenuto', 'Aprilia, rapina in banca: ostaggi'
  ]) assert.ok(punteggio(t) >= 2.5, t);
});

test('vocabolario: politica importante pesa molto', () => {
  for (const t of [
    'Aprilia, il sindaco si dimette', 'Aprilia, mozione di sfiducia al sindaco', 'Aprilia, il Comune verso il commissariamento', 'Aprilia, scioglimento del consiglio comunale',
    'Aprilia, elezioni comunali: ballottaggio il 22', 'Aprilia, dissesto finanziario: piano di rientro', 'Aprilia, la Corte dei conti boccia il bilancio', 'Aprilia, ricorso al Tar contro la giunta',
    'Aprilia, il prefetto nomina il commissario', 'Aprilia, crisi di maggioranza in consiglio comunale', 'Aprilia, indagato un assessore: inchiesta sul Comune'
  ]) assert.ok(punteggio(t) >= 2.5, t);
});

test('falsi positivi: senso metaforico, commerciale o parola dentro un\'altra parola NON alzano il punteggio', () => {
  for (const t of [
    'Aprilia, operazione sconti di Natale nei negozi', 'Aprilia, incidente diplomatico tra due associazioni', 'Aprilia, crollo dei prezzi dei regali', 'Aprilia, salto mortale per la ginnasta',
    'Aprilia, esplosione di colori alla sfilata', 'Aprilia, controlli gratuiti dell\'udito in farmacia', 'Aprilia, giornata contro il diabete', 'Aprilia, nuove tariffe per le bollette',
    'Aprilia, operazione al ginocchio per il capitano', 'Aprilia, la maggioranza dei commercianti è soddisfatta', 'Aprilia, commissario tecnico in visita alla scuola calcio',
    'Aprilia, elezioni del consiglio d\'istituto', 'Aprilia, strage di prezzi al mercato', 'Aprilia, il governo del gioco: torneo di scacchi'
  ]) assert.ok(punteggio(t) < 2.5, `${t} -> ${punteggio(t)}`);
});

test('falsi positivi: "arrest" e "arrestato" contano una sola volta', () => {
  const uno = calcolaRilevanza({ titolo: 'Aprilia, arrestato un uomo', sottotitolo: '' }, 'cronaca', rilevanzaCfg);
  assert.equal(uno.motivi.filter((m) => m.startsWith('operazioniForzeOrdine')).length, 1);
});

test('Top reale: il lavoro delle forze dell\'ordine e i fatti gravi stanno sopra a eventi e curiosità, la politica importante anche', () => {
  const storie = classifica([
    art('Aprilia, il sindaco si dimette: crisi di maggioranza', 'a', 6, 'politica'),
    art('Aprilia, incidente mortale sulla Pontina: un morto', 'b', 5),
    art('Aprilia, blitz dei carabinieri: 5 arresti', 'c', 4),
    art('Aprilia, concerto di Natale in piazza', 'd', 1, 'eventi'),
    art('Aprilia, nuovo negozio: sconti e regali', 'e', 0.5, 'eventi'),
    art('Aprilia, ecco come sarà il meteo del weekend', 'f', 0.5, 'ambiente')
  ]);
  assert.deepEqual(storie.slice(0, 3).map((s) => s.titolo.split(',')[1].trim().split(' ')[0]).sort(), ['blitz', 'il', 'incidente'].sort());
  assert.ok(posizione(storie, 'negozio') >= 4 && posizione(storie, 'meteo') >= 3);
});

test('luogo scritto in maiuscolo all\'inizio del sottotitolo ("PONZA – ..."): notizia di un altro posto', async () => {
  const { luogoPrincipale } = await import('../src/rilevanza.mjs');
  const l = rilevanzaCfg.luogo;
  const dove = (titolo, sottotitolo, link = 'https://www.aprilianews.it/cronaca/x/') => luogoPrincipale({ titolo, sottotitolo, link }, l).luogo;
  // il caso vero del 17 dicembre 2026 (Aprilia News, sezione cronaca)
  assert.equal(dove('Aliscafo si schianta contro uno scoglio e affonda: 7 feriti, uno grave', 'PONZA – Un aliscafo, partito da Napoli e diretto verso il porto di Ponza, ha urtato...'), 'altro');
  // un posto che non è in nessun elenco conta lo stesso
  assert.equal(dove('Incidente in mare: due feriti', 'LAMPEDUSA – Un barcone si è ribaltato...'), 'altro');
  assert.equal(dove('Incidente in mare: due feriti', 'NETTUNO - Due ragazzi di Aprilia soccorsi...'), 'altro');
  // Aprilia o un suo quartiere in testa: Aprilia
  assert.equal(dove('Furto in un negozio', 'APRILIA – Ieri sera i ladri...'), 'aprilia');
  assert.equal(dove('Furto in un negozio', 'CAMPOVERDE – Ieri sera i ladri...'), 'aprilia');
  // parole che non sono luoghi non contano
  assert.equal(dove('Furto in un negozio', 'FOTO – Ieri sera i ladri in via dei Lauri...'), 'aprilia');
  assert.equal(dove('Furto in un negozio', "ULTIM'ORA – Ieri sera i ladri..."), 'non-indicata');
  // Aprilia nel titolo vince sempre sul sottotitolo
  assert.equal(dove('Aprilia, furto in un negozio', 'LATINA – La polizia...'), 'aprilia');
  // senza trattino o in minuscolo non è un'intestazione
  assert.equal(dove('Furto in un negozio', 'Ponza ha un nuovo porto'), 'altro');
  assert.equal(dove('Furto in un negozio', 'Ieri sera - in centro - i ladri...'), 'non-indicata');
});

test('lo stesso lancio d\'agenzia ripubblicato da tanti giornali conta come una voce sola', async () => {
  const { vociDiverse } = await import('../src/classifica.mjs');
  const t = 'Dissequestrato kartodromo di Ferrara, in inchiesta Dda anche Acerra e Aprilia';
  const copie = [{ titolo: t }, { titolo: `Foto: ${t}` }, { titolo: t.replace(',', '') }, { titolo: 'Inchiesta kartodromi partita da Aprilia: dissequestrata la pista di Ferrara.' }];
  assert.equal(vociDiverse(copie), 2);
  // una storia con 9 copie dello stesso testo non vale più di una con due articoli diversi
  const una = classifica([art(t, 'ansa', 2, 'cronaca'), ...['adige', 'brescia', 'vicenza', 'padova', 'alpi'].map((f) => art(t, f, 2, 'cronaca'))]);
  const due = classifica([art(t, 'ansa', 2, 'cronaca'), art('Inchiesta kartodromi partita da Aprilia: dissequestrata la pista di Ferrara', 'studio93', 2, 'cronaca')]);
  assert.ok(una[0].punteggio <= due[0].punteggio, `${una[0].punteggio} > ${due[0].punteggio}`);
});

test('panchina rossa contro la violenza: iniziativa, non la massima importanza', () => {
  const m = (titolo) => calcolaRilevanza({ titolo, sottotitolo: '' }, 'eventi', rilevanzaCfg).motivi.join(' ');
  assert.ok(!m('Violenza sulle donne, ad Aprilia una panchina rossa nel parco Carroceto').includes('violenza'));
  assert.ok(m('Aprilia, violenza sulla compagna: arrestato').includes('violenza'));
});

test('filtro luogo: temi religiosi o nazionali senza legame con Aprilia NON entrano (caso Sfera Magazine 19/12)', () => {
  const sfera = 'https://www.sferamagazine.it/aprilia/sociale/se-gesu-nascesse-oggi-in-italia-avrebbe-diritto-allassegno-unico/';
  const gesu = caso('Se Gesù nascesse oggi in Italia, avrebbe diritto all’assegno unico?', 'Le regole per genitori non sposati e cittadini stranieri spiegate con un esempio natalizio', sfera);
  assert.equal(entra(gesu), false);
  assert.equal(entra(gesu, 'aprilia'), false);
  // solo "in Italia" con Aprilia nell'indirizzo: fuori
  assert.equal(entra(caso('Assegno unico, cosa cambia in Italia dal 2027', '', 'https://www.sferamagazine.it/aprilia/sociale/assegno-unico')), false);
  // un tema religioso su un giornale della città, senza Aprilia nel titolo: fuori
  assert.equal(entra(caso('Il Vangelo della domenica', 'Il commento alle letture'), 'aprilia'), false);
  // "papa$" è la parola intera: "papavero" non conta
  assert.equal(entra(caso('Il papavero rosso torna nei campi di Campoverde')), true);
  // con Aprilia o un quartiere nel titolo o nel sottotitolo restano sempre
  assert.equal(entra(caso('Aprilia, il presepe vivente racconta la nascita di Gesù')), true);
  assert.equal(entra(caso('Presepe vivente con Gesù bambino', 'In piazza a Campoverde la rappresentazione', sfera)), true);
  assert.equal(entra(caso('La Gramsci di Aprilia tra le migliori scuole in Italia')), true);
  // notizie locali di Sfera con Aprilia solo nell'indirizzo restano
  assert.equal(entra(caso('L’I.C. “Antonio Gramsci” apre le porte della nuova sede di Piazza dei Bersaglieri', 'Gli Open Day dal 16 al 18 dicembre', 'https://www.sferamagazine.it/aprilia/la-scuola-gramsci-apre-le-porte/')), true);
  // "prima in Italia" senza Aprilia nell'indirizzo: la regola nazionale non vale (decide il resto del filtro)
  assert.equal(entra(caso('Parità di genere nella PA: la Asl prima in Italia'), 'aprilia'), true);
});
