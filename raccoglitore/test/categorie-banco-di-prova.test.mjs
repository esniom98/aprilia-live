// Le categorie sul banco di prova: 227 notizie vere dal 10 al 17/12 con la categoria giusta decisa a mano.
// Restano solo gli errori conosciuti qui sotto: una modifica che ne aggiunge anche uno solo fa fallire la prova.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { misuraCategorie, misuraNelTempo } from '../src/misura-categorie.mjs';
import { ammessa, soloComeFonte } from '../src/omonimie.mjs';
import { luogoPrincipale } from '../src/rilevanza.mjs';

const leggi = async (f) => JSON.parse(await readFile(new URL(f, import.meta.url), 'utf8'));
const config = await leggi('../../dati/config/categorie.json');
const ranking = await leggi('../../dati/config/ranking.json');
const rilevanza = await leggi('../../dati/config/rilevanza.json');
const banco = await leggi('./fixture/categorie-banco-di-prova.json');
const luoghi = [...rilevanza.luogo.citta, ...rilevanza.luogo.altriComuni];

// errori che restano (17/12 sera), con il perché
const CONOSCIUTI_ARTICOLI = [
  // "scuola" è una parola forte di Eventi e cultura; il mutuo del Comune è solo un indizio debole della Politica
  'Nettuno, il mutuo per i lavori antincendio a scuola finanzia il restyling di via della Liberazione',
  // il sito la mette nella sezione cronaca (indirizzo); la storia però va giusta in Eventi e cultura con le altre fonti
  'Aprilia, una panchina rossa, simbolo della violenza di genere con un cartello che indica le modalità per chiedere aiuto'
];
const CONOSCIUTI_STORIE = [
  'Nettuno, il mutuo per i lavori antincendio a scuola finanzia il restyling di via della Liberazione',
  // tre notizie di altri comuni con indizi troppo deboli: il controllo prima della pubblicazione le mette in Info utili
  'Svolta a Bazzano, i terreni tornano ai cittadini di Sperlonga',
  'Anzio - Bandiere a mezz\'asta e le note di Einaudi al "Saragat" in ricordo di Jamila',
  'Nettuno, meno soldi dalle multe: cittadini più disciplinati o meno controlli? Ecco dove finiranno i proventi nel 2027'
];

test('banco di prova delle categorie: nessun errore nuovo, per articolo e per storia', () => {
  const m = misuraCategorie(banco.articoli, config, { luoghi, ranking, rilevanza });
  assert.deepEqual(m.erroriArticoli.map((e) => e.titolo).filter((t) => !CONOSCIUTI_ARTICOLI.includes(t)), []);
  assert.deepEqual(m.erroriStorie.map((e) => e.titolo).filter((t) => !CONOSCIUTI_STORIE.includes(t)), []);
  assert.deepEqual(m.storieConCategorieMiste, []);
});

test('banco di prova delle categorie: anche ogni 2 ore, con le sole notizie uscite fino a quel momento', () => {
  const t = misuraNelTempo(banco.articoli, config, { luoghi });
  assert.deepEqual(t.sbagliati.map((e) => e.titolo).filter((x) => !CONOSCIUTI_ARTICOLI.includes(x)), []);
});

test('banco di prova delle categorie: senza sezioni del sito e senza sottotitolo (come le notizie di Google Notizie) al massimo 10 errori', () => {
  const soloTitolo = banco.articoli.map((a) => ({ ...a, sottotitolo: '', sezioniSito: [], link: `https://news.google.com/rss/articles/${a.id}` }));
  const m = misuraCategorie(soloTitolo, config, { luoghi });
  assert.ok(m.erroriArticoli.length <= 10, m.erroriArticoli.map((e) => `${e.titolo} → ${e.data}`).join('\n'));
});

test('banco di prova delle categorie: sulle notizie che l\'app mostra (solo Aprilia) nessuna storia sbagliata', async () => {
  const filtro = await leggi('../../dati/config/filtro-aprilia.json');
  const ambiti = new Map((await leggi('../../dati/config/siti.json')).map((s) => [s.id, s.ambito ?? 'provincia']));
  const nellApp = banco.articoli.filter((a) => ammessa(a, ambiti.get(a.fonteId) ?? 'provincia', filtro, rilevanza.luogo, luogoPrincipale) || soloComeFonte(a, filtro, rilevanza.luogo, luogoPrincipale));
  const m = misuraCategorie(nellApp, config, { luoghi, ranking, rilevanza });
  assert.deepEqual(m.erroriStorie, []);
  assert.ok(m.erroriArticoli.length <= 1, m.erroriArticoli.map((e) => e.titolo).join('\n'));
});
