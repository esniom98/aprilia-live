// Numeri utili: logica senza grafica (si prova con `node --test`). Dati da dati/numeri.json, scritto a mano con fonte e data di ogni numero.
// Regola del progetto: meglio dire meno che dire una cosa sbagliata. "Aperto" e "Chiuso" solo dove gli orari sono ufficiali e scritti nel file,
// e mai nei giorni festivi (gli orari ordinari non valgono).
import { adessoAprilia, eFestivo } from './farmacie.js';

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const aMinuti = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const aOra = (hhmm) => { const [h, m] = hhmm.split(':'); return `${Number(h)}:${m}`; };
const piuGiorni = ({ y, m, d }, n) => { const t = new Date(Date.UTC(y, m - 1, d + n)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
const giornoSettimana = ({ y, m, d }) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

const CIFRE = /^\d{3,12}$/;

/** Una voce è usabile se ha nome e almeno un modo per trovarla: numero (con solo cifre per chiamare) o indirizzo. */
const voceValida = (v) => !!v && typeof v.nome === 'string' && v.nome.trim() !== ''
  && (v.telefono == null || (CIFRE.test(v.telefono) && typeof v.numero === 'string'))
  && (v.telefono != null || typeof v.indirizzo === 'string');

export const numeriValidi = (dati) => Array.isArray(dati?.gruppi) && dati.gruppi.length > 0 && typeof dati.controllato === 'string'
  && !!dati.emergenza && CIFRE.test(dati.emergenza.telefono ?? '');

/** I gruppi con le sole voci valide (un gruppo senza voci sparisce). */
export function gruppiDi(dati) {
  if (!numeriValidi(dati)) return [];
  return dati.gruppi.map((g) => ({ ...g, voci: (g.voci ?? []).filter(voceValida) })).filter((g) => g.id && g.nome && g.voci.length > 0);
}

/** Collegamenti: chiama (solo con le cifre) e mappa (solo con indirizzo). La mappa cerca il posto per nome ('cercaMaps' o il nome) e indirizzo. */
export const linkChiama = (telefono) => (CIFRE.test(telefono ?? '') ? `tel:${telefono}` : null);
export const linkMappa = (v) => (v?.indirizzo ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.cercaMaps ?? v.nome}, ${v.indirizzo}, Aprilia LT`)}` : null);

/**
 * Stato di una voce adesso: { tipo: 'aperto' | 'chiuso', testo } oppure null (niente da dire).
 * - h24: sempre aperto (il testo lo scrive il file).
 * - orari: fasce per giorno; niente stato nei festivi.
 */
export function statoVoce(voce, quando = new Date()) {
  if (typeof voce?.h24 === 'string') return { tipo: 'aperto', testo: voce.h24 };
  if (!voce?.orari) return null;
  const adesso = adessoAprilia(quando);
  if (eFestivo(adesso)) return null;
  const fasce = (data) => (voce.orari[String(giornoSettimana(data))] ?? []);
  const oggi = fasce(adesso);
  for (const [da, a] of oggi) {
    if (adesso.minuti >= aMinuti(da) && adesso.minuti < aMinuti(a)) return { tipo: 'aperto', testo: `Aperto adesso · fino alle ${aOra(a)}` };
  }
  const prossima = oggi.find(([da]) => adesso.minuti < aMinuti(da));
  if (prossima) return { tipo: 'chiuso', testo: `Chiuso · riapre alle ${aOra(prossima[0])}` };
  // nei prossimi giorni: i festivi si saltano (non si sa se aprono)
  for (let n = 1; n <= 7; n++) {
    const d = piuGiorni(adesso, n);
    if (eFestivo(d)) continue;
    const f = fasce(d);
    if (f.length) return { tipo: 'chiuso', testo: `Chiuso · riapre ${n === 1 ? 'domani' : GIORNI[giornoSettimana(d)]} alle ${aOra(f[0][0])}` };
  }
  return { tipo: 'chiuso', testo: 'Chiuso' };
}

/** I tasti "Cosa ti serve?": ogni tasto apre una o più voci (id in dati/numeri.json; 'farmacia' è quella di turno, da turno.json). */
export const BISOGNI = [
  { id: 'medico', nome: 'Medico', voci: ['guardia-medica', 'pronto-soccorso'] },
  { id: 'farmacia', nome: 'Farmacia di turno', voci: ['farmacia'] },
  { id: 'visite', nome: 'Visite ed esami', voci: ['visite'] },
  { id: 'guasti', nome: 'Acqua, luce, gas', voci: ['acqua', 'luce', 'gas'] },
  { id: 'lampione', nome: 'Lampione spento', voci: ['lampioni'] },
  { id: 'carta', nome: 'Carta d\'identità', voci: ['carta-identita'] },
  { id: 'rifiuti', nome: 'Rifiuti', voci: ['progetto-ambiente-verde', 'ecocentro'] },
  { id: 'scuola', nome: 'Scuola e mensa', voci: ['scuola'] }
];
/** I tasti con le loro voci; un tasto senza voci (per esempio la farmacia, quando il turno non si sa) non c'è. */
export const bisogniDi = (voci) => BISOGNI.map((b) => ({ ...b, voci: b.voci.map((id) => voci.find((v) => v.id === id)).filter(Boolean) })).filter((b) => b.voci.length > 0);

/** Gli orari della settimana, i giorni uguali insieme: [['lunedì, mercoledì', '8:30-13:00'], ...]. La domenica solo se è aperto. */
export function settimanaDi(voce) {
  if (!voce?.orari) return [];
  const righe = [];
  for (const g of [1, 2, 3, 4, 5, 6, 0]) {
    const fasce = voce.orari[String(g)] ?? [];
    if (!fasce.length && g === 0) continue;
    const testo = fasce.map(([da, a]) => `${aOra(da)}-${aOra(a)}`).join(' e ') || 'chiuso';
    const uguale = righe.find((r) => r[1] === testo);
    if (uguale) uguale[0] += `, ${GIORNI[g]}`; else righe.push([GIORNI[g], testo]);
  }
  return righe;
}

/** Senza maiuscole e accenti, per la ricerca. */
export const semplice = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Una voce corrisponde alla ricerca? Ogni parola scritta deve essere l'inizio di una parola di nome, descrizione, numero, indirizzo o parole chiave (così "tari" non trova "sanitari"). */
export function corrisponde(voce, ricerca) {
  const parole = semplice(ricerca).split(/[^a-z0-9]+/).filter(Boolean);
  if (!parole.length) return true;
  const testo = semplice([voce.nome, voce.descrizione, voce.numero, voce.indirizzo, voce.parole, voce.alternativo?.numero].filter(Boolean).join(' '));
  const cifre = testo.replace(/\s+/g, '');
  const inizi = testo.split(/[^a-z0-9]+/);
  return parole.every((p) => inizi.some((i) => i.startsWith(p)) || (/^\d+$/.test(p) && cifre.includes(p)));
}
