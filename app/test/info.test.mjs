// Pagine Privacy, Contatti e Fonti: gli stessi testi nell'app e sul sito.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VISTE_INFO, pezziDi, AVVISO, TITOLARE, EMAIL } from '../js/pagine-info.js';
import { annoDiOggi } from '../js/pc.js';
import { leggiIndirizzo, PAGINE } from '../js/indirizzi.js';
import { tutteLePagine } from '../../sito/pagine.mjs';

const testoDi = (vista, scelte) => JSON.stringify(pezziDi(vista, scelte));

test('nell\'informativa c\'è il nome di chi risponde dei dati', () => {
  assert.match(TITOLARE, /^\p{L}+ \p{L}+/u);
  assert.ok(testoDi('privacy').includes(TITOLARE));
});

test('il conteggio anonimo si descrive solo se è acceso', () => {
  assert.match(testoDi('privacy', { conta: true }), /non usiamo servizi di statistica esterni/);
  const spento = testoDi('privacy', { conta: false });
  assert.match(spento, /l'app non conta/);
  assert.doesNotMatch(spento, /Global Privacy Control|ultimo conteggio/);
});

test('i collegamenti vanno a pagine che esistono, a siti sicuri o alla nostra email', () => {
  const guarda = (x) => {
    if (Array.isArray(x)) return x.forEach(guarda);
    if (!x || typeof x !== 'object') return;
    if (x.vista) assert.ok(Object.hasOwn(PAGINE, x.vista), x.vista);
    if (x.link) assert.ok(x.link.startsWith('https://') || x.link.startsWith(`mailto:${EMAIL}`), x.link);
    Object.values(x).forEach(guarda);
  };
  for (const v of VISTE_INFO) guarda(pezziDi(v, { conta: true }));
});

test('giornali: elenco dal raccoglitore, senza indirizzi strani; con dati vecchi la pagina funziona lo stesso', () => {
  const t = testoDi('fonti', { giornali: [{ nome: 'Uno', sito: 'https://uno.it' }, { nome: 'Cattivo', sito: 'javascript:alert(1)' }] });
  assert.ok(t.includes('https://uno.it') && !t.includes('Cattivo'));
  assert.match(t, /siti che leggiamo/);
  assert.doesNotMatch(testoDi('fonti'), /siti che leggiamo/);
});

test('sul sito le tre pagine esistono, si trovano su Google e hanno il testo già scritto', () => {
  const pagine = tutteLePagine({ notizie: { fonti: [{ nome: 'Uno & due', sito: 'https://uno.it' }] } });
  for (const v of VISTE_INFO) {
    const p = pagine.find((x) => x.via === `/${v}`);
    assert.ok(p.google && p.descrizione && p.testo.length > 500, v);
    assert.equal(leggiIndirizzo({ pathname: `/${v}`, hash: '' }, true).vista, v);
  }
  assert.ok(pagine.find((x) => x.via === '/fonti').testo.includes('<a href="https://uno.it">Uno &amp; due</a>'));
});

test('l\'avviso legale c\'è, uguale, in Fonti e Contatti; l\'anno del piè di pagina segue l\'ora italiana', () => {
  for (const v of ['fonti', 'contatti']) for (const a of AVVISO) assert.ok(testoDi(v).includes(a.forte), v);
  assert.equal(annoDiOggi(new Date('2026-12-31T22:59:00Z')), '2026');
  assert.equal(annoDiOggi(new Date('2026-12-31T23:00:00Z')), '2027');
});
