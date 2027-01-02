// I totali anonimi: cosa si accetta dall'app, come si somma e come si rilegge.
export const TIPI = { apk: 'app', iphone: 'app', android: 'app', computer: 'app', 'sito-telefono': 'sito', 'sito-computer': 'sito' };
export const SCHEDE = ['menu', 'home', 'farmacie', 'rifiuti', 'bus', 'oggi', 'necrologi', 'numeri', 'carburanti', 'elezioni', 'cerca', 'salvate', 'impostazioni', 'privacy', 'contatti', 'fonti'];
const MASSIMO_PER_VOLTA = 50, MASSIMO_ARTICOLI = 10;
const ADESSO = 5; // minuti: chi c'è adesso
const GIORNO = /^20\d\d-\d\d-\d\d$/, ARTICOLO = /^[0-9a-f]{12}$/;

const oggi = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const sposta = (giorno, n) => new Date(Date.parse(`${giorno}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const fascia = (ms) => { const o = Number(new Date(ms).toLocaleString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false })); return o < 6 ? 'notte' : o < 13 ? 'mattina' : o < 19 ? 'pomeriggio' : 'sera'; };
const quanti = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, MASSIMO_PER_VOLTA) : 0);

/** Da un segnale dell'app alle righe da sommare. Quello che non si riconosce si ignora. Mai testo scritto dalle persone. */
export function righeDa(segnale, adesso, testate = []) {
  if (ARTICOLO.test(segnale?.condivisa ?? '')) return [[oggi(adesso), 'condivisa', segnale.condivisa, 'sito', 1]]; // aperto il link di una notizia condivisa (sito/condivise.mjs)
  const dove = Object.hasOwn(TIPI, segnale?.tipo ?? '') ? TIPI[segnale.tipo] : null;
  if (!dove) return [];
  const giorno = oggi(adesso), righe = [];
  const metti = (quando, voce, chiave, numero) => { if (numero > 0) righe.push([quando, voce, chiave, dove, numero]); };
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

// ---------- quanti dispositivi ----------
// Ogni dispositivo sta in una sola casella: il giorno in cui ha aperto l'ultima volta (voce 'ultima_volta') e il minuto dell'ultimo segnale (tabella adesso).
// Dice lui dove stava prima: si toglie di là e si aggiunge di qua. Così la somma di più giorni non conta mai due volte lo stesso, e non serve riconoscerlo.
// La voce 'dispositivi' è quanti ce n'erano ogni giorno, per il grafico.

const minutoDi = (ms) => Math.floor(ms / 60e3);
const noto = (tipo) => Object.hasOwn(TIPI, tipo ?? '');

/** Le caselle da cambiare, null se il segnale non vale. Un orologio sbagliato di un giorno falserebbe i conti: non si conta. */
function caselle(db, giorno, tipo, prima, adesso) {
  if (!noto(tipo) || ![oggi(adesso), oggi(adesso - 10 * 60e3), oggi(adesso + 10 * 60e3)].includes(giorno)) return null;
  const piu = (voce, quando = giorno, come = tipo) => db.prepare('INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, ?, ?, ?, 1) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = numero + 1').bind(quando, voce, come, TIPI[come]);
  const meno = (voce) => db.prepare('UPDATE totali SET numero = MAX(0, numero - 1) WHERE giorno = ? AND voce = ? AND chiave = ? AND dove = ?').bind(prima.giorno, voce, prima.tipo, TIPI[prima.tipo]);
  const cera = noto(prima?.tipo) && GIORNO.test(prima.giorno ?? '') && prima.giorno <= giorno;
  return { piu, meno, cera, spostato: cera && prima.giorno === giorno };
}
/**
 * { presenza: giorno, tipo, prima: { giorno, tipo } | null, nuovo, tornato }.
 * 'nuovi' e 'tornati' stanno tutti e due nel primo giorno del dispositivo: così si sa quanti di quelli arrivati un giorno sono poi tornati.
 */
export async function presenza(db, { presenza: giorno, tipo, prima, nuovo, tornato }, adesso) {
  const c = caselle(db, giorno, tipo, prima, adesso); if (!c) return;
  await db.batch([c.piu('ultima_volta'), c.piu('dispositivi'), ...(c.cera ? [c.meno('ultima_volta')] : []), ...(c.spostato ? [c.meno('dispositivi')] : []),
    ...(nuovo === true ? [c.piu('nuovi'), ...(c.spostato ? [c.meno('nuovi')] : [])] : tornato === true && c.cera && !c.spostato ? [c.piu('tornati', prima.giorno, prima.tipo)] : [])]);
}
/** { lettura: giorno, tipo, prima }: il primo articolo aperto oggi da un dispositivo. */
export async function lettura(db, { lettura: giorno, tipo, prima }, adesso) {
  const c = caselle(db, giorno, tipo, prima, adesso); if (!c) return;
  await db.batch([c.piu('ultima_lettura'), c.piu('lettori'), ...(c.cera ? [c.meno('ultima_lettura')] : []), ...(c.spostato ? [c.meno('lettori')] : [])]);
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
async function diversi(db, giorno, giorni, voce = 'ultima_volta') {
  const { results } = await db.prepare("SELECT chiave, dove, SUM(numero) AS numero FROM totali WHERE voce = ? AND giorno > ? GROUP BY chiave, dove").bind(voce, sposta(giorno, -giorni)).all();
  const n = { app: 0, sito: 0, tipi: {} };
  for (const { chiave, dove, numero } of results) { n[dove] += numero; if (numero) n.tipi[chiave] = numero; }
  return n;
}

/** I totali per il pannello: { oggi, dal, dispositivi: { oggi, sette, trenta }, lettori (uguale), lettoriDal, ultimo, sere, righe }. dal: il primo giorno contato con questo metodo; sere: gli ultimi 7 giorni visti ogni sera; ultimo: quando è arrivato l'ultimo segnale (null se è passato più di un giorno). */
export async function leggiTotali(db, adesso) {
  const giorno = oggi(adesso), dal = await db.prepare("SELECT MIN(giorno) AS g FROM totali WHERE voce = 'dispositivi'").first();
  const righe = await db.prepare("SELECT giorno, voce, chiave, dove, numero FROM totali WHERE giorno >= ? AND voce IN ('dispositivi', 'aperture', 'fascia', 'scheda', 'giornale', 'articolo', 'condivisa', 'nuovi', 'tornati') ORDER BY giorno").bind(sposta(giorno, -62)).all();
  const sere = await db.prepare("SELECT giorno, dove, numero FROM totali WHERE voce = 'sette' AND giorno >= ? ORDER BY giorno").bind(sposta(giorno, -365)).all();
  const periodi = async (voce) => { const [uno, sette, trenta] = await Promise.all([1, 7, 30].map((n) => diversi(db, giorno, n, voce))); return { oggi: uno, sette, trenta }; };
  const lettoriDal = await db.prepare("SELECT MIN(giorno) AS g FROM totali WHERE voce = 'lettori'").first(), segnale = await db.prepare('SELECT MAX(minuto) AS m FROM adesso').first();
  return { oggi: giorno, dal: dal?.g ?? null, dispositivi: await periodi('ultima_volta'), lettori: await periodi('ultima_lettura'), lettoriDal: lettoriDal?.g ?? null, ultimo: segnale?.m ? segnale.m * 60e3 : null, sere: sere.results, righe: righe.results };
}

/** Ogni sera segna quanti dispositivi diversi ci sono stati in 7 giorni, per dire se l'app cresce, e cancella quello che non serve più. */
export async function chiudiGiornata(db, adesso) {
  const giorno = oggi(adesso), { app, sito } = await diversi(db, giorno, 7);
  const segna = (dove, n) => db.prepare("INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, 'sette', 'tutti', ?, ?) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = excluded.numero").bind(giorno, dove, n);
  await db.batch([
    segna('app', app), segna('sito', sito),
    db.prepare('DELETE FROM adesso WHERE minuto < ?').bind(minutoDi(adesso) - 1440),
    db.prepare("DELETE FROM totali WHERE voce IN ('articolo', 'condivisa') AND giorno < ?").bind(sposta(giorno, -60))
  ]);
}
