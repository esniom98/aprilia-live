// Prove della LETTURA degli articoli e della terza fase del raggruppamento (collegamenti letti nel testo + giudice).
// Testi veri: impronte in fixture/raggruppa-banco-impronte.json (191 dei 248 articoli del banco di prova, letti dalle pagine dei giornali).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { raggruppa, decidiDubbi } from '../src/raggruppa.mjs';
import { misura } from '../src/misura-raggruppamento.mjs';
import { testoDaPagina, leggiTesti, pulisciTesto } from '../src/lettura.mjs';
import { ancoreDi, improntaDi, impronteSalvate, improntaCorta } from '../src/collegamenti.mjs';
import { creaGiudice, chiaveCoppia, domanda } from '../src/giudice.mjs';
import { leggiFeed } from '../src/rss.mjs';

const leggi = async (f) => JSON.parse(await readFile(new URL(f, import.meta.url), 'utf8'));
const ranking = await leggi('../../dati/config/ranking.json');
const banco = await leggi('./fixture/raggruppa-banco-di-prova.json');
const impronte = impronteSalvate((await leggi('./fixture/raggruppa-banco-impronte.json')).impronte);
// il giudice è spento nella configurazione vera (scelta di Simone, 18/12): nelle prove del giudice si accende qui
const conGiudice = (cfg) => { const c = structuredClone(cfg); c.raggruppamento.giudice = { ...c.raggruppamento.giudice, attivo: true }; return c; };
const senzaToppe = (cfg) => {
  const c = conGiudice(cfg);
  Object.assign(c.raggruppamento, { alias: [], modiDiDire: [], sogliaContenuto: 0, indizi: { ...c.raggruppamento.indizi, minimo: 0 }, protagonista: { ...c.raggruppamento.protagonista, categorie: [] } });
  return c;
};
const elenco = (m) => [...m.storieMiste.map((s) => `UNITI: ${s.map((f) => f.storia).join(' + ')}`), ...m.fattiSpezzati.map((f) => `SPEZZATO: ${f.storia}`)].join('\n');

// finto Claude che risponde come il banco di prova (per provare il percorso del giudice senza internet)
function giudiceFinto(rispondi) {
  const domande = [];
  const create = async (q) => {
    domande.push(q);
    const titoli = q.messages[0].content.match(/Titolo: (.*)/g).map((x) => x.slice(8));
    return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(rispondi(titoli)) }] };
  };
  return { cliente: { messages: { create }, beta: { messages: { create } } }, domande };
}

test('lettura: testo dai dati strutturati (articleBody) e dai paragrafi dell\'articolo, senza le frasi di servizio', () => {
  const ld = `<html><script type="application/ld+json">{"@graph":[{"@type":"NewsArticle","articleBody":"${'I Carabinieri della Stazione di Campoverde hanno arrestato una donna di 46 anni. '.repeat(4)}"}]}</script><p>altro</p></html>`;
  assert.match(testoDaPagina(ld), /^I Carabinieri della Stazione di Campoverde/);
  const html = `<nav><p>Menu del sito con tante voci inutili che non sono il testo dell'articolo</p></nav>
    <article><h1>Titolo</h1><p>Rogo nella notte in via dei Giardini ad Aprilia: a fuoco un deposito di pneumatici e gomme.</p>
    <p>Sul posto i Vigili del Fuoco del distaccamento di Aprilia, che hanno lavorato per ore per spegnere le fiamme.</p>
    <p>Iscriviti alla nostra newsletter per ricevere tutte le notizie del giorno.</p>
    <p>Nessun ferito, ma il fumo nero si vedeva da tutta la zona di Campoverde e dai quartieri vicini.</p></article>`;
  const t = testoDaPagina(html);
  assert.match(t, /^Rogo nella notte/);
  assert.match(t, /Campoverde/);
  assert.doesNotMatch(t, /newsletter|Menu del sito/);
  assert.ok(pulisciTesto('parola '.repeat(1000), 100).length <= 100);
});

