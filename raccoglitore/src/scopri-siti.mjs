// Controllo mensile: cerca nuovi siti che pubblicano notizie su Aprilia e li SUGGERISCE all'admin.
// Non aggiunge nulla da solo: l'admin approva a mano (sposta il sito in dati/config/siti.json).
// Uso: node src/scopri-siti.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiFeed, decodifica } from './rss.mjs';
import { eAprilia } from './omonimie.mjs';

const USER_AGENT = 'AprilialiveBot/0.1 (+https://github.com/esniom98/aprilia-live)';

// Ricerche fatte su Google News (feed pubblico): ognuna restituisce le ultime notizie di molte testate.
export const RICERCHE = ['Aprilia Latina', 'Aprilia sindaco comune', 'Aprilia carabinieri', 'Aprilia ospedale scuola', 'Aprilia Campoverde'];
const urlRicerca = (q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:30d&hl=it&gl=IT&ceid=IT:it`;

const dominio = (url) => new URL(url).hostname.replace(/^www\./, '').toLowerCase();

/** Legge un feed di Google News e restituisce le notizie con la testata di origine. */
export function leggiRisultatiGoogle(xml) {
  const notizie = leggiFeed(xml);
  const origini = [...xml.matchAll(/<source\s+url=["']([^"']+)["'][^>]*>([\s\S]*?)<\/source>/gi)];
  const blocchi = xml.split(/<item>/i).slice(1);
  return notizie.map((n, i) => {
    const m = blocchi[i]?.match(/<source\s+url=["']([^"']+)["'][^>]*>([\s\S]*?)<\/source>/i);
    const fonteNome = m ? decodifica(m[2].replace(/<!\[CDATA\[|\]\]>/g, '')).trim() : '';
    const fonteUrl = m ? decodifica(m[1]) : null;
    // Google mette " - Testata" in fondo al titolo: lo togliamo
    const titolo = fonteNome && n.titolo.endsWith(` - ${fonteNome}`) ? n.titolo.slice(0, -(fonteNome.length + 3)) : n.titolo;
    return { ...n, titolo, fonteNome, fonteUrl };
  }).filter((n) => n.fonteUrl);
}

export function nuoviCandidati(risultati, { sitiNoti, ignorati, filtro }) {
  const noti = new Set([...sitiNoti.map((s) => dominio(s.sito)), ...ignorati]);
  const mappa = new Map();
  for (const n of risultati) {
    const d = dominio(n.fonteUrl);
    if (noti.has(d) || /(^|\.)google\./.test(d) || /(^|\.)msn\.com$/.test(d)) continue;
    // solo notizie sulla città (niente moto, niente omonimie)
    if (!eAprilia({ titolo: n.titolo, sottotitolo: '', link: '', sezioniSito: [] }, filtro, 'provincia')) continue;
    const c = mappa.get(d) ?? { dominio: d, nome: n.fonteNome || d, sito: new URL(n.fonteUrl).origin, notizie: 0, esempi: [], _titoli: new Set() };
    if (c._titoli.has(n.titolo)) continue; // la stessa notizia trovata da più ricerche conta una volta
    c._titoli.add(n.titolo);
    c.notizie++;
    if (c.esempi.length < 3) c.esempi.push(n.titolo);
    mappa.set(d, c);
  }
  return [...mappa.values()].map(({ _titoli, ...c }) => c).sort((a, b) => b.notizie - a.notizie);
}

async function scarica(fetchFn, url) {
  const r = await fetchFn(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(20000), redirect: 'follow' });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return r.text();
}

async function trovaFeed(fetchFn, sito) {
  try {
    const home = await scarica(fetchFn, sito);
    for (const m of home.matchAll(/<link\b[^>]*>/gi)) {
      if (/rel=["']alternate["']/i.test(m[0]) && /(rss|atom)\+xml/i.test(m[0])) {
        const href = m[0].match(/href=["']([^"']+)["']/i)?.[1];
        if (href) return new URL(href.replace(/&amp;/g, '&'), sito).href;
      }
    }
  } catch { /* sito non raggiungibile */ }
  return null;
}

export async function scopriSiti({ radice, fetchFn = fetch, adesso = Date.now(), minimoNotizie = 2 } = {}) {
  const cfg = path.join(radice, 'dati', 'config');
  const leggi = async (f, def) => (existsSync(path.join(cfg, f)) ? JSON.parse(await readFile(path.join(cfg, f), 'utf8')) : def);
  const sitiNoti = await leggi('siti.json', []);
  const ignorati = (await leggi('siti-ignorati.json', { domini: [] })).domini.map((d) => d.toLowerCase());
  const filtro = await leggi('filtro-aprilia.json', {});
  const risultati = [];
  const errori = [];
  for (const q of RICERCHE) {
    try { risultati.push(...leggiRisultatiGoogle(await scarica(fetchFn, urlRicerca(q)))); } catch (e) { errori.push(`${q}: ${e.message}${e.cause?.code ? ` (${e.cause.code})` : ''}`); }
  }
  const candidati = nuoviCandidati(risultati, { sitiNoti, ignorati, filtro }).filter((c) => c.notizie >= minimoNotizie).slice(0, 15);
  for (const c of candidati) {
    c.feed = await trovaFeed(fetchFn, c.sito);
    // indicazione per l'admin: i giornali con "latina/aprilia/pontino" nel nome sono locali, gli altri nazionali
    c.tipoSuggerito = /latina|aprilia|pontin|agro|lazio|roma/i.test(`${c.dominio} ${c.nome}`) ? 'provincia' : 'nazionale';
  }
  const uscita = {
    aggiornato: new Date(adesso).toISOString(),
    _aiuto: 'Siti trovati che parlano di Aprilia e che non sono ancora in siti.json. Per aggiungerne uno: copia una voce in dati/config/siti.json (con "feed" e "soloAprilia": tipoSuggerito). Per scartarlo: aggiungi il dominio a dati/config/siti-ignorati.json.',
    errori,
    suggerimenti: candidati
  };
  await writeFile(path.join(radice, 'dati', 'suggerimenti-siti.json'), JSON.stringify(uscita, null, 2));
  return uscita;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const r = await scopriSiti({ radice });
  console.log(`Suggerimenti: ${r.suggerimenti.length}; ricerche fallite: ${r.errori.length}`);
  for (const e of r.errori) console.log(`  errore: ${e}`);
  for (const s of r.suggerimenti) console.log(`- ${s.nome} (${s.dominio}): ${s.notizie} notizie, feed: ${s.feed ?? 'non trovato'}`);
  if (r.errori.length === RICERCHE.length) process.exitCode = 1;
}
