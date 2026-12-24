// Controllo delle foto sulle notizie vere dell'archivio: per ogni fonte quante notizie hanno la foto,
// quante foto si caricano davvero (dicendo chi siamo, come nell'app), quanto pesano, e perché le altre mancano.
// Prova anche le soluzioni: foto più leggera dalla pagina (srcset) e articolo vero delle notizie di Google Notizie.
// Uso: node strumenti/controlla-foto.mjs [giorni] [file-di-uscita.md]
// Fa richieste ai siti (poche: al massimo 8 foto e 2 pagine per fonte). Non scrive niente in dati/.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ePubblicita } from '../src/rss.mjs';
import { USER_AGENT, immagineDaPagina, togliPubblicita, trovaFotoMancanti } from '../src/immagini.mjs';
import { trovaOriginaliGoogle, apriSito, piuSimile } from '../src/originali-google.mjs';
import { leggiRobots, vietato } from '../src/robots.mjs';
import { leggiRisultatiGoogle } from '../src/scopri-siti.mjs';

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const leggi = async (f) => JSON.parse(await readFile(path.join(radice, 'dati', f), 'utf8'));
const [giorni = '3', uscita] = process.argv.slice(2);
const adesso = Date.now();
const { articoli: tutti } = await leggi('archivio.json');
const siti = await leggi('config/siti.json');
const articoli = tutti.filter((a) => new Date(a.data).getTime() >= adesso - Number(giorni) * 24 * 3600e3);

// misure dell'immagine dai primi byte (JPEG, PNG, WebP, GIF)
function misure(b) {
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50) return `${b.readUInt32BE(16)}×${b.readUInt32BE(20)}`;
  if (b.length > 10 && b.toString('ascii', 0, 3) === 'GIF') return `${b.readUInt16LE(6)}×${b.readUInt16LE(8)}`;
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const t = b.toString('ascii', 12, 16);
    if (t === 'VP8X') return `${1 + b.readUIntLE(24, 3)}×${1 + b.readUIntLE(27, 3)}`;
    if (t === 'VP8 ') return `${b.readUInt16LE(26) & 0x3fff}×${b.readUInt16LE(28) & 0x3fff}`;
    if (t === 'VP8L') { const n = b.readUInt32LE(21); return `${1 + (n & 0x3fff)}×${1 + ((n >> 14) & 0x3fff)}`; }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return `${b.readUInt16BE(i + 7)}×${b.readUInt16BE(i + 5)}`;
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return '?';
}

async function provaImmagine(url, referer) {
  const inizio = Date.now();
  try {
    const r = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'image/avif,image/webp,image/*,*/*;q=0.8', ...(referer ? { referer } : {}) }, signal: AbortSignal.timeout(15000), redirect: 'follow' });
    const buf = Buffer.from(await r.arrayBuffer());
    return { stato: r.status, tipo: (r.headers.get('content-type') || '').split(';')[0], kb: Math.round(buf.length / 1024), misure: r.ok ? misure(buf) : '', ms: Date.now() - inizio };
  } catch (e) {
    return { stato: 'errore', tipo: String(e.cause?.code || e.name || e.message), kb: 0, misure: '', ms: Date.now() - inizio };
  }
}

async function pagina(url) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15000), redirect: 'follow' });
    return { stato: r.status, html: r.ok ? await r.text() : '' };
  } catch (e) { return { stato: String(e.cause?.code || e.name), html: '' }; }
}

const righe = [`# Controllo foto (${new Date(adesso).toLocaleString('it-IT', { timeZone: 'Europe/Rome' })})`, '',
  `Notizie degli ultimi ${giorni} giorni in archivio: ${articoli.length}. Foto provate dicendo che arriviamo da aprilialive.it, come fa l'app.`, ''];
const perFonte = new Map();
for (const a of articoli) {
  const k = a.fonteId === 'googlenews' ? 'googlenews' : a.fonteId;
  if (!perFonte.has(k)) perFonte.set(k, []);
  perFonte.get(k).push(a);
}

