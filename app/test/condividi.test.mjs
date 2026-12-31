// "Condividi l'app" e la pagina /app: il messaggio, l'anteprima in chat e il vecchio indirizzo /scarica (docs/APP-ANDROID.md, sezione 2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INVITO, messaggioPagina, PAGINE_DA_CONDIVIDERE } from '../js/viste-condividi.js';
import { APK_FILE } from '../js/config.js';
import { dataDiOggi } from '../js/viste-menu.js';
import { anteprima } from '../../sito/anteprime.mjs';
import { genera } from '../../sito/genera.mjs';

const app = new URL('../', import.meta.url);

test('il messaggio finisce con il link alla pagina dell\'app', () => {
  assert.match(INVITO.text, /\nhttps:\/\/aprilialive\.it\/app$/);
});

test('l\'anteprima in chat ha la sua immagine, e il file dell\'app c\'è', () => {
  const pagina = readFileSync(new URL('app/index.html', app), 'utf8');
  const immagine = /og:image" content="https:\/\/aprilialive\.it\/([^"]+)"/.exec(pagina)[1];
  assert.ok(existsSync(new URL(immagine, app)));
  assert.ok(existsSync(new URL(APK_FILE, app)));
});

test('sul sito /scarica porta a /app, anche per il file APK', async () => {
  const uscita = mkdtempSync(join(tmpdir(), 'sito-'));
  await genera(uscita);
  assert.ok(existsSync(join(uscita, 'app/index.html')));
  const rinvii = readFileSync(join(uscita, '_redirects'), 'utf8');
  assert.match(rinvii, /^\/scarica \/app\/ 302$/m);
  assert.match(rinvii, /^\/scarica\/\* \/app\/:splat 302$/m);
  assert.doesNotMatch(rinvii, /^\/app/m); // altrimenti si gira in tondo
});

test('la data nel menù ha anche l\'anno, quello italiano', () => {
  assert.equal(dataDiOggi(new Date('2026-12-30T10:00:00Z')), 'Mercoledì 30 dicembre 2026');
  assert.equal(dataDiOggi(new Date('2026-12-31T23:30:00Z')), 'Venerdì 1 gennaio 2027');
});

test('ogni pagina si condivide con il suo link, che ha la sua immagine in chat', () => {
  assert.equal(messaggioPagina('oggi').text, 'https://aprilialive.it/meteo\n📲 App gratis: aprilialive.it/app');
  assert.match(messaggioPagina('home', 'top').text, /^https:\/\/aprilialive\.it\/notizie\n/);
  assert.match(messaggioPagina('home', 'sport').text, /^https:\/\/aprilialive\.it\/notizie\/sport\n/);
  for (const vista of PAGINE_DA_CONDIVIDERE) assert.ok(existsSync(new URL(`.${anteprima({ vista }).immagine}`, app)), vista);
});
