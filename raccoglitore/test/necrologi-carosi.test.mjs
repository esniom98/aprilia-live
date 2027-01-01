import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leggiFeed, leggiFunerale, nomeLeggibile } from '../src/necrologi-carosi.mjs';
import { stessaPersona, unisci, costruisciTutti } from '../src/necrologi-unione.mjs';

const leggi = (f) => readFileSync(new URL(`./fixture/${f}`, import.meta.url), 'utf8');
const feed = leggi('necrologi-carosi.atom');
const elenco = leggi('necrologi-elenco.html');
const dettaglio = leggi('necrologi-dettaglio.html');

test('legge nome, giorno dell\'annuncio (ora italiana), funerale e link; salta i link di altri siti', () => {
  const v = leggiFeed(feed);
  assert.equal(v.length, 2);
  assert.deepEqual(v[0], { id: 'carosi-d-esempio-lucia', nome: "D'Esempio Lucia", eta: null, decesso: null, pubblicato: '2026-12-21',
    link: 'https://carosifuneralservices.it/blogs/necrologi/d-esempio-lucia', funerale: { data: '2026-12-22', ora: '15:30', luogo: 'Chiesa Santi Prova (Via Finta)' } });
  assert.equal(v[1].funerale.luogo, 'Sala Prova');
  assert.deepEqual(leggiFeed('<html>boh</html>'), []);
});

test('funerale dubbio: niente dato', () => {
  const f = (t) => leggiFunerale(`I funerali avranno luogo ${t} nella Chiesa X`, '2026-12-20');
  assert.equal(f('Mercoledi 22.12.2026 alle ore 15.30'), null, 'giorno della settimana sbagliato');
  assert.equal(f('Martedi 22.12.2026 alle ore 25.30'), null);
  assert.equal(f('Martedi 22.12.2026'), null, 'senza ora');
  assert.equal(f('Martedi 22.12.2025 alle ore 15.30'), null, 'anno sbagliato');
  assert.equal(f('Martedì 31.02.2027 alle ore 15.30'), null, 'data che non esiste');
  assert.deepEqual(f('Martedì 22/12/2026 ore 9:00'), { data: '2026-12-22', ora: '09:00', luogo: 'Chiesa X' });
});

test('nomi in maiuscolo resi leggibili', () => {
  assert.equal(nomeLeggibile('DI PROVA NICOLÒ'), 'Di Prova Nicolò');
  assert.equal(nomeLeggibile('Maria De Prova'), 'Maria De Prova');
});

const an = (nome, data, funerale = null) => ({ id: nome, nome, eta: 80, decesso: { data }, link: 'l', funerale });
const ca = (nome, pubblicato, funerale = null) => ({ id: `carosi-${nome}`, nome, decesso: null, pubblicato, link: 'c', funerale });

test('stessa persona sulle due fonti: un annuncio solo, con il funerale di chi ce l\'ha', () => {
  assert.equal(stessaPersona(an('Dott. Mario Rossi (Mariolino)', '2026-12-19'), ca('Rossi Mario', '2026-12-20')), true);
  assert.equal(stessaPersona(an('Mario Rossi', '2026-11-25'), ca('Rossi Mario', '2026-12-20')), false, 'troppo lontani nel tempo');
  assert.equal(stessaPersona(an('Mario Rossi', '2026-12-20'), ca('Rossi Maria', '2026-12-20')), false);
  const f = { data: '2026-12-21', ora: '10:30', luogo: null };
  const r = unisci([an('Mario Rossi', '2026-12-19')], [ca('Rossi Mario', '2026-12-20', f), ca('Bianchi Ugo', '2026-12-20')]);
  assert.deepEqual(r.map((a) => [a.id, a.funerale]), [['Mario Rossi', f], ['carosi-Bianchi Ugo', null]]);
});

const rete = (rotti = []) => async (url) => {
  if (rotti.some((r) => url.includes(r))) return { ok: false, status: 503 };
  const corpo = url.endsWith('robots.txt') ? '' : url.endsWith('.atom') ? feed : url.includes('archivio') || url.includes('/page/') ? '<html></html>' : url.endsWith('/necrologi/') ? elenco : dettaglio;
  return { ok: true, status: 200, text: async () => corpo };
};
const base = { oggi: '2026-12-21', attesa: 0, avvisa: () => {} };

test('unisce le due fonti; se una non risponde restano i suoi annunci già salvati', async () => {
  const r = await costruisciTutti({ ...base, fetchFn: rete() });
  assert.deepEqual(r.annunci.map((a) => a.id), ['carosi-d-esempio-lucia', 'mario-rossi-prova', 'anna-bianchi-prova'], 'Mario Rossi è su entrambe: resta quello di Aprilia News');
  assert.deepEqual(r.fonti.map((f) => f.nome), ['Aprilia News', 'Fantini Zanettini', 'Carosi Funeral Service']);
  const ids = r.annunci.map((a) => a.id);
  for (const rotto of ['carosifuneralservices', 'aprilianews']) {
    const dopo = await costruisciTutti({ ...base, attuale: r, fetchFn: rete([rotto]) });
    assert.deepEqual(dopo.annunci.map((a) => a.id), ids, `${rotto} non risponde`);
  }
  await assert.rejects(costruisciTutti({ ...base, attuale: r, fetchFn: rete(['http']) }));
});

test('robots.txt di Carosi che vieta: non si legge', async () => {
  const chiamate = [];
  const fetchFn = async (url) => { chiamate.push(url); return url === 'https://carosifuneralservices.it/robots.txt' ? { ok: true, text: async () => 'User-agent: *\nDisallow: /blogs/' } : rete()(url); };
  const r = await costruisciTutti({ ...base, fetchFn });
  assert.ok(!chiamate.some((u) => u.endsWith('.atom')));
  assert.ok(r.annunci.every((a) => !a.id.startsWith('carosi-')));
});
