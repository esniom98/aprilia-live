import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, cp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiRisultatiGoogle, scopriSiti } from '../src/scopri-siti.mjs';

const radiceVera = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const item = (titolo, fonte, url, n) => `<item><title>${titolo} - ${fonte}</title><link>https://news.google.com/rss/articles/${n}</link><pubDate>Mon, 14 Dec 2026 08:00:00 GMT</pubDate><description>x</description><source url="${url}">${fonte}</source></item>`;
const google = `<?xml version="1.0"?><rss version="2.0"><channel>${[
  item('Aprilia, arrestato un uomo per furto', 'Il Faro Online', 'https://www.ilfaroonline.it', 1),
  item('Aprilia, incendio in una fabbrica', 'Il Faro Online', 'https://www.ilfaroonline.it', 2),
  item('Aprilia, il sindaco incontra i cittadini', 'Aprilia News', 'https://www.aprilianews.it', 3),
  item('Aprilia RS 660, nuova versione al MotoGP', 'MotoSito', 'https://www.motosito.it', 4),
  item('Aprilia RS 660 sul podio', 'MotoSito', 'https://www.motosito.it', 5),
  item('Aprilia, scuola chiusa per allerta meteo', 'Sito Ignorato', 'https://www.ignorato.it', 6),
  item('Aprilia, nuova rotatoria sulla Pontina', 'Sito Ignorato', 'https://www.ignorato.it', 7),
  item('Aprilia, caso isolato', 'Sito Singolo', 'https://www.singolo.it', 8)
].join('')}</channel></rss>`;

test('legge i risultati di Google News con la testata di origine', () => {
  const r = leggiRisultatiGoogle(google);
  assert.equal(r.length, 8);
  assert.equal(r[0].titolo, 'Aprilia, arrestato un uomo per furto');
  assert.equal(r[0].fonteNome, 'Il Faro Online');
});

test('suggerisce solo siti nuovi, sulla città, con almeno 2 notizie, e trova il feed', async () => {
  const radice = await mkdtemp(path.join(tmpdir(), 'scopri-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  await writeFile(path.join(radice, 'dati', 'config', 'siti-ignorati.json'), JSON.stringify({ domini: ['ignorato.it'] }));
  const fetchFn = async (url) => {
    if (url.startsWith('https://news.google.com/rss/search')) return { ok: true, status: 200, text: async () => google };
    if (url === 'https://www.ilfaroonline.it') return { ok: true, status: 200, text: async () => '<link rel="alternate" type="application/rss+xml" href="/rss.xml">' };
    return { ok: false, status: 404, text: async () => '' };
  };
  const r = await scopriSiti({ radice, fetchFn });
  const domini = r.suggerimenti.map((s) => s.dominio);
  assert.deepEqual(domini, ['ilfaroonline.it']); // non: aprilianews (già in uso), motosito (moto), ignorato.it, singolo.it (1 sola notizia)
  assert.equal(r.suggerimenti[0].feed, 'https://www.ilfaroonline.it/rss.xml');
  assert.equal(r.suggerimenti[0].notizie, 2); // la stessa notizia trovata da più ricerche conta una volta
  const file = JSON.parse(await readFile(path.join(radice, 'dati', 'suggerimenti-siti.json'), 'utf8'));
  assert.equal(file.suggerimenti.length, 1);
  await rm(radice, { recursive: true });
});
