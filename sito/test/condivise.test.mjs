// Prove delle notizie condivise: npm test --prefix sito
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { notizieCondivise, paginaNotizia, generaCondivise } from '../condivise.mjs';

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
  assert.match(html, /og:description" content="Da Giornale · Condivisa con Aprilia Live"/);
  assert.match(html, /og:image" content="https:\/\/aprilialive\.it\/n\/a1\.jpg"/);
  assert.match(html, /href="https:\/\/giornale\.test\/a1">Leggi l'articolo su Giornale/);
  assert.match(html, /noindex/);
  // si conta l'apertura del link, ma non se le statistiche sono spente
  const apri = (impostazioni, admin = null) => { const mandati = []; new Function('location', 'document', 'localStorage', 'navigator', html.match(/<script>([\s\S]*)<\/script>/)[1])({ replace() {} }, { referrer: 'https://l.facebook.com/x?y=1', querySelector: () => ({ href: '' }) }, { getItem: (k) => (k === 'al_impostazioni' ? impostazioni : admin) }, { userAgent: '', sendBeacon: (_, d) => mandati.push(JSON.parse(d)) }); return mandati; };
  assert.deepEqual(apri(null), [{ condivisa: 'a1', da: 'l.facebook.com' }]);
  assert.deepEqual([apri('{"conteggio":false}'), apri(null, 'true')], [[], []]);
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
