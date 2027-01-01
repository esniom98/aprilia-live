// Farmacia di turno di Aprilia, letta da farmaciediturno.org (Media10).
// Regole di buona educazione: DUE pagine (oggi e domani) poche volte al giorno (vedi serveAggiornare), più una volta al giorno le pagine
// orario delle farmacie di città per il calendario (una alla volta, con una pausa), robots.txt rispettato,
// niente copia dell'elenco: si tiene solo "chi è di turno oggi" e gli orari di apertura di oggi, e si dà sempre il nome della fonte con il link.
// Se la data della pagina non è quella di oggi, o la pagina cambia aspetto, non si scrive niente e l'app non mostra il turno.
import { USER_AGENT } from './immagini.mjs';
import { vietato, leggiRobots } from './robots.mjs';

export const PAGINA = 'https://www.farmaciediturno.org/comune.asp?cod=59001';
export const PAGINA_DOMANI = `${PAGINA}&domani=1`;
export const FONTE = { nome: 'farmaciediturno.org', link: PAGINA };
const ORIGINE = 'https://www.farmaciediturno.org';

// Nome sul sito -> id nell'elenco dell'app (dati/farmacie.json). Un nome non in elenco resta senza id: l'app mostra solo il nome.
export const NOMI = {
  'NENCINI': 'nencini', 'COMUNALE AGROVERDE': 'agroverde', 'SAVO': 'savo', 'RATUIS': 'ratuis', 'ASOLE': 'asole',
  'DR MAX STADIO': 'palmieri-dr-max-lauri', 'COMUNALE APRILIA NORD': 'aprilia-nord', 'DR MAX': 'dr-max-ponchielli',
  'FARMA APRILIA': 'farma-aprilia', "SANT'ANTONIO": 'gianni', 'ARPAIA': 'arpaia', 'DEL CAMPO': 'del-campo',
  'FIORILLO': 'fiorillo', 'LILIUM': 'lilium', 'SAN GIUSEPPE': 'marcon', 'LUPO': 'lupo', 'QUARTA': 'quarta', "L'OROLOGIO": 'san-michele'
};

const pulisci = (t) => String(t ?? '').replace(/&nbsp;/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** "8:30-13:00 e 15:00-19:30" -> [['8:30','13:00'], ['15:00','19:30']]; "Chiusa" -> []; testo non riconosciuto -> null. */
export function leggiFasce(testo) {
  const t = pulisci(testo);
  const fasce = [...t.matchAll(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g)].map((m) => [m[1], m[2]]);
  return fasce.length ? fasce : /^chius/i.test(t) ? [] : null;
}

/** Legge la pagina (di oggi o di domani): { data: 'AAAA-MM-GG', turni: [{ nome, id, turno }], orari: { id: fasce } } oppure null se non riconosce la pagina. */
export function leggiTurni(html) {
  const dm = /di (?:oggi|domani) (\d{2})\/(\d{2})\/(\d{4})/.exec(String(html ?? ''));
  if (!dm) return null;
  const parti = String(html).split('class="farmacia-box"').slice(1);
  if (parti.length < 5) return null; // Aprilia ne ha 19: meno di 5 vuol dire che la pagina è cambiata
  const turni = [], orari = {};
  for (const p of parti) {
    const nome = /pharmacyname">([^<]*)</.exec(p)?.[1];
    if (!nome) return null;
    const id = NOMI[pulisci(nome).toUpperCase()] ?? null;
    const t = /Turno\*?:\s*([^<]*)/.exec(p)?.[1];
    if (t) turni.push({ nome: pulisci(nome), id, turno: pulisci(t) });
    const fasce = id && leggiFasce(/Apertura:\s*([^<]*)/.exec(p)?.[1]);
    if (fasce) orari[id] = fasce;
  }
  return { data: `${dm[3]}-${dm[2]}-${dm[1]}`, turni, orari };
}

/** Giorno dopo una data 'AAAA-MM-GG'. */
export const giornoDopo = (data) => new Date(Date.parse(`${data}T12:00:00Z`) + 86400_000).toISOString().slice(0, 10);

/** Costruisce il file dati/turno.json. oggi: data italiana di oggi 'AAAA-MM-GG'. Se la data della pagina non è oggi: null.
 *  htmlDomani (facoltativo): la pagina di domani; se manca o non è di domani, "domani" resta null (l'app non lo mostra). */
export function costruisciTurno(html, oggi, adesso = new Date(), htmlDomani = null) {
  const r = leggiTurni(html);
  if (!r || r.data !== oggi) return null;
  const d = htmlDomani ? leggiTurni(htmlDomani) : null;
  const domani = d && d.data === giornoDopo(oggi) && d.turni.length ? { data: d.data, turni: d.turni } : null;
  return { data: r.data, controllato: adesso.toISOString(), turni: r.turni, orari: r.orari, domani, fonte: FONTE };
}

// ---- calendario: la pagina "orario" di ogni farmacia dice i turni dei prossimi 10 giorni (segnati con *) ----

/** I giorni in cui quella farmacia COMINCIA il turno: ['2026-12-30']. Il "0:00-..." del giorno dopo è la coda della notte, non conta. */
export function leggiGiorniDiTurno(html) {
  const righe = String(html ?? '').replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, '\n').replace(/&nbsp;/g, ' ').split('\n').map((r) => r.trim()).filter(Boolean);
  const giorni = [];
  let data = null;
  for (const r of righe) {
    const d = /^\S+, (\d{2})\/(\d{2})\/(\d{2})$/.exec(r);
    if (d) { data = `20${d[3]}-${d[2]}-${d[1]}`; continue; }
    if (data && r.includes('*') && /\d{1,2}:\d{2}/.test(r)) { if (!/^0:00-/.test(r)) giorni.push(data); data = null; }
  }
  return giorni;
}

