// Prove delle foto: lettura dai feed, dalla pagina dell'articolo, controllo degli indirizzi rotti,
// foto di riserva del gruppo e articoli veri delle notizie di Google Notizie. Nessuna richiesta a internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leggiFeed, ePubblicita } from '../src/rss.mjs';
import { immagineDaPagina, versioneLeggera, trovaFotoMancanti, controllaFoto, togliPubblicita, alleggerisciFoto } from '../src/immagini.mjs';
import { trovaNelFeed, trovaOriginaliGoogle, indirizzoRicerca } from '../src/originali-google.mjs';
import { costruisciStorie } from '../src/classifica.mjs';

const ADESSO = Date.parse('2026-12-15T09:00:00Z');
const oreFa = (n) => new Date(ADESSO - n * 3600e3).toISOString();
const risposta = (testo, { status = 200, tipo = 'text/html' } = {}) => ({
  ok: status >= 200 && status < 300, status, text: async () => testo, headers: new Map([['content-type', tipo]])
});
const nonTrovato = () => risposta('', { status: 404 });

test('feed: foto "pigre" (data-lazy-src), http diventa https, si saltano faccine e pixel', () => {
  const xml = `<rss><channel>
    <item><title>Uno</title><link>https://s.test/a</link><content:encoded><![CDATA[
      <img src="https://s.w.org/images/core/emoji/15/svg/1f600.svg"><img width="1" height="1" src="https://s.test/conta.gif">
      <img src="data:image/svg+xml,abc" data-lazy-src="//s.test/foto.jpg">]]></content:encoded></item>
    <item><title>Due</title><link>https://s.test/b</link><enclosure url="http://s.test/e.jpg" type="image/jpeg"/></item>
    <item><title>Tre</title><link>https://s.test/c</link><description><![CDATA[<img src="/wp-content/c.jpg">]]></description></item>
  </channel></rss>`;
  assert.deepEqual(leggiFeed(xml).map((n) => n.immagine), ['https://s.test/foto.jpg', 'https://s.test/e.jpg', 'https://s.test/wp-content/c.jpg']);
});

const BANNER = 'https://www.radioluna.it/news/wp-content/uploads/2026/09/Bodema-1200x600-banner-Suzuki-Latina-Aprilia_AX.jpg';

test('pubblicità: i banner si riconoscono, le foto vere con nomi simili no', () => {
  for (const u of [BANNER, 'https://s.test/up/Pubblicit%C3%A0-negozio.jpg', 'https://s.test/up/negozio-728x90.gif', 'https://ad.doubleclick.net/x.jpg', 'https://s.test/up/Logo_Gazzettino_A-e1591280420372.png']) assert.equal(ePubblicita(u), true, u);
  for (const u of [
    null, 'https://s.test/up/MOTIVI-DI-ORDINE-E-SICUREZZA-PUBBLICA3.jpg', 'https://s.test/up/APRILIA_PD_ACQUAPUBBLICA.jpeg',
    'https://s.test/up/foto-1200x675.jpg', 'https://s.test/up/foto-300x250.jpg', 'https://s.test/banner/foto.jpg', 'https://s.test/up/logopedista-asl.jpg', 'https://s.test/up/nuovo-logo-comune.jpg'
  ]) assert.equal(ePubblicita(u), false, String(u));
});

test('pubblicità nel feed: il banner nel testo non diventa la foto, nemmeno se il nome non lo dice ma è in tante notizie', () => {
  const voce = (n, img) => `<item><title>Notizia ${n}</title><link>https://s.test/${n}</link><content:encoded><![CDATA[${img.map((u) => `<img src="${u}">`).join('')}]]></content:encoded></item>`;
  const foto = (xml) => leggiFeed(`<rss><channel>${xml}</channel></rss>`).map((n) => n.immagine);
  assert.deepEqual(foto(voce(1, [BANNER, 'https://s.test/altro.jpg'])), [null]); // si prenderà quella della pagina
  const auto = 'https://s.test/concessionaria.jpg';
  assert.deepEqual(foto([1, 2, 3].map((n) => voce(n, [auto])).join('') + voce(4, ['https://s.test/vera.jpg'])), [null, null, null, 'https://s.test/vera.jpg']);
  assert.deepEqual(foto([1, 2].map((n) => voce(n, [auto])).join('')), [auto, auto]); // due volte può essere una foto d'archivio
});

