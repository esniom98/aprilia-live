// Casi veri del 22/12/2026 nel raggruppamento (articoli in fixture/raggruppa-banco-di-prova.json).
// 1) Simone: "1 e 3 sono lo stesso argomento": "GIOVANE TROVATO MORTO DENTRO CASA" e "25enne ritrovato senza vita in casa, disposta
//    l'autopsia" erano due storie (stesso fatto, parole tutte diverse).
// 2) Il furto al Banco Alimentare, l'acqua pubblica e il parco canile erano una storia sola (una storia grande si agganciava a tutto).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { raggruppa } from '../src/raggruppa.mjs';

const ranking = JSON.parse(await readFile(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8'));
const banco = JSON.parse(await readFile(new URL('./fixture/raggruppa-banco-di-prova.json', import.meta.url), 'utf8'));
const con = (r) => ({ ...ranking, raggruppamento: { ...ranking.raggruppamento, ...r } });
const storiaDi = (storie, pezzo) => { const i = storie.findIndex((g) => g.articoli.some((a) => a.titolo.includes(pezzo))); assert.ok(i >= 0, pezzo); return i; };
const MORTO = 'GIOVANE TROVATO MORTO DENTRO CASA', SENZA_VITA = '25enne ritrovato senza vita';
const art = (id, titolo, sottotitolo = '', ore = 0) => ({ id, link: `https://x.it/${id}`, titolo, sottotitolo, fonte: `Giornale ${id}`, categoria: 'cronaca', data: new Date(Date.parse('2026-12-22T08:00:00Z') + ore * 3600e3).toISOString() });

test('giovane trovato morto in casa: i quattro articoli sono una storia sola', () => {
  const storie = raggruppa(banco.articoli, ranking);
  assert.equal(storiaDi(storie, MORTO), storiaDi(storie, SENZA_VITA));
  assert.equal(storie[storiaDi(storie, MORTO)].articoli.length, 4);
});

test('le due regole nuove bastano ognuna da sola: modi di dire uguali, oppure stessa età con un indizio nel titolo', () => {
  const indizi = ranking.raggruppamento.indizi;
  const soloModi = raggruppa(banco.articoli, con({ indizi: { ...indizi, minimoConEta: 0 } }));
  assert.equal(storiaDi(soloModi, MORTO), storiaDi(soloModi, SENZA_VITA));
  const soloEta = raggruppa(banco.articoli, con({ modiDiDire: [] }));
  assert.equal(storiaDi(soloEta, MORTO), storiaDi(soloEta, SENZA_VITA));
  const nessuna = raggruppa(banco.articoli, con({ modiDiDire: [], indizi: { ...indizi, minimoConEta: 0 } }));
  assert.notEqual(storiaDi(nessuna, MORTO), storiaDi(nessuna, SENZA_VITA));
});

test('due persone diverse trovate morte in casa restano separate se le età sono diverse', () => {
  const storie = raggruppa([art('a', 'Aprilia, 25enne trovato morto in casa'), art('b', 'Aprilia, ritrovato senza vita in casa un uomo di 70 anni', '', 3)], ranking);
  assert.equal(storie.length, 2);
});

test('la stessa età da sola non basta: serve anche un altro indizio nei titoli', () => {
  const storie = raggruppa([art('a', 'Rapina al supermercato, preso un 25enne', 'Il giovane è stato bloccato dopo la fuga.'),
    art('b', 'Schianto sulla Nettunense, grave un 25enne', 'Il giovane è stato portato in ospedale in elicottero.', 2)], ranking);
  assert.equal(storie.length, 2);
});

test('una storia con tanti articoli non si aggancia a tutto: furto, acqua pubblica e parco canile restano separati', () => {
  const storie = raggruppa(banco.articoli, ranking);
  const s = ['Furto al magazzino del Banco Alimentare', 'Acqua, ad Aprilia confronto Pd', 'PARCO CANILE AD APRILIA'].map((p) => storiaDi(storie, p));
  assert.equal(new Set(s).size, 3);
});

test('titoli con in comune solo parole generiche ("due", "uomini", "arrestati") non sono la stessa storia', () => {
  const storie = raggruppa([art('a', 'Aprilia, trovati con la droga: arrestati due uomini'), art('b', 'Aprilia, aggredisce con un bastone due uomini, arrestato', '', 5)], ranking);
  assert.equal(storie.length, 2);
});
