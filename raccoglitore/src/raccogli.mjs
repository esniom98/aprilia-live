// Programma principale: legge i siti, aggiorna l'archivio e scrive i file per l'app.
// Uso: node src/raccogli.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiFeed, riparaCodifica, pulisciSottotitolo, troncaTesto } from './rss.mjs';
import { categorizzaTutti } from './categorie.mjs';
import { costruisciStorie, trovaUltimaOra } from './classifica.mjs';
import { elencoDubbie, controlliDaGuardare } from './coerenza.mjs';
import { suggerisciSezioni, casiDaImparare, AIUTO_SUGGERIMENTI } from './impara.mjs';
import { scegliTop, ordinaConTop } from './top.mjs';
import { vietato, leggiRobots, ricordaRobots, USER_AGENT } from './robots.mjs';
import { eAprilia, ammessa, soloComeFonte, cittaCerta } from './omonimie.mjs';
import { luogoPrincipale } from './rilevanza.mjs';
import { leggiRisultatiGoogle } from './scopri-siti.mjs';
import { trovaFotoMancanti, controllaFoto, togliPubblicita, alleggerisciFoto } from './immagini.mjs';
import { trovaOriginaliGoogle } from './originali-google.mjs';
import { pulisciPrefissoTitolo } from './testo.mjs';
import { leggiTesti, potaTesti, pulisciTesto } from './lettura.mjs';
import { creaGiudice } from './giudice.mjs';
import { decidiDubbi, coppieDaUnire } from './raggruppa.mjs';

const GIORNO = 24 * 3600e3;
const MASSIMO_ESTRATTO = 140; // quante lettere dell'articolo si mostrano: un estratto molto breve (art. 43-bis legge 633/1941). Lo dice anche la pagina Fonti.

async function leggiJson(file, predefinito) {
  if (!existsSync(file)) return predefinito;
  return JSON.parse(await readFile(file, 'utf8'));
}

function descriviErrore(e) {
  const causa = e?.cause?.code || e?.cause?.message || '';
  const base = e?.name === 'TimeoutError' ? 'tempo scaduto (20 s)' : String(e?.message ?? e);
  return causa ? `${base} (${causa})` : base;
}

