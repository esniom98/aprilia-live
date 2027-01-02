// Il sito per i browser vecchi (sito/vecchi.mjs): traduzione di stile e programma, e scelta fatta dalla pagina.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as babel from '@babel/core';
import { argomenti, scegliMisura, scegliColore, traduciStile, traduciProgramma, paginaPerTutti } from '../vecchi.mjs';

const app = (nome) => new URL(`../../app/${nome}`, import.meta.url);

test('misure: resta quella che vince sullo schermo', () => {
  const tv = [1920, 1080], piccolo = [1280, 720];
  assert.deepEqual(argomenti('a, calc(b + (c, d)), e'), ['a', 'calc(b + (c, d))', 'e']);
  assert.equal(scegliMisura('min(370px, 36vw)', tv), '370px');
  assert.equal(scegliMisura('clamp(24px, 4vw, 60px)', tv), '60px');
  assert.equal(scegliMisura('clamp(24px, 4vw, 60px)', piccolo), '4vw');
  assert.equal(scegliMisura('max(36px, var(--tocco) - 10px)', tv), '36px');
  assert.equal(scegliMisura('max(20px, var(--tocco) - 10px)', tv), 'calc(var(--tocco) - 10px)');
  assert.equal(scegliMisura('repeat(3, minmax(0, 1fr))', tv), 'repeat(3, minmax(0, 1fr))');
});

test('colori mescolati: una variabile sola per ogni mescola', () => {
  const mescole = [];
  assert.equal(scegliColore('linear-gradient(color-mix(in srgb, var(--accento) 32%, var(--sfondo)), red)', mescole), 'linear-gradient(var(--mescola-1), red)');
  assert.equal(scegliColore('color-mix(in srgb, var(--accento) 32%, var(--sfondo))', mescole), 'var(--mescola-1)');
  assert.deepEqual(mescole, [['--mescola-1', 'var(--accento)', 0.32, 'var(--sfondo)']]);
});

test('fogli di stile: non resta niente che un browser vecchio non capisce', async () => {
  for (const nome of ['stile.css', 'pc.css']) {
    const css = await traduciStile(await readFile(app(`css/${nome}`), 'utf8'), nome, []);
    const resto = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const cosa of [/color-mix\(/, /:is\(/, /@container/, /(?<![\w-])(min|max|clamp)\(/, /[{;]\s*(inset|padding-inline|padding-block|margin-inline|border-block)\s*:/]) assert.equal(resto.match(cosa)?.[0], undefined, nome);
  }
});

test('programma: un file solo, senza le parole nuove del linguaggio', async () => {
  const codice = await traduciProgramma(app('js/main.js').pathname);
  const nuove = [];
  babel.traverse(babel.parseSync(codice, { configFile: false, babelrc: false, sourceType: 'script' }), { enter({ node }) {
    if (/^Optional/.test(node.type) || /^\?\?|^(\|\||&&)=/.test(node.operator ?? '') || (node.type === 'CatchClause' && !node.param) || (node.type === 'ObjectExpression' && node.properties.some((x) => x.type === 'SpreadElement')) || (node.type === 'RegExpLiteral' && /\(\?<|\\p\{/.test(node.pattern))) nuove.push(node.type);
  } });
  assert.deepEqual(nuove, []);
  assert.ok(codice.includes('hasOwn')); // le funzioni che mancano ci sono
});

test('pagina: chi ha un browser nuovo usa i file di sempre', async () => {
  const html = paginaPerTutti(await readFile(app('index.html'), 'utf8'), 'abc');
  assert.match(html, /if \(!window\.VECCHIO\) import\(/);
  assert.match(html, /vecchi\/rimedi\.js\?abc/);
  assert.ok(html.indexOf('var VECCHIO') < html.indexOf('var SCHERMO_LARGO'));
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotMatch(script, /=>|\?\.|\blet\b|\bconst\b/, 'nella pagina solo istruzioni vecchie');
  assert.throws(() => paginaPerTutti(html.replace(/SCHERMO_LARGO/g, 'X'), 'abc'));
});
