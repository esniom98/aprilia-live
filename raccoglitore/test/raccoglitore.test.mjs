import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiFeed } from '../src/rss.mjs';
import { vietato } from '../src/robots.mjs';
import { esegui } from '../src/raccogli.mjs';

const qui = path.dirname(fileURLToPath(import.meta.url));
const radiceVera = path.resolve(qui, '..', '..');
const fix = (n) => readFile(path.join(qui, 'fixture', n), 'utf8');
const ADESSO = Date.parse('2026-12-14T09:00:00Z');

test('legge RSS: titolo, sottotitolo, immagine, data, sezione', async () => {
  const n = leggiFeed(await fix('a.xml'));
  assert.equal(n.length, 3);
  assert.equal(n[0].sottotitolo, 'Chiusa una corsia tra le 21 e le 6 & percorsi alternativi.');
  assert.equal(n[0].immagine, 'https://a.test/img/nettunense.jpg');
  assert.equal(n[1].immagine, 'https://a.test/img/c.jpg');
  assert.deepEqual(n[0].sezioniSito, ['viabilità']);
  assert.equal(n[0].data, '2026-12-14T08:30:00.000Z');
});

test('legge Atom', async () => {
  const n = leggiFeed(await fix('c.xml'));
  assert.equal(n.length, 3);
  assert.equal(n[0].link, 'https://c.test/n2');
});

test('robots.txt', () => {
  assert.equal(vietato('User-agent: *\nDisallow: /feed', '/feed/'), true);
  assert.equal(vietato('User-agent: *\nDisallow: /admin', '/feed/'), false);
  assert.equal(vietato('User-agent: altro\nDisallow: /', '/feed/'), false);
});

test('robots.txt: regole standard (gruppi con più User-agent, Allow più preciso, * e $)', () => {
  // prima un "Allow: /feed/" cancellava "Disallow: /" e si poteva leggere tutto il sito
  const soloFeed = 'User-agent: *\nDisallow: /\nAllow: /feed/';
  assert.equal(vietato(soloFeed, '/feed/'), false);
  assert.equal(vietato(soloFeed, '/cronaca/articolo-1/'), true);
  // prima il secondo "User-agent" faceva dimenticare il "*" dello stesso gruppo
  assert.equal(vietato('User-agent: *\nUser-agent: Googlebot\nDisallow: /', '/feed/'), true);
  // Allow più lungo vince, Disallow più lungo vince
  assert.equal(vietato('User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php', '/wp-admin/x'), true);
  assert.equal(vietato('User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php', '/wp-admin/admin-ajax.php'), false);
  // * e $
  assert.equal(vietato('User-agent: *\nDisallow: /*?s=', '/?s=sindaco&feed=rss2'), true);
  assert.equal(vietato('User-agent: *\nDisallow: /*.pdf$', '/doc.pdf'), true);
  assert.equal(vietato('User-agent: *\nDisallow: /*.pdf$', '/doc.pdf.html'), false);
  // un gruppo scritto per noi vale al posto di quello per tutti
  assert.equal(vietato('User-agent: *\nDisallow: /\n\nUser-agent: AprilialiveBot\nAllow: /', '/feed/'), false);
  // "Disallow:" vuoto = tutto permesso
  assert.equal(vietato('User-agent: *\nDisallow:', '/feed/'), false);
});

async function prova(extra = {}) {
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const siti = [
    { id: 'a', nome: 'Sito A', sito: 'https://a.test', feed: 'https://a.test/feed/', soloAprilia: false, ambito: 'aprilia', attivo: true },
    { id: 'b', nome: 'Sito B', sito: 'https://b.test', feed: 'https://b.test/feed/', soloAprilia: false, ambito: 'aprilia', attivo: true },
    { id: 'c', nome: 'Sito C', sito: 'https://c.test', feed: 'https://c.test/feed/', soloAprilia: true, attivo: true },
    { id: 'rotto', nome: 'Sito rotto', sito: 'https://x.test', feed: 'https://x.test/feed/', soloAprilia: false, attivo: true }
  ];
  const { writeFile } = await import('node:fs/promises');
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  if (extra.correzioni) await writeFile(path.join(radice, 'dati', 'config', 'correzioni.json'), JSON.stringify(extra.correzioni));
  const mappa = { 'https://a.test/feed/': 'a.xml', 'https://b.test/feed/': 'b.xml', 'https://c.test/feed/': 'c.xml' };
  const fetchFn = async (url) => {
    if (url.endsWith('/robots.txt')) return { ok: false, status: 404, text: async () => '' };
    if (mappa[url]) return { ok: true, status: 200, text: async () => fix(mappa[url]) };
    return { ok: false, status: 500, text: async () => '' };
  };
  const r = await esegui({ radice, fetchFn, adesso: ADESSO });
  const notizie = JSON.parse(await readFile(path.join(radice, 'dati', 'notizie.json'), 'utf8'));
  return { r, notizie, radice };
}

test('raggruppa la stessa notizia da 3 siti e la porta in cima', async () => {
  const { notizie, radice } = await prova();
  const prima = notizie.storie[0];
  assert.match(prima.titolo, /Nettunense/);
  assert.equal(prima.altreFonti.length, 2);
  assert.equal(prima.categoria, 'viabilita');
  assert.ok(prima.immagine);
  await rm(radice, { recursive: true });
});

