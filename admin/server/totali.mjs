// I totali anonimi: cosa si accetta dall'app, come si somma e come si rilegge.
export const TIPI = { apk: 'app', iphone: 'app', android: 'app', computer: 'app', 'sito-telefono': 'sito', 'sito-computer': 'sito' };
export const SCHEDE = ['menu', 'home', 'farmacie', 'rifiuti', 'bus', 'oggi', 'necrologi', 'numeri', 'carburanti', 'elezioni', 'cerca', 'salvate'];
const MASSIMO_PER_VOLTA = 50, MASSIMO_ARTICOLI = 10;
const GIORNI = { inUso: 30, ferme: 90 }; // usata negli ultimi 30 giorni; ferma fino a 90; oltre, forse disinstallata
const GIORNI_LINK = 90; // da dove arrivano le visite e i link condivisi
const DIVERSI_AL_GIORNO = 300; // nomi di siti e notizie condivise nuovi in un giorno: oltre è qualcuno che scherza
const GIORNO = /^20\d\d-\d\d-\d\d$/, ARTICOLO = /^[0-9a-f]{12}$/;

const oggi = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const sposta = (giorno, n) => new Date(Date.parse(`${giorno}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const lunedi = (giorno) => sposta(giorno, -((new Date(`${giorno}T12:00:00Z`).getUTCDay() + 6) % 7));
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
  if (segnale.oggi === true) {
    metti(giorno, 'persone', segnale.tipo, 1);
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(segnale.versione ?? '')) metti(giorno, 'versione', segnale.versione, 1);
    if (segnale.settimana === true) metti(lunedi(giorno), 'persone_settimana', segnale.tipo, 1);
    if (segnale.mese === true) metti(`${giorno.slice(0, 7)}-01`, 'persone_mese', segnale.tipo, 1);
    if (segnale.nuova === true) metti(giorno, 'nuove', segnale.tipo, 1);
    righe.push(...spostaUltima(segnale, giorno, dove));
  }
  if (dove === 'sito' && segnale.da !== undefined) metti(giorno, 'arrivo', provenienza(segnale.da), 1);
  metti(giorno, 'aperture', 'tutte', quanti(segnale.aperture));
  metti(giorno, 'fascia', fascia(adesso), quanti(segnale.aperture));
  for (const s of SCHEDE) metti(giorno, 'scheda', s, quanti(segnale.schede?.[s]));
  for (const t of testate) metti(giorno, 'giornale', t, quanti(segnale.giornali?.[t]));
  for (const [id, n] of Object.entries(segnale.articoli ?? {}).filter(([k]) => ARTICOLO.test(k)).slice(0, MASSIMO_ARTICOLI)) metti(giorno, 'articolo', id, quanti(n));
  return righe;
}

/**
 * Quanti dispositivi hanno aperto l'app l'ultima volta in un certo giorno. Il telefono dice solo il giorno dell'apertura prima di questa:
 * si toglie uno da quel giorno e si aggiunge uno a oggi. Così si sa quanti la usano ancora, senza riconoscere nessuno.
 */
function spostaUltima({ tipo, prima }, giorno, dove) {
  if (prima === undefined) return []; // una versione vecchia dell'app: non saprebbe togliersi, quindi non si conta
  const righe = [[giorno, 'ultima', tipo, dove, 1]];
  if (GIORNO.test(prima?.giorno ?? '') && prima.giorno < giorno && Object.hasOwn(TIPI, prima.tipo ?? '')) righe.push([prima.giorno, 'ultima', prima.tipo, TIPI[prima.tipo], -1]);
  return righe;
}

export async function somma(db, righe) {
  const riga = db.prepare('INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, ?, ?, ?, ?) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = numero + excluded.numero');
  const togli = db.prepare('UPDATE totali SET numero = MAX(0, numero - 1) WHERE giorno = ? AND voce = ? AND chiave = ? AND dove = ?');
  if (righe.length) await db.batch(righe.map((r) => (r[4] < 0 ? togli.bind(...r.slice(0, 4)) : riga.bind(...r))));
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

/** I totali per il pannello: { oggi, dal, righe, nuoveDaSempre }. */
export async function leggiTotali(db, adesso) {
  const giorno = oggi(adesso);
  const dal = await db.prepare('SELECT MIN(giorno) AS g FROM totali WHERE voce = ?').bind('persone').first();
  const righe = await db.prepare("SELECT giorno, voce, chiave, dove, numero FROM totali WHERE voce NOT IN ('ultima', 'in_uso') AND (giorno >= ? OR (voce IN ('arrivo', 'condivisa') AND giorno >= ?)) ORDER BY giorno").bind(sposta(giorno, -62), sposta(giorno, -GIORNI_LINK)).all();
  const inUso = await db.prepare("SELECT giorno, SUM(numero) AS numero FROM totali WHERE voce = 'in_uso' AND giorno >= ? GROUP BY giorno ORDER BY giorno").bind(sposta(giorno, -365)).all();
  const nuove = await db.prepare('SELECT chiave, SUM(numero) AS numero FROM totali WHERE voce = ? GROUP BY chiave').bind('nuove').all();
  return { oggi: giorno, dal: dal?.g ?? null, righe: righe.results, nuoveDaSempre: nuove.results, dispositivi: await contaDispositivi(db, giorno), inUso: inUso.results };
}

/** I dispositivi con l'app installata, da quando l'hanno aperta l'ultima volta: { dal, tipi: { iphone: n }, inUso, ferme, sparite }. */
async function contaDispositivi(db, giorno) {
  const { results } = await db.prepare("SELECT giorno, chiave, numero FROM totali WHERE voce = 'ultima' AND dove = 'app' AND numero > 0").all();
  const dal = await db.prepare("SELECT MIN(giorno) AS g FROM totali WHERE voce = 'ultima'").first();
  const d = { dal: dal?.g ?? null, tipi: {}, inUso: 0, ferme: 0, sparite: 0 };
  for (const { giorno: g, chiave, numero } of results) {
    if (g > sposta(giorno, -GIORNI.inUso)) { d.inUso += numero; d.tipi[chiave] = (d.tipi[chiave] ?? 0) + numero; } else if (g > sposta(giorno, -GIORNI.ferme)) d.ferme += numero; else d.sparite += numero;
  }
  return d;
}

// ---------- chi ha l'app aperta adesso ----------

const minutoDi = (ms) => Math.floor(ms / 60e3);
/** Finché è sullo schermo, l'app manda un segnale al minuto: i segnali di un minuto sono i dispositivi presenti. */
export async function presente(db, tipo, adesso) {
  if (!Object.hasOwn(TIPI, tipo ?? '')) return;
  await db.prepare('INSERT INTO adesso (minuto, tipo, numero) VALUES (?, ?, 1) ON CONFLICT (minuto, tipo) DO UPDATE SET numero = numero + 1').bind(minutoDi(adesso), tipo).run();
}
/** { tipi: { iphone: n } dell'ultimo minuto intero, storia: 24 numeri, uno ogni cinque minuti, dal più vecchio }. */
export async function leggiAdesso(db, adesso) {
  const ultimo = minutoDi(adesso) - 1, primo = ultimo - 119, tipi = {}, minuti = Array(120).fill(0);
  const { results } = await db.prepare('SELECT minuto, tipo, numero FROM adesso WHERE minuto >= ? AND minuto <= ?').bind(primo, ultimo).all();
  for (const { minuto, tipo, numero } of results) { minuti[minuto - primo] += numero; if (minuto === ultimo) tipi[tipo] = numero; }
  return { tipi, storia: Array.from({ length: 24 }, (_, i) => Math.max(...minuti.slice(i * 5, i * 5 + 5))) };
}

/** Una volta al giorno: segna quanti dispositivi usano l'app (per il grafico) e cancella quello che non serve più. */
export async function chiudiGiornata(db, adesso) {
  const giorno = oggi(adesso), { tipi } = await contaDispositivi(db, giorno);
  const segna = db.prepare("INSERT INTO totali (giorno, voce, chiave, dove, numero) VALUES (?, 'in_uso', ?, 'app', ?) ON CONFLICT (giorno, voce, chiave, dove) DO UPDATE SET numero = excluded.numero");
  await db.batch([
    ...Object.entries(tipi).map(([tipo, n]) => segna.bind(giorno, tipo, n)),
    db.prepare('DELETE FROM adesso WHERE minuto < ?').bind(minutoDi(adesso) - 1440),
    db.prepare("DELETE FROM totali WHERE voce = 'articolo' AND giorno < ?").bind(sposta(giorno, -60)),
    db.prepare("DELETE FROM totali WHERE voce IN ('arrivo', 'condivisa') AND giorno < ?").bind(sposta(giorno, -GIORNI_LINK))
  ]);
}
