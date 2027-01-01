// Terza fonte dei necrologi: agenzia Fantini Zanettini (fantinizanettini.it/perdite-recenti), indicata da Simone il 01/01/2027.
// L'agenzia pubblica quasi tutti i suoi annunci anche su Aprilia News: qui servono quelli che là mancano o non ci sono ancora.
// Stesse regole delle altre fonti: solo nome, età, decesso, funerale e link. Niente foto, niente testi. robots.txt rispettato.
// Poche richieste: di solito una pagina dell'elenco per giro; la pagina di un annuncio si legge solo se nessuna fonte ha già i suoi dati.
// L'unione con le altre fonti è in necrologi-unione.mjs.
import { vietato, leggiRobots } from './robots.mjs';
import { pulisci, iso, scarica, giornoSettimana, recenti, MESI, GIORNI_SETT } from './necrologi.mjs';
import { senzaAccenti, giorniTra } from './necrologi-carosi.mjs';

const ORIGINE = 'https://fantinizanettini.it';
const PERCORSO = '/perdite-recenti';
export const FONTE_FANTINI = { nome: 'Fantini Zanettini', link: `${ORIGINE}${PERCORSO}` };
export const LINK_FANTINI = /^https:\/\/fantinizanettini\.it\/perdite-recenti\/leggi\/([a-z0-9-]+)$/;

const DATA = `(\\d{1,2})\\s+(${MESI.join('|')})`;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const dataVera = (d) => { const t = new Date(`${d}T12:00:00Z`); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d; };

/** La data del decesso. A gennaio il sito scrive a volte ancora l'anno vecchio: se giorno e mese coincidono vale l'anno del link (ilvo-...-01012027). */
function leggiData(testo, id) {
  const m = new RegExp(`^${DATA}\\s+(\\d{4})`, 'i').exec(pulisci(testo));
  if (!m) return null;
  const mese = MESI.indexOf(m[2].toLowerCase()) + 1;
  const nelLink = /-(\d{2})-?(\d{2})-?(\d{4})$/.exec(id);
  const anno = nelLink && Number(nelLink[1]) === Number(m[1]) && Number(nelLink[2]) === mese ? nelLink[3] : m[3];
  const data = iso(m[1], mese, anno);
  return dataVera(data) ? data : null;
}

/** Una pagina dell'elenco: [{ id, nome, eta, decesso, link }]. Una voce che non si legge bene viene saltata. */
export function leggiElencoFantini(html) {
  const out = [];
  for (const voce of String(html ?? '').split('<div class="card-body">').slice(1)) {
    const link = LINK_FANTINI.exec(/<a href="([^"]+)"/.exec(voce)?.[1] ?? '');
    const nome = pulisci(/<div>([\s\S]*?)<\/div>/.exec(voce)?.[1]);
    const data = link && leggiData(/<h6 class="m-0">([\s\S]*?)<\/h6>/.exec(voce)?.[1], link[1]);
    if (nome && data) out.push({ id: `fantini-${link[1]}`, nome, eta: null, decesso: { data, luogo: null }, link: link[0] });
  }
  return out;
}

/** "Sabato 2 Gennaio 2026 alle 15:00" + chiesa -> { data, ora, luogo }. L'anno si ricava dal decesso e il giorno della settimana deve coincidere, altrimenti null. */
function leggiFunerale(html, decesso) {
  const blocco = /Funerale\s*<\/h5>\s*<p[^>]*>([\s\S]*?)<\/p>/i.exec(html)?.[1];
  const m = new RegExp(`^(\\S+)\\s+${DATA}(?:\\s+\\d{4})?\\s+(?:alle\\s+ore|ore|alle)\\s+(\\d{1,2})[.:](\\d{2})\\s*(.*)$`, 'i').exec(pulisci(blocco));
  if (!m) return null;
  const [, settimana, g, mese, ore, minuti, resto] = m;
  const giorno = GIORNI_SETT.find((x) => senzaAccenti(x) === senzaAccenti(settimana));
  const data = [0, 1].map((n) => iso(g, MESI.indexOf(mese.toLowerCase()) + 1, Number(decesso.slice(0, 4)) + n))
    .find((d) => dataVera(d) && giorniTra(decesso, d) >= 0 && giorniTra(decesso, d) <= 21);
  if (!data || giornoSettimana(data) !== giorno || Number(ore) > 23 || Number(minuti) > 59) return null;
  return { data, ora: `${ore.padStart(2, '0')}:${minuti}`, luogo: resto.replace(/[.\s]+$/, '').slice(0, 120) || null };
}

