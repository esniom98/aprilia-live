// Programma principale: legge i siti, aggiorna l'archivio e scrive i file per l'app.
// Uso: node src/raccogli.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiFeed } from './rss.mjs';
import { assegnaCategoria } from './categorie.mjs';
import { costruisciStorie, trovaUltimaOra } from './classifica.mjs';
import { vietato } from './robots.mjs';

const USER_AGENT = 'AprilialiveBot/0.1 (+https://github.com/esniom98/aprilia-live)';
const GIORNO = 24 * 3600e3;

async function leggiJson(file, predefinito) {
  if (!existsSync(file)) return predefinito;
  return JSON.parse(await readFile(file, 'utf8'));
}

async function scarica(fetchFn, url) {
  const risposta = await fetchFn(url, {
    headers: { 'user-agent': USER_AGENT, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
    signal: AbortSignal.timeout(20000),
    redirect: 'follow'
  });
  if (!risposta.ok) throw new Error(`risposta ${risposta.status}`);
  return risposta.text();
}

async function leggiSito(fetchFn, sito) {
  const url = new URL(sito.feed);
  try {
    const robots = await scarica(fetchFn, `${url.origin}/robots.txt`);
    if (vietato(robots, url.pathname)) throw new Error('vietato da robots.txt');
  } catch (e) {
    if (e.message === 'vietato da robots.txt') throw e; // robots mancante o illeggibile: si procede
  }
  const notizie = leggiFeed(await scarica(fetchFn, sito.feed));
  if (!notizie.length) throw new Error('feed senza notizie leggibili');
  return notizie;
}

export async function esegui({ radice, fetchFn = fetch, adesso = Date.now() } = {}) {
  const cartellaDati = path.join(radice, 'dati');
  const cfg = path.join(cartellaDati, 'config');
  const siti = (await leggiJson(path.join(cfg, 'siti.json'), [])).filter((s) => s.attivo);
  const categorie = await leggiJson(path.join(cfg, 'categorie.json'), {});
  const correzioni = await leggiJson(path.join(cfg, 'correzioni.json'), { notizie: {}, ultimora: {} });
  const ranking = await leggiJson(path.join(cfg, 'ranking.json'), {});
  const archivioFile = path.join(cartellaDati, 'archivio.json');
  const statoFile = path.join(cartellaDati, 'stato.json');
  const archivioPrec = await leggiJson(archivioFile, { articoli: [] });
  const statoPrec = await leggiJson(statoFile, { siti: {} });

  const archivio = new Map(archivioPrec.articoli.map((a) => [a.id, a]));
  const stato = { aggiornato: new Date(adesso).toISOString(), siti: {} };

  for (const sito of siti) {
    const prec = statoPrec.siti[sito.id] ?? {};
    try {
      let notizie = await leggiSito(fetchFn, sito);
      if (sito.soloAprilia) {
        notizie = notizie.filter((n) => /aprilia/i.test(`${n.titolo} ${n.sottotitolo} ${n.link} ${n.sezioniSito.join(' ')}`));
      }
      let nuove = 0;
      for (const n of notizie) {
        if (archivio.has(n.id)) continue;
        const articolo = { ...n, fonte: sito.nome, fonteId: sito.id, data: n.data ?? new Date(adesso).toISOString() };
        articolo.categoria = assegnaCategoria(articolo, categorie);
        delete articolo.sezioniSito;
        archivio.set(articolo.id, articolo);
        nuove++;
      }
      stato.siti[sito.id] = { nome: sito.nome, ok: true, ultimoSuccesso: stato.aggiornato, errore: null, lette: notizie.length, nuove };
    } catch (e) {
      stato.siti[sito.id] = { nome: sito.nome, ok: false, ultimoSuccesso: prec.ultimoSuccesso ?? null, errore: String(e.message ?? e), lette: 0, nuove: 0 };
    }
  }

  // tiene solo gli ultimi giorni (e scarta date strane nel futuro)
  const limite = adesso - ranking.giorniArchivio * GIORNO;
  const articoli = [...archivio.values()]
    .filter((a) => new Date(a.data).getTime() >= limite && new Date(a.data).getTime() <= adesso + 6 * 3600e3)
    .sort((a, b) => new Date(b.data) - new Date(a.data));

  const recenti = articoli.filter((a) => new Date(a.data).getTime() >= adesso - ranking.giorniInFeed * GIORNO);
  const storie = costruisciStorie(recenti, correzioni, ranking, adesso);
  const ultimora = trovaUltimaOra(storie, correzioni, ranking, adesso);
  const pulite = storie.map(({ _primo, _fonti, ...resto }) => resto);

  const nomiCategorie = Object.fromEntries(Object.entries(categorie.categorie).map(([id, c]) => [id, c.nome]));
  await mkdir(cartellaDati, { recursive: true });
  await writeFile(archivioFile, JSON.stringify({ articoli }, null, 1));
  await writeFile(statoFile, JSON.stringify(stato, null, 2));
  await writeFile(
    path.join(cartellaDati, 'notizie.json'),
    JSON.stringify({ aggiornato: stato.aggiornato, categorie: { ordine: categorie.ordine, nomi: nomiCategorie }, ultimora, storie: pulite })
  );
  return { storie: pulite.length, articoli: articoli.length, ultimora, stato };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const r = await esegui({ radice });
  for (const [id, s] of Object.entries(r.stato.siti)) console.log(`${s.ok ? 'OK ' : 'ERR'} ${id}: ${s.ok ? `${s.lette} lette, ${s.nuove} nuove` : s.errore}`);
  console.log(`Storie: ${r.storie}, articoli in archivio: ${r.articoli}, ultim'ora: ${r.ultimora ? r.ultimora.titolo : 'nessuna'}`);
  if (Object.values(r.stato.siti).every((s) => !s.ok)) process.exitCode = 1;
}
