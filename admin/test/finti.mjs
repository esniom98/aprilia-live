// GitHub, database e accesso finti, per provare il pannello senza internet e senza toccare i dati veri.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { FILE } from '../server/archivio.mjs';
import { righeDa, somma, presenza, presente, lettura as leggeArticolo, chiudiGiornata, SCHEDE } from '../server/totali.mjs';
import { apertura, momento, lettura } from '../../app/js/presenze.js';

const RADICE = new URL('../../', import.meta.url);

/** GitHub con i file del progetto: le scritture restano in memoria (in 'file' e 'salvataggi'). */
export function githubFinto(altri = {}) {
  const file = { ...altri }, salvataggi = [];
  const leggi = (via) => file[via] ?? (() => { try { return readFileSync(new URL(via, RADICE), 'utf8'); } catch { return null; } })();
  const sha = (t) => `sha${t.length}-${[...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7)}`;
  return { file, salvataggi, async fetchFn(url, opzioni = {}) {
    const u = new URL(url);
    if (u.pathname.endsWith('/commits')) return Response.json(salvataggi.filter((s) => s.via === u.searchParams.get('path')).map((s) => ({ commit: { message: s.message, author: { date: s.quando } } })).reverse());
    const via = new URL(url).pathname.split('/contents/')[1], testo = via && leggi(via);
    if (!via) return new Response('', { status: 404 });
    if (opzioni.method === 'PUT') {
      const corpo = JSON.parse(opzioni.body);
      if (testo !== null && corpo.sha !== sha(testo)) return new Response('{}', { status: 409 });
      file[via] = Buffer.from(corpo.content, 'base64').toString('utf8');
      salvataggi.push({ via, quando: new Date().toISOString(), ...corpo });
      return new Response('{}', { status: 200 });
    }
    if (testo === null) return new Response('{}', { status: 404 });
    return opzioni.headers.accept.includes('raw') ? new Response(testo) : Response.json({ sha: sha(testo), content: Buffer.from(testo).toString('base64') });
  } };
}

/** Il database D1 di Cloudflare, con lo stesso modo di usarlo. */
export function databaseFinto() {
  const db = new DatabaseSync(':memory:');
  for (const f of ['conteggi', 'accesso', 'sicurezza']) db.exec(readFileSync(new URL(`../server/${f}.sql`, import.meta.url), 'utf8'));
  const prepara = (sql, valori = []) => ({
    bind: (...v) => prepara(sql, v), run: async () => db.prepare(sql).run(...valori),
    first: async () => db.prepare(sql).get(...valori) ?? null, all: async () => ({ results: db.prepare(sql).all(...valori) })
  });
  return { prepare: prepara, batch: (righe) => Promise.all(righe.map((r) => r.run())) };
}

/** Scadenze inventate: una vicina, una lontana, un token che non scade. */
export async function scadenzeDiEsempio(db, adesso) {
  const fra = (n) => new Date(adesso + n * 864e5).toISOString().slice(0, 10);
  for (const r of [['copia', 'data', fra(0)], ['github', 'data', fra(12)], ['cloudflare', 'mai', null], ['dominio', 'data', fra(364)]]) await db.prepare('INSERT INTO sicurezza (cosa, esito, data, controllato) VALUES (?, ?, ?, ?)').bind(...r, adesso).run();
}

/** Quaranta giorni di numeri inventati, sempre uguali, per vedere come sono fatte le pagine. */
export async function numeriDiEsempio(db, adesso) {
  const testate = ['Aprilia News', 'Studio 93', 'Il Caffè', 'LatinaTu', 'LatinaToday'];
  let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const articoli = JSON.parse(readFileSync(new URL('dati/notizie.json', RADICE), 'utf8')).storie.slice(0, 6).map((s) => s.id);
  const tipi = ['apk', 'apk', 'iphone', 'android', 'computer', 'sito-telefono', 'sito-telefono', 'sito-telefono', 'sito-computer'];
  const persone = Array.from({ length: 160 }, () => ({ tipo: tipi[Math.floor(caso() * tipi.length)], da: Math.floor(caso() * 38), spesso: 0.1 + caso() * 0.5, giorno: null }));
  for (let g = 40; g >= 0; g--) {
    const ora = adesso - g * 864e5;
    for (const p of persone) {
      if (40 - g < p.da || caso() > p.spesso) continue;
      const a = apertura(p.giorno, p.tipo, ora); if (!a) continue;
      p.giorno = a.ricorda; await presenza(db, a.segnale, ora);
      const l = caso() < 0.4 && lettura(p.letto, p.tipo, ora); if (l) { p.letto = l.ricorda; await leggeArticolo(db, l.segnale, ora); }
      if (!g && caso() < 0.12) await presente(db, momento(null, p.tipo, ora).segnale, ora);
      const peso = [6, 5, 4, 3, 2.2, 2, 1.6, 1, 1.4, 0.3, 0.8, 0.3], schede = Object.fromEntries(SCHEDE.filter((_, i) => caso() * 6 < peso[i]).map((s) => [s, 1]));
      await somma(db, righeDa({ tipo: p.tipo, articoli: { [articoli[Math.floor(caso() ** 2 * 6)]]: 1 }, aperture: 1 + Math.floor(caso() * 3), schede, giornali: { [testate[Math.floor(caso() ** 2 * 5)]]: 1 + Math.floor(caso() * 3) } }, ora - Math.floor(caso() * 14) * 36e5 * (g ? 1 : 0), testate));
    }
    for (let n = Math.floor(caso() * 5); n > 0; n--) await somma(db, righeDa({ condivisa: articoli[Math.floor(caso() * 6)] }, ora));
    if (g) await chiudiGiornata(db, ora);
  }
}
