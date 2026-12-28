// Indirizzi delle pagine e sito per il dominio (sito/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { indirizzo, leggiIndirizzo, titoloCompleto, NOME_SITO } from '../js/indirizzi.js';
import { tutteLePagine, sicuro } from '../../sito/pagine.mjs';
import { paginaComputer } from '../../sito/computer.mjs';
import { paginaHtml, mappaDelSito, dateDellePagine, statoPubblicato, icoDaPng } from '../../sito/genera.mjs';

const qui = (pathname, hash = '') => ({ pathname, hash });
const vuoto = { zona: null, categoria: null };
const modello = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const QUANDO = new Date('2026-12-24T11:00:00Z');
const DATI = {
  turno: { data: '2026-12-24', turni: [{ nome: 'ASOLE', id: 'asole', turno: '8:30 fino a domani' }] },
  farmacie: { farmacie: [{ id: 'asole', nome: 'Farmacia Asole', indirizzo: 'Piazza Croce', telefono: '0692703885' }] },
  notizie: { limiti: { top: 10, altre: 20 }, categorie: { ordine: ['cronaca'], nomi: { cronaca: 'Cronaca' } }, storie: [
    { titolo: 'Prova <script>alert(1)</script>', link: 'https://esempio.it/a"b', fonte: 'Uno & due', categoria: 'cronaca', data: '2026-12-24T09:00:00Z' },
    { titolo: 'Cattiva', link: 'javascript:alert(1)', fonte: 'x', categoria: 'cronaca', data: '2026-12-24T09:00:00Z' }] }
};
const pagine = tutteLePagine(DATI, QUANDO);
const trova = (via) => pagine.find((x) => x.via === via);

test('indirizzi: con il cancelletto dove le pagine vere non ci sono, senza sul dominio', () => {
  assert.equal(indirizzo('farmacie', false), '#farmacie');
  assert.equal(indirizzo('numeri', true), '/numeri-utili');
  assert.equal(indirizzo('menu', true), '/');
  assert.deepEqual(leggiIndirizzo(qui('/aprilia-live/', '#trasporti'), false), { vista: 'bus', ...vuoto });
  assert.deepEqual(leggiIndirizzo(qui('/aprilia-live/'), false), { vista: 'menu', ...vuoto });
  assert.deepEqual(leggiIndirizzo(qui('/rifiuti/zona-3'), true), { vista: 'rifiuti', zona: 3, categoria: null });
  assert.deepEqual(leggiIndirizzo(qui('/rifiuti/zona-9'), true), { vista: 'rifiuti', ...vuoto });
  assert.deepEqual(leggiIndirizzo(qui('/notizie/cronaca'), true), { vista: 'home', zona: null, categoria: 'cronaca' });
  assert.equal(leggiIndirizzo(qui('/', '#numeri'), true).vista, 'numeri'); // i collegamenti di prima funzionano ancora
  assert.equal(leggiIndirizzo(qui('/boh'), true).vista, null);
  assert.equal(leggiIndirizzo(qui('/constructor'), true).vista, null);
});

test('ogni pagina ha un indirizzo, un titolo e una descrizione solo suoi', () => {
  for (const campo of ['via', 'titolo']) assert.equal(new Set(pagine.map((x) => x[campo])).size, pagine.length, campo);
  const perGoogle = pagine.filter((x) => x.google);
  assert.equal(new Set(perGoogle.map((x) => x.descrizione)).size, perGoogle.length);
  assert.equal(titoloCompleto(NOME_SITO), NOME_SITO);
  for (const x of pagine) assert.ok(leggiIndirizzo(qui(x.via), true).vista === x.vista, x.via);
});

test('la farmacia di turno è scritta nella pagina, e con dati vecchi non c\'è', () => {
  assert.match(trova('/farmacie').testo, /Farmacia di turno oggi, giovedì 24 dicembre.*Farmacia Asole/);
  assert.doesNotMatch(tutteLePagine(DATI, new Date('2026-12-28T11:00:00Z')).find((x) => x.via === '/farmacie').testo, /di turno/);
});

