// Prezzi dei carburanti di Aprilia, dai file aperti del Ministero delle Imprese (MIMIT, licenza IODL 2.0).
// Sono i prezzi in vigore alle 8 del giorno della "estrazione". Si tengono solo i distributori di Aprilia (LT).
// Prezzi troppo vecchi o impossibili si scartano; le correzioni del pannello stanno in dati/config/carburanti.json.
import { createHash } from 'node:crypto';
import { USER_AGENT } from './immagini.mjs';
import { vietato, leggiRobots } from './robots.mjs';

const ORIGINE = 'https://www.mimit.gov.it';
export const URL_PREZZI = `${ORIGINE}/images/exportCSV/prezzo_alle_8.csv`;
export const URL_IMPIANTI = `${ORIGINE}/images/exportCSV/anagrafica_impianti_attivi.csv`;
export const FONTE = { nome: 'Ministero delle Imprese e del Made in Italy', link: `${ORIGINE}/it/open-data/elenco-dataset/carburanti-prezzi-praticati-e-anagrafica-degli-impianti`, licenza: 'IODL 2.0' };

export const GIORNI_PREZZO = 8; // il distributore deve comunicare il prezzo almeno ogni settimana
const CARBURANTI = { Benzina: 'benzina', Gasolio: 'gasolio', GPL: 'gpl', Metano: 'metano' }; // solo quelli normali, non gli "speciali"
const MARCHI = { 'Agip Eni': 'Eni', 'Api-Ip': 'IP', 'Pompe Bianche': 'Senza marchio', 'D Amico': "D'Amico", 'Itala Petroli': 'Itala' };

/** Il file: una riga "Estrazione del AAAA-MM-GG", una riga di intestazione, poi i dati separati da "|". */
export function leggiCsv(testo) {
  const righe = String(testo ?? '').split(/\r?\n/);
  const estrazione = /Estrazione del (\d{4}-\d{2}-\d{2})/.exec(righe[0] ?? '')?.[1];
  if (!estrazione || !/^idImpianto\|/i.test(righe[1] ?? '')) return null;
  return { estrazione, righe: righe.slice(2).filter(Boolean).map((r) => r.split('|')) };
}