test('sito "solo Aprilia" tiene solo le notizie su Aprilia', async () => {
  const { r, radice } = await prova();
  assert.equal(r.stato.siti.c.lette, 2); // il basket di Latina è escluso
  await rm(radice, { recursive: true });
});

test('un sito rotto non blocca gli altri e viene segnalato', async () => {
  const { r, radice } = await prova();
  assert.equal(r.stato.siti.rotto.ok, false);
  assert.equal(r.stato.siti.a.ok, true);
  await rm(radice, { recursive: true });
});

test('categorie automatiche', async () => {
  const { notizie, radice } = await prova();
  const cat = (t) => notizie.storie.find((s) => s.titolo.includes(t)).categoria;
  assert.equal(cat('ciclabili'), 'politica');
  assert.equal(cat('Calcio'), 'sport');
  assert.equal(cat('differenziata'), 'ambiente');
  assert.equal(cat('mercatino'), 'eventi');
  await rm(radice, { recursive: true });
});

test('ultim\'ora: le 6 notizie più recenti, ordine cronologico', async () => {
  const { notizie, radice } = await prova();
  const el = notizie.ultimora?.elenco;
  assert.ok(el.length >= 1 && el.length <= 6);
  for (let i = 1; i < el.length; i++) assert.ok(new Date(el[i - 1].data) >= new Date(el[i].data));
  await rm(radice, { recursive: true });
});

test('correzioni dell\'admin: categoria, nascondi, evidenza, ultim\'ora manuale', async () => {
  const base = await prova();
  const id = base.notizie.storie.find((s) => s.titolo.includes('Calcio')).id;
  const idCicl = base.notizie.storie.find((s) => s.titolo.includes('ciclabili')).id;
  const idMerc = base.notizie.storie.find((s) => s.titolo.includes('mercatino')).id;
  await rm(base.radice, { recursive: true });
  const { notizie, radice } = await prova({
    correzioni: { notizie: { [id]: { categoria: 'eventi' }, [idCicl]: { nascondi: true }, [idMerc]: { evidenza: true } }, ultimora: { manuale: { titolo: 'Test admin' } } }
  });
  assert.equal(notizie.storie.find((s) => s.id === id).categoria, 'eventi');
  assert.equal(notizie.storie.find((s) => s.id === idCicl), undefined);
  assert.equal(notizie.storie[0].id, idMerc);
  assert.equal(notizie.ultimora.titolo, 'Test admin');
  await rm(radice, { recursive: true });
});

import { eAprilia } from '../src/omonimie.mjs';
const filtro = JSON.parse(await readFile(path.join(radiceVera, 'dati', 'config', 'filtro-aprilia.json'), 'utf8'));
const n = (titolo, sottotitolo = '') => ({ titolo, sottotitolo, link: 'https://x.test/a', sezioniSito: [] });

test('scarta l\'Aprilia motocicletta e le omonimie', () => {
  assert.equal(eAprilia(n('Aprilia RS 660, la nuova versione al salone di Milano'), filtro), false);
  assert.equal(eAprilia(n('MotoGP, Aprilia conquista il podio in Spagna'), filtro), false);
  assert.equal(eAprilia(n('Aprilia Racing presenta la squadra 2027'), filtro), false);
  assert.equal(eAprilia(n('Incendio ad Aprilia Marittima, evacuato un camping'), filtro), false);
  assert.equal(eAprilia(n('Furto in un negozio', 'Il fatto è avvenuto in un concessionario Aprilia di Roma'), filtro, 'nazionale'), false);
});

test('tiene le notizie sulla città', () => {
  assert.equal(eAprilia(n('Aprilia, il consiglio comunale approva il bilancio'), filtro), true);
  assert.equal(eAprilia(n('Incidente ad Aprilia sulla Pontina, un ferito'), filtro), true);
  assert.equal(eAprilia(n('Ad Aprilia un raduno di motociclette d\'epoca'), filtro), false); // nel titolo c'è una parola da moto: meglio perdere una notizia che mostrarne una sbagliata
});

test('testate nazionali: serve la conferma del luogo', () => {
  assert.equal(eAprilia(n('Aprilia, auto contro un camion: grave un uomo', 'Lo scontro sulla Pontina, in provincia di Latina'), filtro, 'nazionale'), true);
  assert.equal(eAprilia(n('Aprilia, ripresa la produzione dopo la pausa'), filtro, 'nazionale'), false);
});

test('ricerche generiche di Google ("Aprilia"): la moto e il mercato dei team non entrano (casi veri del 15/12)', () => {
  for (const t of [
    'Aprilia sull\'attenti: e se il dopo-Vasseur in Ferrari fosse Rivola?',
    'Massimo Rivola, l\'uomo del rilancio Aprilia che potrebbe sostituire Vasseur in Ferrari',
    'Bagnaia e Aprilia: entusiasmo iniziale, ma a Valencia Pecco chiude dodicesimo',
    'L\'Aprilia di Massimo Rivola vince due titoli ma perde il campionato piloti'
  ]) assert.equal(eAprilia(n(t), filtro), false, t);
  assert.equal(eAprilia(n('Aprilia, dissequestrato il kartodromo di Campo di Carne: la decisione del Riesame'), filtro), true);
  assert.equal(eAprilia(n('Violenza sulle donne, ad Aprilia una panchina rossa nel parco Carroceto'), filtro), true);
});