/** Completa una voce dell'elenco con la pagina del suo annuncio: età, luogo del decesso e funerale (null se non si legge con certezza). */
export function completa(voce, html) {
  const pagina = String(html ?? '');
  const eta = Number(/di anni\s*(\d{1,3})\b/i.exec(pagina)?.[1]);
  const luogo = pulisci(/<h6 class="mt-0 mb-3"[^>]*>([\s\S]*?)<\/h6>/.exec(pagina)?.[1]).split(/\d{4}\s+ad?\s+/)[1];
  return { ...voce, eta: eta || null, decesso: { ...voce.decesso, luogo: luogo || null }, funerale: leggiFunerale(pagina, voce.decesso.data) };
}

/**
 * Gli annunci recenti dell'agenzia. salvati: quelli di tutte le fonti già nel file; stessaPersona: il confronto dell'unione.
 * Passa alla pagina dopo solo se in quella letta c'è qualche nome mai visto. Se non riesce a leggere l'elenco: errore.
 */
export async function scaricaFantini(fetchFn, { oggi, salvati = [], stessaPersona, attesa = 1500, maxPagine = 5, maxDettagli = 12 }) {
  const robots = await leggiRobots(fetchFn, ORIGINE);
  if (vietato(robots, PERCORSO)) throw new Error('robots.txt non permette la lettura');
  const tutti = new Map(salvati.filter((a) => LINK_FANTINI.test(a.link)).map((a) => [a.id, a]));
  const daLeggere = new Map();
  const visti = new Set(); // le pagine dell'elenco a volte ripetono un annuncio
  for (let p = 1; p <= maxPagine; p++) {
    if (p > 1) await pausa(attesa);
    let voci;
    try { voci = leggiElencoFantini(await scarica(fetchFn, `${ORIGINE}${PERCORSO}${p > 1 ? `/page:${p}` : ''}`)); } catch (e) { if (p === 1) throw e; break; }
    if (p === 1 && !voci.length) throw new Error('elenco non riconosciuto: la pagina è cambiata');
    const buone = recenti(voci, oggi);
    let nuovi = 0;
    for (const v of buone) {
      if (visti.has(v.id)) continue;
      visti.add(v.id);
      const noto = tutti.get(v.id) ?? salvati.find((a) => stessaPersona(a, v));
      if (!noto) nuovi++;
      if (tutti.has(v.id)) tutti.set(v.id, { ...noto, ...v, eta: noto.eta, decesso: { ...v.decesso, luogo: noto.decesso?.luogo ?? null } });
      else tutti.set(v.id, v);
      // manca il funerale o la chiesa: si legge la pagina se non è mai stata letta, oppure si riprova per i primi 3 giorni (l'annuncio può completarsi)
      if (!noto || (!noto.funerale?.luogo && (noto.funerale === undefined || giorniTra(v.decesso.data, oggi) <= 3))) daLeggere.set(v.id, v);
    }
    if (!nuovi) break;
  }
  for (const v of [...daLeggere.values()].slice(0, maxDettagli)) { // il resto al prossimo giro
    await pausa(attesa);
    try { tutti.set(v.id, completa(v, await scarica(fetchFn, v.link))); } catch { /* si riprova al prossimo giro */ }
  }
  return [...tutti.values()];
}
