// I totali anonimi: cosa si accetta dall'app, come si somma e come si rilegge.
export const TIPI = { apk: 'app', iphone: 'app', android: 'app', computer: 'app', 'sito-telefono': 'sito', 'sito-computer': 'sito' };
export const SCHEDE = ['menu', 'home', 'farmacie', 'rifiuti', 'bus', 'oggi', 'necrologi', 'numeri', 'carburanti', 'elezioni', 'cerca', 'salvate'];
const MASSIMO_PER_VOLTA = 50;

const oggi = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const sposta = (giorno, n) => new Date(Date.parse(`${giorno}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const lunedi = (giorno) => sposta(giorno, -((new Date(`${giorno}T12:00:00Z`).getUTCDay() + 6) % 7));
const fascia = (ms) => { const o = Number(new Date(ms).toLocaleString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false })); return o < 6 ? 'notte' : o < 13 ? 'mattina' : o < 19 ? 'pomeriggio' : 'sera'; };
const quanti = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, MASSIMO_PER_VOLTA) : 0);

/** Da un segnale dell'app alle righe da sommare. Quello che non si riconosce si ignora. Mai testo scritto dalle persone. */
export function righeDa(segnale, adesso, testate = []) {
  const dove = Object.hasOwn(TIPI, segnale?.tipo ?? '') ? TIPI[segnale.tipo] : null;
  if (!dove) return [];
  const giorno = oggi(adesso), righe = [];
  const metti = (quando, voce, chiave, numero) => { if (numero > 0) righe.push([quando, voce, chiave, dove, numero]); };
  if (segnale.oggi === true) {
    metti(giorno, 'persone', segnale.tipo, 1);
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(segnale.versione ?? '')) metti(giorno, 'versione', segnale.versione, 1);
    if (segnale.settimana === true) metti(lunedi(giorno), 'persone_settimana', segnale.tipo, 1);
    if (segnale.mese === true) metti(`${giorno.slice(0, 7)}-01`, 'persone_mese', segnale.tipo, 1);
    if (segnale.nuova === true) metti(giorno, 'nuove', segnale.tipo, 1);
  }
  metti(giorno, 'aperture', 'tutte', quanti(segnale.aperture));
  metti(giorno, 'fascia', fascia(adesso), quanti(segnale.aperture));
  for (const s of SCHEDE) metti(giorno, 'scheda', s, quanti(segnale.schede?.[s]));
  for (const t of testate) metti(giorno, 'giornale', t, quanti(segnale.giornali?.[t]));
  return righe;
}

export async function somma(db, righe) {
  const riga = db.prepare('INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, ?, ?, ?, ?) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = numero + excluded.numero');
  if (righe.length) await db.batch(righe.map((r) => riga.bind(...r)));
}

/** I totali per il pannello: { oggi, dal, righe, nuoveDaSempre }. */
export async function leggiTotali(db, adesso) {
  const giorno = oggi(adesso);
  const dal = await db.prepare('SELECT MIN(giorno) AS g FROM totali WHERE voce = ?').bind('persone').first();
  const righe = await db.prepare('SELECT giorno, voce, chiave, dove, numero FROM totali WHERE giorno >= ? ORDER BY giorno').bind(sposta(giorno, -62)).all();
  const nuove = await db.prepare('SELECT chiave, SUM(numero) AS numero FROM totali WHERE voce = ? GROUP BY chiave').bind('nuove').all();
  return { oggi: giorno, dal: dal?.g ?? null, righe: righe.results, nuoveDaSempre: nuove.results };
}
