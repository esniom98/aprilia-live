import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiFeed } from '../src/rss.mjs';
import { vietato } from '../src/robots.mjs';
import { esegui } from '../src/raccogli.mjs';

const qui = path.dirname(fileURLToPath(import.meta.url));
const radiceVera = path.resolve(qui, '..', '..');
const fix = (n) => readFile(path.join(qui, 'fixture', n), 'utf8');
const ADESSO = Date.parse('2026-12-14T09:00:00Z');

test('legge RSS: titolo, sottotitolo, immagine, data, sezione', async () => {
  const n = leggiFeed(await fix('a.xml'));
  assert.equal(n.length, 3);
  assert.equal(n[0].sottotitolo, 'Chiusa una corsia tra le 21 e le 6 & percorsi alternativi.');
  assert.equal(n[0].immagine, 'https://a.test/img/nettunense.jpg');
  assert.equal(n[1].immagine, 'https://a.test/img/c.jpg');
  assert.deepEqual(n[0].sezioniSito, ['viabilità']);
  assert.equal(n[0].data, '2026-12-14T08:30:00.000Z');
});

test('legge Atom', async () => {
  const n = leggiFeed(await fix('c.xml'));
  assert.equal(n.length, 3);
  assert.equal(n[0].link, 'https://c.test/n2');
});

test('robots.txt', () => {
  assert.equal(vietato('User-agent: *\nDisallow: /feed', '/feed/'), true);
  assert.equal(vietato('User-agent: *\nDisallow: /admin', '/feed/'), false);
  assert.equal(vietato('User-agent: altro\nDisallow: /', '/feed/'), false);
});

async function prova(extra = {}) {
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const siti = [
    { id: 'a', nome: 'Sito A', sito: 'https://a.test', feed: 'https://a.test/feed/', soloAprilia: false, attivo: true },
    { id: 'b', nome: 'Sito B', sito: 'https://b.test', feed: 'https://b.test/feed/', soloAprilia: false, attivo: true },
    { id: 'c', nome: 'Sito C', sito: 'https://c.test', feed: 'https://c.test/feed/', soloAprilia: true, attivo: true },
    { id: 'rotto', nome: 'Sito rotto', sito: 'https://x.test', feed: 'https://x.test/feed/', soloAprilia: false, attivo: true }
  ];
  const { writeFile } = await import('node:fs/promises');
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  if (extra.correzioni) await writeFile(path.join(radice, 'dati', 'config', 'correzioni.json'), JSON.stringify(extra.correzioni));
  const mappa = { 'https://a.test/feed/': 'a.xml', 'https://b.test/feed/': 'b.xml', 'https://c.test/feed/': 'c.xml' };
  const fetchFn = async (url) => {
    if (url.endsWith('/robots.txt')) return { ok: false, status: 404, text: async () => '' };
    if (mappa[url]) return { ok: true, status: 200, text: async () => fix(mappa[url]) };
    return { ok: false, status: 500, text: async () => '' };
  };
  const r = await esegui({ radice, fetchFn, adesso: ADESSO });
  const notizie = JSON.parse(await readFile(path.join(radice, 'dati', 'notizie.json'), 'utf8'));
  return { r, notizie, radice };
}

test('raggruppa la stessa notizia da 3 siti e la porta in cima', async () => {
  const { notizie, radice } = await prova();
  const prima = notizie.storie[0];
  assert.match(prima.titolo, /Nettunense/);
  assert.equal(prima.altreFonti.length, 2);
  assert.equal(prima.categoria, 'viabilita');
  assert.ok(prima.immagine);
  await rm(radice, { recursive: true });
});

test('sito "solo Aprilia" tiene solo le notizie su Aprilia', async () => {
  const { r, radice } = await prova();
  assert.equal(r.stato.siti.c.lette, 2); // il basket di Latina è escluso
  await rm(radice, { recursive: true });
});

test('un sito rotto non blocca gli altri e viene segnalato', async () => {
  const { r, radice } = await prova();
  assert.equal(r.stato.siti.rotto.ok, false);
  assert.equal(r.stato.siti.a.ok, true);
  await rm(radice, { recursive: true });
});

test('categorie automatiche', async () => {
  const { notizie, radice } = await prova();
  const cat = (t) => notizie.storie.find((s) => s.titolo.includes(t)).categoria;
  assert.equal(cat('ciclabili'), 'politica');
  assert.equal(cat('Calcio'), 'sport');
  assert.equal(cat('differenziata'), 'ambiente');
  assert.equal(cat('mercatino'), 'eventi');
  await rm(radice, { recursive: true });
});

test('ultim\'ora automatica con 3 siti sulla stessa storia', async () => {
  const { notizie, radice } = await prova();
  assert.equal(notizie.ultimora?.motivo, 'molti-siti');
  await rm(radice, { recursive: true });
});

test('correzioni dell\'admin: categoria, nascondi, evidenza, ultim\'ora manuale', async () => {
  const base = await prova();
  const id = base.notizie.storie.find((s) => s.titolo.includes('Calcio')).id;
  const idCicl = base.notizie.storie.find((s) => s.titolo.includes('ciclabili')).id;
  const idMerc = base.notizie.storie.find((s) => s.titolo.includes('mercatino')).id;
  await rm(base.radice, { recursive: true });
  const { notizie, radice } = await prova({
    correzioni: { notizie: { [id]: { categoria: 'eventi' }, [idCicl]: { nascondi: true }, [idMerc]: { evidenza: true } }, ultimora: { manuale: { titolo: 'Test admin' } } }
  });
  assert.equal(notizie.storie.find((s) => s.id === id).categoria, 'eventi');
  assert.equal(notizie.storie.find((s) => s.id === idCicl), undefined);
  assert.equal(notizie.storie[0].id, idMerc);
  assert.equal(notizie.ultimora.titolo, 'Test admin');
  await rm(radice, { recursive: true });
});
