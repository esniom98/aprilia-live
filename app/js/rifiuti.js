// Raccolta differenziata: logica senza grafica, facile da provare con `node --test`.
// I giorni arrivano da dati/rifiuti.json (letto dai PDF di Progetto Ambiente dal raccoglitore): per ogni zona e ogni data un codice
// (O organico, C carta e cartone, PM plastica e metalli, V vetro, SR secco residuo, - nessuna raccolta).
// Regola di sempre: un giorno che non c'è nel file è "sconosciuto" e non si mostra mai (meglio niente che un giorno sbagliato).
import { adessoAprilia } from './farmacie.js';

export const PAGINA_UFFICIALE = 'https://www.progettoambientespa.it/zone/';
export const TIPI = ['O', 'C', 'PM', 'V', 'SR'];
export const NOMI = { O: 'Organico', C: 'Carta e cartone', PM: 'Plastica e metalli', V: 'Vetro', SR: 'Secco residuo', '-': 'Nessuna raccolta' };

// Un simbolo per rifiuto, scelto per riconoscerlo a colpo d'occhio (e il nome è sempre scritto accanto: il colore da solo non basta).
export const GLIFI = {
  O: 'M12 8c-1.2-1.6-4.8-1.8-6 1.2-1.4 3.6.8 9.8 3.6 9.8 1.2 0 1.7-.7 2.4-.7s1.2.7 2.4.7c2.8 0 5-6.2 3.6-9.8-1.2-3-4.8-2.8-6-1.2zM12 8c0-2 .8-3.4 2.4-4', // mela
  C: 'M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h5M9.5 15.5h5', // foglio
  PM: 'M9.5 3h5M10 3v3l-1.8 2.4V20a1 1 0 0 0 1 1h5.6a1 1 0 0 0 1-1V8.4L14 6V3M8.2 12h7.6M8.2 16h7.6', // bottiglia
  V: 'M8 3.5h8v3H8zM6.5 6.5h11v14a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1zM9.5 11v6', // barattolo
  SR: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v6M14 11v6', // bidone
  '-': 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16zM6.5 6.5l11 11' // cerchio barrato
};

// Le 6 zone e le loro località (dalla pagina delle zone di Progetto Ambiente). Il centro urbano è diviso tra le zone 5 e 6.
export const ZONE = [
  { n: 1, luoghi: 'Bellavista, Campoleone, Casalazzara, Colli del Sole, Poggio, Sassi Rossi, Torre Bruna, Tre Colli, Tufello, Vallelata, via Apriliana' },
  { n: 2, luoghi: 'Acqua Solfa, Campo del Fico, Casello 45, Fossignano, La Cogna, Pontoni, Salzare, Valle Carniera, via Riserva Nuova' },
  { n: 3, luoghi: 'Agip, Campo di Carne, Cinque Archi, Le Ferriere, Montarelli, Pantanelle, Selciatella, via dei Giardini' },
  { n: 4, luoghi: 'Campoverde, Carano, Colli del Cavaliere, Frassineto, Gattone, Guardapasso, Isole, Spaccasassi, Torre del Padiglione' },
  { n: 5, luoghi: 'Centro urbano (raccolta porta a porta)' },
  { n: 6, luoghi: 'Centro urbano (raccolta porta a porta)' }
];
/** Località in breve, per il tasto "Zona 4 · Campoverde, Carano…". */
export function luoghiBrevi(n, quante = 2) {
  const z = ZONE.find((x) => x.n === n);
  if (!z) return '';
  if (n > 4) return 'Centro urbano';
  const l = z.luoghi.split(', ');
  return l.slice(0, quante).join(', ') + (l.length > quante ? '…' : '');
}

