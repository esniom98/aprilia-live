import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rifiutiValidi, tipoDelGiorno, tipoUsuale, prossimiGiorni, avvisoFeste, riassuntoMenu, ultimoGiorno, giorniZona, dateDelTipo, oggiIso, dataEstesa, ZONE } from '../js/rifiuti.js';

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

test('filtro per un solo rifiuto: solo quel rifiuto, in ordine, dentro il calendario', () => {
  const d = dateDelTipo(dati, 4, '2026-12-21', 'O', 5);
  assert.equal(d.length, 5);
  assert.equal(d[0].data, '2026-12-21'); assert.equal(d[0].giorni, 0);
  for (const x of d) assert.equal(dati.zone['4'].giorni[x.data], 'O');
  assert.deepEqual(dateDelTipo(dati, 4, '2099-01-01', 'O'), []);
});

test('doveVa ed esempi sotto "Domani": contenitore, prossimo ritiro, oggetti di un tipo', async () => {
  const { doveVa, ESEMPI, TIPI, oggettiDelTipo } = await import('../js/rifiuti.js');
  const rifiuti = { aggiornato: '2026-12-28T00:00:00Z', zone: { 1: { giorni: { '2026-12-28': 'C', '2026-12-29': 'PM' } } } };
  assert.equal(doveVa({ dove: ['PM'] }, rifiuti, 1, '2026-12-28'), 'Plastica e metalli, si ritira domani');
  assert.equal(doveVa({ dove: ['PM'] }, null, null, '2026-12-28'), 'Plastica e metalli');
  assert.equal(doveVa({ dove: ['Ecocentro, via Portogallo'] }, rifiuti, 1, '2026-12-28'), 'Ecocentro, via Portogallo');
  assert.deepEqual(TIPI.filter((t) => !ESEMPI[t]?.length), []);
  assert.deepEqual(oggettiDelTipo({ voci: [{ nome: 'Pane', dove: ['O'] }, { nome: 'Lattine', dove: ['PM'] }] }, 'O').map((v) => v.nome), ['Pane']);
});
