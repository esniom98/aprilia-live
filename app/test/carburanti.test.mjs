import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carburantiValidi, carburantiRecenti, quandoLetti, classifica, piuVicini, fascia, risparmio, linkPortami, CENTRO } from '../js/carburanti.js';
import { inquadraPrecisa, allarga, pixel } from '../js/mappa.js';
import { BORDI_MAPPA } from '../js/pc-pezzi.js';

const p = (prezzo, data = '2026-12-26') => ({ prezzo, self: true, data });
const d = { estrazione: '2026-12-27', distributori: [
  { id: '1', nome: 'B', indirizzo: 'x', lat: 41.6, lon: 12.65, prezzi: { benzina: p(1.85) } },
  { id: '2', nome: 'A', indirizzo: 'y', lat: 41.5, lon: 12.6, prezzi: { benzina: p(1.8), gpl: p(0.8) } },
  { id: '3', nome: 'C', indirizzo: 'z', nascosto: true, prezzi: { benzina: p(1.5) } },
  { id: '4', nome: 'D', indirizzo: 'w', prezzi: { benzina: p(1.9) } }] };

test('classifica dal più economico, senza i nascosti; i più vicini solo con la posizione', () => {
  assert.deepEqual(classifica(d, 'benzina').map((x) => x.id), ['2', '1', '4']);
  assert.deepEqual(classifica(d, 'gpl').map((x) => x.id), ['2']);
  assert.deepEqual(piuVicini(classifica(d, 'benzina', CENTRO)).map((x) => x.id), ['1', '2']);
});

test('fasce e risparmio', () => {
  const e = classifica(d, 'benzina');
  assert.deepEqual(e.map((x) => fascia(x.prezzo, e)), ['basso', 'medio', 'alto']);
  assert.equal(risparmio(1.8, e, 'benzina'), 5);
  assert.equal(risparmio(1.8, e, 'metano'), 0);
});

test('prezzi vecchi non si mostrano; il file pubblicato è valido', () => {
  assert.equal(carburantiRecenti(d, '2026-12-30'), true);
  assert.equal(carburantiRecenti(d, '2026-12-31'), false);
  assert.ok(carburantiValidi(JSON.parse(readFileSync(new URL('../../dati/carburanti.json', import.meta.url), 'utf8'))));
});

test('Portami lì: con le coordinate va al punto, senza cerca l\'indirizzo', () => {
  assert.match(linkPortami(d.distributori[0]), /destination=41\.6,12\.65$/);
  assert.match(linkPortami(d.distributori[3]), /query=D%20w/);
});

test('la mappa del computer mostra tutti i punti dentro il riquadro, tasti esclusi', () => {
  const punti = [{ lat: 41.523, lon: 12.703 }, { lat: 41.647, lon: 12.657 }, { lat: 41.62, lon: 12.564 }, { lat: 41.539, lon: 12.732 }];
  for (const [l, a] of [[1242, 786], [451, 516], [648, 353]]) {
    const { centro, zoom } = inquadraPrecisa(punti, l, a, BORDI_MAPPA), c = pixel(centro, zoom);
    for (const p of punti) {
      const q = pixel(p, zoom), x = q.x - c.x + l / 2, y = q.y - c.y + a / 2;
      assert.ok(x > BORDI_MAPPA.sx - 1 && x < l - BORDI_MAPPA.dx + 1 && y > BORDI_MAPPA.su - 1 && y < a - BORDI_MAPPA.giu + 1, `${l}x${a}: ${x}, ${y}`);
    }
  }
});

test('i segnaposto vicini si allontanano, quelli lontani restano fermi', () => {
  const q = allarga([{ x: 100, y: 100 }, { x: 104, y: 100 }, { x: 100, y: 100 }, { x: 400, y: 400 }], 36);
  assert.deepEqual(q[3], { x: 400, y: 400 });
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) assert.ok(Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y) > 34);
});

test('con la lettura in tempo reale conta quella, e si scrive l\'ora di Roma', () => {
  const v = { ...d, vivo: '2026-12-30T18:00:00.000Z' };
  assert.equal(carburantiRecenti(v, '2027-01-02'), true);
  assert.equal(quandoLetti(v), 'Prezzi letti il 30 dicembre alle 19:00');
  assert.equal(quandoLetti(d), 'Prezzi in vigore alle 8 del 27 dicembre');
});