// Caso vero del 16/12 (segnalato da Simone con uno screenshot): da Google Notizie, ricerca "Aprilia", la testata
// Motorcycle Sports ha portato una notizia di MotoGP finita in Info utili. Il titolo non aveva parole da moto
// dell'elenco di allora e "di Aprilia" sembrava un luogo.
const MARQUEZ = {
  id: '4a2719f832d9',
  titolo: 'Márquez: avvisai Ducati di Aprilia prima della lotta per il titolo 2026',
  sottotitolo: '',
  link: 'https://news.google.com/rss/articles/CBMi1wFBVV95cUxNZ1F1TnV5R1ptNTBPUElnNUtVMVl6NjZ6US1PaUJMRUs2ZU83OXlrdkNOT200Z1k2cFl4VDFHZXVPcWdKTk1NWm5FaE9DU0JLNDctVk01d042VlRtb2xJakpQRlI5aHhsNEM0cndtOGVhbm1SM0ViSm5pSE1xZVVSMVM1cVBkazhFOXRqcFFSYjRrNjlFdDB1NVoya2dVbEo5ck1uR0ctdlRhWFUwYUZiNm1NcEdkSy1kX185eVk4R1FpbUIxbmxkWUNiN1JYUk1DVU1acmFEdw?oc=5',
  immagine: null,
  data: '2026-12-16T09:24:46.000Z',
  sezioniSito: [],
  fonteNome: 'Motorcycle Sports',
  fonteUrl: 'https://motorcyclesports.net',
  fonte: 'Motorcycle Sports',
  fonteId: 'googlenews',
  categoria: 'annunci',
  categoriaCertezza: 'predefinita'
};

test('MotoGP da Google Notizie (caso vero del 16/12): fermata dal titolo e dalla testata, anche separatamente', async () => {
  const { fonteMoto, ammessa } = await import('../src/omonimie.mjs');
  const { luogoPrincipale } = await import('../src/rilevanza.mjs');
  const rilevanza = JSON.parse(await readFile(path.join(radiceVera, 'dati', 'config', 'rilevanza.json'), 'utf8'));
  // la notizia vera: non entra da Google e, se è già in archivio, sparisce
  assert.equal(eAprilia(MARQUEZ, filtro), false);
  assert.equal(ammessa(MARQUEZ, 'provincia', filtro, rilevanza.luogo, luogoPrincipale), false);
  // solo il titolo (testata qualsiasi): Márquez e Ducati sono parole da moto
  assert.equal(eAprilia(n(MARQUEZ.titolo), filtro), false);
  // solo la testata (titolo senza parole da moto): Motorcycle Sports è una testata di moto, per sito e per nome
  const neutro = { ...n('Le parole del campione su Aprilia e il futuro'), fonteNome: 'Motorcycle Sports', fonteUrl: 'https://motorcyclesports.net' };
  assert.equal(fonteMoto(neutro, filtro), true);
  assert.equal(eAprilia(neutro, filtro), false);
  assert.equal(fonteMoto({ ...neutro, fonteNome: 'Altro nome', fonteUrl: 'https://www.gpone.com' }, filtro), true);
  assert.equal(fonteMoto({ ...neutro, fonteNome: 'Corse di Moto', fonteUrl: 'https://sconosciuto.test' }, filtro), true);
  // altri titoli tipici di MotoGP con "Aprilia" e senza le parole di prima
  for (const t of [
    'Pecco Bagnaia ad Aprilia? Le prime parole dopo il test',
    'Acosta: «Aprilia è stata la sorpresa dell\'anno»',
    'Quartararo e Yamaha guardano ad Aprilia per il 2027',
    'Ducati, Dall\'Igna: Aprilia ci ha dato filo da torcere',
    'Aprilia al Mugello, giornata di test',
    'Aprilia, la pole position di Bezzecchi a Misano'
  ]) assert.equal(eAprilia(n(t), filtro), false, t);
  // le testate locali vere non sono scambiate per testate di moto
  for (const [nome, url] of [['Latina Oggi', 'https://www.latinaoggi.eu'], ['LatinaNews', 'https://www.latinanews.eu'], ['Il Corriere di Latina', 'https://www.ilcorrieredilatina.it'], ['Il Quotidiano del Lazio', 'https://www.ilquotidianodellazio.it'], ['Etruria News', 'https://etrurianews.it']]) {
    assert.equal(fonteMoto({ ...n('Aprilia, notizia'), fonteNome: nome, fonteUrl: url }, filtro), false, nome);
  }
});

