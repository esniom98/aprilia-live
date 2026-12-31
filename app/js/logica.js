// Logica senza grafica: facile da provare con `node --test`.

/** Accetta solo indirizzi https (le notizie arrivano da siti esterni: mai fidarsi). */
export function urlSicuro(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** "12 min fa", "3 ore fa", "ieri", "3 giorni fa". */
// Foto da provare per una notizia, in ordine: la sua e poi quelle degli altri articoli dello stesso gruppo
// (campo altreFoto scritto dal raccoglitore). Senza doppioni e senza voci vuote.
export function fotoDaProvare(storia) {
  return [...new Set([storia?.immagine, ...(storia?.altreFoto ?? [])].filter(Boolean))];
}

/**
 * Un titolo scritto TUTTO IN MAIUSCOLO diventa normale. I nomi propri si riconoscono dagli altri testi della stessa notizia
 * (sottotitolo e titoli degli altri siti), dove hanno la maiuscola in mezzo alla frase. Gli altri titoli restano come sono.
 */
export function titoloLeggibile(s) {
  const titolo = s?.titolo ?? '';
  const lettere = titolo.replace(/[^\p{L}]/gu, '');
  if (lettere.length < 8 || lettere.replace(/[^\p{Lu}]/gu, '').length < lettere.length * 0.7) return titolo;
  const nomi = new Map([['aprilia', 'Aprilia'], ['pontina', 'Pontina'], ['nettunense', 'Nettunense'], ['roma', 'Roma'], ['latina', 'Latina'], ['toscanini', 'Toscanini']]);
  for (const testo of [s.sottotitolo, ...(s.altreFonti ?? []).map((x) => x.titolo)]) {
    for (const [, prima, parola] of String(testo ?? '').matchAll(/([\p{Ll}\d,’'"“]\s?|\s[’'"“(])(\p{Lu}\p{Ll}+(?:\s\p{Lu}\p{Ll}+)*)/gu)) if (prima) for (const nome of parola.split(/\s/)) nomi.set(nome.toLowerCase(), nome);
  }
  return titolo.toLowerCase().replace(/\p{L}+/gu, (p, i, tutto) => nomi.get(p) ?? (i === 0 || /[.!?]\s*[“"«]?$/.test(tutto.slice(0, i)) ? p[0].toUpperCase() + p.slice(1) : p));
}

export function tempoFa(dataIso, adesso = Date.now()) {
  const minuti = Math.round((adesso - new Date(dataIso).getTime()) / 60000);
  if (!Number.isFinite(minuti)) return '';
  if (minuti < 1) return 'adesso';
  if (minuti < 60) return `${minuti} min fa`;
  const ore = Math.round(minuti / 60);
  if (ore < 24) return ore === 1 ? '1 ora fa' : `${ore} ore fa`;
  const giorni = Math.round(ore / 24);
  return giorni === 1 ? 'ieri' : `${giorni} giorni fa`;
}

const senzaAccenti = (t = '') => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Sceglie le storie da mostrare.
 * - categoria: 'top' (tutte, per punteggio) oppure l'id di una categoria
 * - nascondiAltriComuni: toglie le notizie che parlano solo di altri comuni
 * - ricerca: testo cercato in titolo e sottotitolo (tutte le parole devono esserci)
 */
export function scegliStorie(storie, { categoria = 'top', nascondiAltriComuni = true, ricerca = '' } = {}) {
  const parole = senzaAccenti(ricerca).split(/\s+/).filter(Boolean);
  return storie.filter((s) => {
    if (nascondiAltriComuni && s.localita === 'altro') return false;
    if (categoria !== 'top' && s.categoria !== categoria) return false;
    if (parole.length) {
      const testo = senzaAccenti(`${s.titolo ?? ''} ${s.sottotitolo ?? ''}`);
      if (!parole.every((p) => testo.includes(p))) return false;
    }
    return true;
  });
}

/**
 * Applica il limite di notizie per scheda (dato dal raccoglitore, di norma 10 per Top e 20 per le altre).
 * Top: le più importanti, nell'ordine del punteggio. Altre schede: le più recenti, dalla più nuova.
 */
export function limitaScheda(storie, categoria, limiti = {}) {
  if (categoria === 'top') return storie.slice(0, limiti.top ?? 10);
  return [...storie].sort((a, b) => new Date(b.data) - new Date(a.data)).slice(0, limiti.altre ?? 20);
}

/** Ordine delle schede: Top, poi le categorie preferite, poi le altre. Solo categorie con notizie. */
export function ordineSchede(categorie, preferite, storie) {
  const conNotizie = new Set(storie.map((s) => s.categoria));
  const tutte = categorie.ordine.filter((c) => conNotizie.has(c));
  const prime = tutte.filter((c) => preferite.includes(c));
  const altre = tutte.filter((c) => !preferite.includes(c));
  return ['top', ...prime, ...altre];
}

/** Confronta due versioni tipo "1.2.10" con "1.3.0": negativo se a è più vecchia di b. */
export function confrontaVersioni(a, b) {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}

/** Deve comparire la finestra di aggiornamento? */
export function serveAggiornamento(versioneApp, info) {
  if (!info?.versione) return false;
  return confrontaVersioni(versioneApp, info.versione) < 0;
}

/** Quanto si sposta la lista mentre si tira verso il basso, e se si è tirato abbastanza per aggiornare. */
export function tiraAggiorna(distanza, { massimo = 90, soglia = 64, resistenza = 0.5 } = {}) {
  const spostamento = Math.min(Math.max(distanza, 0) * resistenza, massimo);
  return { spostamento, pronta: spostamento >= soglia, avanzamento: Math.min(spostamento / soglia, 1) };
}

const FUSO = 'Europe/Rome';
const giorno = (d) => d.toLocaleDateString('en-CA', { timeZone: FUSO });

/** "12:45" se è di oggi, "ieri 23:50" se di ieri, altrimenti "12 dic 09:10". Ora italiana. */
export function oraAggiornamento(dataIso, adesso = Date.now()) {
  const d = new Date(dataIso);
  if (Number.isNaN(d.getTime())) return '';
  const ora = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: FUSO });
  const oggi = giorno(new Date(adesso));
  if (giorno(d) === oggi) return ora;
  if (giorno(d) === giorno(new Date(new Date(adesso).getTime() - 24 * 3600e3))) return `ieri ${ora}`;
  return `${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', timeZone: FUSO })} ${ora}`;
}

/** true se i dati del raccoglitore sono più vecchi di `minuti` (il giro automatico si è fermato). */
export function datiFermi(dataIso, adesso = Date.now(), minuti = 45) {
  const t = new Date(dataIso).getTime();
  return !!dataIso && Number.isFinite(t) && adesso - t > minuti * 60e3;
}

/**
 * true se le notizie appena scaricate sono più vecchie di quelle già sullo schermo.
 * Succede quando GitHub non risponde in tempo e arriva la copia di riserva pubblicata col sito
 * (aggiornata solo quando esce una nuova versione dell'app, quindi anche di giorni prima):
 * in quel caso si tengono le notizie che si hanno già, mai tornare indietro nel tempo.
 */
export function datiPiuVecchi(attuali, nuovi) {
  const a = new Date(attuali?.aggiornato).getTime();
  const n = new Date(nuovi?.aggiornato).getTime();
  return Number.isFinite(a) && Number.isFinite(n) && n < a;
}

/** Categoria vicina nell'elenco delle schede: direzione +1 = successiva, -1 = precedente. Ai bordi resta ferma. */
export function categoriaVicina(ordine, corrente, direzione) {
  const i = ordine.indexOf(corrente);
  if (i < 0) return ordine[0] ?? corrente;
  return ordine[Math.min(Math.max(i + direzione, 0), ordine.length - 1)];
}

/**
 * Lasciando il dito dopo uno scorrimento laterale: si passa alla categoria vicina? Restituisce +1 (dito verso
 * sinistra = categoria successiva), -1 (dito verso destra = precedente) oppure 0 (la pagina torna al suo posto).
 * Si cambia se il dito ha percorso almeno un terzo dello schermo, oppure se il colpo è veloce nella stessa direzione.
 */
export function decidiScorrimento({ dx, velocita = 0, larghezza }, { quota = 0.33, velocitaMin = 0.35, minimo = 24 } = {}) {
  if (Math.abs(dx) < minimo) return 0;
  const verso = dx < 0 ? 1 : -1;
  if (Math.abs(dx) >= larghezza * quota) return verso;
  if (Math.abs(velocita) >= velocitaMin && Math.sign(velocita) === Math.sign(dx)) return verso;
  return 0;
}

/** La notizia di un link: quella principale, o la stessa raccontata da un altro giornale (che non ha una pagina nostra: senza id). */
export function storiaDelLink(link, { storie = [], ultimora } = {}) {
  const principale = storie.find((s) => s.link === link);
  if (principale) return principale;
  return storie.flatMap((s) => s.altreFonti ?? []).concat(ultimora?.elenco ?? []).find((s) => s.link === link) ?? null;
}

// Tasto "Condividi": si condivide il link all'articolo ORIGINALE (giusto verso il giornale),
// con sotto "Letta su Aprilia LIVE" e il link dell'app. Con l'indirizzo della notizia su aprilialive.it (linkNostro) bastano quello,
// perché titolo e giornale si leggono nell'anteprima, e una riga corta per scaricare l'app (/app, sito/genera.mjs).
// Tutto nel testo (non nel campo "url"): così WhatsApp e Telegram lo mostrano sempre nello stesso ordine.
export function testoCondivisione(storia, indirizzoApp, linkNostro) {
  if (urlSicuro(linkNostro)) return { title: String(storia?.titolo ?? '').trim(), text: `${storia?.fonte ? `Da ${storia.fonte}:\n` : ''}${linkNostro}\n\n📲 Tutta Aprilia in un'app, gratis:\n${new URL('app', linkNostro.replace(/\/n\/.*$/, '/')).href.replace('https://', '')}` };
  const link = urlSicuro(storia?.link);
  const titolo = String(storia?.titolo ?? '').trim();
  const app = urlSicuro(indirizzoApp);
  const righe = [titolo, link].filter(Boolean);
  if (app) righe.push('', `Letta su Aprilia LIVE: ${app}`);
  return { title: titolo || 'Aprilia LIVE', text: righe.join('\n') };
}
