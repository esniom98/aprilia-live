// Necrologi di Aprilia, letti dall'elenco pubblico di Aprilia News (aprilianews.it/servizi/necrologi/). Le altre fonti sono in necrologi-fantini.mjs e necrologi-carosi.mjs, l'unione in necrologi-unione.mjs.
// Regole (argomento delicato): si tengono SOLO i dati essenziali (nome, età, data e luogo del decesso, esequie se si leggono con certezza)
// e il link all'annuncio originale. Niente foto, niente testo dell'annuncio, niente commenti. Si conservano 30 giorni.
// Poche pagine per giro, pausa tra una richiesta e l'altra, robots.txt rispettato. Se qualcosa non torna, quel dato resta vuoto
// (l'app mostra solo il link): meglio nessun dato che un dato sbagliato.
import { USER_AGENT } from './immagini.mjs';
import { vietato, leggiRobots } from './robots.mjs';

export const ORIGINE = 'https://www.aprilianews.it';
export const ELENCO = `${ORIGINE}/servizi/necrologi/`;
export const FONTE = { nome: 'Aprilia News', link: ELENCO };
export const ARCHIVIO = `${ORIGINE}/servizi/necrologi-archivio/`;
export const GIORNI = 30; // dopo 30 giorni dal decesso l'annuncio sparisce
export const MAX_ANNUNCI = 150; // e comunque non se ne tengono più di 150 (i più recenti)
const MAX_SCARTATI = 80; // id già letti e troppo vecchi: serve solo a non rileggerli a ogni giro

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const GIORNI_SETT = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