// Eco sportello (dalla pagina delle zone, controllata il 21/12/2026). Il telefono si aggiunge quando è confermato.
export const ECO_SPORTELLO = {
  indirizzo: 'Piazza dei Bersaglieri',
  orari: 'Lun, mer, ven 8:30-13:30 · mar e gio 8:30-13:30 e 15:00-17:30',
  nota: 'Porta la tessera sanitaria per ritirare sacchetti e calendari.'
};

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const GIORNI_BREVI = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/** Data di oggi in Italia, 'AAAA-MM-GG'. */
export function oggiIso(quando = new Date()) {
  const a = adessoAprilia(quando);
  return `${a.y}-${String(a.m).padStart(2, '0')}-${String(a.d).padStart(2, '0')}`;
}
export const piuGiorni = (data, n) => new Date(Date.parse(`${data}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const giornoSettimana = (data) => new Date(`${data}T12:00:00Z`).getUTCDay();
export const nomeGiorno = (data) => GIORNI[giornoSettimana(data)];
export const nomeGiornoBreve = (data) => GIORNI_BREVI[giornoSettimana(data)];
export const numeroGiorno = (data) => Number(data.slice(8, 10));
/** "21 dicembre". */
export const giornoEMese = (data) => `${numeroGiorno(data)} ${MESI[Number(data.slice(5, 7)) - 1]}`;
/** "lunedì 21 dicembre". */
export const dataEstesa = (data) => `${nomeGiorno(data)} ${giornoEMese(data)}`;
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Il file è utilizzabile? Almeno una zona, con giorni e codici noti. */
export function rifiutiValidi(dati) {
  if (!dati?.zone || typeof dati.zone !== 'object') return false;
  const zone = Object.values(dati.zone);
  return zone.length > 0 && zone.every((z) => z?.giorni && Object.keys(z.giorni).length > 0 && Object.values(z.giorni).every((c) => c === '-' || TIPI.includes(c)));
}
export const giorniZona = (dati, zona) => (rifiutiValidi(dati) ? dati.zone[String(zona)]?.giorni ?? null : null);

/** Cosa si ritira in un giorno: 'O' | 'C' | 'PM' | 'V' | 'SR' | '-' (nessuna raccolta), o null se il giorno non è nel calendario. */
export function tipoDelGiorno(dati, zona, data) {
  return giorniZona(dati, zona)?.[data] ?? null;
}

/** Cosa si ritira di solito in quel giorno della settimana nella zona (il più frequente nel calendario): serve a riconoscere i giorni cambiati per le feste. */
export function tipoUsuale(dati, zona, data) {
  const giorni = giorniZona(dati, zona);
  if (!giorni) return null;
  const conta = {};
  for (const [d, c] of Object.entries(giorni)) if (giornoSettimana(d) === giornoSettimana(data)) conta[c] = (conta[c] ?? 0) + 1;
  return Object.entries(conta).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** I prossimi giorni a partire da oggi, [{ data, tipo, feste }]. Si ferma al primo giorno che il calendario non conosce. */
export function prossimiGiorni(dati, zona, oggi, quanti = 8) {
  const out = [];
  for (let i = 0; i < quanti; i++) {
    const data = piuGiorni(oggi, i);
    const tipo = tipoDelGiorno(dati, zona, data);
    if (tipo == null) break;
    out.push({ data, tipo, feste: tipo !== tipoUsuale(dati, zona, data) });
  }
  return out;
}

/** "Venerdì 25 dicembre e venerdì 1 gennaio non c'è raccolta." (solo giorni feriali senza raccolta nei prossimi giorni); null se non ce ne sono. */
export function avvisoFeste(dati, zona, oggi, giorni = 14) {
  const senza = [];
  for (let i = 0; i < giorni; i++) {
    const data = piuGiorni(oggi, i);
    if (tipoDelGiorno(dati, zona, data) === '-' && giornoSettimana(data) !== 0) senza.push(data);
  }
  if (!senza.length) return null;
  const nomi = senza.map((d, i) => (i === 0 ? maiuscola(dataEstesa(d)) : dataEstesa(d)));
  const elenco = nomi.length === 1 ? nomi[0] : `${nomi.slice(0, -1).join(', ')} e ${nomi[nomi.length - 1]}`;
  return `${elenco} non c'è raccolta.`;
}

/** Per il menù: "Oggi Organico · domani Plastica e metalli". null se oggi non è nel calendario (niente da mostrare). */
export function riassuntoMenu(dati, zona, oggi) {
  const a = tipoDelGiorno(dati, zona, oggi);
  if (a == null) return null;
  const b = tipoDelGiorno(dati, zona, piuGiorni(oggi, 1));
  const parte = (quando, t) => (t === '-' ? `${quando} nessuna raccolta` : `${quando} ${NOMI[t]}`);
  const testo = [parte('Oggi', a), b != null && parte('domani', b)].filter(Boolean).join(' · ');
  const voce = [a === '-' ? 'Oggi nessuna raccolta' : `Oggi si ritira: ${NOMI[a].toLowerCase()}`, b != null && (b === '-' ? 'domani nessuna raccolta' : `domani: ${NOMI[b].toLowerCase()}`)].filter(Boolean).join(', ');
  return { testo, voce, oggi: a, domani: b };
}

/** Ultimo giorno del calendario della zona ('AAAA-MM-GG'), o null. */
export function ultimoGiorno(dati, zona) {
  const g = giorniZona(dati, zona);
  return g ? Object.keys(g).sort().pop() : null;
}

/** Le prossime date di un solo rifiuto: [{ data, giorni }]. Si ferma dove finisce il calendario. */
export function dateDelTipo(dati, zona, oggi, tipo, quante = 8, entro = 120) {
  const out = [];
  for (let i = 0; i < entro && out.length < quante; i++) {
    const data = piuGiorni(oggi, i);
    const t = tipoDelGiorno(dati, zona, data);
    if (t == null) break;
    if (t === tipo) out.push({ data, giorni: i });
  }
  return out;
}

// ---------- Cosa butto? (dati/cosa-butto.json, dall'Ecoglossario di Progetto Ambiente) ----------
export const cosaButtoValido = (d) => Array.isArray(d?.voci) && d.voci.length > 0 && d.voci.every((v) => typeof v?.nome === 'string' && Array.isArray(v.dove) && v.dove.length > 0);
const senzaSegni = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Gli oggetti che contengono tutte le parole scritte: prima quelli che cominciano così. "bicchieri" trova anche "bicchiere". */
export function cercaOggetto(dati, testo, quanti = 8) {
  const parole = senzaSegni(testo).split(/[^a-z0-9]+/).filter((p) => p.length > 1 && !['di', 'del', 'della', 'il', 'la', 'da', 'per', 'un', 'una'].includes(p));
  if (!cosaButtoValido(dati) || !parole.length) return [];
  const radici = parole.map((p) => (p.length > 3 ? p.replace(/[aeio]$/, '') : p)); // singolare e plurale
  const trovati = [];
  for (const v of dati.voci) {
    const nome = senzaSegni(v.nome), pezzi = nome.split(/[^a-z0-9]+/);
    if (radici.every((r) => pezzi.some((x) => x.startsWith(r)))) trovati.push([nome.startsWith(radici[0]) ? 0 : 1, v]);
  }
  return trovati.sort((a, b) => a[0] - b[0]).slice(0, quanti).map(([, v]) => v);
}

/** Dove va un oggetto, in una frase: "Organico, prossimo ritiro sabato 26 dicembre", "Ecocentro, via Portogallo". */
export function doveVa(oggetto, rifiuti, zona, oggi = oggiIso()) {
  return oggetto.dove.map((d) => {
    if (!TIPI.includes(d)) return d;
    const prossima = zona && rifiutiValidi(rifiuti) ? dateDelTipo(rifiuti, zona, oggi, d, 1)[0] : null;
    return `${NOMI[d]}${prossima ? `, ${prossima.giorni === 0 ? 'si ritira oggi' : prossima.giorni === 1 ? 'si ritira domani' : `prossimo ritiro ${dataEstesa(prossima.data)}`}` : ''}`;
  }).join(' oppure ');
}