righe.push('## Riepilogo per fonte', '', '| Fonte | Notizie | Con foto | Foto provate | Si caricano | Peso medio | Più pesante |', '|---|---|---|---|---|---|---|');
const dettagli = [];
for (const [id, lista] of perFonte) {
  const nome = siti.find((s) => s.id === id)?.nome ?? id;
  const conFoto = lista.filter((a) => a.immagine);
  const prove = [];
  for (const a of conFoto.slice(0, 8)) {
    const r = await provaImmagine(a.immagine, 'https://aprilialive.it/');
    // se non si carica: con il referrer del sito si carica? (= blocco "hotlink")
    if (r.stato !== 200) r.conReferer = (await provaImmagine(a.immagine, new URL(a.link).origin + '/')).stato;
    prove.push({ a, r });
  }
  const ok = prove.filter((p) => p.r.stato === 200 && /^image\//.test(p.r.tipo));
  const media = ok.length ? Math.round(ok.reduce((s, p) => s + p.r.kb, 0) / ok.length) : 0;
  const max = ok.reduce((m, p) => (p.r.kb > (m?.r.kb ?? -1) ? p : m), null);
  righe.push(`| ${nome} | ${lista.length} | ${conFoto.length} | ${prove.length} | ${ok.length} | ${media} KB | ${max ? `${max.r.kb} KB (${max.r.misure})` : '-'} |`);
  dettagli.push({ id, nome, lista, prove });
}

righe.push('', '## Dettaglio', '');
for (const { id, nome, lista, prove } of dettagli) {
  righe.push(`### ${nome}`, '');
  for (const { a, r } of prove) {
    righe.push(`- ${r.stato === 200 ? 'OK' : 'NO'} ${r.stato} ${r.tipo} ${r.kb} KB ${r.misure} ${r.ms} ms${r.conReferer ? ` (con referrer del sito: ${r.conReferer})` : ''} — ${a.immagine}`);
  }
  const senza = lista.filter((a) => !a.immagine);
  if (id !== 'googlenews') {
    for (const a of senza.slice(0, 2)) {
      const p = await pagina(a.link);
      righe.push(`- SENZA FOTO: ${a.titolo} — pagina ${p.stato}, og:image: ${immagineDaPagina(p.html, a.link) ?? 'nessuna'} (provata prima: ${a.immagineProvata ? 'sì' : 'no'})`);
    }
    // foto più leggera dalla pagina? (si prova su una notizia con foto)
    const pesante = prove.filter((p) => p.r.stato === 200).sort((x, y) => y.r.kb - x.r.kb)[0];
    const campione = pesante?.a ?? lista.find((a) => a.immagine);
    if (campione) {
      const p = await pagina(campione.link);
      const leggera = immagineDaPagina(p.html, campione.link);
      if (leggera && leggera !== campione.immagine) {
        const r = await provaImmagine(leggera);
        righe.push(`- Foto dalla pagina (misura per telefono): ${r.kb} KB ${r.misure} — ${leggera}`);
      } else righe.push(`- Foto dalla pagina: ${leggera ? 'la stessa del feed' : `nessuna (pagina ${p.stato})`}`);
    }
  } else if (senza.length) righe.push(`- ${senza.length} notizie senza foto (Google Notizie non manda foto e il link porta a Google)`);
  righe.push('');
}

// banner pubblicitari presi per foto: quali sono e quale foto si trova al loro posto nella pagina dell'articolo
const conBanner = articoli.filter((a) => ePubblicita(a.immagine)).map((a) => ({ ...a }));
togliPubblicita(conBanner);
await trovaFotoMancanti(conBanner, { fetchFn: fetch, adesso, giorni: Number(giorni), massimo: 30 });
righe.push(`## Pubblicità al posto della foto: ${conBanner.length}`, '');
for (const a of conBanner) {
  const r = a.immagine && (await provaImmagine(a.immagine));
  righe.push(`- ${a.fonte}: ${a.titolo} — tolta ${a.immagineRotta} → ${r ? `${a.immagine} (${r.stato} ${r.tipo} ${r.misure})` : 'nessuna foto nella pagina'}`);
}
righe.push('');

// Google Notizie: si trova l'articolo vero nel feed del giornale?
const google = siti.find((s) => s.tipo === 'googlenews');
if (google) {
  const noti = new Set(siti.filter((s) => s.tipo !== 'googlenews').map((s) => new URL(s.sito).hostname.replace(/^www\./, '')));
  const risultati = [];
  for (const q of google.ricerche ?? []) {
    const r = await pagina(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:2d&hl=it&gl=IT&ceid=IT:it`);
    if (r.html) risultati.push(...leggiRisultatiGoogle(r.html));
  }
  const unici = [...new Map(risultati.filter((n) => !noti.has(new URL(n.fonteUrl).hostname.replace(/^www\./, ''))).map((n) => [n.id, n])).values()]
    .map((n) => ({ ...n, fonteId: 'googlenews', fonte: n.fonteNome }));
  await trovaOriginaliGoogle(unici, { fetchFn: fetch, adesso, massimoSiti: 20, massimoRicerche: 30 });
  // come nel raccoglitore: trovato l'articolo vero, se il feed non ha la foto si legge quella della sua pagina
  await trovaFotoMancanti(unici.filter((n) => n.linkGoogle), { fetchFn: fetch, adesso, massimo: 30 });
  righe.push('## Google Notizie: articolo vero trovato nel feed del giornale?', '', '| Giornale | Notizie | Articolo vero trovato | Con foto (feed o pagina) |', '|---|---|---|---|');
  const gruppi = new Map();
  for (const n of unici) { const k = n.fonte; if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(n); }
  for (const [g, l] of gruppi) righe.push(`| ${g} (${new URL(l[0].fonteUrl).hostname}) | ${l.length} | ${l.filter((n) => n.linkGoogle).length} | ${l.filter((n) => n.immagine).length} |`);
  righe.push('', 'Dettaglio (feed letto e titolo più simile nel feed; se non c\'è, si usa la ricerca del sito):', '');
  for (const [g, l] of gruppi) {
    const { notizie: feed } = await apriSito(fetch, new URL(l[0].fonteUrl).origin.replace(/^http:/, 'https:')).catch(() => ({ notizie: null }));
    righe.push(`- ${g}: ${feed ? `feed con ${feed.length} notizie` : 'feed non trovato'}`);
    for (const n of l) {
      const { notizia, punti } = feed ? piuSimile(n.titolo, feed) : { notizia: null, punti: 0 };
      righe.push(`  - ${n.linkGoogle ? 'TROVATO' : 'no'} ${punti.toFixed(2)} «${n.titolo}»${notizia ? ` ↔ «${notizia.titolo}» (${notizia.data?.slice(0, 10) ?? '?'})` : ''}`);
    }
  }
  righe.push('');
}

// robots.txt: se non risponde il sito non si legge (robots.mjs), quindi deve rispondere per tutti
righe.push('## robots.txt dei siti accesi', '');
for (const s of siti.filter((x) => x.attivo && x.sito)) {
  const origine = new URL(s.feed || s.sito).origin;
  const r = await leggiRobots(fetch, origine);
  righe.push(`- ${s.nome}: ${r === null ? 'NON RISPONDE, non si legge' : vietato(r, new URL(s.feed || s.sito).pathname) ? 'VIETA la lettura' : 'va bene'}`);
}
righe.push('');

const testo = righe.join('\n');
if (uscita) await writeFile(uscita, testo);
else console.log(testo);
