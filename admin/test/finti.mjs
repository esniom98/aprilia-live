// GitHub, database e accesso finti, per provare il pannello senza internet e senza toccare i dati veri.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { FILE } from '../server/archivio.mjs';
import { PERIODI } from '../server/google.mjs';
import { righeDa, somma, presente, chiudiGiornata, SCHEDE } from '../server/totali.mjs';

const RADICE = new URL('../../', import.meta.url);

/** GitHub con i file del progetto: le scritture restano in memoria (in 'file' e 'salvataggi'). */
export function githubFinto(altri = {}) {
  const file = { ...altri }, salvataggi = [];
  const leggi = (via) => file[via] ?? (() => { try { return readFileSync(new URL(via, RADICE), 'utf8'); } catch { return null; } })();
  const sha = (t) => `sha${t.length}-${[...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7)}`;
  return { file, salvataggi, async fetchFn(url, opzioni = {}) {
    const via = new URL(url).pathname.split('/contents/')[1], testo = via && leggi(via);
    if (!via) return new Response('', { status: 404 });
    if (opzioni.method === 'PUT') {
      const corpo = JSON.parse(opzioni.body);
      if (testo !== null && corpo.sha !== sha(testo)) return new Response('{}', { status: 409 });
      file[via] = Buffer.from(corpo.content, 'base64').toString('utf8');
      salvataggi.push({ via, ...corpo });
      return new Response('{}', { status: 200 });
    }
    if (testo === null) return new Response('{}', { status: 404 });
    return opzioni.headers.accept.includes('raw') ? new Response(testo) : Response.json({ sha: sha(testo), content: Buffer.from(testo).toString('base64') });
  } };
}

/** Il database D1 di Cloudflare, con lo stesso modo di usarlo. */
export function databaseFinto() {
  const db = new DatabaseSync(':memory:');
  for (const f of ['conteggi', 'accesso', 'sicurezza', 'google']) db.exec(readFileSync(new URL(`../server/${f}.sql`, import.meta.url), 'utf8'));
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

/** Sessanta giorni di numeri inventati, sempre uguali, per vedere come sono fatte le pagine. */
export async function numeriDiEsempio(db, adesso) {
  const testate = ['Aprilia News', 'Studio 93', 'Il Caffè', 'LatinaTu', 'LatinaToday'];
  let seme = 7; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const articoli = JSON.parse(readFileSync(new URL('dati/notizie.json', RADICE), 'utf8')).storie.slice(0, 6).map((s) => s.id);
  const tipi = ['apk', 'apk', 'iphone', 'android', 'android', 'computer', 'sito-telefono', 'sito-telefono', 'sito-computer'];
  const persone = Array.from({ length: 210 }, () => ({ tipo: tipi[Math.floor(caso() * tipi.length)], da: Math.floor(caso() * 55), spesso: 0.15 + caso() * 0.6, ultima: null }));
  for (let m = -30; m <= 120; m++) for (const t of ['apk', 'apk', 'iphone', 'android', 'computer', 'sito-telefono']) if (caso() > m / 170) await presente(db, t, adesso - m * 60e3);
  for (let g = 60; g >= 0; g--) { for (const p of persone) {
    if (60 - g < p.da || caso() > p.spesso) continue;
    const t = adesso - g * 864e5 - Math.floor(caso() * 14) * 36e5 * (g ? 1 : 0), giorno = new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    if (giorno === p.ultima) continue;
    const settimana = (x) => Math.floor((Date.parse(x) / 864e5 + 3) / 7);
    const nuovo = { oggi: true, nuova: !p.ultima, settimana: !p.ultima || settimana(p.ultima) !== settimana(giorno), mese: p.ultima?.slice(0, 7) !== giorno.slice(0, 7) };
    const prima = p.ultima && { giorno: p.ultima, tipo: p.tipo };
    p.ultima = giorno;
    const peso = [6, 5, 4, 3, 2.2, 2, 1.6, 1, 1.4, 0.3, 0.8, 0.3], schede = Object.fromEntries(SCHEDE.filter((_, i) => caso() * 6 < peso[i]).map((s) => [s, 1]));
    await somma(db, righeDa({ tipo: p.tipo, versione: g < 3 && caso() < 0.8 ? '0.20.0' : '0.19.2', ...nuovo, prima, articoli: { [articoli[Math.floor(caso() ** 2 * 6)]]: 1 }, aperture: 1 + Math.floor(caso() * 3), schede, giornali: { [testate[Math.floor(caso() ** 2 * 5)]]: 1 + Math.floor(caso() * 3) } }, t, testate));
  } if (g) await chiudiGiornata(db, adesso - g * 864e5); }
}

/** Search Console, arrivi e link condivisi inventati. */
export async function googleDiEsempio(db, adesso) {
  const giorno = (n) => new Date(adesso - n * 864e5).toISOString().slice(0, 10), onda = (g, n) => 1 + ((g * 7 + n) % 5) / 8;
  const giorni = Array.from({ length: 70 }, (_, i) => { const visite = Math.round((i / 70) ** 2 * 34 * onda(i, 2)); return [giorno(72 - i), visite, visite * 12 + 9, 14 - i / 9]; });
  const parole = [['farmacia di turno aprilia', 5, 61, 4.2], ['aprilia live', 3.4, 4.2, 1.1], ['calendario rifiuti aprilia', 2.5, 30, 5.6], ['prezzi benzina aprilia', 1.6, 32, 8.3], ['orari autobus aprilia', 1.1, 23, 9.1], ['raccolta differenziata aprilia zona 3', 1, 5, 2.4]];
  const pagine = [['farmacie', 7.6], ['', 4.3], ['rifiuti', 3.5], ['carburanti', 2], ['trasporti', 1.5], ['notizie', 1.1]];
  const periodi = Object.fromEntries(PERIODI.map((n) => [n, { ricerche: parole.map(([q, v, c, p]) => [q, Math.round(v * n), Math.round(c * n), p]), pagine: pagine.map(([p, v]) => [`https://aprilialive.it/${p}`, Math.round(v * n), n * 40, 6]) }]));
  const indice = ['/', '/notizie', '/farmacie', '/trasporti', '/rifiuti', '/meteo', '/numeri-utili', '/carburanti', '/fonti', '/contatti'].map((p) => [p, !['/fonti', '/contatti'].includes(p)]);
  const metti = db.prepare('INSERT INTO google (cosa, valore, quando) VALUES (?, ?, ?)');
  await db.batch([metti.bind('chiave', 'finta', adesso), metti.bind('dati', JSON.stringify({ fine: giorno(3), giorni, periodi, indice }), adesso)]);
  const storie = JSON.parse(readFileSync(new URL('dati/notizie.json', RADICE), 'utf8')).storie.slice(0, 4).map((s) => s.id), righe = [];
  for (let g = 40; g >= 0; g--) for (const [chiave, peso] of [['Google', 14], ['Facebook', 5], ['condivisa', 2], ['Instagram', 1], ['sconosciuto', 7]]) righe.push([giorno(g), 'arrivo', chiave, 'sito', Math.round(peso * onda(g, peso) * (g === 3 && chiave === 'Facebook' ? 7 : 1))]);
  righe.push([giorno(2), 'arrivo', 'associazione-esempio.it', 'sito', 9], [giorno(12), 'arrivo', 'blog-esempio.it', 'sito', 4], ...storie.map((id, i) => [giorno(1), 'condivisa', id, 'sito', [52, 31, 18, 6][i]]));
  await somma(db, righe);
}
