import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leggiElencoFantini, completa, scaricaFantini } from '../src/necrologi-fantini.mjs';
import { stessaPersona, unisci, costruisciTutti } from '../src/necrologi-unione.mjs';

const leggi = (f) => readFileSync(new URL(`./fixture/${f}`, import.meta.url), 'utf8');
const elenco = leggi('necrologi-fantini-elenco.html');
const dettaglio = leggi('necrologi-fantini-dettaglio.html');
const [ugo, mario] = leggiElencoFantini(elenco);
const funerale = { data: '2027-01-02', ora: '15:00', luogo: 'Chiesa Santi Prova (Piazza Finta)' };

test('elenco: nome, data e link; a gennaio l\'anno sbagliato si corregge con quello del link; salta i link strani', () => {
  assert.equal(leggiElencoFantini(elenco).length, 2);
  assert.deepEqual(ugo, { id: 'fantini-ugo-finto-01012027', nome: 'Ugo Finto', eta: null, decesso: { data: '2027-01-01', luogo: null }, link: 'https://fantinizanettini.it/perdite-recenti/leggi/ugo-finto-01012027' });
  assert.equal(mario.nome, 'Mario Rossi');
  assert.equal(leggiElencoFantini(elenco.replaceAll('-01012027', '-02012027'))[0].decesso.data, '2026-01-01', 'link con un altro giorno: vale la data scritta');
  assert.deepEqual(leggiElencoFantini('<html>boh</html>'), []);
});

test('pagina dell\'annuncio: età, luogo e funerale; funerale dubbio: niente dato', () => {
  const a = completa(ugo, dettaglio);
  assert.equal(a.eta, 76);
  assert.deepEqual(a.decesso, { data: '2027-01-01', luogo: 'Aprilia (LT)' });
  assert.deepEqual(a.funerale, funerale);
  const f = (t) => completa(ugo, dettaglio.replace('Sabato 2 Gennaio 2026 alle 15:00', t)).funerale;
  assert.equal(f('Venerdì 2 Gennaio 2026 alle 15:00'), null, 'giorno della settimana sbagliato');
  assert.equal(f('Sabato 2 Gennaio 2026 alle 25:00'), null);
  assert.equal(f('Da definire'), null);
  assert.equal(f('Sabato 27 Febbraio 2027 alle 15:00'), null, 'troppo lontano');
  assert.equal(f('Lunedì 4 Gennaio 2027 alle 9:30').ora, '09:30');
  assert.deepEqual(completa(ugo, '<html>boh</html>'), { ...ugo, funerale: null });
});

const rete = ({ robots = '', rotto = false } = {}) => {
  const chiamate = [];
  const fetchFn = async (url) => {
    chiamate.push(url.replace('https://fantinizanettini.it', ''));
    if (rotto || !url.includes('fantinizanettini')) return { ok: false, status: 503 };
    return { ok: true, status: 200, text: async () => (url.endsWith('robots.txt') ? robots : url.includes('/leggi/') ? dettaglio : elenco) };
  };
  return { fetchFn, chiamate };
};
const base = { oggi: '2027-01-01', attesa: 0, stessaPersona };

test('si apre solo la pagina di chi manca nelle altre fonti; al giro dopo basta l\'elenco', async () => {
  const altrove = { id: 'mario-rossi', nome: 'Mario Rossi', decesso: { data: '2026-12-30' }, link: 'https://www.aprilianews.it/servizi/necrologi/mario-rossi/', funerale };
  const r1 = rete();
  const primo = await scaricaFantini(r1.fetchFn, { ...base, salvati: [altrove] });
  assert.deepEqual(r1.chiamate.filter((u) => u.includes('/leggi/')), ['/perdite-recenti/leggi/ugo-finto-01012027']);
  const uniti = unisci([altrove], primo);
  assert.deepEqual(uniti.map((a) => a.id), ['mario-rossi', 'fantini-ugo-finto-01012027']);
  const r2 = rete();
  const dopo = await scaricaFantini(r2.fetchFn, { ...base, salvati: uniti });
  assert.deepEqual(r2.chiamate, ['/robots.txt', '/perdite-recenti']);
  assert.deepEqual(unisci([altrove], dopo), uniti);
});

test('robots.txt che vieta: non si legge', async () => {
  const r = rete({ robots: 'User-agent: *\nDisallow: /perdite-recenti' });
  await assert.rejects(scaricaFantini(r.fetchFn, base));
  assert.deepEqual(r.chiamate, ['/robots.txt']);
});

test('se il sito non risponde restano i suoi annunci già salvati', async () => {
  const carosi = { id: 'carosi-y', nome: 'Anna Finta', decesso: null, pubblicato: '2026-12-30', link: 'https://carosifuneralservices.it/blogs/necrologi/y', funerale: null };
  const attuale = { annunci: [{ ...ugo, funerale }, carosi] };
  const feed = leggi('necrologi-carosi.atom');
  const fetchFn = async (url) => (url.includes('carosi') ? { ok: true, status: 200, text: async () => (url.endsWith('.atom') ? feed : '') } : { ok: false, status: 503 });
  const r = await costruisciTutti({ ...base, attuale, fetchFn, avvisa: () => {} });
  assert.ok(r.annunci.some((a) => a.id === ugo.id));
});

test('unione: la chiesa che manca si prende dall\'altra fonte, solo se giorno e ora coincidono', () => {
  const an = (f) => ({ id: 'ugo-finto', nome: 'Ugo Finto', eta: 76, decesso: { data: '2027-01-01' }, link: 'l', funerale: f });
  const fz = { ...ugo, funerale };
  assert.deepEqual(unisci([an({ ...funerale, luogo: null })], [fz])[0].funerale, funerale);
  assert.equal(unisci([an({ ...funerale, ora: '10:00', luogo: null })], [fz])[0].funerale.luogo, null);
  assert.deepEqual(unisci([an(undefined)], [fz]).map((a) => [a.id, a.funerale]), [['ugo-finto', funerale]]);
});
