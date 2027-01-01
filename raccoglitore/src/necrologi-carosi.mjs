// Altra fonte dei necrologi: Carosi Funeral Service (carosifuneralservices.it/blogs/necrologi), indicata da Simone il 23/12/2026.
// Si legge il feed pubblico del sito: una sola richiesta per giro, con gli ultimi 30 annunci. robots.txt rispettato.
// Stesse regole di Aprilia News: solo nome, funerale (se si legge con certezza) e link all'annuncio. Niente foto, niente testi.
// L'unione con le altre fonti è in necrologi-unione.mjs.
// Il sito NON scrive la data del decesso né l'età: restano vuote e si usa "pubblicato", il giorno dell'annuncio (mai spacciato per decesso).
import { vietato, leggiRobots } from './robots.mjs';
import { dataItalia, pulisci, iso, scarica, giornoSettimana } from './necrologi.mjs';

const ORIGINE = 'https://carosifuneralservices.it';
const PERCORSO_FEED = '/blogs/necrologi.atom';
export const FONTE_CAROSI = { nome: 'Carosi Funeral Service', link: `${ORIGINE}/blogs/necrologi` };
export const LINK_CAROSI = /^https:\/\/carosifuneralservices\.it\/blogs\/necrologi\/([a-z0-9-]+)$/;

export const senzaAccenti = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const giorniTra = (a, b) => (Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400_000;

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
    const link = LINK_CAROSI.exec(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/.exec(voce)?.[1] ?? '');
    const quando = new Date(/<published>([^<]+)</.exec(voce)?.[1] ?? '');
    if (!nome || !link || Number.isNaN(quando.getTime())) continue;
    const pubblicato = dataItalia(quando);
    const testo = /<content[^>]*>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/content>/.exec(voce)?.[1];
    out.push({ id: `carosi-${link[1]}`, nome, eta: null, decesso: null, pubblicato, link: link[0], funerale: leggiFunerale(testo, pubblicato) });
  }
  return out;
}

export async function scaricaCarosi(fetchFn) {
  const robots = await leggiRobots(fetchFn, ORIGINE);
  if (vietato(robots, PERCORSO_FEED)) throw new Error('robots.txt non permette la lettura');
  const annunci = leggiFeed(await scarica(fetchFn, `${ORIGINE}${PERCORSO_FEED}`));
  if (!annunci.length) throw new Error('feed non riconosciuto');
  return annunci;
}
