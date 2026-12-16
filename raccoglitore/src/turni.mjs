// Farmacia di turno di Aprilia, letta da farmaciediturno.org (Media10).
// Regole di buona educazione: DUE pagine (oggi e domani), poche volte al giorno (vedi serveAggiornare), robots.txt rispettato,
// niente copia dell'elenco: si tiene solo "chi è di turno oggi" e si dà sempre il nome della fonte con il link.
// Se la data della pagina non è quella di oggi, o la pagina cambia aspetto, non si scrive niente e l'app non mostra il turno.
import { USER_AGENT } from './immagini.mjs';
import { vietato } from './robots.mjs';

export const PAGINA = 'https://www.farmaciediturno.org/comune.asp?cod=59001';
export const PAGINA_DOMANI = `${PAGINA}&domani=1`;
export const FONTE = { nome: 'farmaciediturno.org', link: PAGINA };
const ORIGINE = 'https://www.farmaciediturno.org';

// Nome sul sito -> id nell'elenco dell'app (dati/farmacie.json). Un nome non in elenco resta senza id: l'app mostra solo il nome.
export const NOMI = {
  'NENCINI': 'nencini', 'COMUNALE AGROVERDE': 'agroverde', 'SAVO': 'savo', 'RATUIS': 'ratuis', 'ASOLE': 'asole',
  'DR MAX STADIO': 'palmieri-dr-max-lauri', 'COMUNALE APRILIA NORD': 'aprilia-nord', 'DR MAX': 'dr-max-ponchielli',
  'FARMA APRILIA': 'farma-aprilia', "SANT'ANTONIO": 'gianni', 'ARPAIA': 'arpaia', 'DEL CAMPO': 'del-campo',
  'FIORILLO': 'fiorillo', 'LILIUM': 'lilium', 'SAN GIUSEPPE': 'marcon', 'LUPO': 'lupo', 'QUARTA': 'quarta'
};

const pulisci = (t) => String(t ?? '').replace(/&nbsp;/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** Legge la pagina (di oggi o di domani): { data: 'AAAA-MM-GG', turni: [{ nome, id, turno }] } oppure null se non riconosce la pagina. */
export function leggiTurni(html) {
  const dm = /di (?:oggi|domani) (\d{2})\/(\d{2})\/(\d{4})/.exec(String(html ?? ''));
  if (!dm) return null;
  const parti = String(html).split('class="farmacia-box"').slice(1);
  if (parti.length < 5) return null; // Aprilia ne ha 19: meno di 5 vuol dire che la pagina è cambiata
  const turni = [];
  for (const p of parti) {
    const nome = /pharmacyname">([^<]*)</.exec(p)?.[1];
    if (!nome) return null;
    const t = /Turno\*?:\s*([^<]*)/.exec(p)?.[1];
    if (t) {
      const nomePulito = pulisci(nome).toUpperCase();
      turni.push({ nome: pulisci(nome), id: NOMI[nomePulito] ?? null, turno: pulisci(t) });
    }
  }
  return { data: `${dm[3]}-${dm[2]}-${dm[1]}`, turni };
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
  return { data: r.data, controllato: adesso.toISOString(), turni: r.turni, domani, fonte: FONTE };
}

export const dataItalia = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(d);

/** Per non disturbare il sito: si rilegge solo se il file non è di oggi o l'ultimo controllo ha più di 3 ore. */
export function serveAggiornare(attuale, oggi, adesso = Date.now()) {
  if (!attuale || attuale.data !== oggi) return true;
  if (attuale.domani === undefined) return true; // file del vecchio formato: una volta sola per aggiungere "domani"
  const t = Date.parse(attuale.controllato);
  return !Number.isFinite(t) || adesso - t > 3 * 3600_000;
}

export async function scaricaTurno({ oggi = dataItalia(), fetchFn = fetch } = {}) {
  const opt = { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(20000) };
  const robots = await fetchFn(`${ORIGINE}/robots.txt`, opt).then((r) => (r.ok ? r.text() : '')).catch(() => '');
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
