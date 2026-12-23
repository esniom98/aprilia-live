// Seconda fonte dei necrologi: Carosi Funeral Service (carosifuneralservices.it/blogs/necrologi), indicata da Simone il 23/12/2026.
// Si legge il feed pubblico del sito: una sola richiesta per giro, con gli ultimi 30 annunci. robots.txt rispettato.
// Stesse regole di Aprilia News: solo nome, funerale (se si legge con certezza) e link all'annuncio. Niente foto, niente testi.
// Il sito NON scrive la data del decesso né l'età: restano vuote e si usa "pubblicato", il giorno dell'annuncio (mai spacciato per decesso).
import { vietato } from './robots.mjs';
import { costruisciNecrologi, recenti, dataAnnuncio, dataItalia, pulisci, iso, scarica, giornoSettimana, FONTE, MAX_ANNUNCI } from './necrologi.mjs';

const ORIGINE = 'https://carosifuneralservices.it';
const PERCORSO_FEED = '/blogs/necrologi.atom';
export const FONTE_CAROSI = { nome: 'Carosi Funeral Service', link: `${ORIGINE}/blogs/necrologi` };
const LINK = /^https:\/\/carosifuneralservices\.it\/blogs\/necrologi\/([a-z0-9-]+)$/;

const senzaAccenti = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const giorniTra = (a, b) => (Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400_000;

/** "D’ORAZI ANTONIA" -> "D'Orazi Antonia". Un nome non scritto tutto maiuscolo resta com'è. */
export function nomeLeggibile(nome) {
  const n = pulisci(nome).replace(/’/g, "'");
  return n === n.toUpperCase() ? n.toLowerCase().replace(/(^|[\s'(-])(\p{L})/gu, (_, prima, lettera) => prima + lettera.toUpperCase()) : n;
}

/** "Chiesa Spirito Santo - Via Francia - Non Fiori Ma Opere Di Bene" -> "Chiesa Spirito Santo (Via Francia)". */
function leggiLuogo(testo) {
  const [posto, zona] = testo.split(/\s+-(?:\s+|$)/).map((p) => pulisci(p).replace(/[.\s-]+$/, '')).filter((p) => p && !/fiori|opere di bene|offerte/i.test(p));
  if (!posto) return null;
  const l = posto.replace(/^(?:la|il|lo)\s+|^l'/i, '');
  return `${l[0].toUpperCase()}${l.slice(1)}${zona && zona.length <= 40 ? ` (${zona})` : ''}`.slice(0, 120);
}

/** "I funerali avranno luogo Giovedi 24.12.2026 alle ore 15.30 nella Chiesa ..." -> { data, ora, luogo }, oppure null se qualcosa non torna. */
export function leggiFunerale(testo, pubblicato) {
  const m = /(luned|marted|mercoled|gioved|venerd|sabato|domenica)\S*\s+(\d{1,2})[./](\d{1,2})[./](\d{4})\s+(?:alle\s+ore|ore|alle)\s+(\d{1,2})[.:](\d{2})\s*,?\s*(?:presso|nella|nel|in)?\s*(.*)$/i.exec(pulisci(testo));
  if (!m) return null;
  const [, settimana, g, mese, anno, ore, minuti, resto] = m;
  const data = iso(g, mese, anno);
  const t = new Date(`${data}T12:00:00Z`);
  if (Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== data) return null;
  if (!senzaAccenti(giornoSettimana(data)).startsWith(settimana.toLowerCase())) return null;
  const distanza = giorniTra(pubblicato, data);
  if (distanza < -3 || distanza > 21 || Number(ore) > 23 || Number(minuti) > 59) return null;
  return { data, ora: `${ore.padStart(2, '0')}:${minuti}`, luogo: leggiLuogo(resto) };
}

/** Legge il feed. Una voce senza nome, data o link giusto viene saltata. */
export function leggiFeed(xml) {
  const out = [];
  for (const voce of String(xml ?? '').split('<entry>').slice(1)) {
    const nome = nomeLeggibile(/<title[^>]*>([\s\S]*?)<\/title>/.exec(voce)?.[1]);
    const link = LINK.exec(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/.exec(voce)?.[1] ?? '');
    const quando = new Date(/<published>([^<]+)</.exec(voce)?.[1] ?? '');
    if (!nome || !link || Number.isNaN(quando.getTime())) continue;
    const pubblicato = dataItalia(quando);
    const testo = /<content[^>]*>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/content>/.exec(voce)?.[1];
    out.push({ id: `carosi-${link[1]}`, nome, eta: null, decesso: null, pubblicato, link: link[0], funerale: leggiFunerale(testo, pubblicato) });
  }
  return out;
}

async function scaricaCarosi(fetchFn) {
  const robots = await scarica(fetchFn, `${ORIGINE}/robots.txt`).catch(() => '');
  if (vietato(robots, PERCORSO_FEED)) throw new Error('robots.txt non permette la lettura');
  const annunci = leggiFeed(await scarica(fetchFn, `${ORIGINE}${PERCORSO_FEED}`));
  if (!annunci.length) throw new Error('feed non riconosciuto');
  return annunci;
}

const TITOLI = /^(?:dott|dottssa|prof|profssa|sig|sigra|ing|avv|geom|rag|cav|don|suor|ssa|ra)$/;
const parole = (nome) => new Set(senzaAccenti(nome).replace(/\([^)]*\)/g, ' ').split(/[^a-z]+/).filter((p) => p.length > 1 && !TITOLI.test(p)));

/** Stessa persona su due siti: stesse parole nel nome (in qualsiasi ordine, anche con un secondo nome in più) e annunci vicini nel tempo. */
export function stessaPersona(a, b) {
  const [corto, lungo] = [parole(a.nome), parole(b.nome)].sort((x, y) => x.size - y.size);
  return corto.size >= 2 && [...corto].every((p) => lungo.has(p)) && Math.abs(giorniTra(dataAnnuncio(a), dataAnnuncio(b))) <= 10;
}

/** Unisce le due fonti. Se una persona è su entrambe resta l'annuncio di Aprilia News (ha età e decesso), con il funerale di Carosi se gli manca. */
export function unisci(apriliaNews, carosi) {
  const uniti = apriliaNews.map((a) => (a.funerale ? a : { ...a, funerale: carosi.find((c) => stessaPersona(a, c))?.funerale ?? a.funerale }));
  return [...uniti, ...carosi.filter((c) => !apriliaNews.some((a) => stessaPersona(a, c)))];
}

/** Costruisce dati/necrologi.json con tutte le fonti. Se una non risponde restano i suoi annunci già salvati; se non risponde nessuna: errore. */
export async function costruisciTutti({ oggi, adesso = new Date(), attuale = null, fetchFn = fetch, avvisa = console.log, ...resto }) {
  const salvati = (attuale?.annunci ?? []).filter((a) => a?.link && dataAnnuncio(a));
  const daCarosi = (a) => LINK.test(a.link);
  const [an, ca] = await Promise.allSettled([
    costruisciNecrologi({ oggi, adesso, attuale: attuale && { ...attuale, annunci: (attuale.annunci ?? []).filter((a) => !daCarosi(a ?? {})) }, fetchFn, ...resto }),
    scaricaCarosi(fetchFn)
  ]);
  if (an.status === 'rejected' && ca.status === 'rejected') throw an.reason;
  if (an.status === 'rejected') avvisa(`Aprilia News non letta, tengo i suoi annunci già salvati: ${an.reason.message}`);
  if (ca.status === 'rejected') avvisa(`Carosi non letto, tengo i suoi annunci già salvati: ${ca.reason.message}`);
  const apriliaNews = an.value?.annunci ?? salvati.filter((a) => !daCarosi(a));
  const carosi = ca.value ?? salvati.filter(daCarosi);
  return {
    aggiornato: adesso.toISOString(), fonte: FONTE, fonti: [FONTE, FONTE_CAROSI],
    annunci: recenti(unisci(apriliaNews, carosi), oggi).slice(0, MAX_ANNUNCI),
    scartati: an.value?.scartati ?? attuale?.scartati ?? []
  };
}
