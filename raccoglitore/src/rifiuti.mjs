// Calendario della raccolta differenziata di Aprilia, letto dai PDF di Progetto Ambiente (progettoambientespa.it).
// Idea: nessuna manutenzione a mano. I link ai 6 PDF (uno per zona) si ritrovano ogni volta nella pagina delle zone,
// quindi quando escono i calendari nuovi il programma li trova da solo. Ogni PDF si controlla riga per riga prima di essere accettato:
// se qualcosa non torna (zona sbagliata, giorno della settimana che non corrisponde, date mancanti, tipo di rifiuto sconosciuto)
// quella zona NON si aggiorna e resta quello che c'era: l'app non mostra mai un giorno inventato.
// Si tiene solo "che rifiuto si ritira in che giorno" (niente pannolini, che sono su richiesta) e si dà sempre la fonte con il link.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { USER_AGENT } from './immagini.mjs';
import { vietato, leggiRobots } from './robots.mjs';

const esegui = promisify(execFile);

export const ORIGINE = 'https://www.progettoambientespa.it';
export const PAGINA = `${ORIGINE}/zone/`;
export const FONTE = { nome: 'Progetto Ambiente', link: PAGINA };
export const CODICI = { O: 'Organico', C: 'Carta e cartone', PM: 'Plastica e metalli', V: 'Vetro', SR: 'Secco residuo' };
export const ZONE = [1, 2, 3, 4, 5, 6];
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MIN_GIORNI = 120; // un semestre ne ha circa 180
const GIORNI_DI_RISERVA_PASSATI = 14; // si tengono gli ultimi 14 giorni (per "ieri" e per i cambi di semestre) e comunque tutto il mese in corso (per il foglio del mese)

