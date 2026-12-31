// L'APK da scaricare e il sito devono andare d'accordo, altrimenti a chi ha l'APK non arriva l'icona nuova (docs/APP-ANDROID.md, sezione 4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { APK_NUMERO, APK_PER_TUTTI } from '../js/config.js';
import { serveApkNuovo } from '../js/aggiornamento.js';

const leggi = (nome) => readFileSync(new URL(`../../${nome}`, import.meta.url));
const valore = (nome) => new RegExp(`^${nome}=(.+)$`, 'm').exec(leggi('android/gradle.properties').toString())?.[1].trim();

test('il numero dell\'APK è lo stesso nel sito e nell\'app Android', () => {
  assert.equal(Number(valore('versioneCodice')), APK_NUMERO);
  assert.ok(APK_PER_TUTTI <= APK_NUMERO);
});

test('se l\'icona cambia serve un APK nuovo', () => {
  const impronta = createHash('sha256').update(leggi('app/icone/icona-maskable-512.png')).digest('hex').slice(0, 16);
  assert.equal(valore('improntaIcona'), impronta, 'Icona cambiata: segui la sezione 4 di docs/APP-ANDROID.md');
});

test('l\'invito va solo a chi ha un APK vecchio, una volta al giorno', () => {
  assert.equal(serveApkNuovo(0, 2, null, '2026-12-28'), false); // non è l'APK
  assert.equal(serveApkNuovo(2, 2, null, '2026-12-28'), false);
  assert.equal(serveApkNuovo(1, 2, null, '2026-12-28'), true);
  assert.equal(serveApkNuovo(1, 2, '2026-12-28 2', '2026-12-28'), false);
  assert.equal(serveApkNuovo(1, 3, '2026-12-28 2', '2026-12-28'), true); // un altro APK nello stesso giorno
  assert.equal(serveApkNuovo(1, 2, '2026-12-27 2', '2026-12-28'), true);
});