const PICCOLE = new Set(['di', 'de', 'del', 'della', 'dei', 'delle', 'al', 'e', 'km']);
/** Da "VIA NETTUNENSE KM.22,820  04011" a "Via Nettunense km 22,820". */
export function pulisciVia(testo) {
  const t = String(testo ?? '').replace(/\b0\d{4}\b/g, ' ').replace(/,?\s*APRILIA\s*\(LT\)\s*\d*/gi, ' ').replace(/\bS\.?N\.?C\b\.?|\bS\/N\b|\bS\.N\.(?=\s|$)/gi, ' ')
    .replace(/\bkm\.?\s*/gi, 'km ').replace(/\s+/g, ' ').replace(/^[\s,.-]+|[\s,.|-]+$/g, '');
  return t.toLowerCase().split(' ').map((p, i) => (i && PICCOLE.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ');
}

const giorni = (dal, al) => (al - dal) / 864e5;
const quando = (t) => { const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/.exec(t ?? ''); return m ? Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5]) : NaN; };
const mediana = (v) => { const s = [...v].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
export const impronta = (x) => createHash('sha256').update(JSON.stringify(x ?? {})).digest('hex').slice(0, 12);

/** Costruisce dati/carburanti.json. Lancia un errore se i file non sono quelli attesi (così resta il file di prima). */
export function costruisci(testoImpianti, testoPrezzi, { correzioni = {}, adesso = new Date() } = {}) {
  const impianti = leggiCsv(testoImpianti), prezzi = leggiCsv(testoPrezzi);
  if (!impianti || !prezzi) throw new Error('i file del Ministero non hanno la forma attesa');
  const nostri = new Map(impianti.righe.filter((r) => r.length >= 10 && r.at(-4).trim().toUpperCase() === 'APRILIA' && r.at(-3).trim() === 'LT').map((r) => [r[0], r]));
  if (nostri.size < 10) throw new Error(`solo ${nostri.size} distributori di Aprilia: il file sembra incompleto`);
  const alle8 = Date.parse(`${prezzi.estrazione}T08:00:00Z`);
  const voci = prezzi.righe.filter((r) => nostri.has(r[0]) && CARBURANTI[r[1]]).map(([id, nome, prezzo, self, data]) => ({ id, tipo: CARBURANTI[nome], prezzo: Number(prezzo), self: self === '1', t: quando(data) }))
    .filter((v) => v.prezzo > 0 && giorni(v.t, alle8) <= GIORNI_PREZZO);
  // prezzi impossibili: troppo lontani da quello di mezzo dello stesso carburante
  const centro = Object.fromEntries(Object.values(CARBURANTI).map((t) => { const p = voci.filter((v) => v.tipo === t).map((v) => v.prezzo); return [t, p.length ? mediana(p) : 0]; }));
  const buoni = voci.filter((v) => v.prezzo > centro[v.tipo] * 0.75 && v.prezzo < centro[v.tipo] * 1.3);

  const distributori = [...nostri].map(([id, r]) => {
    const suoi = buoni.filter((v) => v.id === id);
    if (!suoi.length) return null;
    const p = {};
    for (const tipo of Object.values(CARBURANTI)) {
      const self = suoi.find((v) => v.tipo === tipo && v.self), servito = suoi.find((v) => v.tipo === tipo && !v.self), v = self ?? servito;
      if (!v) continue;
      p[tipo] = { prezzo: v.prezzo, self: v.self, ...(self && servito && servito.prezzo !== self.prezzo && { servito: servito.prezzo }), data: new Date(v.t).toISOString().slice(0, 10) };
    }
    const c = correzioni[id] ?? {};
    // l'indirizzo può contenere "|": si prende tutto quello che sta tra il nome dell'impianto e il comune
    const via = pulisciVia(r.slice(5, -4).join(' '));
    const lat = Number(c.lat ?? r.at(-2)), lon = Number(c.lon ?? r.at(-1));
    const inZona = lat > 41.4 && lat < 41.75 && lon > 12.45 && lon < 12.85;
    return { id, nome: c.nome ?? MARCHI[r[2]] ?? r[2], indirizzo: c.indirizzo ?? via, ...(inZona && { lat: +lat.toFixed(6), lon: +lon.toFixed(6) }), ...(c.nascosto && { nascosto: true }), prezzi: p };
  }).filter(Boolean);
  if (distributori.length < 5) throw new Error(`solo ${distributori.length} distributori con prezzi validi`);
  return { aggiornato: adesso.toISOString(), controllato: adesso.toISOString(), estrazione: prezzi.estrazione, correzioni: impronta(correzioni), fonte: FONTE, distributori };
}

/** I file escono una volta al giorno: si riscaricano solo se quello che c'è è vecchio o il pannello ha cambiato qualcosa. */
export function serveAggiornare(attuale, correzioni = {}, adesso = Date.now()) {
  if (!attuale?.distributori || attuale.correzioni !== impronta(correzioni)) return true;
  const ore = (adesso - Date.parse(attuale.controllato)) / 3600e3;
  const ieri = new Date(adesso - 864e5).toISOString().slice(0, 10);
  return !(ore < (attuale.estrazione >= ieri ? 6 : 1));
}

export async function scarica({ correzioni, fetchFn = fetch, adesso = new Date() } = {}) {
  const robots = await leggiRobots(fetchFn, ORIGINE);
  if (vietato(robots, '/images/exportCSV/')) throw new Error('robots.txt non permette la lettura');
  const leggi = async (url) => {
    const r = await fetchFn(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  return costruisci(await leggi(URL_IMPIANTI), await leggi(URL_PREZZI), { correzioni, adesso });
}