test('pubblicità già in archivio: si toglie e si prende la foto della pagina, mai di nuovo il banner', async () => {
  const arts = [1, 2, 3].map((n) => ({ id: `${n}`, link: `https://s.test/${n}`, data: oreFa(n), immagine: n === 3 ? 'https://s.test/vera.jpg' : BANNER, immagineProvata: true, immagineVerificata: true }));
  assert.equal(togliPubblicita(arts), 2);
  const fetchFn = async (url) => {
    if (url.endsWith('/robots.txt')) return nonTrovato();
    return risposta(`<meta property="og:image" content="${url === 'https://s.test/1' ? 'https://s.test/polizia.jpg' : BANNER}">`);
  };
  await trovaFotoMancanti(arts, { fetchFn, adesso: ADESSO });
  assert.deepEqual(arts.map((a) => a.immagine), ['https://s.test/polizia.jpg', null, 'https://s.test/vera.jpg']);
  assert.equal(togliPubblicita(arts), 0); // al giro dopo non c'è più niente da togliere
});

test('pagina: og:image, e se la pagina ha la stessa foto più piccola (srcset) si prende quella da ~800 punti', () => {
  const html = '<html><head><meta property="og:title" content="x"><meta property="og:image" content="/wp-content/foto.jpg"></head></html>';
  assert.equal(immagineDaPagina(html, 'https://www.aprilianews.it/cronaca/x/'), 'https://www.aprilianews.it/wp-content/foto.jpg');
  assert.equal(immagineDaPagina('<meta name="twitter:image" content="http://insicuro.test/a.jpg">', 'https://a.test/'), null); // solo https
  assert.equal(immagineDaPagina('<html></html>', 'https://a.test/'), null);
  // caso Aprilia News: og:image è l'originale "-scaled" da 2560 punti
  const wp = `<meta property="og:image" content="https://w.test/up/IMG_7799-scaled.jpeg">
    <img class="altra" srcset="https://w.test/up/logo-300x100.png 300w, https://w.test/up/logo.png 900w">
    <img class="wp-post-image" src="https://w.test/up/IMG_7799-1024x683.jpeg"
      srcset="https://w.test/up/IMG_7799-300x200.jpeg 300w, https://w.test/up/IMG_7799-1024x683.jpeg 1024w, https://w.test/up/IMG_7799-768x512.jpeg 768w, https://w.test/up/IMG_7799-scaled.jpeg 2560w">`;
  assert.equal(immagineDaPagina(wp, 'https://w.test/x/'), 'https://w.test/up/IMG_7799-1024x683.jpeg');
  // solo misure piccole: si prende la più grande
  assert.equal(versioneLeggera('<img srcset="/a-150x150.jpg 150w, /a-300x200.jpg 300w">', 'https://w.test/a.jpg', 'https://w.test/'), 'https://w.test/a-300x200.jpg');
  assert.equal(versioneLeggera('<img srcset="/b-300x200.jpg 300w">', 'https://w.test/a.jpg', 'https://w.test/'), null); // altra foto
});

