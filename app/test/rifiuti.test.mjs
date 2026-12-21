import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rifiutiValidi, tipoDelGiorno, tipoUsuale, prossimiGiorni, avvisoFeste, riassuntoMenu, ultimoGiorno, giorniZona, prossimoPerTipo, titoloGruppo, dateDelTipo, lunediDi, oggiIso, dataEstesa, ZONE } from '../js/rifiuti.js';

const dati = JSON.parse(readFileSync(new URL('../../dati/rifiuti.json', import.meta.url), 'utf8')); // il file vero

test('il file dei rifiuti è valido e ha le 6 zone', () => {
  assert.ok(rifiutiValidi(dati));
  assert.equal(ZONE.length, 6);
  for (let z = 1; z <= 6; z++) assert.ok(giorniZona(dati, z), `zona ${z}`);
  assert.equal(rifiutiValidi(null), false);
  assert.equal(rifiutiValidi({}), false);
});

test('giorno noto, giorno sconosciuto', () => {
  const g = ultimoGiorno(dati, 4);
  assert.match(g, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(tipoDelGiorno(dati, 4, g) !== null);
  assert.equal(tipoDelGiorno(dati, 4, '2020-01-01'), null, 'mai inventare un giorno fuori calendario');
  assert.equal(tipoDelGiorno(dati, 4, '2099-01-01'), null);
});

test('prossimi giorni: si fermano dove finiscono i dati', () => {
  const g = prossimiGiorni(dati, 4, '2026-12-21', 8);
  assert.equal(g.length, 8);
  assert.equal(g[0].data, '2026-12-21');
  const fine = ultimoGiorno(dati, 4);
  const ultimi = prossimiGiorni(dati, 4, fine, 8);
  assert.equal(ultimi.length, 1);
  assert.deepEqual(prossimiGiorni(dati, 4, '2099-01-01', 8), []);
});

test('feste: si vede quando il giorno cambia rispetto al solito', () => {
  const natale = prossimiGiorni(dati, 4, '2026-12-21', 8).find((x) => x.data === '2026-12-25');
  assert.ok(natale);
  assert.equal(tipoUsuale(dati, 4, '2026-12-25'), 'O', 'di venerdì di solito organico');
  assert.match(avvisoFeste(dati, 4, '2026-12-21') ?? '', /25 dicembre/);
});

test('riassunto per il menù', () => {
  const r = riassuntoMenu(dati, 4, '2026-12-21');
  assert.ok(r && /^Oggi /.test(r.testo));
  assert.equal(riassuntoMenu(dati, 4, '2099-01-01'), null);
});

test('date in italiano e giorno di oggi in ora italiana', () => {
  assert.equal(dataEstesa('2026-12-21'), 'lunedì 21 dicembre');
  assert.equal(oggiIso(new Date('2026-12-21T23:30:00Z')), '2026-12-22', 'dopo mezzanotte italiana è già domani');
});

test('settimane: lunedì e titoli dei gruppi', () => {
  assert.equal(lunediDi('2026-12-27'), '2026-12-21', 'la domenica è l\'ultimo giorno della settimana');
  assert.equal(titoloGruppo('2026-12-23', '2026-12-27', true), 'Da oggi a domenica 27 dicembre');
  assert.equal(titoloGruppo('2026-12-21', '2026-12-23', true), 'Da oggi al 23 dicembre');
  assert.equal(titoloGruppo('2026-12-28', '2027-01-03', false), 'Dal 28 dicembre al 3 gennaio');
});

test('per rifiuto: la prossima volta di ognuno, in ordine', () => {
  const p = prossimoPerTipo(dati, 4, '2026-12-21');
  assert.equal(p.length, 5);
  assert.equal(p[0].tipo, 'O'); assert.equal(p[0].giorni, 0, 'oggi si ritira l\'organico');
  for (const x of p) assert.equal(dati.zone['4'].giorni[x.data], x.tipo);
  assert.deepEqual(p.map((x) => x.data), [...p.map((x) => x.data)].sort());
  assert.deepEqual(prossimoPerTipo(dati, 4, '2099-01-01'), []);
});

test('filtro per un solo rifiuto: solo quel rifiuto, in ordine, dentro il calendario', () => {
  const d = dateDelTipo(dati, 4, '2026-12-21', 'O', 5);
  assert.equal(d.length, 5);
  assert.equal(d[0].data, '2026-12-21'); assert.equal(d[0].giorni, 0);
  for (const x of d) assert.equal(dati.zone['4'].giorni[x.data], 'O');
  assert.deepEqual(dateDelTipo(dati, 4, '2099-01-01', 'O'), []);
});
