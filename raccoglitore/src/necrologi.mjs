// Necrologi di Aprilia, letti dall'elenco pubblico di Aprilia News (aprilianews.it/servizi/necrologi/).
// Regole (argomento delicato): si tengono SOLO i dati essenziali (nome, età, data e luogo del decesso, esequie se si leggono con certezza)
// e il link all'annuncio originale. Niente foto, niente testo dell'annuncio, niente commenti. Si conservano 30 giorni.
// Poche pagine per giro, pausa tra una richiesta e l'altra, robots.txt rispettato. Se qualcosa non torna, quel dato resta vuoto
// (l'app mostra solo il link): meglio nessun dato che un dato sbagliato.
import { USER_AGENT } from './immagini.mjs';
import { vietato } from './robots.mjs';

export const ORIGINE = 'https://www.aprilianews.it';
export const ELENCO = `${ORIGINE}/servizi/necrologi/`;
export const FONTE = { nome: 'Aprilia News', link: ELENCO };
export const GIORNI = 30;

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI_SETT = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

const pulisci = (t) => String(t ?? '').replace(/&nbsp;/g, ' ').replace(/&#0?39;|&apos;|&rsquo;|&#8217;/g, "'").replace(/&amp;/g, '&').replace(/&quot;|&#8220;|&#8221;/g, '"').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const iso = (g, m, a) => `${a}-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}`;

/** Legge una pagina dell'elenco: [{ id, nome, eta, decesso: { data, luogo }, link }]. Una voce che non si legge bene viene saltata. */
export function leggiElenco(html) {
  const out = [];
  for (const blocco of String(html ?? '').split('<h3 class="mb-4 mt-2">').slice(1)) {
    const nome = pulisci(blocco.split('</h3>')[0]);
    const link = /href="(https:\/\/www\.aprilianews\.it\/servizi\/necrologi\/([a-z0-9-]+)\/)"/i.exec(blocco);
    const eta = /di anni:\s*(\d{1,3})/i.exec(blocco)?.[1];
    const dec = /cross\.png[\s\S]*?<p>([^<]*)<\/p>/i.exec(blocco)?.[1];
    const dm = dec && /^(.*?),?\s*(\d{2})\/(\d{2})\/(\d{4})\s*$/.exec(pulisci(dec));
    if (!nome || !link || !dm) continue;
    const luogo = pulisci(dm[1]).replace(/,$/, '').trim();
    out.push({
      id: link[2], nome, eta: eta ? Number(eta) : null,
      decesso: { data: iso(dm[2], dm[3], dm[4]), luogo: luogo || null },
      link: link[1]
    });
  }
  return out;
}

const TIPI_RICORRENZA = [[/ottavar/i, 'ottavario'], [/mensil/i, 'mensile'], [/annual|anniversar/i, 'annuale']];
const tipoRicorrenza = (testo) => TIPI_RICORRENZA.find(([r]) => r.test(testo))?.[1] ?? null;

/** Ricorrenze (ottavari, mensili, annuali) dalla pagina dell'elenco: sezione "Ricorrenze", dove ogni voce ha solo nome e link all'annuncio.
 *  Il tipo si legge dal titolo del gruppo (o dal commento HTML "RICORRENZE ...") che precede le voci; una voce senza tipo chiaro si scarta. */
export function leggiRicorrenze(html) {
  const pagina = String(html ?? '');
  const inizio = pagina.indexOf('<!-- RICORRENZE -->');
  if (inizio < 0) return [];
  const fine = pagina.indexOf('Visualizza Archivio', inizio);
  const sezione = pagina.slice(inizio, fine > 0 ? fine : undefined);
  const out = [];
  let tipo = null;
  const pezzi = /<!--\s*RICORRENZE\s+([A-Za-z]+)\s*-->|<h[1-4][^>]*>([^<]*)<\/h[1-4]>|<a href="(https:\/\/www\.aprilianews\.it\/servizi\/necrologi\/([a-z0-9-]+)\/)"[^>]*>(?:(?!<\/a>)[\s\S])*?<h5[^>]*>([^<]*)<\/h5>/g;
  for (const m of sezione.matchAll(pezzi)) {
    if (m[1] !== undefined || m[2] !== undefined) { tipo = tipoRicorrenza(m[1] ?? m[2]) ?? tipo; continue; }
    const nome = pulisci(m[5]);
    if (tipo && nome) out.push({ id: m[4], nome, tipo, link: m[3] });
  }
  return out;
}

const giornoSettimana = (data) => GIORNI_SETT[new Date(`${data}T12:00:00Z`).getUTCDay()];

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

/** Tiene gli annunci con decesso negli ultimi `GIORNI` giorni (e non nel futuro), dal più recente. */
export function recenti(annunci, oggi) {
  const limite = new Date(Date.parse(`${oggi}T12:00:00Z`) - GIORNI * 86400_000).toISOString().slice(0, 10);
  return annunci.filter((a) => a.decesso.data >= limite && a.decesso.data <= oggi)
    .sort((a, b) => b.decesso.data.localeCompare(a.decesso.data) || a.nome.localeCompare(b.nome));
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function scarica(fetchFn, url) {
  const r = await fetchFn(url, { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'it' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url}: risposta ${r.status}`);
  return r.text();
}

/** Costruisce dati/necrologi.json. attuale: il file di prima (per non rileggere gli annunci già letti). Se non riesce a leggere l'elenco: errore. */
export async function costruisciNecrologi({ oggi, adesso = new Date(), attuale = null, fetchFn = fetch, attesa = 1500, maxPagine = 6, maxDettagli = 12 } = {}) {
  const robots = await scarica(fetchFn, `${ORIGINE}/robots.txt`).catch(() => '');
  if (vietato(robots, '/servizi/necrologi/')) throw new Error('robots.txt non permette la lettura');
  const noti = new Map((attuale?.annunci ?? []).map((a) => [a.id, a]));
  // gli annunci già salvati restano (l'elenco del sito mostra solo gli ultimi 8): così in 30 giorni si costruisce la lista completa
  const tutti = new Map((attuale?.annunci ?? []).filter((a) => a?.id && a?.decesso?.data && a?.link).map((a) => [a.id, { ...a }]));
  const visti = new Set();
  let ricorrenze = [];
  for (let p = 1; p <= maxPagine; p++) {
    if (p > 1) await pausa(attesa);
    const html = await scarica(fetchFn, p === 1 ? ELENCO : `${ELENCO}page/${p}/`);
    const voci = leggiElenco(html);
    if (p === 1 && !voci.length) throw new Error('elenco non riconosciuto: la pagina è cambiata');
    if (p === 1) ricorrenze = leggiRicorrenze(html);
    const nuove = voci.filter((v) => !visti.has(v.id));
    for (const v of voci) { visti.add(v.id); tutti.set(v.id, { ...tutti.get(v.id), ...v }); }
    if (!nuove.length || !recenti(voci, oggi).length) break; // pagina uguale alla precedente (il sito a volte la ripete) o tutta di annunci vecchi: basta
  }
  const annunci = recenti([...tutti.values()], oggi);
  let letti = 0;
  const treGiorni = new Date(Date.parse(`${oggi}T12:00:00Z`) - 3 * 86400_000).toISOString().slice(0, 10);
  for (const a of annunci) {
    const vecchio = noti.get(a.id);
    // già letto: lo teniamo. Se le esequie non c'erano, si riprova solo per i decessi degli ultimi 3 giorni (l'annuncio può completarsi).
    if (vecchio && (vecchio.funerale || (vecchio.funerale === null && a.decesso.data < treGiorni))) { a.funerale = vecchio.funerale; continue; }
    if (letti >= maxDettagli) { if (vecchio) a.funerale = vecchio.funerale ?? null; continue; } // il resto al prossimo giro
    if (letti) await pausa(attesa);
    letti++;
    try { a.funerale = leggiEsequie(await scarica(fetchFn, a.link), a.decesso.data); } catch { if (vecchio) a.funerale = vecchio.funerale ?? null; }
  }
  return { aggiornato: adesso.toISOString(), fonte: FONTE, annunci, ricorrenze };
}

export const dataItalia = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(d);

/** Per non disturbare il sito: si rilegge se l'ultimo controllo ha più di 2 ore. */
export function serveAggiornare(attuale, adesso = Date.now()) {
  const t = Date.parse(attuale?.aggiornato ?? '');
  return !Number.isFinite(t) || adesso - t > 2 * 3600_000 || t > adesso || attuale.ricorrenze === undefined; // file del vecchio formato: una volta sola per aggiungere le ricorrenze
}