test('Info utili (categoria di riserva) non fa passare le notizie di Google Notizie che non sono sicuramente sulla città', async () => {
  const { writeFile } = await import('node:fs/promises');
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const siti = [{ id: 'googlenews', nome: 'Google Notizie', sito: 'https://news.google.com', feed: 'https://news.google.com/rss', tipo: 'googlenews', ricerche: ['Aprilia'], giorni: 2, soloAprilia: 'provincia', ambito: 'provincia', attivo: true }];
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  const art = (id, titolo, fonte, fonteUrl) => ({ id, titolo, sottotitolo: '', link: `https://news.google.com/rss/articles/${id}`, immagine: null, data: '2026-12-16T09:00:00.000Z', sezioniSito: [], fonte, fonteNome: fonte, fonteId: 'googlenews', fonteUrl });
  // in archivio: la notizia MotoGP vera, una pagina di risultati senza indizi e una notizia vera sulla città
  await writeFile(path.join(radice, 'dati', 'archivio.json'), JSON.stringify({ articoli: [
    MARQUEZ,
    art('s1', 'Akkademy Aprilia contro F.C. Montenero risultati in diretta, testa a testa e formazioni', 'Sofascore', 'https://www.sofascore.test'),
    art('v1', 'Aprilia, una panchina rossa contro la violenza di genere', 'Agenzia', 'https://agenzia.test')
  ] }));
  // da Google ritorna la stessa notizia MotoGP (con un altro link) e un'altra notizia vaga
  const item = (t, l, nome, url) => `<item><title>${t} - ${nome}</title><link>${l}</link><pubDate>Wed, 16 Dec 2026 09:24:46 GMT</pubDate><source url="${url}">${nome}</source></item>`;
  const rss = `<rss><channel>${item(MARQUEZ.titolo, 'https://news.google.com/rss/articles/altro', 'Motorcycle Sports', 'https://motorcyclesports.net')}${item('Le pagelle di Aprilia nel 2026', 'https://news.google.com/rss/articles/vaga', 'Sito Qualsiasi', 'https://qualsiasi.test')}</channel></rss>`;
  const fetchFn = async (url) => (String(url).includes('news.google.com/rss/search') ? { ok: true, status: 200, headers: { get: () => null }, text: async () => rss } : { ok: false, status: 404, headers: { get: () => null }, text: async () => '' });
  await esegui({ radice, fetchFn, adesso: Date.parse('2026-12-16T14:00:00Z') });
  const archivio = JSON.parse(await readFile(path.join(radice, 'dati', 'archivio.json'), 'utf8'));
  const notizie = JSON.parse(await readFile(path.join(radice, 'dati', 'notizie.json'), 'utf8'));
  const titoli = archivio.articoli.map((a) => a.titolo);
  assert.ok(!titoli.some((t) => /Márquez|Akkademy|pagelle/.test(t)), titoli.join(' | '));
  assert.ok(titoli.some((t) => /panchina rossa/.test(t)), 'la notizia vera sulla città resta');
  assert.ok(!notizie.storie.some((s) => /Márquez|Ducati/.test(s.titolo)));
  await rm(radice, { recursive: true, force: true });
});

test('scopre il feed dalla home quando l\'indirizzo scritto è sbagliato e spiega gli errori', async () => {
  const { writeFile } = await import('node:fs/promises');
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify([
    { id: 'a', nome: 'A', sito: 'https://a.test', feed: 'https://a.test/sbagliato/', soloAprilia: false, ambito: 'aprilia', attivo: true },
    { id: 'z', nome: 'Z', sito: 'https://z.test', feed: 'https://z.test/feed/', soloAprilia: false, attivo: true },
    { id: 'q', nome: 'Q', sito: 'https://q.test', feed: 'https://q.test/feed/', soloAprilia: false, ambito: 'aprilia', attivo: true }
  ]));
  const fetchFn = async (url, opz) => {
    if (url === 'https://q.test/feed/') return opz.headers.accept.includes('text/html') ? { ok: true, status: 200, text: async () => fix('b.xml') } : { ok: false, status: 415, text: async () => '' };
    if (url === 'https://a.test') return { ok: true, status: 200, text: async () => '<html><head><link rel="alternate" type="application/rss+xml" href="/vero-feed.xml"></head></html>' };
    if (url === 'https://a.test/vero-feed.xml') return { ok: true, status: 200, text: async () => fix('a.xml') };
    if (url.startsWith('https://z.test')) return { ok: false, status: 403, text: async () => '' };
    return { ok: false, status: 404, text: async () => '' };
  };
  const r = await esegui({ radice, fetchFn, adesso: ADESSO });
  assert.equal(r.stato.siti.a.ok, true);
  assert.equal(r.stato.siti.a.feedUsato, 'https://a.test/vero-feed.xml');
  assert.equal(r.stato.siti.z.ok, false);
  assert.match(r.stato.siti.z.errore, /risposta 403/);
  assert.equal(r.stato.siti.q.ok, true); // 415: si riprova accettando anche le pagine web
  await rm(radice, { recursive: true });
});

test('ultim\'ora: le 6 più recenti, mai altri comuni, le vecchie scalano', async () => {
  const { trovaUltimaOra } = await import('../src/classifica.mjs');
  const adesso = Date.parse('2026-12-14T12:00:00Z');
  const s = (id, ore, localita = 'aprilia') => ({ id, titolo: 'T' + id, link: 'https://x/' + id, data: new Date(adesso - ore * 3600e3).toISOString(), punteggio: 1, localita });
  const storie = [s('a', 0.1, 'altro'), s('b', 5), s('c', 1), s('d', 2), s('e', 3), s('f', 4), s('g', 6), s('h', 7), s('i', 30)];
  const u = trovaUltimaOra(storie, {}, { ultimora: { massimo: 6 } }, adesso);
  assert.deepEqual(u.elenco.map((x) => x.storiaId), ['c', 'd', 'e', 'f', 'b', 'g']);
  const dopo = trovaUltimaOra([s('n', 0.05), ...storie], {}, { ultimora: { massimo: 6 } }, adesso);
  assert.deepEqual(dopo.elenco.map((x) => x.storiaId), ['n', 'c', 'd', 'e', 'f', 'b']);
});