test('foto mancanti: pagina letta una volta, Google e robots rispettati, si riprova se il sito non risponde', async () => {
  const arts = [
    { id: '1', link: 'https://a.test/uno', data: oreFa(1), immagine: null },
    { id: '2', link: 'https://news.google.com/rss/articles/CBMxxxx', data: oreFa(1), immagine: null },
    { id: '3', link: 'https://a.test/tre', data: oreFa(1), immagine: 'https://a.test/gia.jpg' },
    { id: '4', link: 'https://vietato.test/x', data: oreFa(1), immagine: null },
    { id: '5', link: 'https://a.test/vecchia', data: oreFa(240), immagine: null },
    { id: '6', link: 'https://lento.test/sei', data: oreFa(1), immagine: null }
  ];
  const chiamate = [];
  const fetchFn = async (url) => {
    chiamate.push(url);
    if (url === 'https://vietato.test/robots.txt') return risposta('User-agent: *\nDisallow: /');
    if (url.endsWith('/robots.txt')) return nonTrovato();
    if (url === 'https://a.test/uno') return risposta('<meta property="og:image" content="https://a.test/uno.jpg">');
    if (url === 'https://lento.test/sei') throw new Error('tempo scaduto');
    return risposta('', { status: 500 });
  };
  const r = await trovaFotoMancanti(arts, { fetchFn, adesso: ADESSO });
  assert.equal(arts[0].immagine, 'https://a.test/uno.jpg');
  assert.equal(arts[1].immagine, null);                     // link di Google: saltato
  assert.equal(arts[2].immagine, 'https://a.test/gia.jpg'); // già con foto: non toccata
  assert.equal(arts[3].immagine, null);                     // vietato da robots.txt: non letta
  assert.ok(!chiamate.includes('https://vietato.test/x'));
  assert.ok(!chiamate.includes('https://a.test/vecchia'));  // troppo vecchia
  assert.equal(r.trovate, 1);
  assert.equal(arts[0].immagineProvata, true);              // pagina letta: non si riprova
  assert.equal(arts[5].immagineProvata, undefined);         // sito che non risponde: si riprova al giro dopo...
  await trovaFotoMancanti(arts, { fetchFn, adesso: ADESSO });
  await trovaFotoMancanti(arts, { fetchFn, adesso: ADESSO });
  assert.equal(arts[5].immagineTentativi, 3);
  assert.equal(arts[5].immagineProvata, true);              // ...ma al massimo 3 volte
  await trovaFotoMancanti(arts, { fetchFn, adesso: ADESSO });
  assert.equal(chiamate.filter((u) => u === 'https://lento.test/sei').length, 3);
});

test('controllo foto: indirizzo rotto (404 o pagina al posto della foto) si toglie e si prende quella della pagina; un 403 no', async () => {
  const arts = [
    { id: 'r', link: 'https://s.test/rotta', data: oreFa(1), immagine: 'https://s.test/sparita.jpg' },
    { id: 'p', link: 'https://s.test/pagina', data: oreFa(2), immagine: 'https://s.test/non-foto.jpg' },
    { id: 'v', link: 'https://s.test/vietata', data: oreFa(3), immagine: 'https://cdn.test/bloccata.jpg' },
    { id: 'o', link: 'https://s.test/ok', data: oreFa(4), immagine: 'https://s.test/buona.jpg' },
    { id: 'x', link: 'https://s.test/vecchia', data: oreFa(100), immagine: 'https://s.test/vecchia.jpg' }
  ];
  const metodi = [];
  const fetchFn = async (url, opz = {}) => {
    metodi.push(`${opz.method ?? 'GET'} ${url}`);
    if (url === 'https://s.test/sparita.jpg') return risposta('', { status: 404 });
    if (url === 'https://s.test/non-foto.jpg') return risposta('<html>', { tipo: 'text/html; charset=utf-8' });
    if (url === 'https://cdn.test/bloccata.jpg') return risposta('', { status: 403, tipo: 'text/html' });
    if (url === 'https://s.test/buona.jpg') return risposta('', { tipo: 'image/jpeg' });
    if (url.endsWith('/robots.txt')) return nonTrovato();
    if (url === 'https://s.test/rotta') return risposta('<meta property="og:image" content="https://s.test/nuova.jpg">');
    if (url === 'https://s.test/pagina') return risposta('<meta property="og:image" content="https://s.test/non-foto.jpg">');
    return risposta('', { status: 500 });
  };
  const r = await controllaFoto(arts, { fetchFn, adesso: ADESSO });
  assert.equal(r.rotte, 2);
  assert.equal(arts[0].immagine, null);
  assert.equal(arts[0].immagineRotta, 'https://s.test/sparita.jpg');
  assert.equal(arts[1].immagine, null);
  assert.equal(arts[2].immagine, 'https://cdn.test/bloccata.jpg'); // 403: resta (sul telefono può funzionare)
  assert.equal(arts[2].immagineVerificata, undefined);              // si riproverà
  assert.equal(arts[3].immagineVerificata, true);
  assert.equal(arts[4].immagineVerificata, undefined);              // troppo vecchia: non controllata
  assert.ok(metodi.includes('HEAD https://s.test/buona.jpg'));       // solo intestazioni, la foto non si scarica
  // poi le foto rotte si cercano nella pagina: una si trova, l'altra no (la pagina indica la stessa foto rotta)
  await trovaFotoMancanti(arts, { fetchFn, adesso: ADESSO });
  assert.equal(arts[0].immagine, 'https://s.test/nuova.jpg');
  assert.equal(arts[1].immagine, null);
  // il 403 si riprova al massimo 3 volte, poi la foto resta "incerta"
  await controllaFoto(arts, { fetchFn, adesso: ADESSO });
  await controllaFoto(arts, { fetchFn, adesso: ADESSO });
  assert.equal(arts[2].immagineVerificata, 'incerta');
  assert.equal(arts[2].immagine, 'https://cdn.test/bloccata.jpg');
});

