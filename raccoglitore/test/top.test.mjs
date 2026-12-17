// Prove della Top con varietà (src/top.mjs), con le regole vere di dati/config/ranking.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { scegliTop, ordinaConTop, eGrave } from '../src/top.mjs';

const ranking = JSON.parse(await readFile(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8'));
const regole = { posti: ranking.limiti.top, ...ranking.top };

let n = 0;
// una storia già con punteggio, come esce da costruisciStorie
const st = (titolo, categoria, punteggio, { fonte = `Testata${++n}`, motivi = [], rilevanza = 1.2, localita = 'aprilia', sottotitolo = '' } = {}) => ({
  id: `s${++n}`, titolo, sottotitolo, categoria, punteggio, fonte, motiviRilevanza: motivi, rilevanza, localita
});
const titoli = (r) => r.scelte.map((s) => s.titolo);
// titoli tutti diversi tra loro (nessuna parola in comune), per le prove che non riguardano i doppioni
const DIVERSI = ['Rapina al supermercato', 'Buche pericolose sulla Nettunense', 'Nuovo parcheggio vicino stazione', 'Furgone ribaltato stamattina',
  'Raccolta differenziata cambia calendario', 'Ladri svaligiano villetta', 'Semaforo guasto incrocio', 'Allagamenti sottopasso ferroviario',
  'Asilo nido ampliato', 'Biblioteca riapre gennaio', 'Truffa anziani telefono', 'Cani avvelenati giardini', 'Mercato settimanale spostato', 'Fontana restaurata'];
const diverso = (i) => DIVERSI[i];

test('configurazione della Top: numeri sensati e categorie riservate esistenti', async () => {
  const categorie = JSON.parse(await readFile(new URL('../../dati/config/categorie.json', import.meta.url), 'utf8'));
  const t = ranking.top;
  for (const k of ['penalitaCategoria', 'penalitaFonte', 'penalitaStessoArgomento']) assert.ok(t[k] > 0 && t[k] < 1, k);
  assert.ok(t.massimoPerFonte >= 3 && t.massimoPerFonte <= 4);
  for (const r of t.riservati) for (const c of r.categorie) assert.ok(categorie.categorie[c], c);
});

test('penalità progressiva: la quinta notizia di cronaca lascia il posto a una buona notizia di un\'altra categoria', () => {
  const cronaca = [9, 8, 7, 6, 5].map((p, i) => st(diverso(i), 'cronaca', p));
  const scuola = st('Mensa scolastica senza riscaldamento in via Verdi', 'eventi', 3);
  const r = scegliTop([...cronaca, scuola], { ...regole, posti: 5, riservati: [] });
  assert.ok(titoli(r).includes(scuola.titolo));
  assert.ok(!titoli(r).includes(cronaca[4].titolo));
  // non è un limite fisso: se le altre categorie sono deboli la cronaca può avere più posti
  const debole = st('Mostra di presepi in biblioteca', 'eventi', 0.4);
  const r2 = scegliTop([...cronaca, debole], { ...regole, posti: 5, riservati: [] });
  assert.equal(r2.scelte.filter((s) => s.categoria === 'cronaca').length, 5);
});

test('gravità sempre prima: le notizie gravi non hanno penalità di categoria', () => {
  const gravi = [
    st('Omicidio in via dei Lauri, fermato un uomo', 'cronaca', 8, { motivi: ['gravitaPersone: omicidio (+10)'], rilevanza: 6 }),
    st('Maxi operazione antidroga, 12 arresti nel quartiere', 'cronaca', 7, { rilevanza: 6 }),
    st('Incidente mortale sulla Pontina: muore un ragazzo', 'cronaca', 6, { motivi: ['gravitaPersone: mortale (+10)'], rilevanza: 6 }),
    st('Si dimette il sindaco: la maggioranza si spacca', 'politica', 5.5)
  ];
  assert.ok(gravi.every((g) => eGrave(g, regole)));
  assert.ok(!eGrave(st('Nuova panchina in piazza', 'cronaca', 3), regole));
  const altra = st('Lavori sulla strada per la stazione', 'viabilita', 3);
  const r = scegliTop([...gravi, altra], { ...regole, posti: 5, riservati: [] });
  assert.deepEqual(titoli(r).slice(0, 4), gravi.map((g) => g.titolo));
});

test('stesso fatto: un solo posto anche se arriva come due storie diverse', () => {
  const a = st('Aprilia, incendio in un capannone a Campoverde: fiamme alte', 'cronaca', 6);
  const b = st('Incendio in un capannone a Campoverde, fiamme alte nella notte', 'cronaca', 5);
  const c = st('Approvato il bilancio comunale', 'politica', 2);
  const r = scegliTop([a, b, c], { ...regole, posti: 3, minimoNotizie: 1, riservati: [] });
  assert.ok(titoli(r).includes(a.titolo));
  assert.ok(!titoli(r).includes(b.titolo));
  assert.match(r.motivi[b.id], /stesso fatto/);
});

test('stesso argomento o quartiere: la seconda notizia scende', () => {
  const a = st('Toscanini, controlli della polizia nel quartiere', 'cronaca', 5);
  const b = st('Furto in un negozio a Toscanini', 'cronaca', 4, { motivi: [] });
  const c = st('Scuola Da Vinci al freddo, protestano i genitori', 'eventi', 2.5);
  const r = scegliTop([a, b, c], { ...regole, posti: 2, minimoNotizie: 1, riservati: [] });
  assert.deepEqual(titoli(r), [a.titolo, c.titolo]);
});

test('nessuna testata oltre il massimo (le gravi sì)', () => {
  const stessa = [8, 7, 6, 5, 4].map((p, i) => st(diverso(i), ['cronaca', 'politica', 'eventi', 'ambiente', 'annunci'][i], p, { fonte: 'Aprilia News' }));
  const altre = [0.9, 0.8].map((p, i) => st(diverso(5 + i), 'viabilita', p));
  const r = scegliTop([...stessa, ...altre], { ...regole, posti: 6, riservati: [] });
  assert.equal(r.scelte.filter((s) => s.fonte === 'Aprilia News').length, regole.massimoPerFonte);
  const grave = st('Strage in una villetta, tre morti', 'cronaca', 3, { fonte: 'Aprilia News', motivi: ['gravitaPersone: strage (+10)'], rilevanza: 6 });
  const r2 = scegliTop([...stessa, grave], { ...regole, posti: 6, riservati: [] });
  assert.ok(titoli(r2).includes(grave.titolo));
});

test('posti riservati: politica ed eventi/sport entrano solo se abbastanza buoni', () => {
  const cronaca = Array.from({ length: 12 }, (_, i) => st(diverso(i), ['cronaca', 'ambiente', 'annunci'][i % 3], 9 - i * 0.3));
  const politica = st('Consiglio comunale sul piano regolatore', 'politica', 1.0);
  const sport = st('Aprilia calcio vince il derby', 'sport', 0.7);
  const r = scegliTop([...cronaca, politica, sport], regole);
  assert.equal(r.scelte.length, 10);
  assert.ok(titoli(r).includes(politica.titolo));
  assert.ok(titoli(r).includes(sport.titolo));
  assert.match(r.motivi[politica.id], /posto riservato/);
  // sotto la soglia di qualità il posto non si regala: va a un'altra notizia
  const sportDebole = st('Amichevole degli under 15', 'sport', 0.35);
  const r2 = scegliTop([...cronaca, politica, sportDebole], regole);
  assert.ok(!titoli(r2).includes(sportDebole.titolo));
  assert.equal(r2.scelte.length, 10);
});

test('meglio meno di 10 notizie che notizie deboli (ma mai una homepage vuota)', () => {
  const buone = [5, 4, 3, 2, 1.5, 1].map((p, i) => st(diverso(i), ['cronaca', 'politica', 'eventi', 'ambiente', 'annunci', 'viabilita'][i], p));
  const deboli = [0.2, 0.1, 0.05, 0.02].map((p, i) => st(diverso(8 + i), 'eventi', p));
  const r = scegliTop([...buone, ...deboli], regole);
  assert.equal(r.scelte.length, 6);
  const poche = scegliTop([st(diverso(13), 'cronaca', 2), ...deboli], regole);
  assert.equal(poche.scelte.length, regole.minimoNotizie);
});

test('le notizie di altri comuni non entrano mai in Top; ordinaConTop mette la Top in testa', () => {
  const fuori = st('Latina, nuovo parcheggio', 'cronaca', 50, { localita: 'altro' });
  const a = st('Aprilia, nuova rotatoria', 'viabilita', 3);
  const b = st('Aprilia, mercato spostato', 'annunci', 2);
  const r = scegliTop([fuori, a, b], regole);
  assert.ok(!titoli(r).includes(fuori.titolo));
  const elenco = ordinaConTop([fuori, a, b], r.scelte);
  assert.deepEqual(elenco.map((s) => s.id), [a.id, b.id, fuori.id]);
});