// 415 e 406 = "questo formato non va" (es. news-24.it): si riprova una volta sola dichiarando di accettare anche le pagine web.
async function scarica(fetchFn, url, accept = 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*') {
  let risposta;
  try {
    risposta = await fetchFn(url, {
      headers: { 'user-agent': USER_AGENT, accept },
      signal: AbortSignal.timeout(20000),
      redirect: 'follow'
    });
  } catch (e) {
    throw new Error(descriviErrore(e));
  }
  if ([406, 415].includes(risposta.status) && !accept.includes('text/html')) return scarica(fetchFn, url, 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*');
  if (!risposta.ok) throw new Error(`risposta ${risposta.status}`);
  return risposta.text();
}

// Indirizzi da provare, in ordine: quello scritto in siti.json, quelli dichiarati nella home
// (<link rel="alternate" ...>) e i più comuni.
async function candidati(fetchFn, sito) {
  const lista = [sito.feed];
  try {
    const home = await scarica(fetchFn, sito.sito);
    for (const m of home.matchAll(/<link\b[^>]*>/gi)) {
      const t = m[0];
      if (!/rel=["']alternate["']/i.test(t) || !/(rss|atom)\+xml/i.test(t)) continue;
      const href = t.match(/href=["']([^"']+)["']/i)?.[1];
      if (href) lista.push(new URL(href.replace(/&amp;/g, '&'), sito.sito).href);
    }
  } catch { /* home non leggibile: si provano comunque gli altri */ }
  const base = new URL(sito.sito).origin;
  lista.push(`${base}/feed/`, `${base}/rss/`, `${base}/rss.xml`, `${base}/index.xml`);
  // ultima prova: lo stesso feed con e senza "www." (es. certificato del sito valido solo per uno dei due indirizzi)
  try {
    const f = new URL(sito.feed);
    f.hostname = f.hostname.startsWith('www.') ? f.hostname.slice(4) : `www.${f.hostname}`;
    lista.push(f.href);
  } catch { /* indirizzo del feed non valido */ }
  return [...new Set(lista)];
}

const dominioDi = (url) => { try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

// Fonte "aggregatore": ricerche su Google Notizie (feed pubblico) che portano notizie di molte testate insieme.
// Si scartano le testate che leggiamo già direttamente (hanno immagini e sottotitoli migliori).
async function leggiGoogleNotizie(fetchFn, sito, sitiNoti) {
  const noti = new Set(sitiNoti.map((s) => dominioDi(s.sito)));
  const esclusi = new Set((sito.escludiDomini ?? []).map((d) => d.toLowerCase()));
  const notizie = [];
  const errori = [];
  let riuscite = 0;
  for (const q of sito.ricerche ?? []) {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:${sito.giorni ?? 2}d&hl=it&gl=IT&ceid=IT:it`;
    try {
      const risultati = leggiRisultatiGoogle(await scarica(fetchFn, url));
      riuscite++;
      for (const n of risultati) {
        const d = dominioDi(n.fonteUrl);
        if (!d || noti.has(d) || esclusi.has(d) || /(^|\.)google\./.test(d) || /(^|\.)msn\.com$/.test(d)) continue;
        // fonteUrl (il sito del giornale) serve a cercare l'articolo vero e la sua foto (src/originali-google.mjs)
        notizie.push({ id: n.id, titolo: n.titolo, sottotitolo: '', link: n.link, immagine: null, data: n.data, sezioniSito: [], fonteNome: n.fonteNome || d, fonteUrl: n.fonteUrl });
      }
    } catch (e) { errori.push(`${q}: ${e.message}`); }
  }
  if (!riuscite) throw new Error(errori.join(' | ') || 'nessuna ricerca riuscita');
  return { notizie, feedUsato: 'Google Notizie' };
}

async function leggiSito(fetchFn, sito) {
  const errori = [];
  let proveRobots = false;
  const robots = new Map();
  for (const feed of await candidati(fetchFn, sito)) {
    const url = new URL(feed);
    if (!robots.has(url.origin)) robots.set(url.origin, await leggiRobots(fetchFn, url.origin));
    if (robots.get(url.origin) === null) { errori.push(`${feed}: robots.txt non risponde, si riprova al prossimo giro`); continue; }
    if (vietato(robots.get(url.origin), url.pathname)) { errori.push(`${feed}: vietato da robots.txt`); proveRobots = true; continue; }
    try {
      const testo = await scarica(fetchFn, feed);
      const notizie = leggiFeed(testo, { togli: sito.togliDalSottotitolo ?? [] });
      if (!notizie.length) { errori.push(`${feed}: nessuna notizia leggibile (inizio risposta: ${testo.replace(/\s+/g, ' ').slice(0, 160)})`); continue; }
      return { notizie, feedUsato: feed };
    } catch (e) {
      errori.push(`${feed}: ${e.message}`);
    }
  }
  const err = new Error(errori.join(' | '));
  err.vietato = proveRobots && errori.every((x) => x.includes('robots.txt') || x.includes('risposta 404'));
  throw err;
}

/** I siti da mostrare nella pagina Fonti dell'app: quelli accesi che si sono letti almeno una volta. */
export const fontiLette = (siti, stato) => siti.filter((s) => stato.siti[s.id]?.ultimoSuccesso).map((s) => ({ nome: s.nome, sito: s.sito }));

export async function esegui({ radice, fetchFn = fetch, adesso = Date.now(), giudice: giudiceDato, env = process.env } = {}) {
  const cartellaDati = path.join(radice, 'dati');
  const cfg = path.join(cartellaDati, 'config');
  const siti = (await leggiJson(path.join(cfg, 'siti.json'), [])).filter((s) => s.attivo);
  const filtro = await leggiJson(path.join(cfg, 'filtro-aprilia.json'), {});
  const rilevanzaCfg = await leggiJson(path.join(cfg, 'rilevanza.json'), null);
  const categorie = await leggiJson(path.join(cfg, 'categorie.json'), {});
  const correzioni = await leggiJson(path.join(cfg, 'correzioni.json'), { notizie: {}, ultimora: {} });
  const ranking = await leggiJson(path.join(cfg, 'ranking.json'), {});
  const archivioFile = path.join(cartellaDati, 'archivio.json');
  const statoFile = path.join(cartellaDati, 'stato.json');
  const archivioPrec = await leggiJson(archivioFile, { articoli: [] });
  const statoPrec = await leggiJson(statoFile, { siti: {} });
  // testi degli articoli (src/lettura.mjs) e risposte del giudice sui casi dubbi (src/giudice.mjs): servono al raggruppamento.
  // I testi sono dei giornali: NON vanno nel repository (che è pubblico). Stanno in .cache/ (cache di GitHub Actions, non salvata con git).
  const testiFile = path.join(radice, '.cache', 'testi.json');
  const giudiziFile = path.join(cartellaDati, 'giudizi.json');
  const robotsFile = path.join(radice, '.cache', 'robots.json');
  const robotsLetti = ricordaRobots(await leggiJson(robotsFile, {}));
  const testi = new Map(Object.entries((await leggiJson(testiFile, { testi: {} })).testi ?? {}));
  const giudizi = new Map(Object.entries((await leggiJson(giudiziFile, { giudizi: {} })).giudizi ?? {}));

  const togliPerSito = new Map((await leggiJson(path.join(cfg, 'siti.json'), [])).map((s) => [s.id, s.togliDalSottotitolo ?? []]));
  // titoli e sottotitoli già in archivio si ripuliscono con le regole di oggi (codifica rotta, titolo o motto del sito in testa)
  for (const a of archivioPrec.articoli) {
    a.titolo = riparaCodifica(a.titolo ?? '');
    if (a.sottotitolo) a.sottotitolo = pulisciSottotitolo(riparaCodifica(a.sottotitolo), a.titolo, togliPerSito.get(a.fonteId) ?? []);
  }
  const ambiti = new Map((await leggiJson(path.join(cfg, 'siti.json'), [])).map((s) => [s.id, s.ambito ?? 'provincia']));
  // fonte disattivata ("attivo": false in siti.json): le sue notizie già in archivio spariscono al giro successivo
  const spenti = new Set((await leggiJson(path.join(cfg, 'siti.json'), [])).filter((s) => !s.attivo).map((s) => s.id));
  // testate escluse da Google Notizie (campo "escludiDomini" della voce googlenews): via anche quelle già in archivio
  const esclusiGoogle = new Set(((await leggiJson(path.join(cfg, 'siti.json'), [])).find((s) => s.tipo === 'googlenews')?.escludiDomini ?? []).map((d) => d.toLowerCase()));
  const archivio = new Map(archivioPrec.articoli.filter((a) => !spenti.has(a.fonteId) && !(a.fonteUrl && esclusiGoogle.has(dominioDi(a.fonteUrl)))).map((a) => [a.id, a]));
  const stato = { aggiornato: new Date(adesso).toISOString(), siti: {} };
  // Google Notizie salta le testate che leggiamo già direttamente, ma solo se la lettura diretta funziona:
  // una testata che non si legge da più di ORE_SENZA_LETTURA ore (o mai) arriva almeno da Google Notizie
  // (prima La Voce di Aprilia, Latina Oggi e Il Corriere di Latina non arrivavano né dal sito né da Google).
  const ORE_SENZA_LETTURA = 6;
  const siLegge = (s) => {
    const st = stato.siti[s.id] ?? statoPrec.siti?.[s.id];
    if (st?.ok) return true;
    const ultimo = new Date(statoPrec.siti?.[s.id]?.ultimoSuccesso ?? 0).getTime();
    return adesso - ultimo <= ORE_SENZA_LETTURA * 3600e3;
  };
  const luoghi = [...(rilevanzaCfg?.luogo?.citta ?? []), ...(rilevanzaCfg?.luogo?.altriComuni ?? []), ...(rilevanzaCfg?.luogo?.comuniInizioTitolo ?? [])];

  for (const sito of siti) {
    const prec = statoPrec.siti[sito.id] ?? {};
    try {
      const letto = sito.tipo === 'googlenews' ? await leggiGoogleNotizie(fetchFn, sito, siti.filter((s) => s.tipo !== 'googlenews' && siLegge(s))) : await leggiSito(fetchFn, sito);
      // "APRILIA | titolo" (Mondoreale) diventa "Aprilia, titolo"; "RUNNING | titolo" diventa "titolo"
      let notizie = letto.notizie.map((n) => ({ ...n, titolo: pulisciPrefissoTitolo(n.titolo, luoghi) }));
      // soloAprilia: true o "provincia" = giornale locale; "nazionale" = serve anche la conferma del luogo
      if (sito.soloAprilia) notizie = notizie.filter((n) => eAprilia(n, filtro, sito.soloAprilia === 'nazionale' ? 'nazionale' : 'provincia'));
      let nuove = 0;
      for (const n of notizie) {
        if (archivio.has(n.id)) {
          // notizie di Google Notizie già in archivio da prima che si salvasse il sito del giornale
          const gia = archivio.get(n.id);
          if (n.fonteUrl && !gia.fonteUrl) gia.fonteUrl = n.fonteUrl;
          continue;
        }
        const { _testo, ...resto } = n;
        if (_testo && !testi.get(n.id)?.testo) testi.set(n.id, { testo: pulisciTesto(_testo), da: 'feed' });
        const articolo = { ...resto, fonte: n.fonteNome ?? sito.nome, fonteId: sito.id, data: n.data ?? new Date(adesso).toISOString() };
        archivio.set(articolo.id, articolo);
        nuove++;
      }
      stato.siti[sito.id] = { nome: sito.nome, ok: true, ultimoSuccesso: stato.aggiornato, errore: null, feedUsato: letto.feedUsato, lette: notizie.length, nuove };
    } catch (e) {
      stato.siti[sito.id] = { nome: sito.nome, ok: false, ultimoSuccesso: prec.ultimoSuccesso ?? null, errore: String(e.message ?? e), feedUsato: null, lette: 0, nuove: 0 };
    }
  }

  // tiene solo gli ultimi giorni (e scarta date strane nel futuro)
  // valori di riserva: senza questi numeri in ranking.json l'archivio si svuoterebbe tutto
  const giorniArchivio = ranking.giorniArchivio ?? 30;
  const giorniInFeed = ranking.giorniInFeed ?? 7;
  const limite = adesso - giorniArchivio * GIORNO;
  let articoli = [...archivio.values()]
    .filter((a) => new Date(a.data).getTime() >= limite && new Date(a.data).getTime() <= adesso + 6 * 3600e3)
    // solo notizie con luogo principale Aprilia (vale anche per l'archivio già presente: si ripulisce da solo).
    // Eccezione: "Nettuno, ... arrestato ad Aprilia" resta come soloFonte: può comparire solo tra le fonti
    // di una storia già ammessa sullo stesso fatto, mai come notizia a sé (vedi omonimie.mjs e classifica.mjs)
    .filter((a) => {
      if (ammessa(a, ambiti.get(a.fonteId) ?? 'provincia', filtro, rilevanzaCfg?.luogo, luogoPrincipale)) { delete a.soloFonte; return true; }
      if (soloComeFonte(a, filtro, rilevanzaCfg?.luogo, luogoPrincipale)) { a.soloFonte = true; return true; }
      return false;
    })
    .sort((a, b) => new Date(b.data) - new Date(a.data));

  // le categorie si ricalcolano a ogni giro con le regole più recenti, tutte insieme: così una notizia con pochi indizi
  // prende la categoria delle altre notizie sullo stesso argomento (vedi src/categorie.mjs)
  categorizzaTutti(articoli, categorie, { luoghi: [...(rilevanzaCfg?.luogo?.citta ?? []), ...(rilevanzaCfg?.luogo?.altriComuni ?? [])] });
  // la categoria di riserva (Info utili) non è un posto per le notizie "di passaggio": una notizia arrivata da
  // Google Notizie (testata qualsiasi) senza nessun indizio di categoria entra solo se è sicuramente sulla città
  // (titolo "Aprilia, ...", "ad Aprilia", Latina, Pontina, Campoverde...). Caso vero del 16/12: "Márquez: avvisai
  // Ducati di Aprilia prima della lotta per il titolo 2026" (MotoGP) finito in Info utili.
  const tipoSito = new Map((await leggiJson(path.join(cfg, 'siti.json'), [])).map((s) => [s.id, s.tipo]));
  articoli = articoli.filter((a) => !(tipoSito.get(a.fonteId) === 'googlenews' && a.categoriaCertezza === 'predefinita' && !cittaCerta(a, filtro)));
  // foto (vedi src/immagini.mjs e src/originali-google.mjs), poche richieste per giro:
  // 1) notizie di Google Notizie: articolo vero e foto dal feed del giornale che l'ha scritto
  // 2) banner pubblicitari presi per foto: si tolgono (anche dall'archivio)
  // 3) foto delle notizie nuove: si controlla che l'indirizzo funzioni, quelle rotte si tolgono
  // 4) notizie ancora senza foto: si legge la foto di anteprima dalla pagina dell'articolo
  // 5) foto troppo pesanti: la stessa foto nella misura da telefono, se il sito ce l'ha già pronta
  // giornali che non vogliono mostrare le loro foto ("senzaFoto": true in siti.json)
  const senzaFoto = new Set(siti.filter((s) => s.senzaFoto).map((s) => s.id));
  for (const a of articoli) if (senzaFoto.has(a.fonteId)) Object.assign(a, { immagine: null, immagineProvata: true });
  await trovaOriginaliGoogle(articoli, { fetchFn, adesso }).catch(() => null);
  togliPubblicita(articoli);
  await controllaFoto(articoli, { fetchFn, adesso }).catch(() => null);
  await trovaFotoMancanti(articoli, { fetchFn, adesso }).catch(() => null);
  await alleggerisciFoto(articoli, { fetchFn, adesso }).catch(() => null);
  // lettura degli articoli: testo delle notizie recenti che non l'hanno ancora (poche pagine per giro, robots.txt rispettato)
  await leggiTesti(articoli, testi, { fetchFn, adesso }).catch(() => null);
  const recenti = articoli.filter((a) => new Date(a.data).getTime() >= adesso - giorniInFeed * GIORNO);
  potaTesti(testi, recenti); // solo i testi degli ultimi giorni (quelli che si raggruppano): il file resta piccolo
  // giudice (Claude) sui casi dubbi del raggruppamento: solo con la chiave ANTHROPIC_API_KEY, risposte salvate per sempre
  const testoDi = new Map([...testi].filter(([, v]) => v?.testo).map(([id, v]) => [id, v.testo]));
  const giudice = giudiceDato !== undefined ? giudiceDato : await creaGiudice(ranking, { env, log: (m) => console.log(m) });
  const domandeGiudice = await decidiDubbi(recenti, ranking, { testi: testoDi, giudizi, giudice, contesto: articoli, adesso }).catch((e) => { console.log(`giudice: ${e.message}`); return 0; });
  stato.raggruppamento = { testiLetti: testoDi.size, giudice: giudice ? 'attivo' : ranking.raggruppamento?.giudice?.attivo === false ? 'spento (scelta dell\'admin)' : 'spento (manca la chiave ANTHROPIC_API_KEY)', domandeGiudice };
  // prima della pubblicazione ogni storia passa dal controllo delle categorie (src/coerenza.mjs):
  // quelle con indizi troppo deboli vanno in Info utili e finiscono in stato.json → categorieDubbie
  const tutteLeStorie = costruisciStorie(recenti, correzioni, ranking, adesso, rilevanzaCfg, categorie, { testi: testoDi, giudizi, contesto: articoli });
  stato.categorieDubbie = elencoDubbie(tutteLeStorie);
  // storie che forse sono la stessa: il pannello le propone all'admin nella scheda "Da unire"
  stato.daUnire = coppieDaUnire(tutteLeStorie, recenti, ranking);
  // altri controlli da guardare (non cambiano niente): categorie quasi alla pari, sezioni dei siti sconosciute
  stato.controlloCategorie = controlliDaGuardare(recenti, categorie);
  const ultimora = trovaUltimaOra(tutteLeStorie, correzioni, ranking, adesso);
  // Top con varietà: le storie scelte vanno in testa all'elenco e 'limiti.top' dice all'app quante sono (anche meno di 10)
  const limiti = { top: 10, altre: 20, ...ranking.limiti };
  const { scelte: top } = scegliTop(tutteLeStorie, { posti: limiti.top, ...ranking.top });
  const storie = ordinaConTop(tutteLeStorie, top);
  limiti.top = top.length;
  const pulite = storie.map(({ _primo, _fonti, categoriaDubbia, ...resto }) => ({ ...resto, sottotitolo: troncaTesto(resto.sottotitolo ?? '', MASSIMO_ESTRATTO) }));

  const nomiCategorie = Object.fromEntries(Object.entries(categorie.categorie).map(([id, c]) => [id, c.nome]));
  await mkdir(cartellaDati, { recursive: true });
  await writeFile(archivioFile, JSON.stringify({ articoli }, null, 1));
  await writeFile(statoFile, JSON.stringify(stato, null, 2));
  await mkdir(path.dirname(testiFile), { recursive: true });
  await writeFile(robotsFile, JSON.stringify(robotsLetti) + '\n');
  await writeFile(testiFile, JSON.stringify({ _aiuto: 'Testo degli articoli (prime righe), letto dal feed o dalla pagina del giornale (raccoglitore/src/lettura.mjs). Serve solo al raggruppamento; non si salva nel repository.', testi: Object.fromEntries([...testi].sort(([x], [y]) => x.localeCompare(y))) }) + '\n');
  // risposte del giudice: si tengono 30 giorni
  for (const [k, g] of giudizi) if (Date.parse(g.quando ?? 0) < adesso - 30 * GIORNO) giudizi.delete(k);
  await writeFile(giudiziFile, JSON.stringify({ _aiuto: 'Risposte del giudice (Claude) sui casi dubbi del raggruppamento: per ogni coppia di articoli, se sono lo stesso fatto. Si chiede una volta sola (raccoglitore/src/giudice.mjs). Si può correggere a mano: stesso true/false, sicurezza "alta" per unire.', giudizi: Object.fromEntries([...giudizi].sort(([x], [y]) => x.localeCompare(y))) }, null, 1) + '\n');
  // suggerimenti per migliorare le categorie (src/impara.mjs): non cambiano niente, vanno approvati.
  // Senza data dentro: il file cambia (e si salva) solo quando cambiano i suggerimenti.
  const luoghiCfg = [...(rilevanzaCfg?.luogo?.citta ?? []), ...(rilevanzaCfg?.luogo?.altriComuni ?? [])];
  await writeFile(path.join(cartellaDati, 'suggerimenti-categorie.json'), JSON.stringify({
    _aiuto: AIUTO_SUGGERIMENTI,
    sezioni: suggerisciSezioni(articoli.filter((a) => !a.soloFonte), categorie, { luoghi: luoghiCfg }),
    casiDaImparare: casiDaImparare(articoli.filter((a) => !a.soloFonte), correzioni, categorie, { luoghi: luoghiCfg })
  }, null, 2) + '\n');
  await writeFile(
    path.join(cartellaDati, 'notizie.json'),
    JSON.stringify({ aggiornato: stato.aggiornato, limiti, categorie: { ordine: categorie.ordine, nomi: nomiCategorie }, ultimora, fonti: fontiLette(siti, stato), storie: pulite })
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
