// Prove per le fonti aggiunte il 15/12 (Mondoreale e altri giornali della provincia).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pulisciPrefissoTitolo } from '../src/testo.mjs';
import { luogoPrincipale } from '../src/rilevanza.mjs';
import { ammessa, eAprilia } from '../src/omonimie.mjs';

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const leggi = async (f) => JSON.parse(await readFile(path.join(radice, 'dati', 'config', f), 'utf8'));
const rilevanza = await leggi('rilevanza.json');
const filtro = await leggi('filtro-aprilia.json');
const siti = await leggi('siti.json');
const luoghi = [...rilevanza.luogo.citta, ...rilevanza.luogo.altriComuni, ...rilevanza.luogo.comuniInizioTitolo];

test('titoli di Mondoreale: "LUOGO | titolo" diventa "Luogo, titolo", "ARGOMENTO | titolo" diventa "titolo"', () => {
  assert.equal(pulisciPrefissoTitolo('APRILIA | Deposito clandestino di esplosivi', luoghi), 'Aprilia, Deposito clandestino di esplosivi');
  assert.equal(pulisciPrefissoTitolo('MONTE SAN BIAGIO | Violenza di genere, arrestato un 34enne', luoghi), 'Monte San Biagio, Violenza di genere, arrestato un 34enne');
  assert.equal(pulisciPrefissoTitolo('RUNNING | Runforever Aprilia protagonista', luoghi), 'Runforever Aprilia protagonista');
  assert.equal(pulisciPrefissoTitolo('Aprilia, titolo normale | con barra', luoghi), 'Aprilia, titolo normale | con barra');
});

test('Mondoreale: entra la notizia di Aprilia, resta fuori quella di Latina che cita Aprilia', () => {
  const prova = (t) => {
    const a = { titolo: pulisciPrefissoTitolo(t, luoghi), sottotitolo: '', link: 'https://www.mondoreale.it/notizia' };
    return eAprilia(a, filtro) && ammessa(a, 'provincia', filtro, rilevanza.luogo, luogoPrincipale);
  };
  assert.equal(prova('APRILIA | Deposito clandestino di esplosivi in un’abitazione'), true);
  assert.equal(prova('LATINA | Rapine tra Latina e Aprilia, arrestati due giovani'), false);
  assert.equal(prova('FORMIA | Nuova chiesa a Gianola'), false);
});

test('le fonti nuove sono in siti.json, attive e prima di Google Notizie', () => {
  const ids = siti.map((s) => s.id);
  for (const id of ['mondoreale', 'latinanews', 'latinacorriere', 'laprovincialatina', 'ilclandestino', 'telegolfo', 'lunanotizie', 'news24it', 'gazzettinodelgolfo']) {
    const s = siti.find((x) => x.id === id);
    assert.ok(s?.attivo && s.soloAprilia === true && s.ambito === 'provincia', id);
    assert.ok(ids.indexOf(id) < ids.indexOf('googlenews'), id);
  }
});

test('Google Notizie serve solo a scoprire nuovi siti: spenta come fonte (scelta di Simone, 24/12)', () => {
  assert.equal(siti.find((s) => s.id === 'googlenews').attivo, false);
});