test('caso reale: la notizia su Nettuno è "altro comune" e non entra mai nell\'Ultim\'ora', async () => {
  const { calcolaRilevanza } = await import('../src/rilevanza.mjs');
  const { readFile } = await import('node:fs/promises');
  const cfg = JSON.parse(await readFile(new URL('../../dati/config/rilevanza.json', import.meta.url), 'utf8'));
  const n = { titolo: 'Nettuno, il mutuo per i lavori antincendio a scuola finanzia il restyling di via della Liberazione', sottotitolo: 'Ridare ordine, decoro e sicurezza a uno snodo strategico di Nettuno, tra viale Giacomo Matteotti e via della Liberazione, a due passi dal Santuario e dal mare. La Giunta comunale…' };
  assert.equal(calcolaRilevanza(n, 'cronaca', cfg).localita, 'altro');
});

test('i limiti per scheda finiscono in notizie.json: "top" = quante notizie ha scelto la Top (al massimo 10), in testa all\'elenco', async () => {
  const { notizie, radice } = await prova();
  assert.equal(notizie.limiti.altre, 20);
  assert.ok(notizie.fonti.length && notizie.fonti.every((f) => f.nome && /^https?:/.test(f.sito))); // i giornali della pagina Fonti
  assert.ok(notizie.limiti.top >= 1 && notizie.limiti.top <= 10);
  const top = notizie.storie.slice(0, notizie.limiti.top);
  assert.ok(top.every((s) => s.localita !== 'altro'));
  await rm(radice, { recursive: true });
});

test('i link perdono i parametri di tracciamento', async () => {
  const { senzaTracciamento } = await import('../src/rss.mjs');
  assert.equal(senzaTracciamento('https://latinatu.it/x/?utm_source=rss&utm_medium=rss&utm_campaign=x'), 'https://latinatu.it/x/');
  assert.equal(senzaTracciamento('https://a.test/p?id=3&utm_source=z'), 'https://a.test/p?id=3');
});

test('Google Notizie: porta testate nuove solo se parlano di Aprilia, con il nome della testata; scarta quelle già lette e le notizie di altri comuni', async () => {
  const { writeFile } = await import('node:fs/promises');
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const siti = [
    { id: 'a', nome: 'Sito A', sito: 'https://a.test', feed: 'https://a.test/feed/', ambito: 'aprilia', attivo: true },
    { id: 'googlenews', nome: 'Google Notizie', sito: 'https://news.google.com', feed: 'https://news.google.com/rss', tipo: 'googlenews', ricerche: ['Aprilia Latina'], giorni: 2, soloAprilia: 'provincia', ambito: 'provincia', attivo: true }
  ];
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  const item = (titolo, fonte, url, ore) => `<item><title>${titolo} - ${fonte}</title><link>https://news.google.com/rss/articles/${encodeURIComponent(titolo).slice(0, 12)}</link><pubDate>${new Date(ADESSO - ore * 3600e3).toUTCString()}</pubDate><description>x</description><source url="${url}">${fonte}</source></item>`;
  const google = `<?xml version="1.0"?><rss><channel>${[
    item('Aprilia, arrestato un uomo dai carabinieri', 'Latina24ore', 'https://www.latina24ore.it', 1),
    item('Latina, rubano chiavi e libretto dall\'auto', 'Latina24ore', 'https://www.latina24ore.it', 1),
    item('Aprilia, nuovo asilo nido in città', 'Sito A', 'https://a.test', 1),
    item('Aprilia RS 660, la nuova versione della moto', 'MotoNews', 'https://www.motonews.it', 1)
  ].join('')}</channel></rss>`;
  const fetchFn = async (url) => {
    if (url.endsWith('/robots.txt')) return { ok: false, status: 404, text: async () => '' };
    if (url.includes('news.google.com/rss/search')) return { ok: true, status: 200, text: async () => google };
    if (url === 'https://a.test/feed/') return { ok: true, status: 200, text: async () => fix('a.xml') };
    return { ok: false, status: 500, text: async () => '' };
  };
  await esegui({ radice, fetchFn, adesso: ADESSO });
  const notizie = JSON.parse(await readFile(path.join(radice, 'dati', 'notizie.json'), 'utf8'));
  const stato = JSON.parse(await readFile(path.join(radice, 'dati', 'stato.json'), 'utf8'));
  const dagg = notizie.storie.filter((s) => s.fonte === 'Latina24ore');
  assert.equal(dagg.length, 1);
  assert.match(dagg[0].titolo, /arrestato un uomo/);
  assert.ok(!notizie.storie.some((s) => /Latina, rubano|RS 660|asilo nido/.test(s.titolo)));
  assert.equal(stato.siti.googlenews.ok, true);
  await rm(radice, { recursive: true });
});

