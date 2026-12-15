// Controllo delle testate nuove scoperte con le ricerche generiche su Google Notizie (15/12).
// Per ogni testata che parla della città di Aprilia e che non leggiamo ancora: ha un feed? robots.txt lo vieta?
// quante notizie su Aprilia ha nel feed (stesso filtro rigoroso del raccoglitore)? quante hanno la foto?
// Uso: node strumenti/controlla-testate.mjs [file-di-uscita.md]
// Fa richieste a Google Notizie e ai siti. Non scrive niente in dati/.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiFeed } from '../src/rss.mjs';
import { leggiRisultatiGoogle } from '../src/scopri-siti.mjs';
import { eAprilia } from '../src/omonimie.mjs';
import { vietato } from '../src/robots.mjs';

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const leggi = async (f) => JSON.parse(await readFile(path.join(radice, 'dati', f), 'utf8'));
const siti = await leggi('config/siti.json');
const ignorati = (await leggi('config/siti-ignorati.json')).domini ?? [];
const filtro = await leggi('config/filtro-aprilia.json');
const UA = 'AprilialiveBot/0.1 (+https://github.com/esniom98/aprilia-live)';
const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
const noti = new Set([...siti.filter((s) => s.tipo !== 'googlenews').map((s) => dominio(s.sito)), ...ignorati]);
const scarica = async (url) => { const r = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000), redirect: 'follow' }); if (!r.ok) throw new Error(`risposta ${r.status}`); return r.text(); };

const ricerche = ['Aprilia', 'notizie Aprilia', 'news Aprilia', 'Aprilia Latina', 'Aprilia carabinieri polizia', 'Aprilia sindaco comune', 'Aprilia Campoverde', 'Aprilia scuola ospedale'];
const mappa = new Map();
for (const q of ricerche) {
  try {
    const xml = await scarica(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:30d&hl=it&gl=IT&ceid=IT:it`);
    for (const n of leggiRisultatiGoogle(xml)) {
      const d = dominio(n.fonteUrl);
      if (!d || noti.has(d) || /(^|\.)google\./.test(d) || /(^|\.)msn\.com$/.test(d)) continue;
      if (!eAprilia({ titolo: n.titolo, sottotitolo: '', link: '', sezioniSito: [] }, filtro, 'provincia')) continue;
      const c = mappa.get(d) ?? { d, nome: n.fonteNome || d, sito: new URL(n.fonteUrl).origin, titoli: new Set() };
      c.titoli.add(n.titolo); mappa.set(d, c);
    }
  } catch (e) { console.error(`${q}: ${e.message}`); }
}

async function candidatiFeed(sito) {
  const lista = [];
  try {
    const home = await scarica(sito);
    for (const m of home.matchAll(/<link\b[^>]*>/gi)) {
      if (/rel=["']alternate["']/i.test(m[0]) && /(rss|atom)\+xml/i.test(m[0])) {
        const h = m[0].match(/href=["']([^"']+)["']/i)?.[1];
        if (h) lista.push(new URL(h.replace(/&amp;/g, '&'), sito).href);
      }
    }
  } catch { /* home non leggibile */ }
  lista.push(`${sito}/feed/`, `${sito}/rss/`, `${sito}/rss.xml`, `${sito}/feed`);
  return [...new Set(lista)];
}

const righe = [];
for (const c of [...mappa.values()].sort((a, b) => b.titoli.size - a.titoli.size)) {
  const r = { ...c, notizie: c.titoli.size, esempio: [...c.titoli][0], feed: null, stato: '', inFeed: 0, suAprilia: 0, conFoto: 0 };
  for (const f of await candidatiFeed(c.sito)) {
    try {
      const u = new URL(f);
      try { if (vietato(await scarica(`${u.origin}/robots.txt`), u.pathname)) { r.stato = 'vietato da robots.txt'; continue; } } catch { /* robots assente */ }
      const notizie = leggiFeed(await scarica(f));
      if (!notizie.length) continue;
      r.feed = f; r.stato = 'ok'; r.inFeed = notizie.length;
      const su = notizie.filter((n) => eAprilia(n, filtro, 'provincia'));
      r.suAprilia = su.length; r.conFoto = su.filter((n) => n.immagine).length;
      break;
    } catch (e) { r.stato = r.stato || e.message; }
  }
  righe.push(r);
}
const out = ['# Testate nuove trovate con Google Notizie (ultimi 30 giorni)', '',
  '| Testata | Notizie su Aprilia (Google) | Feed | Nel feed: totali / su Aprilia / con foto | Stato | Esempio |', '|---|---|---|---|---|---|',
  ...righe.map((r) => `| ${r.nome} (${r.d}) | ${r.notizie} | ${r.feed ?? 'non trovato'} | ${r.inFeed} / ${r.suAprilia} / ${r.conFoto} | ${r.stato || 'nessun feed'} | ${r.esempio.slice(0, 90)} |`)].join('\n') + '\n';
if (process.argv[2]) await writeFile(process.argv[2], out);
console.log(out);