test('lettura: rispetta robots.txt, salta Google Notizie e riprova al massimo 3 volte', async () => {
  const adesso = Date.parse('2026-12-18T12:00:00Z');
  const art = (id, link) => ({ id, link, data: '2026-12-18T10:00:00Z', titolo: id });
  const richieste = [];
  const fetchFn = async (url) => {
    richieste.push(url);
    if (url.endsWith('/robots.txt')) return new Response(url.includes('vietato') ? 'User-agent: *\nDisallow: /' : '', { status: 200 });
    if (url.includes('rotto')) return new Response('', { status: 500 });
    return new Response(`<article><p>${'Testo vero dell\'articolo sul consiglio comunale di Aprilia. '.repeat(5)}</p></article>`, { status: 200 });
  };
  const testi = new Map();
  const lista = [art('a', 'https://buono.it/x'), art('b', 'https://vietato.it/x'), art('c', 'https://news.google.com/rss/articles/x'), art('d', 'https://rotto.it/x')];
  for (let i = 0; i < 5; i++) await leggiTesti(lista, testi, { fetchFn, adesso });
  assert.match(testi.get('a').testo, /consiglio comunale/);
  assert.equal(testi.get('b').testo, '');
  assert.equal(testi.has('c'), false);
  assert.equal(testi.get('d').tentativi, 3);
  assert.equal(richieste.filter((u) => u === 'https://buono.it/x').length, 1); // letto una volta sola
  assert.equal(richieste.filter((u) => u === 'https://vietato.it/x').length, 0);
});