test('i titoli dei giornali non possono portare codice nella pagina', () => {
  const t = trova('/notizie/cronaca').testo;
  assert.ok(!t.includes('<script') && !t.includes('javascript:') && t.includes('Uno &amp; due'));
  assert.equal(sicuro('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
});

test('pagina completa: titolo, indirizzo principale; necrologi e pagine personali fuori da Google', () => {
  const f = paginaHtml(modello, trova('/farmacie'), pagine);
  assert.match(f, /<title>Farmacia di turno oggi ad Aprilia - Aprilia Live<\/title>/);
  assert.match(f, /<link rel="canonical" href="https:\/\/aprilialive\.it\/farmacie">/);
  assert.equal(f.match(/rel="canonical"/g).length, 1); // quello di app/index.html è stato sostituito
  assert.equal(f.match(/<title>/g).length, 1);
  assert.equal(f.match(/name="description"/g).length, 1);
  assert.ok(!f.includes('noindex'));
  const mappa = mappaDelSito(pagine);
  assert.ok(mappa.includes('<loc>https://aprilialive.it/rifiuti/zona-1</loc>'));
  for (const via of ['/necrologi', '/cerca', '/salvate', '/impostazioni']) {
    assert.match(paginaHtml(modello, trova(via), pagine), /name="robots" content="noindex"/);
    assert.ok(!mappa.includes(`${via}<`));
  }
  assert.equal(trova('/necrologi').testo, ''); // nessun nome scritto nella pagina
});

test('titolo e descrizione scritti dal pannello: valgono nella pagina e nell\'app, le zone dei rifiuti tengono i loro', () => {
  const scritte = { rifiuti: { titolo: 'Rifiuti "Aprilia"', descrizione: 'Nuova' } }, tutte = tutteLePagine(DATI, QUANDO, scritte), cerca = (via) => tutte.find((x) => x.via === via);
  const f = paginaHtml(modello, cerca('/rifiuti'), tutte, scritte);
  assert.match(f, /<title>Rifiuti &quot;Aprilia&quot; - Aprilia Live<\/title>/);
  assert.match(f, /name="description" content="Nuova"/);
  assert.ok(f.includes('<meta name="al-titoli" content="{&quot;rifiuti&quot;:&quot;Rifiuti \\&quot;Aprilia\\&quot;&quot;}">'));
  assert.match(cerca('/rifiuti/zona-2').titolo, /zona 2/);
  assert.ok(!paginaHtml(modello, trova('/rifiuti'), pagine).includes('al-titoli'));
});

const dati = (via) => JSON.parse(paginaHtml(modello, trova(via), pagine).match(/ld\+json">(.*?)<\/script>/)[1]);
test('dati strutturati: nome e logo nella pagina iniziale, il percorso nelle altre', () => {
  assert.deepEqual(dati('/')['@graph'].map((x) => x['@type']), ['WebSite', 'Organization']);
  assert.deepEqual(dati('/farmacie').itemListElement.map((x) => [x.position, x.name, x.item]), [[1, 'Aprilia Live', 'https://aprilialive.it/'], [2, 'Farmacie', 'https://aprilialive.it/farmacie']]);
  assert.deepEqual(dati('/rifiuti/zona-3').itemListElement.map((x) => x.item), ['https://aprilialive.it/', 'https://aprilialive.it/rifiuti', 'https://aprilialive.it/rifiuti/zona-3']);
  assert.ok(!paginaHtml(modello, trova('/necrologi'), pagine).includes('ld+json'));
});

test('mappa del sito: la data cambia solo se cambia il testo della pagina', () => {
  const ore = (h) => new Date(`2026-12-24T${h}:00:00Z`), storie = DATI.notizie.storie;
  const altra = { titolo: 'Seconda', link: 'https://esempio.it/2', fonte: 'x', categoria: 'cronaca', data: '2026-12-24T09:00:00Z' };
  const con = (...s) => tutteLePagine({ ...DATI, notizie: { ...DATI.notizie, storie: s } }, QUANDO);
  const a = dateDellePagine(con(storie[0], altra), {}, ore(11)); // la prima volta
  assert.equal(a['/privacy'].data, '2026-12-24T11:00:00Z');
  const b = dateDellePagine(con(altra, storie[0]), a, ore(12)); // stesse notizie in un altro ordine
  assert.deepEqual(b, a);
  const c = dateDellePagine(con(storie[0]), b, ore(13)); // una notizia in meno
  assert.equal(c['/notizie/cronaca'].data, '2026-12-24T13:00:00Z');
  assert.equal(c['/privacy'].data, '2026-12-24T11:00:00Z');
  assert.match(mappaDelSito(pagine, c), /cronaca<\/loc><lastmod>2026-12-24T13:00:00Z<\/lastmod>/);
  assert.ok(!('/necrologi' in c));
  // stato non leggibile: nessuna data inventata, nemmeno al giro dopo, finché la pagina non cambia
  const d = dateDellePagine(con(storie[0]), null, ore(14));
  assert.equal(d['/privacy'].data, null);
  assert.equal(dateDellePagine(con(storie[0]), d, ore(15))['/privacy'].data, null);
  assert.ok(!mappaDelSito(pagine, d).includes('lastmod'));
});

test('mappa del sito: una categoria senza notizie non si propone e non ha collegamenti', () => {
  const tutte = tutteLePagine({ ...DATI, notizie: { ...DATI.notizie, categorie: { ordine: ['cronaca', 'sport'], nomi: { cronaca: 'Cronaca', sport: 'Sport' } } } }, QUANDO);
  assert.ok(mappaDelSito(tutte).includes('/notizie/cronaca<') && !mappaDelSito(tutte).includes('/notizie/sport<'));
  const n = tutte.find((x) => x.via === '/notizie').testo;
  assert.ok(n.includes('href="/notizie/cronaca"') && !n.includes('/notizie/sport'));
});

test('stato dell\'ultima pubblicazione: 404 vuoto, errori null dopo tre tentativi', async () => {
  let volte = 0;
  assert.deepEqual(await statoPubblicato(async () => ({ status: 404, ok: false })), {});
  assert.deepEqual(await statoPubblicato(async () => ({ status: 200, ok: true, json: async () => ({ '/': {} }) })), { '/': {} });
  assert.equal(await statoPubblicato(async () => { volte++; throw new Error('rete'); }), null);
  assert.equal(volte, 3);
});

test('icona per Google: PNG quadrato con lato multiplo di 48, dichiarato nella pagina, e favicon.ico fatto da lui', () => {
  const png = readFileSync(new URL('../icone/favicon.png', import.meta.url)), lato = png.readUInt32BE(16), ico = icoDaPng(png);
  assert.ok(lato === png.readUInt32BE(20) && lato >= 48 && lato % 48 === 0);
  assert.deepEqual(modello.match(/<link rel="icon"[^>]*>/g), ['<link rel="icon" href="icone/favicon.png" type="image/png" sizes="192x192">']);
  assert.deepEqual([ico.readUInt16LE(2), ico.readUInt16LE(4), ico[6], ico.readUInt32LE(14), ico.length], [1, 1, lato, png.length, png.length + 22]);
});

test('pagine per computer già disegnate: menù, contenuto e testi dei giornali senza codice', () => {
  const casa = paginaComputer(DATI, '/'), f = paginaHtml(modello, trova('/'), pagine, {}, casa);
  assert.match(casa, /^<template id="pagina-sito" data-fascia="home"><header id="pc-testa">.*Cosa ti serve oggi ad Aprilia\?.*<\/template>$/s);
  assert.ok(!casa.includes('<script') && !casa.includes('javascript:') && casa.includes('Uno &amp; due'));
  assert.ok(f.indexOf('<template') > f.indexOf('testo-pagina"') && f.indexOf('<template') < f.indexOf("getElementById('pagina-sito')")); // lo script che la mostra viene dopo
  assert.equal(globalThis.document, undefined); // la pagina finta non resta in giro
  assert.match(paginaComputer(DATI, '/notizie/cronaca'), /href="\/notizie\/cronaca" class="pc-pillola" aria-current="page"/);
  for (const x of pagine) assert.match(paginaComputer(DATI, x.via), /class="pc-corpo"/, x.via);
});

test('pagine per computer: i nomi dei necrologi non si scrivono mai', () => {
  const leggi = (n) => JSON.parse(readFileSync(new URL(`../../dati/${n}.json`, import.meta.url), 'utf8')), necrologi = leggi('necrologi');
  const nomi = necrologi.annunci.map((a) => a.nome), quando = { ...DATI, necrologi };
  assert.ok(nomi.length);
  for (const via of ['/', '/necrologi', '/cerca']) { const pagina = paginaComputer(quando, via); assert.ok(!nomi.some((n) => pagina.includes(n)), via); }
});

test('sito e app partono dalla stessa misura dello schermo', () => {
  assert.deepEqual([...new Set([...modello.matchAll(/min-width: ([\d.]+)px/g)].map((x) => x[1]))], ['970']);
  assert.ok(!/1024px/.test(modello));
});

test('link condivisi: ogni sezione ha la sua immagine e testi corti, quelli per Google non cambiano', () => {
  const tutte = tutteLePagine(DATI, QUANDO), html = (via) => paginaHtml(modello, tutte.find((x) => x.via === via), tutte);
  const vie = ['/farmacie', '/meteo', '/carburanti', '/rifiuti', '/trasporti', '/notizie', '/numeri-utili', '/necrologi'];
  const immagini = vie.map((via) => html(via).match(/property="og:image" content="https:\/\/aprilialive\.it(\/[^"]+)"/)[1]);
  assert.equal(new Set(immagini).size, vie.length);
  for (const x of immagini) assert.ok(existsSync(new URL(`..${x}`, import.meta.url)), x);
  assert.match(html('/farmacie'), /property="og:title" content="Farmacia di turno ad Aprilia"/);
  assert.match(html('/farmacie'), /<title>Farmacia di turno oggi ad Aprilia - Aprilia Live<\/title>/);
  assert.match(html('/rifiuti/zona-1'), /property="og:title" content="Calendario rifiuti Aprilia, zona 1"/);
  assert.match(html('/'), /icone\/condividi\.png/);
});
