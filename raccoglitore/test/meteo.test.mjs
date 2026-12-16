import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizzaMeteo, indirizzoMeteo, scaricaMeteo } from '../src/meteo.mjs';

const risposta = JSON.parse(await readFile(new URL('./fixture/open-meteo.json', import.meta.url), 'utf8')); // risposta vera di Open-Meteo del 16/12/2026
const ADESSO = new Date('2026-12-16T15:20:00Z');

test('l\'indirizzo chiede Aprilia, ora italiana, 5 giorni', () => {
  const u = new URL(indirizzoMeteo());
  assert.equal(u.hostname, 'api.open-meteo.com');
  assert.equal(u.searchParams.get('timezone'), 'Europe/Rome');
  assert.equal(u.searchParams.get('forecast_days'), '5');
  assert.ok(Math.abs(Number(u.searchParams.get('latitude')) - 41.59) < 0.1);
});

test('dalla risposta vera esce un meteo completo', () => {
  const m = normalizzaMeteo(risposta, ADESSO);
  assert.equal(m.aggiornato, '2026-12-16T15:20:00.000Z');
  assert.equal(m.oraLocale, risposta.current.time);
  assert.equal(m.adesso.temp, Math.round(risposta.current.temperature_2m));
  assert.equal(typeof m.adesso.codice, 'number');
  assert.equal(m.giorni.length, 5);
  assert.ok(m.giorni.every((g) => g.min <= g.max));
  assert.equal(m.ore.length, 5);
  assert.ok(m.ore.every((o) => o.ora > m.oraLocale), 'le fasce orarie sono tutte nel futuro');
  assert.equal(m.fonte.nome, 'Open-Meteo.com');
});

test('le fasce orarie vanno di 2 ore in 2 ore', () => {
  const m = normalizzaMeteo(risposta, ADESSO);
  const ore = m.ore.map((o) => Number(o.ora.slice(11, 13)));
  for (let i = 1; i < ore.length; i++) assert.equal((ore[i] - ore[i - 1] + 24) % 24, 2);
});

test('risposte incomplete: niente meteo a metà', () => {
  assert.equal(normalizzaMeteo(null), null);
  assert.equal(normalizzaMeteo({}), null);
  assert.equal(normalizzaMeteo({ ...risposta, current: { ...risposta.current, temperature_2m: null } }), null);
  assert.equal(normalizzaMeteo({ ...risposta, daily: { time: [] } }), null);
});

test('un errore del servizio non produce un file', async () => {
  await assert.rejects(scaricaMeteo({ fetchFn: async () => ({ ok: false, status: 503 }) }), /503/);
  await assert.rejects(scaricaMeteo({ fetchFn: async () => ({ ok: true, json: async () => ({ current: {} }) }) }), /incompleta/);
  const m = await scaricaMeteo({ fetchFn: async () => ({ ok: true, json: async () => risposta }), adesso: ADESSO });
  assert.equal(m.giorni.length, 5);
});
