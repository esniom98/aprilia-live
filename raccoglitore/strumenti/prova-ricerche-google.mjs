// Prova di nuove ricerche su Google Notizie, con dati veri, PRIMA di aggiungerle a dati/config/siti.json.
// Per ogni ricerca (quelle già in uso e quelle da provare) dice: quante notizie porta, quante scarta il filtro
// del luogo (moto Aprilia, omonimie, altri comuni), quante vengono da testate che leggiamo già, quante sono già
// in archivio e quante sono davvero nuove. Poi confronta le storie "prima" (ricerche di oggi) e "dopo"
// (ricerche di oggi + quelle nuove): notizie nuove, doppioni raggruppati con una storia già presente, rumore.
// Uso: node strumenti/prova-ricerche-google.mjs [file-di-uscita.md] -- "ricerca 1" "ricerca 2" ...
// Fa solo richieste a Google Notizie (una per ricerca). Non scrive niente in dati/.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leggiRisultatiGoogle } from '../src/scopri-siti.mjs';
import { eAprilia, ammessa, soloComeFonte } from '../src/omonimie.mjs';
import { luogoPrincipale } from '../src/rilevanza.mjs';
import { pulisciPrefissoTitolo, similarita, parole } from '../src/testo.mjs';
import { categorizzaTutti } from '../src/categorie.mjs';
import { costruisciStorie } from '../src/classifica.mjs';

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const leggi = async (f) => JSON.parse(await readFile(path.join(radice, 'dati', f), 'utf8'));
const argomenti = process.argv.slice(2);
const sep = argomenti.indexOf('--');
const uscita = sep > 0 ? argomenti[0] : (sep < 0 ? argomenti[0] : null);
const nuoveRicerche = sep >= 0 ? argomenti.slice(sep + 1) : ['Aprilia', 'notizie Aprilia', 'news Aprilia'];

const adesso = Date.now();
const ORA = 3600e3;
const USER_AGENT = 'AprilialiveBot/0.1 (+https://github.com/esniom98/aprilia-live)';
const siti = await leggi('config/siti.json');
const filtro = await leggi('config/filtro-aprilia.json');
const rilevanzaCfg = await leggi('config/rilevanza.json');
const categorie = await leggi('config/categorie.json');
const correzioni = await leggi('config/correzioni.json');
const ranking = await leggi('config/ranking.json');
const { articoli: archivio } = await leggi('archivio.json');
const google = siti.find((s) => s.tipo === 'googlenews');
const giorni = google?.giorni ?? 2;
// RICERCHE_PRIMA (separate da |): le ricerche da considerare "già in uso" per il confronto prima/dopo
const ricercheOggi = process.env.RICERCHE_PRIMA ? process.env.RICERCHE_PRIMA.split('|') : (google?.ricerche ?? []);
const luoghi = [...(rilevanzaCfg.luogo?.citta ?? []), ...(rilevanzaCfg.luogo?.altriComuni ?? []), ...(rilevanzaCfg.luogo?.comuniInizioTitolo ?? [])];