/** Dalla pagina delle zone ricava i link ai 6 PDF: { 1: url, ..., 6: url }. Se ne manca uno: null (pagina cambiata). */
export function trovaCalendari(html) {
  const trovati = {};
  for (const m of String(html ?? '').matchAll(/href=["']([^"']*CALENDARI[^"']*?ZONA-(\d)[^"']*?\.pdf)["']/gi)) {
    const zona = Number(m[2]);
    if (ZONE.includes(zona) && !trovati[zona]) trovati[zona] = new URL(m[1], ORIGINE).href;
  }
  return ZONE.every((z) => trovati[z]) ? trovati : null;
}

const iso = (g, m, a) => `${a}-${m}-${g}`;
const giornoDellaSettimana = (data) => new Date(`${data}T12:00:00Z`).getUTCDay();
const aggiungiGiorni = (data, n) => new Date(Date.parse(`${data}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);

/**
 * Legge il testo di un PDF (pdftotext -layout) e restituisce { zona, da, a, giorni: { 'AAAA-MM-GG': 'O' | 'C' | 'PM' | 'V' | 'SR' | '-' } }.
 * Lancia un errore con la spiegazione se qualcosa non torna.
 */
export function leggiCalendario(testo, zonaAttesa) {
  const t = String(testo ?? '');
  const intestazione = /ZONA\s+(\d)/i.exec(t);
  if (!intestazione) throw new Error('manca l\'intestazione "ZONA n"');
  if (Number(intestazione[1]) !== zonaAttesa) throw new Error(`il PDF è della zona ${intestazione[1]}, non della ${zonaAttesa}`);
  const giorni = {};
  // ogni data è seguita dal nome del giorno e da un codice (la prima colonna, i rifiuti) e, a volte, da un secondo (pannolini, che ignoriamo);
  // a destra, nella terza colonna, c'è anche la legenda: per questo si prende solo il primo codice
  const riga = /(\d{2})\/(\d{2})\/(\d{4})\s+([a-zì]+)((?:\s+(?:PM|SR|V|O|C|P|-))*)/g;
  let righe = 0;
  for (const m of t.matchAll(riga)) {
    righe++;
    const data = iso(m[1], m[2], m[3]);
    const nome = m[4];
    if (Number.isNaN(Date.parse(`${data}T12:00:00Z`))) throw new Error(`data non valida: ${m[1]}/${m[2]}/${m[3]}`);
    if (GIORNI[giornoDellaSettimana(data)] !== nome) throw new Error(`il ${m[1]}/${m[2]}/${m[3]} non è un ${nome}`);
    const codici = m[5].trim().split(/\s+/).filter(Boolean);
    let principale = codici[0] ?? '';
    if (principale === 'P') principale = '-'; // solo pannolini: per tutti gli altri nessuna raccolta
    if (principale !== '-' && !CODICI[principale]) throw new Error(`il ${m[1]}/${m[2]}/${m[3]} non ha un tipo di rifiuto riconosciuto`);
    if (giorni[data] && giorni[data] !== principale) throw new Error(`il ${m[1]}/${m[2]}/${m[3]} compare due volte con rifiuti diversi`);
    giorni[data] = principale;
  }
  const tutteLeDate = new Set(t.match(/\d{2}\/\d{2}\/\d{4}/g) ?? []);
  if (tutteLeDate.size !== Object.keys(giorni).length) throw new Error(`lette ${Object.keys(giorni).length} date su ${tutteLeDate.size} presenti nel PDF`);
  const date = Object.keys(giorni).sort();
  if (date.length < MIN_GIORNI) throw new Error(`solo ${date.length} giorni: il calendario sembra incompleto`);
  for (let i = 1; i < date.length; i++) {
    if (date[i] !== aggiungiGiorni(date[i - 1], 1)) throw new Error(`mancano dei giorni tra il ${date[i - 1]} e il ${date[i]}`);
  }
  const conRaccolta = date.filter((d) => giorni[d] !== '-').length;
  if (conRaccolta / date.length < 0.7) throw new Error('troppi giorni senza raccolta: lettura sospetta');
  return { zona: zonaAttesa, da: date[0], a: date[date.length - 1], giorni };
}

/**
 * Unisce i calendari nuovi (letti bene) con quello che c'era. Una zona con un calendario nuovo prende i giorni nuovi
 * (e tiene i vecchi: gli ultimi 14 giorni e tutto il mese in corso); una zona senza calendario nuovo resta com'era.
 * nuovi: { 1: { pdf, giorni }, ... } (solo le zone lette bene). Restituisce il contenuto di dati/rifiuti.json.
 */
export function unisci(vecchio, nuovi, { oggi, adesso = new Date(), errore = null } = {}) {
  const limite = [aggiungiGiorni(oggi, -GIORNI_DI_RISERVA_PASSATI), `${oggi.slice(0, 8)}01`].sort()[0];
  const zone = {};
  let cambiato = false;
  for (const z of ZONE) {
    const prima = vecchio?.zone?.[z] ?? null;
    const dopo = nuovi?.[z] ?? null;
    const giorni = {};
    for (const [d, c] of Object.entries(prima?.giorni ?? {})) if (d >= limite) giorni[d] = c;
    if (dopo) for (const [d, c] of Object.entries(dopo.giorni)) if (d >= limite) giorni[d] = c;
    const date = Object.keys(giorni).sort();
    if (!date.length) continue;
    const ordinati = Object.fromEntries(date.map((d) => [d, giorni[d]]));
    zone[z] = { pdf: dopo?.pdf ?? prima?.pdf ?? null, da: date[0], a: date[date.length - 1], giorni: ordinati };
    if (JSON.stringify(prima?.giorni) !== JSON.stringify(ordinati)) cambiato = true;
  }
  return {
    aggiornato: cambiato || !vecchio?.aggiornato ? adesso.toISOString() : vecchio.aggiornato,
    codici: CODICI,
    fonte: FONTE,
    controllo: { ultimoControllo: adesso.toISOString(), ok: !errore, errore },
    zone
  };
}

/** Ultimo giorno coperto da tutte le zone ('AAAA-MM-GG'), o null. */
export function ultimoGiornoCoperto(file) {
  const fine = ZONE.map((z) => file?.zone?.[z]?.a).filter(Boolean);
  return fine.length === ZONE.length ? fine.sort()[0] : null;
}

/** Per non disturbare il sito: di solito un controllo al giorno; ogni 3 ore se il calendario sta per finire (meno di 30 giorni)
 *  o l'ultimo controllo è andato male; sempre se il file non c'è. */
export function serveControllare(attuale, oggi, adesso = Date.now()) {
  if (!attuale) return true;
  const ultimo = Date.parse(attuale.controllo?.ultimoControllo);
  if (!Number.isFinite(ultimo)) return true;
  const ore = (adesso - ultimo) / 3600_000;
  const fine = ultimoGiornoCoperto(attuale);
  const giorniRimasti = fine ? (Date.parse(`${fine}T12:00:00Z`) - Date.parse(`${oggi}T12:00:00Z`)) / 86400_000 : 0;
  const attesa = attuale.controllo?.ok === false || giorniRimasti < 30 ? 3 : 24;
  return ore >= attesa;
}

async function pdfInTesto(buffer) {
  const cartella = await mkdtemp(join(tmpdir(), 'rifiuti-'));
  try {
    const file = join(cartella, 'calendario.pdf');
    await writeFile(file, buffer);
    const { stdout } = await esegui('pdftotext', ['-layout', file, '-'], { maxBuffer: 8 * 1024 * 1024 });
    return stdout;
  } finally {
    await rm(cartella, { recursive: true, force: true });
  }
}

/** Scarica la pagina e i 6 PDF e li legge. Restituisce { nuovi: { zona: { pdf, giorni } }, errori: ['Zona 3: ...'] }. */
export async function scaricaCalendari({ fetchFn = fetch, leggiPdf = pdfInTesto } = {}) {
  const opt = { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(30000) };
  const robots = await leggiRobots(fetchFn, ORIGINE);
  if (vietato(robots, '/zone/')) throw new Error('robots.txt non permette la lettura');
  const risposta = await fetchFn(PAGINA, opt);
  if (!risposta.ok) throw new Error(`pagina delle zone: HTTP ${risposta.status}`);
  const link = trovaCalendari(await risposta.text());
  if (!link) throw new Error('nella pagina delle zone non ci sono più i 6 link ai calendari');
  const nuovi = {};
  const errori = [];
  for (const z of ZONE) {
    try {
      if (vietato(robots, new URL(link[z]).pathname)) throw new Error('robots.txt non permette la lettura del PDF');
      const r = await fetchFn(link[z], opt);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const c = leggiCalendario(await leggiPdf(Buffer.from(await r.arrayBuffer())), z);
      nuovi[z] = { pdf: link[z], giorni: c.giorni };
    } catch (e) {
      errori.push(`Zona ${z}: ${e.message}`);
    }
  }
  return { nuovi, errori };
}
