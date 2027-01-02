// Prove delle notizie condivise: npm test --prefix sito
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { notizieCondivise, paginaNotizia, generaCondivise, indirizziIcona, preparaIcona } from '../condivise.mjs';

const nota = (id, altro = {}) => ({ id, titolo: `Notizia ${id}`, link: `https://giornale.test/${id}`, fonte: 'Giornale', data: '2026-12-28T10:00:00Z', ...altro });

test('le notizie nascoste dal pannello e i link non sicuri non hanno una pagina', () => {
  const articoli = [nota('a1'), nota('b2'), nota('c3'), nota('d4', { link: 'javascript:alert(1)' }), nota('../e5')];
  const correzioni = { notizie: { b2: { nascondi: true }, c3: { nascondiStoria: true } } };
  assert.deepEqual(notizieCondivise({ archivio: { articoli }, correzioni }).map((x) => x.id), ['a1']);
});

test('la pagina: titolo, giornale, collegamento all\'articolo, fuori da Google e senza codice dei giornali', () => {
  const [x] = notizieCondivise({ archivio: { articoli: [nota('a1', { titolo: 'Strada <script>chiusa' })] } });
  const html = paginaNotizia(x, '/n/a1.jpg');
  assert.ok(!html.includes('<script>chiusa'));
  assert.match(html, /location\.replace\(/); // apre subito l'articolo
  assert.ok(!/installa|http-equiv/i.test(html));
  assert.match(html, /og:description" content="Articolo di Giornale, condiviso con l&#39;app Aprilia Live"/);
  assert.match(html, /og:image" content="https:\/\/aprilialive\.it\/n\/a1\.jpg"/);
  assert.match(html, /href="https:\/\/giornale\.test\/a1">Leggi l'articolo su Giornale/);
  assert.match(html, /noindex/);
});

test('il link condiviso si conta prima di aprire il giornale, ma non per chi ha spento le statistiche, l\'admin e i programmi', () => {
  const script = paginaNotizia(notizieCondivise({ archivio: { articoli: [nota('a1')] } })[0], '/n/a1.jpg').match(/<script>([^]*)<\/script>/)[1];
  const apre = (memoria = {}, n = {}) => {
    const fatti = [], navigator = { userAgent: 'Mozilla/5.0 (iPhone)', sendBeacon: (dove, corpo) => fatti.push(corpo), ...n };
    new Function('navigator', 'localStorage', 'location', 'document', script)(navigator, { getItem: (k) => memoria[k] ?? null }, { pathname: '/n/a1', replace: (x) => fatti.push(x) }, { querySelector: () => ({ href: 'giornale' }) });
    return fatti;
  };
  assert.deepEqual(apre(), ['{"condivisa":"a1"}', 'giornale']);
  for (const no of [apre({ al_impostazioni: '{"conteggio":false}' }), apre({ al_pannello: 'true' }), apre({}, { userAgent: 'Googlebot/2.1' }), apre({}, { doNotTrack: '1' }), apre({}, { sendBeacon: undefined })]) assert.deepEqual(no, ['giornale']);
});
test('immagini 1200x630 con e senza foto, rifatte solo se servono; senza sharp la pagina c\'è lo stesso', async () => {
  const uscita = await mkdtemp(join(tmpdir(), 'sito-')), cartella = await mkdtemp(join(tmpdir(), 'cache-'));
  const foto = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#ff0000' } }).jpeg().toBuffer();
  let scaricate = 0;
  const scarica = async (url) => { scaricate++; if (url.includes('rotta')) throw new Error('404'); return foto; };
  const dati = { archivio: { articoli: [nota('a1', { immagine: 'https://foto.test/1.jpg' }), nota('b2'), nota('c3', { immagine: 'https://foto.test/rotta.jpg' })] } };
  assert.deepEqual(await generaCondivise(uscita, dati, { sharp, cartella, scarica }), { pagine: 3, nuove: 3 });
  const immagini = (await readdir(join(uscita, 'n'))).filter((f) => f.endsWith('.jpg'));
  assert.equal(immagini.length, 3);
  for (const f of immagini) { const m = await sharp(join(uscita, 'n', f)).metadata(); assert.deepEqual([m.width, m.height], [1200, 630]); }
  scaricate = 0;
  assert.equal((await generaCondivise(uscita, dati, { sharp, cartella, scarica })).nuove, 0);
  assert.equal(scaricate, 1); // solo la foto rotta si riprova
  const vuota = await mkdtemp(join(tmpdir(), 'cache-'));
  await generaCondivise(uscita, dati, { sharp: null, cartella: vuota, scarica });
  assert.match(await readFile(join(uscita, 'n', 'a1.html'), 'utf8'), /icone\/link\/notizie\.jpg/);
});

test('icone dei giornali: si cercano sul loro sito, si tengono da parte e se arrivano dopo l\'immagine si rifà', async () => {
  const html = '<link rel="stylesheet" href="/a.css"><link rel="icon" href="/p.png" sizes="32x32"><link rel="icon" href="https://cdn.test/g.png?a=1&amp;b=2" sizes="192x192"><link rel="apple-touch-icon" href="t.png"><link rel="icon" href="javascript:alert(1)">';
  assert.deepEqual(indirizziIcona(html, 'https://giornale.test'), ['https://cdn.test/g.png?a=1&b=2', 'https://giornale.test/t.png', 'https://giornale.test/p.png', 'https://giornale.test/apple-touch-icon.png', 'https://giornale.test/favicon.ico']);
  const quadro = (lato, background) => sharp({ create: { width: lato, height: lato, channels: 4, background } }).png().toBuffer();
  await assert.rejects(preparaIcona(sharp, await quadro(32, '#ff0000')), /piccola/);
  const m = await sharp(await preparaIcona(sharp, await quadro(64, '#ffffff'))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([m.info.width, m.info.height], [88, 88]);
  assert.ok(m.data[(44 * 88 + 4) * 4] < 40, 'un\'icona bianca sta su un quadratino blu');
  const uscita = await mkdtemp(join(tmpdir(), 'sito-')), cartella = await mkdtemp(join(tmpdir(), 'cache-'));
  const dati = { archivio: { articoli: [nota('a1', { fonteId: 'giornale' })] } };
  let pronta = false;
  const scarica = async (url) => { if (!pronta || !url.endsWith('/favicon.ico')) throw new Error('404'); return quadro(64, '#ff0000'); };
  assert.equal((await generaCondivise(uscita, dati, { sharp, cartella, scarica })).nuove, 1);
  pronta = true;
  assert.equal((await generaCondivise(uscita, dati, { sharp, cartella, scarica })).nuove, 1);
  assert.ok((await readdir(cartella)).includes('icona-giornale.png'));
  assert.equal((await generaCondivise(uscita, dati, { sharp, cartella, scarica: async () => { throw new Error('non serve'); } })).nuove, 0);
});
