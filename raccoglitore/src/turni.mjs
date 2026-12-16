// Farmacia di turno di Aprilia, letta da farmaciediturno.org (Media10).
// Regole di buona educazione: UNA sola pagina, poche volte al giorno (vedi serveAggiornare), robots.txt rispettato,
// niente copia dell'elenco: si tiene solo "chi è di turno oggi" e si dà sempre il nome della fonte con il link.
// Se la data della pagina non è quella di oggi, o la pagina cambia aspetto, non si scrive niente e l'app non mostra il turno.
import { USER_AGENT } from './immagini.mjs';
import { vietato } from './robots.mjs';

export const PAGINA = 'https://www.farmaciediturno.org/comune.asp?cod=59001';
export const FONTE = { nome: 'farmaciediturno.org', link: PAGINA };
const ORIGINE = 'https://www.farmaciediturno.org';

// Nome sul sito -> id nell'elenco dell'app (dati/farmacie.json). Un nome non in elenco resta senza id: l'app mostra solo il nome.
export const NOMI = {
  'NENCINI': 'nencini', 'COMUNALE AGROVERDE': 'agroverde', 'SAVO': 'savo', 'RATUIS': 'ratuis', 'ASOLE': 'asole',
  'DR MAX STADIO': 'palmieri-dr-max-lauri', 'COMUNALE APRILIA NORD': 'aprilia-nord', 'DR MAX': 'dr-max-ponchielli',
  'FARMA APRILIA': 'farma-aprilia', "SANT'ANTONIO": 'gianni', 'ARPAIA': 'arpaia', 'DEL CAMPO': 'del-campo',
  'FIORILLO': 'fiorillo', 'LILIUM': 'lilium', 'SAN GIUSEPPE': 'marcon', 'LUPO': 'lupo', 'QUARTA': 'quarta'
};

const pulisci = (t) => String(t ?? '').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** Legge la pagina: { data: 'AAAA-MM-GG', turni: [{ nome, id, turno }] } oppure null se non riconosce la pagina. */
export function leggiTurni(html) {
  const dm = /di oggi (\d{2})\/(\d{2})\/(\d{4})/.exec(String(html ?? ''));
  if (!dm) return null;
  const parti = String(html).split('class="farmacia-box"').slice(1);
  if (parti.length < 5) return null; // Aprilia ne ha 19: meno di 5 vuol dire che la pagina è cambiata
  const turni = [];
  for (const p of parti) {
    const nome = /pharmacyname">([^<]*)</.exec(p)?.[1];
    if (!nome) return null;
    const t = /Turno:\s*([^<]*)/.exec(p)?.[1];
    if (t) {
      const nomePulito = pulisci(nome).toUpperCase();
      turni.push({ nome: pulisci(nome), id: NOMI[nomePulito] ?? null, turno: pulisci(t) });
    }
  }
  return { data: `${dm[3]}-${dm[2]}-${dm[1]}`, turni };
}

/** Costruisce il file dati/turno.json. oraLocale/oggi: data italiana di oggi 'AAAA-MM-GG'. Se la data della pagina non è oggi: null. */
export function costruisciTurno(html, oggi, adesso = new Date()) {
  const r = leggiTurni(html);
  if (!r || r.data !== oggi) return null;
  return { data: r.data, controllato: adesso.toISOString(), turni: r.turni, fonte: FONTE };
}

export const dataItalia = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(d);

/** Per non disturbare il sito: si rilegge solo se il file non è di oggi o l'ultimo controllo ha più di 3 ore. */
export function serveAggiornare(attuale, oggi, adesso = Date.now()) {
  if (!attuale || attuale.data !== oggi) return true;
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
  const turno = costruisciTurno(html, oggi);
  if (!turno) throw new Error('pagina non riconosciuta o con una data diversa da oggi');
  return turno;
}