/** Aggiunge al calendario i turni letti dal sito (il sito vince sul vecchio valore di quel giorno). turni = { id: [date] } */
export function unisciCalendario(calendario, turni) {
  const nuovi = {};
  for (const [id, date] of Object.entries(turni)) for (const d of date) (nuovi[d] ??= []).push(id);
  const giorni = { ...calendario?.giorni, ...nuovi };
  return { ...calendario, giorni: Object.fromEntries(Object.entries(giorni).sort(([a], [b]) => a.localeCompare(b))) };
}

/** Pagine "orario" delle farmacie elencate nella pagina del comune: [{ id, url }]. */
export function pagineOrario(html) {
  return String(html ?? '').split('class="farmacia-box"').slice(1).flatMap((p) => {
    const id = NOMI[pulisci(/pharmacyname">([^<]*)</.exec(p)?.[1]).toUpperCase()], idf = /idf=(\d+)/.exec(p)?.[1];
    return id && idf ? [{ id, url: `${ORIGINE}/orariofarmacia.asp?idf=${idf}` }] : [];
  });
}

/** Una volta al giorno: legge i turni delle farmacie di città (quelle che fanno i turni), una pagina alla volta. */
export async function scaricaCalendario({ soloId, fetchFn = fetch, pausa = 1500 } = {}) {
  const opt = { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(60000) };
  const robots = await leggiRobots(fetchFn, ORIGINE);
  if (vietato(robots, '/comune.asp') || vietato(robots, '/orariofarmacia.asp')) throw new Error('robots.txt non permette la lettura');
  const leggi = async (url) => { const r = await fetchFn(url, opt); if (!r.ok) throw new Error(`HTTP ${r.status}`); return new TextDecoder('iso-8859-1').decode(await r.arrayBuffer()); };
  const turni = {};
  for (const { id, url } of pagineOrario(await leggi(PAGINA)).filter((p) => soloId.includes(p.id))) {
    await new Promise((ok) => setTimeout(ok, pausa));
    turni[id] = leggiGiorniDiTurno(await leggi(url));
  }
  return turni;
}

// ---- riserva: quando il sito non dice chi è di turno (1/1/2027: nessuna farmacia segnata), si usa il calendario ----

const copre = (turni) => (turni ?? []).some((t) => /fino\s+a\s+domani|-24:00/i.test(t.turno ?? ''));
const nomeDi = (id) => Object.keys(NOMI).find((n) => NOMI[n] === id) ?? id;
const CODA = '0:00-8:30'; // la notte cominciata ieri
const eCoda = (t) => /^0:00-/.test(t.turno ?? '') && !copre([t]);

/** Completa turno.json con il calendario, solo dove il sito tace: oggi, domani e, prima delle 8:30, la farmacia della notte in corso.
 *  Se il file non è di oggi (sito fermo) ne fa uno di oggi senza "controllato", così al giro dopo il sito si riprova.
 *  Se il calendario non ha quel giorno non inventa niente. */
export function completaConCalendario(turno, calendario, adesso = new Date()) {
  const oggi = dataItalia(adesso), ora = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(adesso);
  const del = (data) => (calendario?.giorni?.[data] ?? []).map((id) => ({ nome: nomeDi(id), id, turno: '8:30 fino a domani' }));
  const diOggi = del(oggi);
  let t = turno;
  if (t?.data !== oggi) {
    if (!diOggi.length) return turno;
    t = { data: oggi, controllato: null, turni: [], orari: {}, domani: null, fonte: FONTE };
  }
  const dalCalendario = !copre(t.turni) && diOggi.length > 0;
  if (dalCalendario) t = { ...t, turni: [...t.turni, ...diOggi], fonte: calendario.fonte ?? t.fonte, daCalendario: true };
  // "0:00-..." è la fine della notte cominciata ieri. Il 2/1/2027 il sito ripeteva ancora quella del 31 dicembre:
  // se il calendario sa chi era di turno ieri, un'altra farmacia non passa.
  const ieri = new Date(Date.parse(`${oggi}T12:00:00Z`) - 86400_000).toISOString().slice(0, 10);
  const senzaCodeVecchie = (turni, prima) => (prima.length ? turni.filter((x) => !eCoda(x) || prima.some((y) => y.id === x.id)) : turni);
  const turni = senzaCodeVecchie(t.turni, del(ieri));
  if (turni.length !== t.turni.length) t = { ...t, turni };
  if (t.daCalendario) {
    const coda = ora < '08:30' && !t.turni.some(eCoda) ? del(ieri).map((x) => ({ ...x, turno: CODA })) : [];
    t = { ...t, turni: [...coda, ...t.turni.filter((x) => ora < '08:30' || x.turno !== CODA)] };
  }
  if (t.domani) {
    const turni = senzaCodeVecchie(t.domani.turni, diOggi);
    if (turni.length !== t.domani.turni.length) t = { ...t, domani: turni.length ? { ...t.domani, turni } : null };
  }
  const dopo = giornoDopo(oggi), diDomani = del(dopo);
  if (!copre(t.domani?.turni) && diDomani.length) t = { ...t, domani: { data: dopo, turni: [...(t.domani?.turni ?? []), ...diDomani] } };
  return t;
}

export const dataItalia = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(d);

/** Per non disturbare il sito: si rilegge solo se il file non è di oggi o l'ultimo controllo ha più di 3 ore. */
export function serveAggiornare(attuale, oggi, adesso = Date.now()) {
  if (!attuale || attuale.data !== oggi) return true;
  if (attuale.domani === undefined || attuale.orari === undefined) return true; // file del vecchio formato: una volta sola per aggiungere "domani" e "orari"
  const t = Date.parse(attuale.controllato);
  return !Number.isFinite(t) || adesso - t > 3 * 3600_000;
}

export async function scaricaTurno({ oggi = dataItalia(), fetchFn = fetch } = {}) {
  const opt = { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(20000) };
  const robots = await leggiRobots(fetchFn, ORIGINE);
  if (vietato(robots, '/comune.asp')) throw new Error('robots.txt non permette la lettura');
  const risposta = await fetchFn(PAGINA, opt);
  if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
  const html = new TextDecoder('iso-8859-1').decode(await risposta.arrayBuffer());
  // la pagina di domani è facoltativa: se non si legge, l'app mostra solo il turno di oggi
  const htmlDomani = await fetchFn(PAGINA_DOMANI, opt).then(async (r) => (r.ok ? new TextDecoder('iso-8859-1').decode(await r.arrayBuffer()) : null)).catch(() => null);
  const turno = costruisciTurno(html, oggi, new Date(), htmlDomani);
  if (!turno) throw new Error('pagina non riconosciuta o con una data diversa da oggi');
  return turno;
}
