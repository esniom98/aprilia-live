// Prove della seconda passata del raggruppamento ("indizi"), con le notizie VERE dal 13 al 17/12/2026
// (fixture/raggruppa-13-17-dicembre.json, copiate da dati/archivio.json fino alle 13 del 17/12). Caso segnalato da Simone il 17/12:
// "troppo nervosa al distributore sulla Pontina: 46enne..." (Studio 93) era una storia a parte rispetto a
// "Fermata sulla Pontina con hashish e 8mila euro, arrestata 46enne" (Mondoreale + 2 fonti), ma è lo stesso fatto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { raggruppa, uniformaNumeri } from '../src/raggruppa.mjs';

const ranking = JSON.parse(await readFile(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8'));
const NOTIZIE = JSON.parse(await readFile(new URL('./fixture/raggruppa-13-17-dicembre.json', import.meta.url), 'utf8'));

const storie = raggruppa(NOTIZIE, ranking);
const storiaDi = (pezzo) => {
  const s = storie.find((g) => g.articoli.some((a) => a.titolo.includes(pezzo)));
  assert.ok(s, `manca "${pezzo}"`);
  return s;
};
const insieme = (...pezzi) => new Set(pezzi.map(storiaDi)).size === 1;

test('indizi: le notizie sulla 46enne fermata sulla Pontina diventano una storia sola', () => {
  assert.ok(insieme('troppo nervosa al distributore', 'Fermata sulla Pontina con hashish', 'arrestata pusher ad Aprilia', 'FERMATA IN AUTO, AVEVA OLTRE TRE ETTI'));
});

test('indizi: anche Telegolfo, con un titolo quasi senza parole in comune, entra nella storia della Pontina (17/12, 13:27)', () => {
  // titolo: solo "46enne" e "spaccio" in comune; sottotitolo: "Pontina", "perquisizioni", "detenzione", "stupefacenti"
  assert.ok(insieme('troppo nervosa al distributore', 'arrestata una 46enne per detenzione di stupefacenti', 'Fermata in un distributore sulla Pontina',
    'droga in auto e 11,500 euro', 'aveva droga e oltre 11mila euro', 'TROVATA CON HASHISH E 8 MILA EURO', 'Carabinieri fermano donna 46enne al distributore',
    'arrestata una donna per spaccio'));
});

test('indizi: altri fatti uguali con titoli diversi (kartodromo, maratona in piscina, arbitro Mariani)', () => {
  assert.ok(insieme('DISSEQUESTRATI I KARTODROMI TRA APRILIA', 'dissequestrato il kartodromo di Campo di Carne'));
  assert.ok(insieme('Maratona di Capodanno in piscina', 'Sporting Village la Maratona di Capodanno'));
  assert.ok(insieme('arbitra Mariani di Aprilia', 'designato l\'arbitro: un fischietto di Aprilia'));
});

test('indizi: notizie diverse con parole generiche in comune restano separate', () => {
  // "Grande successo" in due feste diverse
  assert.ok(!insieme('Grande successo per il Natale di Kite Schools', 'Grande successo ad Aprilia per “La festa della luce”'));
  // due avvisi diversi del Comune ("portale", "gestione", "procedura")
  assert.ok(!insieme('Gestione impianti termici', 'Sportello Unico Edilizia'));
  // altre storie vicine nel tempo non si attaccano alla storia della Pontina
  const pontina = storiaDi('troppo nervosa al distributore');
  assert.equal(new Set(pontina.articoli.map((a) => a.fonte)).size, 11);
  assert.ok(pontina.articoli.every((a) => a.categoria === 'cronaca' && a.data >= '2026-12-17'));
});

test('indizi: con "minimo": 0 la regola è spenta (più storie separate)', () => {
  const spenta = raggruppa(NOTIZIE, { ...ranking, raggruppamento: { ...ranking.raggruppamento, indizi: { ...ranking.raggruppamento.indizi, minimo: 0 } } });
  assert.ok(spenta.length > storie.length, `${spenta.length} storie senza indizi, ${storie.length} con`);
  // dal 17/12 sera (raggruppamento riscritto) la Pontina si unisce anche senza indizi, passando da un articolo all'altro;
  // senza indizi resta fuori Telegolfo ("detenzione di stupefacenti": nel titolo solo "46enne" in comune)
  const di = (pezzo) => spenta.find((g) => g.articoli.some((a) => a.titolo.includes(pezzo)));
  assert.notEqual(di('arrestata una 46enne per detenzione di stupefacenti'), di('Fermata sulla Pontina con hashish'));
});

test('indizi: età diverse = persone diverse, anche con altri indizi in comune', () => {
  const base = { categoria: 'cronaca', data: '2026-12-20T10:00:00Z' };
  const lista = [
    { ...base, titolo: 'Aprilia, fermata sulla Pontina con hashish: arrestata 46enne', sottotitolo: '', link: 'https://prova.test/1', fonte: 'A' },
    { ...base, titolo: 'Pontina, hashish nel cruscotto: in manette una 31enne', sottotitolo: '', link: 'https://prova.test/2', fonte: 'B' }
  ];
  assert.equal(raggruppa(lista, ranking).length, 2);
  // stessa età scritta in modo diverso: "46 anni" = "46enne"
  lista[1].titolo = 'Pontina, hashish nel cruscotto: in manette una donna di 46 anni';
  assert.equal(raggruppa(lista, ranking).length, 1);
});

test('numeri in lettere: "46 anni", "quarantaseienne", "undicimila" diventano come scritti in cifre', () => {
  assert.equal(uniformaNumeri('Donna di 46 anni'), 'donna di 46enne');
  assert.equal(uniformaNumeri('un quarantaseienne con undicimila euro'), 'un 46enne con 11mila euro');
  assert.equal(uniformaNumeri('il ventenne, il trentaduenne e il diciottenne'), 'il 20enne il 32enne e il 18enne');
});

// Caso segnalato da Simone il 30/12: "Sequestrati ad Aprilia quattro quintali di fuochi d'artificio" (+7 fonti) e "sequestrati 400
// chili di fuochi d'artificio" (+2 fonti) erano due storie, perché 4 e 400 sembravano numeri diversi.
test('pesi: "quattro quintali", "4 quintali" e "400 kg" sono lo stesso numero, pesi davvero diversi no', () => {
  for (const t of ['quattro quintali', '4 quintali', '400 kg', '400 chilogrammi']) assert.equal(uniformaNumeri(t), '400 chili');
  assert.equal(uniformaNumeri('due tonnellate'), '2000 chili');
  assert.equal(uniformaNumeri('un quintale'), '100 chili');
  assert.equal(uniformaNumeri('1,5 tonnellate'), '1 5 tonnellate');
  assert.equal(uniformaNumeri('molti quintali'), 'molti quintali');
  const base = { data: '2026-12-30T09:00:00Z', categoria: 'cronaca', sottotitolo: '' };
  const quante = (peso) => raggruppa([
    { ...base, titolo: 'Sequestrati ad Aprilia quattro quintali di fuochi d’artificio venduti abusivamente', link: 'https://prova.test/1', fonte: 'A' },
    { ...base, titolo: `Aprilia, sequestrati ${peso} di fuochi d’artificio illegali`, link: 'https://prova.test/2', fonte: 'B' }
  ], ranking).length;
  assert.equal(quante('400 chili'), 1);
  assert.equal(quante('90 chili'), 2);
});

// Caso segnalato da Simone il 17/12 alle 15:14: la storia della 46enne era sparita da Cronaca perché si era unita ai
// "Controlli a tappeto dei carabinieri" del 15-16/12 (+12 fonti). Indizi trovati: "fermati 107 soggetti" / "fermata sulla
// Pontina" più 3 parole dei sottotitoli ("strada", "possesso"). Notizie vere dell'archivio del 17/12 alle 14:54.
test('indizi: i controlli dei Carabinieri (107 persone, 91 veicoli) non si uniscono alla 46enne fermata sulla Pontina', async () => {
  const dopo = JSON.parse(await readFile(new URL('./fixture/raggruppa-17-dicembre-pomeriggio.json', import.meta.url), 'utf8'));
  const st = raggruppa(dopo, ranking);
  const di = (pezzo) => st.find((g) => g.articoli.some((a) => a.titolo.includes(pezzo)));
  assert.notEqual(di('Controlli a tappeto dei carabinieri'), di('Fermata sulla Pontina con hashish'));
  assert.equal(di('Controlli a tappeto dei carabinieri').articoli.length, 7);
  const pontina = di('Fermata sulla Pontina con hashish');
  assert.equal(pontina, di('troppo nervosa al distributore'));
  assert.equal(pontina, di('arrestata una 46enne per detenzione di stupefacenti'));
  assert.equal(pontina.articoli.length, 13);
});

test('indizi: numeri tutti diversi nei titoli = fatti diversi', () => {
  const base = { categoria: 'cronaca', data: '2026-12-20T10:00:00Z', sottotitolo: '' };
  const lista = [
    { ...base, titolo: 'Aprilia, controlli straordinari: fermati 107 soggetti e 91 veicoli sulla Pontina', link: 'https://prova.test/1', fonte: 'A' },
    { ...base, titolo: 'Fermata sulla Pontina con hashish e 8mila euro', link: 'https://prova.test/2', fonte: 'B' }
  ];
  assert.equal(raggruppa(lista, ranking).length, 2);
});
