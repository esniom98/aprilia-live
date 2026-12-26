// Caso vero del 26/12/2026 (Simone: la notizia su Stradaioli era in più categorie): la morte di Giacomo Stradaioli, scritta da
// cinque giornali, era in tre storie (Cronaca, Politica, Info utili). Ora è una storia sola, in Cronaca.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { raggruppa } from '../src/raggruppa.mjs';
import { costruisciStorie } from '../src/classifica.mjs';
import { categorizzaTutti, assegnaCategoria } from '../src/categorie.mjs';

const leggi = async (f) => JSON.parse(await readFile(new URL(f, import.meta.url), 'utf8'));
const ranking = await leggi('../../dati/config/ranking.json');
const categorie = await leggi('../../dati/config/categorie.json');
const banco = await leggi('./fixture/categorie-banco-di-prova.json');
const veri = () => banco.articoli.filter((a) => a.titolo.includes('Stradaioli')).map((a) => ({ ...a }));
const art = (id, titolo, categoria = 'cronaca', sottotitolo = '') => ({ id, link: `https://x.it/${id}`, titolo, sottotitolo, fonte: `Giornale ${id}`, categoria, data: '2026-12-26T08:00:00Z' });
const quante = (...articoli) => raggruppa(articoli, ranking).length;

test('Stradaioli: cinque articoli, una storia sola, in Cronaca', () => {
  const articoli = categorizzaTutti(veri(), categorie);
  assert.equal(articoli.length, 5);
  const storie = costruisciStorie(articoli, { notizie: {} }, ranking, Date.parse('2026-12-26T13:30:00Z'), null, categorie);
  assert.equal(storie.length, 1);
  assert.equal(storie[0].categoria, 'cronaca');
  assert.equal(storie[0].altreFonti.length, 4);
});

test('Stradaioli: resta una storia sola anche se i giornali la mettono in categorie diverse', () => {
  const diverse = ['cronaca', 'politica', 'annunci', 'sport', 'eventi'];
  assert.equal(quante(...veri().map((a, i) => ({ ...a, categoria: diverse[i] }))), 1);
});

test('due morti diverse restano separate, anche con lo stesso cognome o con la stessa persona che fa il cordoglio', () => {
  assert.equal(quante(art('a', 'E\' morto Mario Fantelli, storico barbiere'), art('b', 'Addio a Luigi Fantelli, maestro in pensione')), 2);
  assert.equal(quante(art('a', 'Addio a Mario Fantelli, storico barbiere: il ricordo di Lanfranco Principi'), art('b', 'Morto Luigi Bandoli, Lanfranco Principi: grande perdita', 'politica')), 2);
});

test('la stessa persona in due notizie che non parlano di una morte non basta', () => {
  assert.equal(quante(art('a', 'Lanfranco Principi inaugura il nuovo asilo', 'eventi'), art('b', 'Bilancio, Lanfranco Principi risponde alle critiche', 'politica')), 2);
});

test('la morte di una persona va in Cronaca, il numero legale che manca no', () => {
  const di = (titolo) => assegnaCategoria({ titolo, sottotitolo: '', link: 'https://x.it/1', sezioniSito: [] }, categorie);
  assert.equal(di('Si è spento ad 87 anni il ginecologo Felice Mascolo'), 'cronaca');
  assert.notEqual(di('Consiglio comunale, è venuto a mancare il numero legale'), 'cronaca');
});
