// I totali anonimi: cosa si accetta dall'app, come si somma e come si rilegge.
export const TIPI = { apk: 'app', iphone: 'app', android: 'app', computer: 'app', 'sito-telefono': 'sito', 'sito-computer': 'sito' };
export const SCHEDE = ['menu', 'home', 'farmacie', 'rifiuti', 'bus', 'oggi', 'necrologi', 'numeri', 'carburanti', 'elezioni', 'cerca', 'salvate'];
const MASSIMO_PER_VOLTA = 50, MASSIMO_ARTICOLI = 10;
const ADESSO = 5; // minuti: chi c'è adesso
const GIORNI_LINK = 90; // da dove arrivano le visite e i link condivisi
const DIVERSI_AL_GIORNO = 300; // nomi di siti e notizie condivise nuovi in un giorno: oltre è qualcuno che scherza
const GIORNO = /^20\d\d-\d\d-\d\d$/, ARTICOLO = /^[0-9a-f]{12}$/;

const oggi = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const sposta = (giorno, n) => new Date(Date.parse(`${giorno}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const fascia = (ms) => { const o = Number(new Date(ms).toLocaleString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false })); return o < 6 ? 'notte' : o < 13 ? 'mattina' : o < 19 ? 'pomeriggio' : 'sera'; };
const quanti = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, MASSIMO_PER_VOLTA) : 0);

// I siti e le app più comuni, con il loro nome; per gli altri si tiene il nome del sito
const PROVENIENZE = [['Gmail', /^mail\.google\.com$|^app:com\.google\.android\.gm$/], ['Google', /(^|\.)google\.(com|[a-z]{2}|com?\.[a-z]{2})$|^app:com\.google\.android\.googlequicksearchbox$/],
  ['Bing', /(^|\.)bing\.com$/], ['DuckDuckGo', /(^|\.)duckduckgo\.com$|^app:com\.duckduckgo\./], ['Yahoo', /(^|\.)yahoo\.com$/], ['Ecosia', /(^|\.)ecosia\.org$/],
  ['Messenger', /(^|\.)messenger\.com$|^app:com\.facebook\.orca$/], ['Facebook', /(^|\.)(facebook\.com|fb\.com|fb\.me)$|^app:com\.facebook\.(katana|lite)$/], ['Instagram', /(^|\.)instagram\.com$|^app:com\.instagram\./],
  ['WhatsApp', /(^|\.)(whatsapp\.com|wa\.me)$|^app:com\.whatsapp/], ['Telegram', /(^|\.)(t\.me|telegram\.(org|me))$|^app:org\.telegram\./], ['X', /(^|\.)(t\.co|x\.com|twitter\.com)$|^app:com\.twitter\./],
  ['LinkedIn', /(^|\.)(linkedin\.com|lnkd\.in)$|^app:com\.linkedin\./], ['TikTok', /(^|\.)tiktok\.com$/], ['Threads', /(^|\.)threads\.(net|com)$/], ['YouTube', /(^|\.)(youtube\.com|youtu\.be)$/], ['Reddit', /(^|\.)reddit\.com$/]];
const SITO = /^(?=.{4,60}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z]$/;
/** Il nome del sito da cui arriva una visita, mai la pagina precisa. 'sconosciuto' se l'app o il sito non lo dice. */
export function provenienza(da) {
  const x = typeof da === 'string' ? da.toLowerCase() : '', nostro = /(^|\.)aprilialive\.it$|^esniom98\.github\.io$/.test(x), noto = PROVENIENZE.find(([, re]) => re.test(x));
  return noto ? noto[0] : SITO.test(x) && !nostro ? x.replace(/^www\./, '') : 'sconosciuto';
}

/** Da un segnale dell'app alle righe da sommare. Quello che non si riconosce si ignora. Mai testo scritto dalle persone. */
export function righeDa(segnale, adesso, testate = []) {
  if (ARTICOLO.test(segnale?.condivisa ?? '')) { // aperto il link di una notizia mandata con il tasto Condividi
    const da = provenienza(segnale.da);
    return [[oggi(adesso), 'condivisa', segnale.condivisa, 'sito', 1], [oggi(adesso), 'arrivo', da === 'sconosciuto' ? 'condivisa' : da, 'sito', 1]];
  }
  const dove = Object.hasOwn(TIPI, segnale?.tipo ?? '') ? TIPI[segnale.tipo] : null;
  if (!dove) return [];
  const giorno = oggi(adesso), righe = [];
  const metti = (quando, voce, chiave, numero) => { if (numero > 0) righe.push([quando, voce, chiave, dove, numero]); };
  if (dove === 'sito' && segnale.da !== undefined) metti(giorno, 'arrivo', provenienza(segnale.da), 1);
  metti(giorno, 'aperture', 'tutte', quanti(segnale.aperture));
  metti(giorno, 'fascia', fascia(adesso), quanti(segnale.aperture));
  for (const s of SCHEDE) metti(giorno, 'scheda', s, quanti(segnale.schede?.[s]));
  for (const t of testate) metti(giorno, 'giornale', t, quanti(segnale.giornali?.[t]));
  for (const [id, n] of Object.entries(segnale.articoli ?? {}).filter(([k]) => ARTICOLO.test(k)).slice(0, MASSIMO_ARTICOLI)) metti(giorno, 'articolo', id, quanti(n));
  return righe;
}

export async function somma(db, righe) {
  const riga = db.prepare('INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, ?, ?, ?, ?) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = numero + excluded.numero');
  if (righe.length) await db.batch(righe.map((r) => riga.bind(...r)));
}

/** Chi manda nomi inventati non deve riempire l'archivio: oltre un certo numero al giorno, i nomi mai visti non si tengono. */
export async function senzaScherzi(db, righe) {
  const buone = [];
  for (const r of righe) {
    const [giorno, voce, chiave] = r;
    if (['arrivo', 'condivisa'].includes(voce)) {
      const { quanti, gia } = await db.prepare('SELECT COUNT(*) AS quanti, COALESCE(SUM(chiave = ?), 0) AS gia FROM totali WHERE giorno = ? AND voce = ?').bind(chiave, giorno, voce).first();
      if (!gia && quanti >= DIVERSI_AL_GIORNO) continue;
    }
    buone.push(r);
  }
  return buone;
}

// ---------- quanti dispositivi ----------
// Ogni dispositivo sta in una sola casella: il giorno in cui ha aperto l'ultima volta (voce 'ultima_volta') e il minuto dell'ultimo segnale (tabella adesso).
// Dice lui dove stava prima: si toglie di là e si aggiunge di qua. Così la somma di più giorni non conta mai due volte lo stesso, e non serve riconoscerlo.
// La voce 'dispositivi' è quanti ce n'erano ogni giorno, per il grafico.

const minutoDi = (ms) => Math.floor(ms / 60e3);
const noto = (tipo) => Object.hasOwn(TIPI, tipo ?? '');

/** { presenza: giorno, tipo, prima: { giorno, tipo } | null }. Un orologio sbagliato di un giorno falserebbe i conti: non si conta. */
export async function presenza(db, { presenza: giorno, tipo, prima }, adesso) {
  if (!noto(tipo) || ![oggi(adesso), oggi(adesso - 10 * 60e3), oggi(adesso + 10 * 60e3)].includes(giorno)) return;
  const piu = (voce) => db.prepare('INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, ?, ?, ?, 1) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = numero + 1').bind(giorno, voce, tipo, TIPI[tipo]);
  const meno = (voce) => db.prepare('UPDATE totali SET numero = MAX(0, numero - 1) WHERE giorno = ? AND voce = ? AND chiave = ? AND dove = ?').bind(prima.giorno, voce, prima.tipo, TIPI[prima.tipo]);
  const cera = noto(prima?.tipo) && GIORNO.test(prima.giorno ?? '') && prima.giorno <= giorno;
  await db.batch([piu('ultima_volta'), piu('dispositivi'), ...(cera ? [meno('ultima_volta')] : []), ...(cera && prima.giorno === giorno ? [meno('dispositivi')] : [])]);
}

/** { adesso: minuto, tipo, prima: { minuto, tipo } | null }: finché è sullo schermo, uno al minuto. */
export async function presente(db, { adesso: minuto, tipo, prima }, adesso) {
  if (!noto(tipo) || !Number.isInteger(minuto) || Math.abs(minuto - minutoDi(adesso)) > 2) return;
  const cera = noto(prima?.tipo) && Number.isInteger(prima.minuto) && prima.minuto < minuto;
  await db.batch([db.prepare('INSERT INTO adesso (minuto, tipo, numero) VALUES (?, ?, 1) ON CONFLICT (minuto, tipo) DO UPDATE SET numero = numero + 1').bind(minuto, tipo),
    ...(cera ? [db.prepare('UPDATE adesso SET numero = MAX(0, numero - 1) WHERE minuto = ? AND tipo = ?').bind(prima.minuto, prima.tipo)] : [])]);
}
/** Chi c'è: { app, sito }, dispositivi diversi negli ultimi cinque minuti. */
export async function leggiAdesso(db, adesso) {
  const { results } = await db.prepare('SELECT tipo, SUM(numero) AS numero FROM adesso WHERE minuto > ? GROUP BY tipo').bind(minutoDi(adesso) - ADESSO).all();
  const n = { app: 0, sito: 0 };
  for (const { tipo, numero } of results) n[TIPI[tipo]] += numero;
  return n;
}

/** Dispositivi diversi negli ultimi giorni, oggi compreso: { app, sito, tipi: { iphone: n } }. */
async function diversi(db, giorno, giorni) {
  const { results } = await db.prepare("SELECT chiave, dove, SUM(numero) AS numero FROM totali WHERE voce = 'ultima_volta' AND giorno > ? GROUP BY chiave, dove").bind(sposta(giorno, -giorni)).all();
  const n = { app: 0, sito: 0, tipi: {} };
  for (const { chiave, dove, numero } of results) { n[dove] += numero; if (numero) n.tipi[chiave] = numero; }
  return n;
}

/** I totali per il pannello: { oggi, dal, dispositivi: { oggi, sette, trenta }, sere, righe }. dal: il primo giorno contato con questo metodo; sere: gli ultimi 7 giorni visti ogni sera. */
export async function leggiTotali(db, adesso) {
  const giorno = oggi(adesso), dal = await db.prepare("SELECT MIN(giorno) AS g FROM totali WHERE voce = 'dispositivi'").first();
  const righe = await db.prepare("SELECT giorno, voce, chiave, dove, numero FROM totali WHERE (giorno >= ? AND voce IN ('dispositivi', 'aperture', 'fascia', 'scheda', 'giornale', 'articolo')) OR (giorno >= ? AND voce IN ('arrivo', 'condivisa')) ORDER BY giorno").bind(sposta(giorno, -62), sposta(giorno, -GIORNI_LINK)).all();
  const sere = await db.prepare("SELECT giorno, dove, numero FROM totali WHERE voce = 'sette' AND giorno >= ? ORDER BY giorno").bind(sposta(giorno, -365)).all();
  const [uno, sette, trenta] = await Promise.all([1, 7, 30].map((n) => diversi(db, giorno, n)));
  return { oggi: giorno, dal: dal?.g ?? null, dispositivi: { oggi: uno, sette, trenta }, sere: sere.results, righe: righe.results };
}

/** Ogni sera segna quanti dispositivi diversi ci sono stati in 7 giorni, per dire se l'app cresce, e cancella quello che non serve più. */
export async function chiudiGiornata(db, adesso) {
  const giorno = oggi(adesso), { app, sito } = await diversi(db, giorno, 7);
  const segna = (dove, n) => db.prepare("INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, 'sette', 'tutti', ?, ?) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = excluded.numero").bind(giorno, dove, n);
  await db.batch([
    segna('app', app), segna('sito', sito),
    db.prepare('DELETE FROM adesso WHERE minuto < ?').bind(minutoDi(adesso) - 1440),
    db.prepare("DELETE FROM totali WHERE voce = 'articolo' AND giorno < ?").bind(sposta(giorno, -60)),
    db.prepare("DELETE FROM totali WHERE voce IN ('arrivo', 'condivisa') AND giorno < ?").bind(sposta(giorno, -GIORNI_LINK))
  ]);
}