test('gruppo della stessa notizia: vince l\'articolo con la foto e le foto degli altri restano come riserva', () => {
  const ranking = { raggruppamento: { sogliaTitoli: 0.5, finestraOre: 36 }, bonusPerFonteInPiu: 0.2, mezzaVitaOre: 12 };
  const base = { sottotitolo: 'Controlli della polizia locale in via dei Rutuli', categoria: 'cronaca', sezioniSito: [] };
  const storie = costruisciStorie([
    { ...base, id: 'a', titolo: 'Aprilia, maxi controlli in via dei Rutuli: tre denunce', link: 'https://a.test/1', fonte: 'A', data: oreFa(3), immagine: null },
    { ...base, id: 'b', titolo: 'Aprilia, maxi controlli in via dei Rutuli: tre denunciati', link: 'https://b.test/1', fonte: 'B', data: oreFa(2), immagine: 'https://b.test/foto.jpg' },
    { ...base, id: 'c', titolo: 'Maxi controlli in via dei Rutuli ad Aprilia, tre denunce', link: 'https://c.test/1', fonte: 'C', data: oreFa(1), immagine: 'https://c.test/foto.jpg' }
  ], {}, ranking, ADESSO);
  assert.equal(storie.length, 1);
  assert.equal(storie[0].fonte, 'B');                       // A è uscito prima ma non ha la foto: vince B, il primo con la foto
  assert.equal(storie[0].immagine, 'https://b.test/foto.jpg');
  assert.deepEqual(storie[0].altreFoto, ['https://c.test/foto.jpg']);
});

