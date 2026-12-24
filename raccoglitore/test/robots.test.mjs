// Le regole di rispetto verso i giornali: robots.txt, analisi dei testi riservata, foto bloccate o non volute, estratti brevi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vietato, leggiRobots, ricordaRobots, USER_AGENT } from '../src/robots.mjs';
import { provaFoto } from '../src/immagini.mjs';
import { leggiTesti } from '../src/lettura.mjs';

const risposta = (testo, { status = 200, intestazioni = {} } = {}) => ({ ok: status < 400, status, url: '', headers: new Headers({ 'content-type': 'text/html', ...intestazioni }), text: async () => testo, body: null });

test('robots.txt: se manca si può leggere, se il sito è guasto o non risponde no', async () => {
  const con = (status) => leggiRobots(async () => risposta('User-agent: *\nDisallow: /privato', { status }), 'https://s.test');
  assert.equal(vietato(await con(200), '/privato/1'), true);
  assert.equal(vietato(await con(200), '/notizia'), false);
  assert.equal(vietato(await con(404), '/notizia'), false);
  for (const guasto of [202, 429, 500, 503]) assert.equal(vietato(await con(guasto), '/notizia'), true);
  assert.equal(await leggiRobots(async () => { throw new Error('rete'); }, 'https://s.test'), null);
});

test('robots.txt: se il sito per un momento non risponde vale la copia, al massimo per 24 ore', async () => {
  const memoria = ricordaRobots({});
  let richieste = 0, status = 200;
  const leggi = (ore) => leggiRobots(async () => { richieste++; return risposta('Disallow: /x', { status }); }, 'https://s.test', ore * 3600e3);
  await leggi(0); await leggi(0.5);
  assert.equal(richieste, 1); // entro un'ora non si richiede
  status = 503;
  assert.equal(await leggi(20), 'Disallow: /x');
  assert.equal(await leggi(25), null);
  assert.equal(memoria['https://s.test'].letto, 0);
  ricordaRobots(null);
});

test('il programma si presenta con il suo nome e con la pagina che lo spiega', () => assert.match(USER_AGENT, /^AprilialiveBot\/.*aprilialive\.it\/fonti/));

test('foto: si chiede dicendo chi siamo, e un "vietato" vale come un no', async () => {
  let chiesta;
  const r = await provaFoto(async (_url, opz) => { chiesta = opz; return risposta('', { status: 403 }); }, 'https://s.test/a.jpg');
  assert.equal(r.esito, 'vietata');
  assert.equal(chiesta.headers.referer, 'https://aprilialive.it/');
});

test('testo degli articoli: se il giornale si riserva l\'analisi (segnale TDM) non si tiene', async () => {
  const corpo = `<p>${'Il consiglio comunale di Aprilia ha approvato il bilancio dopo una lunga seduta. '.repeat(6)}</p>`;
  const leggi = async (pagina, intestazioni) => {
    const testi = new Map();
    await leggiTesti([{ id: 'a', link: 'https://s.test/1', data: new Date(1e12).toISOString() }], testi, { adesso: 1e12, fetchFn: async (u) => (u.endsWith('robots.txt') ? risposta('') : risposta(pagina, { intestazioni })) });
    return testi.get('a').testo;
  };
  const pagina = `<article>${corpo}</article>`;
  assert.ok((await leggi(pagina)).length > 150);
  assert.equal(await leggi(pagina, { 'tdm-reservation': '1' }), '');
  assert.equal(await leggi(`<meta content="1" name="tdm-reservation">${pagina}`), '');
});