// Sfera Magazine (sferamagazine.it), aggiunto il 15/12 su richiesta di Simone. Il feed vero (WordPress) non ha
// media:content: la foto è solo nel testo; le categorie mescolano sezioni e tag; scrive anche di benessere, economia, ecc.
test('Sfera Magazine: entrano solo le notizie su Aprilia, con foto, categoria giusta e sottotitolo pulito', async () => {
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const { writeFile } = await import('node:fs/promises');
  const siti = JSON.parse(await readFile(path.join(radiceVera, 'dati', 'config', 'siti.json'), 'utf8')).filter((s) => s.id === 'sferamagazine');
  assert.equal(siti.length, 1, 'Sfera Magazine deve essere in dati/config/siti.json');
  assert.equal(siti[0].feed, 'https://www.sferamagazine.it/feed/');
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  const intestazioni = (tipo) => ({ get: (k) => (k.toLowerCase() === 'content-type' ? tipo : null) });
  const fetchFn = async (url) => {
    if (url === siti[0].feed) return { ok: true, status: 200, headers: intestazioni('application/rss+xml'), text: async () => fix('sferamagazine.xml') };
    if (/\.(jpe?g|png)$/i.test(url)) return { ok: true, status: 206, headers: intestazioni('image/jpeg'), text: async () => '' };
    return { ok: false, status: 404, headers: intestazioni(null), text: async () => '' };
  };
  const r = await esegui({ radice, fetchFn, adesso: Date.parse('2026-12-15T15:00:00Z') });
  const notizie = JSON.parse(await readFile(path.join(radice, 'dati', 'notizie.json'), 'utf8'));
  const stato = JSON.parse(await readFile(path.join(radice, 'dati', 'stato.json'), 'utf8'));
  assert.equal(stato.siti.sferamagazine.ok, true);
  const per = (inizio) => notizie.storie.find((s) => s.titolo.startsWith(inizio));
  // 9 notizie su Aprilia su 11: fuori l'IRPEF e l'Asl Latina (non parlano di Aprilia: il motto del sito
  // "News di Aprilia in tempo reale" in testa al riassunto non deve bastare)
  assert.equal(notizie.storie.length, 9);
  assert.equal(per('Aprilia, Europa Verde').categoria, 'politica');
  assert.equal(per('Risparmio energetico'), undefined);
  assert.equal(per('Asl Latina'), undefined);
  assert.equal(per('Aprilia, evade i domiciliari').categoria, 'cronaca');
  assert.equal(per('Aprilia, serra indoor').categoria, 'cronaca');
  assert.equal(per('Aprilia presente a Fiano Romano').categoria, 'politica');
  assert.equal(per('L’I.C. “Antonio Gramsci”').categoria, 'eventi');
  assert.equal(per('Aprilia Teatro Festival').categoria, 'eventi');
  assert.equal(per('“Acqua come bene comune').categoria, 'ambiente');
  for (const s of notizie.storie) assert.equal(s.fonte, 'Sfera Magazine');
  assert.equal(per('Aprilia Teatro Festival').immagine, 'https://www.sferamagazine.it/blog/wp-content/uploads/2026/12/WhatsApp-Image-2026-12-15-at-12.13.12-e1797334352193.jpeg');
  assert.ok(notizie.storie.filter((s) => s.immagine).length >= 7);
  // il "[…]" che WordPress mette in fondo al riassunto non si vede nell'app
  for (const s of notizie.storie) assert.doesNotMatch(s.sottotitolo, /\[(…|\.\.\.)\]$/);
  // il riassunto non ripete il titolo e il motto del sito
  for (const s of notizie.storie) assert.ok(!s.sottotitolo.startsWith(s.titolo.slice(0, 20)) && !s.sottotitolo.includes('News di Aprilia in tempo reale'), s.sottotitolo);
  assert.equal(per('Aprilia, Europa Verde').sottotitolo, 'Europa Verde Aprilia sui finanziamenti straordinari del Ministero dell’Interno.');
  await rm(radice, { recursive: true, force: true });
  assert.ok(r);
});

test('testo con la codifica rotta (paritÃ , Ã¨, â€™) si rimette a posto; titolo e motto del sito si tolgono dal riassunto', async () => {
  const { riparaCodifica, pulisciSottotitolo } = await import('../src/rss.mjs');
  const n = leggiFeed(await fix('sferamagazine.xml'), { togli: ['News di Aprilia in tempo reale'] }).find((x) => x.link.includes('parita-di-genere'));
  assert.equal(n.titolo, 'Asl Latina prima in Italia per la parità di genere');
  assert.equal(n.sottotitolo, 'La Asl di Latina è la prima amministrazione pubblica in Italia.');
  assert.equal(riparaCodifica('lâ€™esposizione'), 'l’esposizione');
  assert.equal(riparaCodifica('Perché è già così'), 'Perché è già così'); // testo sano: non si tocca
  assert.equal(pulisciSottotitolo('Titolo Uno. Il testo vero della notizia, lungo', 'Titolo Uno'), 'Il testo vero della notizia, lungo');
  assert.equal(pulisciSottotitolo('Titolo Uno Una...', 'Titolo Uno'), 'Titolo Uno Una...'); // resterebbe troppo poco: non si tocca
});