test('Google Notizie: si trova l\'articolo vero nel feed del giornale (link e foto veri), rispettando robots.txt', async () => {
  assert.equal(trovaNelFeed('Aprilia, Parco dei Mille nel degrado: divelta cabina elettrica', [
    { titolo: 'Latina, nuovo parcheggio in centro' }, { titolo: 'Aprilia, Parco dei Mille nel degrado: divelta la cabina elettrica', link: 'x' }
  ])?.link, 'x');
  assert.equal(trovaNelFeed('Aprilia, arrestato un uomo', [{ titolo: 'Latina, nuovo parcheggio in centro' }]), null);
  const arts = [
    { id: 'g1', fonteId: 'googlenews', fonte: 'LatinaNews', fonteUrl: 'https://www.latinanews.test', titolo: 'Aprilia, Parco dei Mille nel degrado: divelta cabina elettrica', sottotitolo: '', link: 'https://news.google.com/rss/articles/AAA', data: oreFa(2), immagine: null },
    { id: 'g2', fonteId: 'googlenews', fonte: 'LatinaNews', fonteUrl: 'https://www.latinanews.test', titolo: 'Aprilia, una notizia che nel feed non c\'è', sottotitolo: '', link: 'https://news.google.com/rss/articles/BBB', data: oreFa(3), immagine: null },
    { id: 'g3', fonteId: 'googlenews', fonte: 'Chiuso', fonteUrl: 'https://chiuso.test', titolo: 'Aprilia, notizia da un sito che vieta i programmi', sottotitolo: '', link: 'https://news.google.com/rss/articles/CCC', data: oreFa(3), immagine: null }
  ];
  const feed = `<rss><channel><item><title>Aprilia, Parco dei Mille nel degrado: divelta la cabina elettrica</title><link>https://www.latinanews.test/aprilia-parco-dei-mille/</link>
    <description>Nella notte distrutta una cabina.</description><media:content url="https://www.latinanews.test/up/parco.jpg"/></item></channel></rss>`;
  const chiamate = [];
  const fetchFn = async (url) => {
    chiamate.push(url);
    if (url === 'https://chiuso.test/robots.txt') return risposta('User-agent: *\nDisallow: /');
    if (url.endsWith('/robots.txt')) return nonTrovato();
    if (url === 'https://www.latinanews.test/') return risposta('<link rel="alternate" type="application/rss+xml" href="https://www.latinanews.test/feed/">');
    if (url === 'https://www.latinanews.test/feed/') return risposta(feed, { tipo: 'application/rss+xml' });
    if (url === 'https://chiuso.test/') return risposta('<link rel="alternate" type="application/rss+xml" href="/feed/">');
    return nonTrovato();
  };
  const r = await trovaOriginaliGoogle(arts, { fetchFn, adesso: ADESSO });
  assert.equal(r.trovati, 1);
  assert.equal(arts[0].link, 'https://www.latinanews.test/aprilia-parco-dei-mille/');
  assert.equal(arts[0].linkGoogle, 'https://news.google.com/rss/articles/AAA');
  assert.equal(arts[0].immagine, 'https://www.latinanews.test/up/parco.jpg');
  assert.equal(arts[0].sottotitolo, 'Nella notte distrutta una cabina.');
  assert.equal(arts[1].link, 'https://news.google.com/rss/articles/BBB'); // non trovata: resta com'era
  assert.ok(!chiamate.includes('https://chiuso.test/feed/'));             // robots.txt lo vieta
  // ogni notizia si prova al massimo 3 volte
  await trovaOriginaliGoogle(arts, { fetchFn, adesso: ADESSO });
  await trovaOriginaliGoogle(arts, { fetchFn, adesso: ADESSO });
  const prima = chiamate.length;
  await trovaOriginaliGoogle(arts, { fetchFn, adesso: ADESSO });
  assert.equal(chiamate.length, prima);
  // trovato l'articolo vero, la foto si può cercare anche nella sua pagina (non è più un link di Google)
  assert.equal(arts[0].fonteId, 'googlenews');
});