const dominioDi = (url) => { try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
const noti = new Set(siti.filter((s) => s.tipo !== 'googlenews').map((s) => dominioDi(s.sito)));
const idArchivio = new Set(archivio.map((a) => a.id));
const ora = (t) => new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const eta = (d) => (adesso - new Date(d).getTime()) / ORA;

// stessa notizia già in archivio con un titolo quasi uguale (es. letta dal feed del giornale o da un'altra ricerca)
const titoliArchivio = archivio.map((a) => ({ a, p: parole(a.titolo) }));
const giaInArchivio = (n) => idArchivio.has(n.id) || titoliArchivio.some(({ p }) => similarita(parole(n.titolo), p) >= 0.7);

async function cerca(q) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:${giorni}d&hl=it&gl=IT&ceid=IT:it`;
  const r = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return leggiRisultatiGoogle(await r.text());
}

// Stesso percorso del raccoglitore (raccogli.mjs): testata già letta? filtro del luogo? luogo principale?
function esamina(n) {
  const d = dominioDi(n.fonteUrl);
  const titolo = pulisciPrefissoTitolo(n.titolo, luoghi);
  const art = { id: n.id, titolo, sottotitolo: '', link: n.link, immagine: null, data: n.data, sezioniSito: [], fonte: n.fonteNome || d, fonteId: 'googlenews', fonteUrl: n.fonteUrl };
  const citta = eAprilia(art, filtro, 'provincia');
  const entra = citta && (ammessa(art, 'provincia', filtro, rilevanzaCfg.luogo, luogoPrincipale) || soloComeFonte(art, filtro, rilevanzaCfg.luogo, luogoPrincipale));
  let esito;
  if (!/\baprilia\b/i.test(n.titolo)) esito = 'senza Aprilia nel titolo';
  else if (!citta) esito = 'scartata: moto o omonimia';
  else if (!entra) esito = 'scartata: altro comune';
  else if (!d || noti.has(d) || /(^|\.)google\./.test(d) || /(^|\.)msn\.com$/.test(d)) esito = 'testata già letta';
  else if (giaInArchivio(art)) esito = 'già in archivio';
  else esito = 'nuova';
  return { art, esito, dominio: d };
}

const righe = [];
const scrivi = (s = '') => righe.push(s);
const risultati = new Map();
for (const q of [...new Set([...ricercheOggi, ...nuoveRicerche])]) {
  try { risultati.set(q, (await cerca(q)).map(esamina)); } catch (e) { risultati.set(q, { errore: e.message }); }
}

scrivi(`# Prova di ricerche su Google Notizie (${ora(adesso)})`);
scrivi();
scrivi(`Finestra: ultimi ${giorni} giorni (come il raccoglitore). Archivio: ${archivio.length} notizie. Testate lette direttamente: ${noti.size}.`);
scrivi();
scrivi('| Ricerca | In uso | Risultati | Ultima ora | Moto/omonimie | Altro comune | Senza Aprilia nel titolo | Testata già letta | Già in archivio | Nuove |');
scrivi('|---|---|---|---|---|---|---|---|---|---|');
for (const [q, r] of risultati) {
  if (r.errore) { scrivi(`| ${q} | ${ricercheOggi.includes(q) ? 'sì' : 'no'} | errore: ${r.errore} |||||||`); continue; }
  const c = (e) => r.filter((x) => x.esito === e).length;
  scrivi(`| ${q} | ${ricercheOggi.includes(q) ? 'sì' : 'no'} | ${r.length} | ${r.filter((x) => eta(x.art.data) <= 1).length} | ${c('scartata: moto o omonimia')} | ${c('scartata: altro comune')} | ${c('senza Aprilia nel titolo')} | ${c('testata già letta')} | ${c('già in archivio')} | ${c('nuova')} |`);
}
scrivi();

// Prima e dopo: articoli che il raccoglitore aggiungerebbe in questo giro
const unici = (lista) => [...new Map(lista.map((x) => [x.art.id, x])).values()];
const daRicerche = (qs) => unici(qs.flatMap((q) => Array.isArray(risultati.get(q)) ? risultati.get(q) : []).filter((x) => x.esito === 'nuova'));
const prima = daRicerche(ricercheOggi);
const dopo = daRicerche([...ricercheOggi, ...nuoveRicerche]);
const idPrima = new Set(prima.map((x) => x.art.id));
const soloNuove = dopo.filter((x) => !idPrima.has(x.art.id));
const tutteNuoveRicerche = unici(nuoveRicerche.flatMap((q) => Array.isArray(risultati.get(q)) ? risultati.get(q) : []));
const doppioniTraRicerche = nuoveRicerche.flatMap((q) => Array.isArray(risultati.get(q)) ? risultati.get(q) : []).length - tutteNuoveRicerche.length;

// storie: archivio recente + articoli nuovi, raggruppati come nel raccoglitore
const recenti = archivio.filter((a) => new Date(a.data).getTime() >= adesso - ranking.giorniInFeed * 24 * ORA);
function storie(aggiunte) {
  const arts = [...recenti, ...aggiunte.map((x) => ({ ...x.art }))].map((a) => ({ ...a }));
  categorizzaTutti(arts, categorie, { luoghi: [...(rilevanzaCfg.luogo?.citta ?? []), ...(rilevanzaCfg.luogo?.altriComuni ?? [])] });
  return costruisciStorie(arts, correzioni, ranking, adesso, rilevanzaCfg, categorie);
}
const sPrima = storie(prima);
const sDopo = storie(dopo);
const storiaDi = (elenco, id) => elenco.find((s) => s.id === id || s.altreFonti.some((f) => f.link === dopo.find((x) => x.art.id === id)?.art.link));

scrivi('## Prima e dopo (questo giro)');
scrivi();
scrivi(`- Notizie nuove da Google Notizie: prima ${prima.length}, dopo ${dopo.length} (+${soloNuove.length} portate solo dalle ricerche nuove).`);
scrivi(`- Storie in elenco (ultimi ${ranking.giorniInFeed} giorni): prima ${sPrima.length}, dopo ${sDopo.length}.`);
scrivi(`- Stessa notizia trovata da più ricerche nuove (contata una volta): ${doppioniTraRicerche}.`);
const nuoveStorie = soloNuove.filter((x) => { const s = storiaDi(sDopo, x.art.id); return s && s.altreFonti.length === 0; });
const raggruppate = soloNuove.filter((x) => { const s = storiaDi(sDopo, x.art.id); return s && s.altreFonti.length > 0; });
scrivi(`- Delle ${soloNuove.length} notizie in più: ${nuoveStorie.length} diventano storie nuove, ${raggruppate.length} si uniscono a una storia già presente (niente doppione in elenco).`);
scrivi();
scrivi('### Notizie in più portate dalle ricerche nuove');
scrivi();
for (const x of soloNuove) {
  const s = storiaDi(sDopo, x.art.id);
  const dove = !s ? 'non pubblicata (solo come fonte)' : s.altreFonti.length ? `insieme a "${s.id === x.art.id ? s.altreFonti[0].titolo : s.titolo}" (${s.id === x.art.id ? s.altreFonti[0].fonte : s.fonte})` : 'storia nuova';
  scrivi(`- ${ora(x.art.data)} · ${x.art.fonte} · ${x.art.titolo} → ${dove}`);
}
scrivi();
scrivi('### Scartate dal filtro (rumore fermato) nelle ricerche nuove');
scrivi();
for (const x of tutteNuoveRicerche.filter((y) => y.esito.startsWith('scartata') || y.esito.startsWith('senza'))) scrivi(`- ${x.esito} · ${x.art.fonte} · ${x.art.titolo}`);
scrivi();
scrivi('### Già coperte (testata già letta o già in archivio) nelle ricerche nuove');
scrivi();
for (const x of tutteNuoveRicerche.filter((y) => y.esito === 'testata già letta' || y.esito === 'già in archivio')) scrivi(`- ${x.esito} · ${ora(x.art.data)} · ${x.art.fonte} · ${x.art.titolo}`);

const testo = righe.join('\n') + '\n';
if (uscita) await writeFile(uscita, testo);
console.log(testo);
