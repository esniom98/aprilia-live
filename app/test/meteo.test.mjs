import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { descrizioneMeteo, meteoValido, nomeGiorno, oraDi, dataLocale, frasePerLettore, MINUTI_METEO_VECCHIO } from '../js/meteo.js';

const meteo = JSON.parse(readFileSync(new URL('../../dati/meteo.json', import.meta.url), 'utf8')); // il file vero scritto dal raccoglitore
const ORA = Date.parse(meteo.aggiornato);

test('descrizioni in italiano e luna di notte', () => {
  assert.deepEqual(descrizioneMeteo(0, true), { testo: 'Sereno', simbolo: '☀️' });
  assert.deepEqual(descrizioneMeteo(0, false), { testo: 'Sereno', simbolo: '🌙' });
  assert.equal(descrizioneMeteo(2).testo, 'Parzialmente nuvoloso');
  assert.equal(descrizioneMeteo(95).testo, 'Temporale');
  assert.equal(descrizioneMeteo(999).testo, 'Meteo'); // codice sconosciuto: niente errori
});

test('ogni codice dell\'archivio ha una descrizione', () => {
  const codici = [meteo.adesso.codice, ...meteo.ore.map((o) => o.codice), ...meteo.giorni.map((g) => g.codice)];
  for (const c of codici) assert.notEqual(descrizioneMeteo(c).testo, 'Meteo', `codice ${c}`);
});

test('il meteo vale solo se completo e recente', () => {
  assert.equal(meteoValido(meteo, ORA + 10 * 60000), true);
  assert.equal(meteoValido(meteo, ORA + (MINUTI_METEO_VECCHIO + 1) * 60000), false, 'troppo vecchio');
  assert.equal(meteoValido(meteo, ORA - 2 * 60000), true, 'orologio in ritardo di pochi minuti');
  assert.equal(meteoValido(meteo, ORA - 60 * 60000), false, 'data nel futuro');
  assert.equal(meteoValido(null), false);
  assert.equal(meteoValido({ ...meteo, giorni: [] }, ORA), false);
  assert.equal(meteoValido({ ...meteo, adesso: {} }, ORA), false);
  assert.equal(meteoValido({ ...meteo, aggiornato: 'ieri' }, ORA), false);
});

test('nomi dei giorni', () => {
  assert.equal(nomeGiorno('2026-12-16', '2026-12-16'), 'Oggi');
  assert.equal(nomeGiorno('2026-12-17', '2026-12-16'), 'Domani');
  assert.equal(nomeGiorno('2026-12-18', '2026-12-16'), 'Venerdì');
  assert.equal(nomeGiorno('2026-12-20', '2026-12-16'), 'Domenica');
  assert.equal(nomeGiorno('2027-01-01', '2026-12-31'), 'Domani'); // cambio d'anno
});

test('ore e data di Aprilia', () => {
  assert.equal(oraDi('2026-12-16T17:00'), '17:00');
  assert.equal(dataLocale({ oraLocale: '2026-12-16T16:15' }), '2026-12-16');
});

test('frase per il lettore di schermo', () => {
  const f = frasePerLettore(meteo);
  assert.match(f, /^Meteo ad Aprilia: -?\d+ gradi, /);
  assert.match(f, /Massima -?\d+, minima -?\d+\./);
});

import { livelloUv, livelloAria, direzioneVento } from '../js/meteo.js';
test('UV, aria e direzione del vento', () => {
  assert.equal(livelloUv(1.2).testo, 'Basso');
  assert.equal(livelloUv(6).testo, 'Alto');
  assert.equal(livelloUv(11).testo, 'Estremo');
  assert.equal(livelloUv(null), null);
  assert.equal(livelloAria(15).testo, 'Buona');
  assert.equal(livelloAria(55).testo, 'Moderata');
  assert.equal(livelloAria(120).testo, 'Molto scadente');
  assert.equal(livelloAria(undefined), null);
  assert.equal(direzioneVento(79).sigla, 'E');
  assert.equal(direzioneVento(359).sigla, 'N');
  assert.equal(direzioneVento(225).nome, 'Sud-Ovest');
  assert.equal(direzioneVento(null), null);
});

import { modelliUsati } from '../js/meteo.js';
test('modelli usati: solo quelli noti, nel loro ordine', () => {
  assert.deepEqual(modelliUsati({ modelli: ['icon_eu', 'sconosciuto', 'italia_meteo_arpae_icon_2i'] }), ['ICON-2I (ItaliaMeteo-Arpae)', 'ICON-EU (DWD)']);
  assert.deepEqual(modelliUsati({}), []);
  assert.deepEqual(modelliUsati(null), []);
});
