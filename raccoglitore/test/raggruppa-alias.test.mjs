// Prove di "alias" e "nomi legati" nel raggruppamento (18/12/2026, segnalazione di Simone con uno screenshot delle 10:53:
// in Politica "Aprilia, nominato il liquidatore che dovrà chiudere la Multiservizi in 18 mesi" (Il Caffè) e
// "Aprilia, nominato il liquidatore unico dell'Asam: incarico a Sirleo" (LatinaNews) erano due storie, ma è lo stesso fatto:
// Asam e Aprilia Multiservizi sono la stessa società. Anche "Aprilia Multiservizi, ecco il profilo del nuovo liquidatore unico"
// (Studio 93, 16/12) è lo stesso fatto. Le tre notizie vere sono anche nel banco di prova (raggruppa-banco-di-prova.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { raggruppa, conAlias } from '../src/raggruppa.mjs';

const ranking = JSON.parse(await readFile(new URL('../../dati/config/ranking.json', import.meta.url), 'utf8'));
const banco = JSON.parse(await readFile(new URL('./fixture/raggruppa-banco-di-prova.json', import.meta.url), 'utf8'));
const LIQUIDATORE = banco.articoli.filter((a) => a.storia === 'multiservizi-ecco-profilo-nuovo');
const senzaAlias = { ...ranking, raggruppamento: { ...ranking.raggruppamento, alias: [] } };
const storiaDi = (storie, pezzo) => storie.findIndex((g) => g.articoli.some((a) => a.titolo.includes(pezzo)));

test('alias: le tre notizie sul liquidatore di Asam / Aprilia Multiservizi diventano una storia sola', () => {
  assert.equal(LIQUIDATORE.length, 3);
  const storie = raggruppa(banco.articoli, ranking);
  const s = new Set(['chiudere la Multiservizi', 'liquidatore unico dell’Asam', 'ecco il profilo del nuovo liquidatore'].map((p) => storiaDi(storie, p)));
  assert.equal(s.size, 1);
  assert.equal(storie[[...s][0]].articoli.length, 3);
});

test('alias: i titoli che tornano sono quelli veri (la riscrittura vale solo per confrontare)', () => {
  const storie = raggruppa(LIQUIDATORE, ranking);
  const titoli = storie.flatMap((g) => g.articoli.map((a) => a.titolo)).sort();
  assert.deepEqual(titoli, LIQUIDATORE.map((a) => a.titolo).sort());
  assert.ok(storie.flatMap((g) => g.articoli).every((a) => LIQUIDATORE.includes(a)));
});

test('alias: "Aprilia Multiservizi", "Multiservizi" e "ASAM" diventano "Asam", solo come parole intere', () => {
  const [a] = conAlias([{ titolo: 'Aprilia Multiservizi e ASAM', sottotitolo: 'la Multiservizi; Asamblea; multiservizio' }], [['Asam', 'Aprilia Multiservizi', 'Multiservizi', 'ASAM']]);
  assert.equal(a.titolo, 'Asam e Asam');
  assert.equal(a.sottotitolo, 'la Asam; Asamblea; multiservizio');
  assert.equal(a._originale.titolo, 'Aprilia Multiservizi e ASAM');
});

test('nomi legati: anche senza alias, Multiservizi e Asam non sono "nomi diversi" perché Studio 93 li scrive insieme', () => {
  // il sottotitolo di Studio 93: "Sarà Giampiero Sirleo ad occuparsi della chiusura dell'Asam"
  const storie = raggruppa(LIQUIDATORE, senzaAlias);
  assert.equal(storiaDi(storie, 'chiudere la Multiservizi'), storiaDi(storie, 'liquidatore unico dell’Asam'));
  // senza l'articolo che li lega, i due nomi restano diversi: nessuna unione per indizi
  const soloDue = LIQUIDATORE.filter((a) => a.fonte !== 'Studio 93');
  const due = raggruppa(soloDue, senzaAlias);
  assert.equal(due.length, 2);
});

test('nomi legati: due nomine diverse con nomi mai scritti insieme restano separate', () => {
  const art = (id, fonte, titolo, sottotitolo, ora) => ({ id, fonte, fonteId: fonte, titolo, sottotitolo, link: `https://x.it/${id}`, data: `2026-12-18T0${ora}:00:00.000Z`, categoria: 'politica' });
  const storie = raggruppa([
    art('a', 'Uno', 'Aprilia, nominato il liquidatore della Multiservizi: incarico a Sirleo', 'La giunta ha scelto il professionista che seguirà la chiusura della società', 6),
    art('b', 'Due', 'Latina, nominato il liquidatore della Ecoambiente: incarico a Bianchi', 'Il consiglio di amministrazione ha scelto il commercialista per la società dei rifiuti', 8),
    art('c', 'Tre', 'Pomezia, Bianchi presenta il bilancio della Ecoambiente', 'Conti in rosso per la società dei rifiuti di Pomezia e Latina', 7)
  ], ranking);
  assert.notEqual(storiaDi(storie, 'Multiservizi'), storiaDi(storie, 'Ecoambiente: incarico'));
});