test('Google Notizie: se l\'articolo non è più nel feed (solo le ultime notizie) si usa la ricerca del sito, se robots.txt lo permette', async () => {
  assert.equal(indirizzoRicerca('https://g.test', 'Aprilia, via Caligola: rifiuti abbandonati e degrado'),
    'https://g.test/?s=aprilia%20caligola%20rifiuti%20abbandonati%20degrado&feed=rss2');
  assert.equal(indirizzoRicerca('https://g.test', 'Città più bella'), 'https://g.test/?s=citt%C3%A0%20bella&feed=rss2'); // accenti tenuti
  const arts = [
    { id: 'g1', fonteId: 'googlenews', fonteUrl: 'https://g.test', titolo: 'Aprilia, via Caligola: rifiuti abbandonati e degrado', sottotitolo: '', link: 'https://news.google.com/rss/articles/A', data: oreFa(20), immagine: null },
    { id: 'g2', fonteId: 'googlenews', fonteUrl: 'https://nocerca.test', titolo: 'Aprilia, via Caligola: rifiuti abbandonati e degrado', sottotitolo: '', link: 'https://news.google.com/rss/articles/B', data: oreFa(20), immagine: null }
  ];
  const ultime = '<rss><channel><item><title>Latina, altra notizia di oggi</title><link>https://g.test/oggi/</link></item></channel></rss>';
  const ricerca = `<rss><channel><item><title>Aprilia, via Caligola: rifiuti abbandonati e degrado</title><link>https://g.test/caligola/</link>
    <media:content url="https://g.test/up/caligola.jpg"/></item></channel></rss>`;
  const chiamate = [];
  const fetchFn = async (url) => {
    chiamate.push(url);
    if (url === 'https://nocerca.test/robots.txt') return risposta('User-agent: *\nDisallow: /?s=');
    if (url.endsWith('/robots.txt')) return nonTrovato();
    if (url.endsWith('/feed/')) return risposta(ultime);
    if (url.startsWith('https://g.test/?s=')) return risposta(ricerca);
    return nonTrovato();
  };
  const r = await trovaOriginaliGoogle(arts, { fetchFn, adesso: ADESSO });
  assert.equal(r.trovati, 1);
  assert.equal(arts[0].link, 'https://g.test/caligola/');
  assert.equal(arts[0].immagine, 'https://g.test/up/caligola.jpg');
  assert.equal(arts[1].link, 'https://news.google.com/rss/articles/B');
  assert.ok(!chiamate.some((u) => u.startsWith('https://nocerca.test/?s=')));
});

test('foto pesanti: si prende la misura da telefono già pronta sul sito; leggere, altri siti ed errori restano come sono', async () => {
  const su = (n) => `https://s.test/wp-content/uploads/2026/12/${n}`;
  const arts = [
    { id: 'p', data: oreFa(1), immagine: su('grande-scaled.jpg') },
    { id: 'l', data: oreFa(2), immagine: su('leggera.jpg') },
    { id: 's', data: oreFa(3), immagine: su('senza-misure.jpg') },
    { id: 'r', data: oreFa(4), immagine: 'https://rotto.test/wp-content/uploads/a.jpg' },
    { id: 'c', data: oreFa(5), immagine: 'https://cdn.test/foto.jpg' }
  ];
  const chieste = [];
  const fetchFn = async (url, opz = {}) => {
    chieste.push(url);
    if (opz.method === 'HEAD') { const r = risposta('', { tipo: 'image/jpeg' }); r.headers.set('content-length', url.includes('leggera') ? '90000' : '700000'); return r; }
    if (url.endsWith('/robots.txt')) return nonTrovato();
    if (url.startsWith('https://s.test/wp-json/') && url.includes('search=grande&')) return risposta(JSON.stringify([
      { source_url: su('grande-altra.jpg'), media_details: { sizes: { large: { width: 750, filesize: 1000, source_url: su('sbagliata.jpg') } } } },
      { source_url: su('grande-scaled.jpg'), media_details: { sizes: {
        medium: { width: 200, filesize: 7000, source_url: su('grande-200x150.jpg') },
        enorme: { width: 1536, filesize: 285000, source_url: su('grande-1536x1152.jpg') },
        large: { width: 750, filesize: 74000, source_url: su('grande-750x563.jpg') } } } }]));
    if (url.startsWith('https://s.test/wp-json/')) return risposta('[]');
    return risposta('', { status: 500 });
  };
  assert.deepEqual(await alleggerisciFoto(arts, { fetchFn, adesso: ADESSO }), { provate: 4, alleggerite: 1 });
  assert.deepEqual(arts.map((a) => a.immagine), [su('grande-750x563.jpg'), su('leggera.jpg'), su('senza-misure.jpg'), 'https://rotto.test/wp-content/uploads/a.jpg', 'https://cdn.test/foto.jpg']);
  const quante = chieste.length;
  await alleggerisciFoto(arts, { fetchFn, adesso: ADESSO }); // ogni foto si prova una volta sola
  assert.equal(chieste.length, quante);
});
