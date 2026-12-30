// Foglio mensile dei turni delle farmacie di città: un file Word (.doc) che Aprilia News pubblica a fine mese ("Gennaio-2027.doc").
// farmaciediturno.org mostra solo i giorni vicini: da qui si prende il mese intero appena esce.
// O tutto o niente: se manca un giorno, un giorno della settimana non torna, o una farmacia non si riconosce, non si scrive nulla.
import { USER_AGENT } from './immagini.mjs';
import { vietato, leggiRobots } from './robots.mjs';

const ORIGINE = 'https://www.aprilianews.it';
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI = ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'];
const DAL_GIORNO = 20; // il foglio del mese dopo esce negli ultimi giorni del mese: prima è inutile cercarlo
const OGNI = 3 * 3600_000;

// [id, nome nel foglio, via]. La via si controlla solo per le due Dr Max, che si confondono: qui "Dr.Max Stadio" è via Ponchielli,
// su farmaciediturno.org è via dei Lauri. Per le altre basta il nome: se una si trasferisce (San Michele nel 2026, tre indirizzi) il foglio resta buono.
const FARMACIE = [
  ['dr-max-ponchielli', /STADIO|PONCHIELLI/, /PONCHIELLI/], ['palmieri-dr-max-lauri', /LAURI/, /LAURI/], ['nencini', /NENCINI/],
  ['ratuis', /RATUIS/], ['farma-aprilia', /FARMA.APRILIA/], ['asole', /ASOLE/], ['savo', /SAVO/],
  ['san-michele', /SAN MICHELE|OROLOGIO/], ['aprilia-nord', /APRILIA NORD/], ['agroverde', /AGROVERDE/]
];

const giorniDelMese = (mese) => {
  const [a, m] = mese.split('-').map(Number);
  return Array.from({ length: new Date(Date.UTC(a, m, 0)).getUTCDate() }, (_, i) => `${mese}-${String(i + 1).padStart(2, '0')}`);
};
const nomeMese = (mese) => [MESI[Number(mese.slice(5)) - 1], mese.slice(0, 4)];

/** Il mese ('AAAA-MM') di cui serve il foglio, oppure null: quello in corso se mancano giorni da oggi in poi, altrimenti (dal 20) il prossimo. */
export function meseDaCercare(calendario, oggi) {
  const manca = (mese) => giorniDelMese(mese).some((g) => g >= oggi && !calendario?.giorni?.[g]?.length);
  const questo = oggi.slice(0, 7);
  if (manca(questo)) return questo;
  const [a, m] = questo.split('-').map(Number);
  const prossimo = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 7);
  return Number(oggi.slice(8)) >= DAL_GIORNO && manca(prossimo) ? prossimo : null;
}

/** Al massimo un controllo ogni 3 ore. */
export const serveFoglio = (calendario, adesso = Date.now()) => !(adesso - Date.parse(calendario?.foglioCercato) < OGNI);

/** Dall'elenco dei file del sito (dal più nuovo) l'indirizzo del foglio di quel mese, o null. */
export function linkFoglio(file, mese) {
  const [nome, anno] = nomeMese(mese);
  const giusto = new RegExp(`^${ORIGINE.replace(/\./g, '\\.')}/wp-content/uploads/[\\d/]+/${nome}-${anno}(-\\d+)?\\.doc$`, 'i');
  return (Array.isArray(file) ? file : []).map((f) => String(f?.source_url)).find((u) => giusto.test(u)) ?? null;
}

/** Legge il foglio: { 'AAAA-MM-GG': [id] } per tutti i giorni del mese. Se qualcosa non torna lancia un errore che dice cosa. */
export function leggiFoglio(byte, mese) {
  const [nome, anno] = nomeMese(mese);
  // nei .doc il testo è a pezzi, in windows-1252 o in UTF-16 (a volte tutti e due nello stesso file): togliendo gli zeri si legge in ogni caso.
  // Le celle della tabella finiscono con il carattere 7.
  const testo = new TextDecoder('windows-1252').decode(byte).replaceAll('\0', '').toUpperCase();
  if (!testo.includes('TURNI FARMACIE')) throw new Error('foglio non riconosciuto');
  if (!new RegExp(`MESE DI\\s+${nome}\\s+${anno}`, 'i').test(testo)) throw new Error(`il foglio non è di ${nome} ${anno}`);
  const giorni = {};
  for (const [, sett, n, farmacia, via] of testo.matchAll(/(LUN|MAR|MER|GIO|VEN|SAB|DOM)[A-ZÌ]*\s*(\d{1,2})\s*\x07([^\x07]*)\x07([^\x07]*)\x07/g)) {
    const data = `${mese}-${n.padStart(2, '0')}`;
    if (GIORNI[new Date(`${data}T12:00:00Z`).getUTCDay()] !== sett) throw new Error(`${sett} ${n}: giorno della settimana sbagliato`);
    if (giorni[data]) throw new Error(`${sett} ${n}: giorno ripetuto`);
    const chi = FARMACIE.filter(([, a, b]) => a.test(farmacia) && (!b || b.test(via)));
    if (chi.length !== 1) throw new Error(`${sett} ${n}: farmacia non riconosciuta (${farmacia.trim()}, ${via.trim()})`);
    giorni[data] = [chi[0][0]];
  }
  const mancano = giorniDelMese(mese).filter((g) => !giorni[g]);
  if (mancano.length) throw new Error(`mancano ${mancano.length} giorni`);
  return giorni;
}

/** Aggiunge solo i giorni che mancano: quelli già letti da farmaciediturno.org restano. */
export function aggiungiFoglio(calendario, foglio) {
  const giorni = { ...foglio, ...calendario.giorni };
  return { ...calendario, giorni: Object.fromEntries(Object.entries(giorni).sort(([a], [b]) => a.localeCompare(b))) };
}

/** Cerca il foglio di quel mese tra i file del sito degli ultimi 45 giorni e lo legge. null se non è ancora uscito. */
export async function scaricaFoglio(mese, { fetchFn = fetch, adesso = Date.now() } = {}) {
  const robots = await leggiRobots(fetchFn, ORIGINE);
  const leggi = async (url) => {
    if (vietato(robots, new URL(url).pathname)) throw new Error('robots.txt non permette la lettura');
    const r = await fetchFn(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r;
  };
  const dal = new Date(adesso - 45 * 86400_000).toISOString().slice(0, 19);
  const elenco = await leggi(`${ORIGINE}/wp-json/wp/v2/media?media_type=application&after=${dal}&per_page=100&_fields=date,source_url`);
  const link = linkFoglio(await elenco.json(), mese);
  return link ? leggiFoglio(new Uint8Array(await (await leggi(link)).arrayBuffer()), mese) : null;
}