test('archivio già salvato: titoli e riassunti vecchi si ripuliscono al giro successivo', async () => {
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const { writeFile } = await import('node:fs/promises');
  const siti = JSON.parse(await readFile(path.join(radiceVera, 'dati', 'config', 'siti.json'), 'utf8')).filter((s) => s.id === 'sferamagazine');
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  const vecchio = (id, titolo, sottotitolo, link) => ({ id, titolo, sottotitolo, link, immagine: null, data: '2026-12-15T10:00:00.000Z', sezioniSito: [], fonte: 'Sfera Magazine', fonteId: 'sferamagazine' });
  await writeFile(path.join(radice, 'dati', 'archivio.json'), JSON.stringify({ articoli: [
    vecchio('x1', 'Asl Latina prima in Italia per la paritÃ di genere', 'Asl Latina prima in Italia per la paritÃ di genere News di Aprilia in tempo reale Ottenuta la certificazione', 'https://www.sferamagazine.it/nutrimente-cultura/asl/'),
    vecchio('x2', 'Aprilia, nuovo parcheggio in centro', 'Aprilia, nuovo parcheggio in centro News di Aprilia in tempo reale Apre lunedì con 120 posti auto gratuiti', 'https://www.sferamagazine.it/aprilia/parcheggio/')
  ] }));
  const fetchFn = async () => ({ ok: false, status: 404, headers: { get: () => null }, text: async () => '' });
  await esegui({ radice, fetchFn, adesso: Date.parse('2026-12-15T15:00:00Z') });
  const notizie = JSON.parse(await readFile(path.join(radice, 'dati', 'notizie.json'), 'utf8'));
  assert.deepEqual(notizie.storie.map((s) => [s.titolo, s.sottotitolo]), [['Aprilia, nuovo parcheggio in centro', 'Apre lunedì con 120 posti auto gratuiti']]);
  await rm(radice, { recursive: true, force: true });
});

test('fonte disattivata ("attivo": false): le sue notizie già in archivio spariscono, le altre restano (caso Comune di Aprilia, 15/12)', async () => {
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const { writeFile } = await import('node:fs/promises');
  const siti = [
    { id: 'sferamagazine', nome: 'Sfera Magazine', sito: 'https://www.sferamagazine.it', feed: 'https://www.sferamagazine.it/feed/', soloAprilia: true, ambito: 'provincia', attivo: true },
    { id: 'comuneaprilia', nome: 'Comune di Aprilia', sito: 'https://www.comune.aprilia.lt.it', feed: 'https://www.comune.aprilia.lt.it/rss.xml', soloAprilia: true, ambito: 'aprilia', attivo: false }
  ];
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  const art = (id, titolo, fonteId, fonte) => ({ id, titolo, sottotitolo: '', link: `https://x.test/${id}`, immagine: null, data: '2026-12-15T10:00:00.000Z', sezioniSito: [], fonte, fonteId });
  await writeFile(path.join(radice, 'dati', 'archivio.json'), JSON.stringify({ articoli: [
    art('c1', 'Aprilia, avviso sul nuovo portale dello Sportello Unico Edilizia', 'comuneaprilia', 'Comune di Aprilia'),
    art('s1', 'Aprilia, nuovo parcheggio in centro', 'sferamagazine', 'Sfera Magazine')
  ] }));
  const fetchFn = async () => ({ ok: false, status: 404, headers: { get: () => null }, text: async () => '' });
  await esegui({ radice, fetchFn, adesso: Date.parse('2026-12-15T15:00:00Z') });
  const archivio = JSON.parse(await readFile(path.join(radice, 'dati', 'archivio.json'), 'utf8'));
  assert.deepEqual(archivio.articoli.map((a) => a.id), ['s1']);
  const notizie = JSON.parse(await readFile(path.join(radice, 'dati', 'notizie.json'), 'utf8'));
  assert.deepEqual(notizie.storie.map((s) => s.titolo), ['Aprilia, nuovo parcheggio in centro']);
  await rm(radice, { recursive: true, force: true });
});