export const pulisci = (t) => String(t ?? '').replace(/&nbsp;/g, ' ').replace(/&#0?39;|&apos;|&rsquo;|&#8217;/g, "'").replace(/&amp;/g, '&').replace(/&quot;|&#8220;|&#8221;/g, '"').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
export const iso = (g, m, a) => `${a}-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}`;

/** "Aprilia (LT) , 21/11/2026" -> { data: '2026-11-21', luogo: 'Aprilia (LT)' } oppure null. */
function leggiDecesso(testo) {
  const dm = /^(.*?),?\s*(\d{2})\/(\d{2})\/(\d{4})\s*$/.exec(pulisci(testo));
  if (!dm) return null;
  return { data: iso(dm[2], dm[3], dm[4]), luogo: pulisci(dm[1]).replace(/,$/, '').trim() || null };
}

/** Legge una pagina dell'elenco: [{ id, nome, eta, decesso: { data, luogo }, link }]. Una voce che non si legge bene viene saltata. */
export function leggiElenco(html) {
  const out = [];
  for (const blocco of String(html ?? '').split('<h3 class="mb-4 mt-2">').slice(1)) {
    const nome = pulisci(blocco.split('</h3>')[0]);
    const link = /href="(https:\/\/www\.aprilianews\.it\/servizi\/necrologi\/([a-z0-9-]+)\/)"/i.exec(blocco);
    const eta = /di anni:\s*(\d{1,3})/i.exec(blocco)?.[1];
    const dec = /cross\.png[\s\S]*?<p>([^<]*)<\/p>/i.exec(blocco)?.[1];
    const decesso = dec && leggiDecesso(dec);
    if (!nome || !link || !decesso) continue;
    out.push({ id: link[2], nome, eta: eta ? Number(eta) : null, decesso, link: link[1] });
  }
  return out;
}

/** Pagina dell'archivio: solo nomi e link (senza date): [{ id, link }]. */
export function leggiArchivio(html) {
  return [...String(html ?? '').matchAll(/<a href="(https:\/\/www\.aprilianews\.it\/servizi\/necrologi\/([a-z0-9-]+)\/)"[^>]*>(?:(?!<\/a>)[\s\S])*?<h5[^>]*>/g)].map((m) => ({ id: m[2], link: m[1] }));
}

/** Pagina di un singolo annuncio: stessi dati della voce dell'elenco, più le esequie. Null se non si legge con certezza. */
export function leggiDettaglio(html, { id, link }) {
  const pagina = String(html ?? '');
  const nome = pulisci(/<h1[^>]*entry-title[^>]*>([\s\S]*?)<\/h1>/.exec(pagina)?.[1]);
  const eta = /di anni:\s*(\d{1,3})/i.exec(pagina)?.[1];
  const dec = /cross\.png[\s\S]*?<p>([^<]*)<\/p>/i.exec(pagina)?.[1];
  const decesso = dec && leggiDecesso(dec);
  if (!nome || !decesso) return null;
  return { id, nome, eta: eta ? Number(eta) : null, decesso, link, funerale: leggiEsequie(pagina, decesso.data) };
}

export const giornoSettimana = (data) => GIORNI_SETT[new Date(`${data}T12:00:00Z`).getUTCDay()];

/** Esequie dalla pagina dell'annuncio: { data, ora, luogo } oppure null se non si legge con certezza.
 *  La frase è libera ("Il funerale avrà luogo lunedì 21 Dicembre alle ore 10:30, presso la Chiesa ..."): senza anno,
 *  quindi l'anno si deduce dal decesso e il giorno della settimana deve coincidere, altrimenti non si mostra niente. */
export function leggiEsequie(html, dataDecesso) {
  const dopo = String(html ?? '').split('Data e luogo funerale')[1];
  if (!dopo || !dataDecesso) return null;
  const frase = pulisci(/<p[^>]*>([\s\S]*?)<\/p>/i.exec(dopo)?.[1]);
  const m = new RegExp(`(${GIORNI_SETT.join('|')})\\s+(\\d{1,2})\\s+(${MESI.join('|')})\\s+(?:alle\\s+ore|ore|alle)\\s+(\\d{1,2})[:.](\\d{2})\\s*(?:,|-)?\\s*(?:presso|nella|nel|in)?\\s*(.*)$`, 'i').exec(frase);
  if (!m) return null;
  const mese = MESI.indexOf(m[3].toLowerCase()) + 1;
  const anno0 = Number(dataDecesso.slice(0, 4));
  for (const anno of [anno0, anno0 + 1]) {
    const data = iso(Number(m[2]), mese, anno);
    const giorni = (Date.parse(`${data}T12:00:00Z`) - Date.parse(`${dataDecesso}T12:00:00Z`)) / 86400_000;
    if (giorni < 0 || giorni > 21) continue;
    if (giornoSettimana(data) !== m[1].toLowerCase()) return null;
    const ora = `${m[4].padStart(2, '0')}:${m[5]}`;
    if (Number(m[4]) > 23 || Number(m[5]) > 59) return null;
    const l = m[6].replace(/[.\s]+$/, '').replace(/^(?:la|il|lo|l'|le)\s*/i, '').slice(0, 120);
    const luogo = l ? l[0].toUpperCase() + l.slice(1) : null;
    return { data, ora, luogo };
  }
  return null;
}

/** Il giorno di un annuncio: il decesso oppure, se la fonte non lo scrive, il giorno di pubblicazione. */
export const dataAnnuncio = (a) => a.decesso?.data ?? a.pubblicato;

/** Tiene gli annunci con decesso (o pubblicazione) negli ultimi `GIORNI` giorni (e non nel futuro), dal più recente. */
export function recenti(annunci, oggi) {
  const limite = new Date(Date.parse(`${oggi}T12:00:00Z`) - GIORNI * 86400_000).toISOString().slice(0, 10);
  return annunci.filter((a) => dataAnnuncio(a) >= limite && dataAnnuncio(a) <= oggi)
    .sort((a, b) => dataAnnuncio(b).localeCompare(dataAnnuncio(a)) || a.nome.localeCompare(b.nome));
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
export async function scarica(fetchFn, url) {
  const r = await fetchFn(url, { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'it' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url}: risposta ${r.status}`);
  return r.text();
}

/** Legge gli annunci di Aprilia News. attuale: il file di prima (per non rileggere gli annunci già letti). Se non riesce a leggere l'elenco: errore. */
export async function costruisciNecrologi({ oggi, adesso = new Date(), attuale = null, fetchFn = fetch, attesa = 1500, maxPagine = 6, maxDettagli = 12, maxArchivio = 4, maxNuovi = 12 } = {}) {
  const robots = await leggiRobots(fetchFn, ORIGINE);
  if (vietato(robots, '/servizi/necrologi/')) throw new Error('robots.txt non permette la lettura');
  const noti = new Map((attuale?.annunci ?? []).map((a) => [a.id, a]));
  // gli annunci già salvati restano (l'elenco del sito mostra solo gli ultimi 8): così in 30 giorni si costruisce la lista completa
  const tutti = new Map((attuale?.annunci ?? []).filter((a) => a?.id && a?.decesso?.data && a?.link).map((a) => [a.id, { ...a }]));
  const visti = new Set();
  for (let p = 1; p <= maxPagine; p++) {
    if (p > 1) await pausa(attesa);
    const html = await scarica(fetchFn, p === 1 ? ELENCO : `${ELENCO}page/${p}/`);
    const voci = leggiElenco(html);
    if (p === 1 && !voci.length) throw new Error('elenco non riconosciuto: la pagina è cambiata');
    const nuove = voci.filter((v) => !visti.has(v.id));
    for (const v of voci) { visti.add(v.id); tutti.set(v.id, { ...tutti.get(v.id), ...v }); }
    if (!nuove.length || !recenti(voci, oggi).length) break; // pagina uguale alla precedente (il sito a volte la ripete) o tutta di annunci vecchi: basta
  }
  // Archivio: dopo gli ultimi 8 annunci il sito dà solo nomi e link. Per ogni nome nuovo si legge la sua pagina (data, età, esequie).
  // Gli annunci troppo vecchi si ricordano come "scartati" per non rileggerli. Poche pagine per giro (maxNuovi): il resto al giro dopo.
  const scartati = new Set(attuale?.scartati ?? []);
  const daDettaglio = new Set();
  let nuovi = 0;
  archivio: for (let p = 1; p <= maxArchivio; p++) {
    await pausa(attesa);
    let voci;
    try { voci = leggiArchivio(await scarica(fetchFn, p === 1 ? ARCHIVIO : `${ARCHIVIO}page/${p}/`)); } catch { break; }
    if (!voci.length) break;
    let trovati = 0;
    for (const v of voci) {
      if (tutti.has(v.id) || scartati.has(v.id)) continue;
      if (nuovi >= maxNuovi) break archivio;
      await pausa(attesa);
      nuovi++;
      let a = null;
      try { a = leggiDettaglio(await scarica(fetchFn, v.link), v); } catch { continue; }
      if (!a) continue;
      if (recenti([a], oggi).length) { tutti.set(a.id, a); daDettaglio.add(a.id); trovati++; } else scartati.add(a.id);
    }
    if (!trovati && !voci.some((v) => tutti.has(v.id) && recenti([tutti.get(v.id)], oggi).length)) break; // pagina tutta di annunci vecchi: basta
  }
  const annunci = recenti([...tutti.values()], oggi).slice(0, MAX_ANNUNCI);
  let letti = 0;
  const treGiorni = new Date(Date.parse(`${oggi}T12:00:00Z`) - 3 * 86400_000).toISOString().slice(0, 10);
  for (const a of annunci) {
    if (daDettaglio.has(a.id)) continue; // appena letto dalla sua pagina
    const vecchio = noti.get(a.id);
    // già letto: lo teniamo. Se le esequie non c'erano, si riprova solo per i decessi degli ultimi 3 giorni (l'annuncio può completarsi).
    if (vecchio && (vecchio.funerale || (vecchio.funerale === null && a.decesso.data < treGiorni))) { a.funerale = vecchio.funerale; continue; }
    if (letti >= maxDettagli) { if (vecchio) a.funerale = vecchio.funerale ?? null; continue; } // il resto al prossimo giro
    if (letti) await pausa(attesa);
    letti++;
    try { a.funerale = leggiEsequie(await scarica(fetchFn, a.link), a.decesso.data); } catch { if (vecchio) a.funerale = vecchio.funerale ?? null; }
  }
  return { aggiornato: adesso.toISOString(), fonte: FONTE, annunci, scartati: [...scartati].filter((id) => !annunci.some((a) => a.id === id)).slice(-MAX_SCARTATI) };
}

export const dataItalia = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(d);

/** Per non disturbare il sito: si rilegge se l'ultimo controllo ha più di 1 ora. */
export function serveAggiornare(attuale, adesso = Date.now()) {
  const t = Date.parse(attuale?.aggiornato ?? '');
  return !Number.isFinite(t) || adesso - t > 3600_000 || t > adesso;
}