test('chi parla di noi: l\'indirizzo del sito nella pagina o nel feed, anche solo come collegamento', async () => {
  const pagina = `<article><p>${'Una frase abbastanza lunga del giornale locale. '.repeat(6)}</p><p>Scopri <a href="https://aprilialive.it/">qui</a></p></article>`, a = { id: 'a', link: 'https://buono.it/x', data: '2026-12-28T10:00:00Z' }, b = { ...a, id: 'b', link: 'https://altro.it/x' };
  await leggiTesti([a, b], new Map(), { adesso: Date.parse('2026-12-28T12:00:00Z'), fetchFn: async (u) => new Response(u.endsWith('robots.txt') ? '' : u.includes('buono') ? pagina : pagina.replace('aprilialive.it', 'nonaprilialive.it')) });
  assert.deepEqual([a.citaNoi, b.citaNoi], [true, undefined]);
  const [n, m] = leggiFeed(`<rss><channel>${['aprilialive.it', 'altro.it'].map((s) => `<item><title>T ${s}</title><link>https://x.it/${s}</link><content:encoded><![CDATA[<p><a href="https://${s}/">qui</a></p>]]></content:encoded></item>`).join('')}</channel></rss>`);
  assert.deepEqual([n.citaNoi, m.citaNoi], [true, undefined]);
});

test('lettura: il testo intero del feed (content:encoded) si tiene da parte', () => {
  const corpo = 'Il sindaco ha firmato il decreto di nomina del nuovo liquidatore della società partecipata. '.repeat(5);
  const xml = `<rss><channel><item><title>Nomina</title><link>https://x.it/a</link><description>breve</description><content:encoded><![CDATA[<p>${corpo}</p>]]></content:encoded></item></channel></rss>`;
  const [n] = leggiFeed(xml);
  assert.match(n._testo, /decreto di nomina/);
});

test('ancore: nomi propri in mezzo alla frase e numeri, non città, date e anni', () => {
  const testo = 'Ieri ad Aprilia i Carabinieri hanno arrestato Gjergji Demce, 46 anni, e tre complici. Il 15 dicembre 2026 il Gip di Latina ha convalidato. Sequestrati 107 grammi.';
  const i = improntaDi(testo);
  const a = ancoreDi(i, new Set(i.minuscole));
  assert.ok(a.has('gjergji') && a.has('demce'));
  assert.ok(a.has('#107'));
  assert.ok(!a.has('aprilia') && !a.has('latina') && !a.has('#2026') && !a.has('#15'));
});

test('impronte: elenchi di parole in ordine alfabetico, non il testo; si salvano e si rileggono uguali', () => {
  const i = improntaDi('Il sindaco ha nominato Giampiero Sirleo. Il liquidatore resterà 18 mesi.');
  assert.deepEqual(i.maiuscole, ['giampiero', 'sirleo']);
  assert.deepEqual(i.minuscole, [...i.minuscole].sort());
  assert.ok(i.numeri.includes('#18'));
  assert.deepEqual(impronteSalvate({ x: improntaCorta(i) }).get('x'), i);
});

test('banco di prova con il testo degli articoli: nessuna storia unisce fatti diversi, al massimo 3 fatti spezzati', () => {
  const m = misura(raggruppa(banco.articoli, ranking, { impronte }), banco.articoli, banco.dubbi);
  assert.equal(m.storieMiste.length, 0, elenco(m));
  assert.ok(m.fattiSpezzati.length <= 3, elenco(m));
  assert.ok(m.coppieMancate <= 42, `${m.coppieMancate} coppie mancanti`);
});

test('banco di prova nel tempo con il testo: ogni 6 ore nessuna unione sbagliata', () => {
  const tempi = banco.articoli.map((a) => Date.parse(a.data));
  for (let t = Math.min(...tempi) + 6 * 3600e3; t <= Math.max(...tempi) + 6 * 3600e3; t += 6 * 3600e3) {
    const qui = banco.articoli.filter((a) => Date.parse(a.data) <= t && Date.parse(a.data) > t - 7 * 24 * 3600e3);
    const contesto = banco.articoli.filter((a) => Date.parse(a.data) <= t);
    const m = misura(raggruppa(qui, ranking, { impronte, contesto }), qui, banco.dubbi);
    assert.equal(m.storieMiste.length, 0, `${new Date(t).toISOString()}\n${elenco(m)}`);
  }
});

test('prova di resistenza (senza alias, indizi, contenuto, protagonista): leggere il testo recupera fatti spezzati senza unioni sbagliate', () => {
  const cfg = senzaToppe(ranking);
  const spento = structuredClone(cfg);
  spento.raggruppamento.collegamenti = { attivo: false };
  const prima = misura(raggruppa(banco.articoli, spento), banco.articoli, banco.dubbi);
  const dopo = misura(raggruppa(banco.articoli, cfg, { impronte }), banco.articoli, banco.dubbi);
  assert.equal(dopo.storieMiste.length, 0, elenco(dopo));
  assert.ok(dopo.fattiSpezzati.length < prima.fattiSpezzati.length, `${prima.fattiSpezzati.length} → ${dopo.fattiSpezzati.length}`);
});

test('giudice: si chiede solo per i casi dubbi, una volta sola, e unisce solo con "stesso fatto" e sicurezza alta', async () => {
  const giusta = new Map(banco.articoli.map((a) => [a.titolo, a.storia]));
  const finto = giudiceFinto(([x, y]) => ({ stesso_fatto: giusta.get(x) === giusta.get(y), sicurezza: 'alta', motivo: 'prova' }));
  const cfg = senzaToppe(ranking);
  cfg.raggruppamento.giudice = { massimoPerGiro: 1000, massimoAlGiorno: 1000 };
  const giudice = await creaGiudice(cfg, { cliente: finto.cliente });
  const giudizi = new Map();
  const n = await decidiDubbi(banco.articoli, cfg, { impronte, giudizi, giudice });
  assert.ok(n > 0 && n < 60, `${n} domande`);
  const senza = misura(raggruppa(banco.articoli, cfg, { impronte }), banco.articoli, banco.dubbi);
  const con = misura(raggruppa(banco.articoli, cfg, { impronte, giudizi }), banco.articoli, banco.dubbi);
  assert.equal(con.storieMiste.length, 0, elenco(con));
  assert.ok(con.fattiSpezzati.length < senza.fattiSpezzati.length, `${senza.fattiSpezzati.length} → ${con.fattiSpezzati.length}`);
  // seconda volta: tutte le risposte sono già salvate, nessuna domanda nuova
  assert.equal(await decidiDubbi(banco.articoli, cfg, { impronte, giudizi, giudice }), 0);
  // "stesso fatto" ma con sicurezza media non basta
  const incerti = new Map([...giudizi].map(([k, g]) => [k, { ...g, sicurezza: 'media' }]));
  const m = misura(raggruppa(banco.articoli, cfg, { impronte, giudizi: incerti }), banco.articoli, banco.dubbi);
  assert.equal(m.fattiSpezzati.length, senza.fattiSpezzati.length);
});

test('giudice: senza chiave è spento; errori e rifiuti non uniscono niente; tetto alle domande', async () => {
  assert.equal(await creaGiudice(conGiudice(ranking), { env: {} }), null);
  // spento in ranking.json: nemmeno con la chiave si chiede qualcosa
  assert.equal(await creaGiudice(ranking, { env: { ANTHROPIC_API_KEY: 'x' } }), null);
  const rotto = { messages: { create: async () => { throw Object.assign(new Error('rete'), { status: 500 }); } } };
  rotto.beta = { messages: rotto.messages };
  const g1 = await creaGiudice(conGiudice(ranking), { cliente: rotto });
  assert.equal(await g1.chiedi({ titolo: 'a' }, { titolo: 'b' }), null);
  const rifiuto = { messages: { create: async () => ({ stop_reason: 'refusal', content: [] }) } };
  rifiuto.beta = { messages: rifiuto.messages };
  assert.equal(await (await creaGiudice(conGiudice(ranking), { cliente: rifiuto })).chiedi({ titolo: 'a' }, { titolo: 'b' }), null);
  // tetto giornaliero: con 40 risposte nelle ultime 24 ore non si chiede più niente
  const finto = giudiceFinto(() => ({ stesso_fatto: true, sicurezza: 'alta', motivo: '' }));
  const g2 = await creaGiudice(senzaToppe(ranking), { cliente: finto.cliente });
  const adesso = Date.parse('2026-12-18T12:00:00Z');
  const pieni = new Map(Array.from({ length: 40 }, (_, i) => [`x${i}|y${i}`, { stesso: false, quando: new Date(adesso - 3600e3).toISOString() }]));
  assert.equal(await decidiDubbi(banco.articoli, senzaToppe(ranking), { impronte, giudizi: pieni, giudice: g2, adesso }), 0);
  assert.equal(finto.domande.length, 0);
});

test('giudice: la domanda contiene titoli, sottotitoli e testo; la chiave non dipende dall\'ordine', () => {
  const a = { id: 'b2', titolo: 'Nominato il liquidatore dell\'Asam', sottotitolo: 'Incarico a Sirleo', fonte: 'LatinaNews' };
  const b = { id: 'a1', titolo: 'Chiude la Multiservizi', fonte: 'Il Caffè' };
  const d = domanda(a, b, 'Il sindaco ha nominato Giampiero Sirleo', '');
  assert.match(d, /NOTIZIA 1[\s\S]*Sirleo[\s\S]*NOTIZIA 2[\s\S]*Multiservizi/);
  assert.equal(chiaveCoppia(a, b), chiaveCoppia(b, a));
});

// ---- Caso vero del 19/12 (Simone: "la notizia 1, 4 e 5 della cronaca sono della stessa vicenda") ----
// Una donna di Campoverde chiama il 112 senza parlare, i Carabinieri arrivano e assistono all'aggressione del marito (47enne):
// divieto di avvicinamento e braccialetto. Tre storie separate: Studio 93 (telefonata muta), LatinaToday + LatinaNews (112 in
// silenzio), 6 giornali (divieto di avvicinamento). Nessun nome di persona (si tace), titoli con parole tutte diverse:
// le uniscono solo il testo letto e la regola "112 non è una quantità".
test('caso vero del 19/12: la moglie aggredita a Campoverde (telefonata muta, 112 in silenzio, divieto) è una storia sola', () => {
  const storie = raggruppa(banco.articoli, ranking, { impronte });
  const dove = storie.map((s) => s.articoli.map((a) => a.id));
  const id = (pezzo) => banco.articoli.find((a) => a.titolo.includes(pezzo)).id;
  const storia = (pezzo) => dove.findIndex((ids) => ids.includes(id(pezzo)));
  assert.equal(storia('una telefonata muta ai Carabinieri'), storia('AGGREDISCE LA MOGLIE'));
  assert.equal(storia('lei chiama il 112 in silenzio'), storia('AGGREDISCE LA MOGLIE'));
  assert.equal(storia('chiama in centrale senza parlare'), storia('AGGREDISCE LA MOGLIE'));
  // e non si porta dietro altre notizie: la storia ha solo gli 11 articoli della vicenda
  assert.equal(dove[storia('AGGREDISCE LA MOGLIE')].length, 11);
});

test('testo molto simile ma letto solo in parte: senza il testo vero due storie non si uniscono', () => {
  const senza = raggruppa(banco.articoli, ranking);
  const id = (pezzo) => banco.articoli.find((a) => a.titolo.includes(pezzo)).id;
  const insieme = (x, y) => senza.some((s) => s.articoli.some((a) => a.id === id(x)) && s.articoli.some((a) => a.id === id(y)));
  assert.ok(!insieme('una telefonata muta ai Carabinieri', 'AGGREDISCE LA MOGLIE'));
});