test('Google Notizie: le testate in "escludiDomini" non entrano e quelle già in archivio spariscono (Comune di Aprilia, 15/12)', async () => {
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  const { writeFile } = await import('node:fs/promises');
  const siti = [{ id: 'googlenews', nome: 'Google Notizie', sito: 'https://news.google.com', feed: 'https://news.google.com/rss', tipo: 'googlenews', ricerche: ['Aprilia'], giorni: 2, soloAprilia: 'provincia', ambito: 'provincia', attivo: true, escludiDomini: ['comune.aprilia.lt.it'] }];
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify(siti));
  const art = (id, titolo, fonte, fonteUrl) => ({ id, titolo, sottotitolo: '', link: `https://news.google.com/rss/articles/${id}`, immagine: null, data: '2026-12-15T10:00:00.000Z', sezioniSito: [], fonte, fonteId: 'googlenews', fonteUrl });
  await writeFile(path.join(radice, 'dati', 'archivio.json'), JSON.stringify({ articoli: [
    art('c1', 'Aprilia, avviso sul nuovo portale dello Sportello Unico Edilizia', 'Comune di Aprilia', 'https://www.comune.aprilia.lt.it'),
    art('g1', 'Aprilia, nuovo parcheggio in centro', 'LatinaNews', 'https://www.latinanews.test')
  ] }));
  const item = (t, l, nome, url) => `<item><title>${t} - ${nome}</title><link>${l}</link><pubDate>Tue, 15 Dec 2026 10:00:00 GMT</pubDate><source url="${url}">${nome}</source></item>`;
  const rss = `<rss><channel>${item('Aprilia, un altro avviso del Comune', 'https://news.google.com/rss/articles/c2', 'Comune di Aprilia', 'https://www.comune.aprilia.lt.it')}${item('Aprilia, nuovo parcheggio in centro', 'https://news.google.com/rss/articles/g1', 'LatinaNews', 'https://www.latinanews.test')}</channel></rss>`;
  const fetchFn = async (url) => (String(url).includes('news.google.com/rss/search') ? { ok: true, status: 200, headers: { get: () => null }, text: async () => rss } : { ok: false, status: 404, headers: { get: () => null }, text: async () => '' });
  await esegui({ radice, fetchFn, adesso: Date.parse('2026-12-15T15:00:00Z') });
  const archivio = JSON.parse(await readFile(path.join(radice, 'dati', 'archivio.json'), 'utf8'));
  assert.ok(archivio.articoli.every((a) => !/comune\.aprilia/.test(a.fonteUrl)), 'nessuna notizia del Comune');
  assert.ok(archivio.articoli.some((a) => a.fonte === 'LatinaNews'));
  await rm(radice, { recursive: true, force: true });
});

test('stesso articolo arrivato due volte (due voci di Google Notizie con lo stesso link vero): una storia sola, una fonte sola', async () => {
  const { costruisciStorie } = await import('../src/classifica.mjs');
  const ranking = JSON.parse(await readFile(path.join(radiceVera, 'dati', 'config', 'ranking.json'), 'utf8'));
  const link = 'https://giornale.test/cronaca/123/incendio-aprilia/';
  const art = (id, fonte, titolo, ore) => ({ id, titolo, sottotitolo: '', link, fonte, fonteId: 'googlenews', data: new Date(ADESSO - ore * 3600e3).toISOString(), categoria: 'cronaca', categoriaCertezza: 'parole' });
  const storie = costruisciStorie([
    art('g1', 'Il Giornale', 'Aprilia, incendio in un capannone a Campoverde', 3),
    // stesso articolo, titolo ripreso in modo diverso da Google e nome della testata con un'aggiunta
    art('g2', 'Il Giornale - IlGiornale', 'Incendio nella notte, a fuoco un deposito', 2)
  ], {}, ranking, ADESSO);
  assert.equal(storie.length, 1);
  assert.equal(storie[0].altreFonti.length, 0);
});

test('Google Notizie porta le testate che non riusciamo a leggere direttamente (e salta quelle che leggiamo)', async () => {
  const { writeFile } = await import('node:fs/promises');
  const radice = await mkdtemp(path.join(tmpdir(), 'raccoglitore-'));
  await mkdir(path.join(radice, 'dati'), { recursive: true });
  await cp(path.join(radiceVera, 'dati', 'config'), path.join(radice, 'dati', 'config'), { recursive: true });
  await writeFile(path.join(radice, 'dati', 'config', 'siti.json'), JSON.stringify([
    { id: 'buono', nome: 'Buono', sito: 'https://buono.test', feed: 'https://buono.test/feed/', soloAprilia: false, ambito: 'aprilia', attivo: true },
    { id: 'rotto', nome: 'Rotto', sito: 'https://rotto.test', feed: 'https://rotto.test/feed/', soloAprilia: false, ambito: 'aprilia', attivo: true },
    { id: 'googlenews', nome: 'Google Notizie', sito: 'https://news.google.com', tipo: 'googlenews', ricerche: ['Aprilia'], soloAprilia: 'provincia', ambito: 'provincia', attivo: true }
  ]));
  const voce = (n, dominio) => `<item><title>Aprilia, notizia ${n} - ${dominio}</title><link>https://news.google.com/rss/articles/${n}</link><pubDate>${new Date(ADESSO - 3600e3).toUTCString()}</pubDate><source url="https://${dominio}">${dominio}</source></item>`;
  const google = `<rss><channel>${voce('uno', 'buono.test')}${voce('due', 'rotto.test')}</channel></rss>`;
  const fetchFn = async (url) => {
    if (url === 'https://buono.test/feed/') return { ok: true, status: 200, text: async () => fix('a.xml') };
    if (url.startsWith('https://news.google.com/rss/search')) return { ok: true, status: 200, text: async () => google };
    return { ok: false, status: 404, text: async () => '' };
  };
  await esegui({ radice, fetchFn, adesso: ADESSO });
  const { articoli } = JSON.parse(await readFile(path.join(radice, 'dati', 'archivio.json'), 'utf8'));
  const daGoogle = articoli.filter((a) => a.fonteId === 'googlenews').map((a) => a.fonteUrl);
  assert.deepEqual(daGoogle, ['https://rotto.test']);
  await rm(radice, { recursive: true });
});
