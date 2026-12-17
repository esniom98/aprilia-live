// Assegna una categoria a ogni notizia mettendo insieme più indizi, ognuno con un peso:
//  1. la sezione dichiarata dal sito nel feed (es. <category>Eventi</category>). Se la sezione intera non è
//     nell'elenco, valgono le sue singole parole con un peso più basso (es. "spettacolo e cultura" → spettacolo → Eventi)
//  2. la sezione nell'indirizzo dell'articolo (es. aprilianews.it/eventi/...)
//  3. le parole chiave: "forti" (quasi sicure, es. "concerto", "arrestato") e normali (indizi deboli, es. "teatro", "natale")
//     Il titolo pesa il doppio del sottotitolo. Ogni parola conta una volta sola per campo.
//  4. se gli indizi sono deboli o assenti: il "contesto", cioè le altre notizie degli stessi giorni sullo stesso
//     argomento (titolo simile o stesso nome proprio, es. "Antonino") che hanno una categoria sicura.
//     I nomi di città e paesi (Cisterna, Nettuno, Terracina...) non contano: due notizie dallo stesso comune
//     non parlano per forza della stessa cosa.
//  Cronaca e Politica (elenco richiedonoIndizioForte) sono sicure solo con una parola forte o la sezione del sito.
//  Ogni categoria può avere frasi "escludi" che annullano le sue parole deboli (es. "comitato di quartiere").
//  Ogni categoria può avere frasi "maiCon" che la tolgono del tutto, parole forti e sezioni del sito comprese
//  (es. "lotteria" e "gratta e vinci" per Eventi e cultura: le lotterie vanno sempre in Info utili).
//  5. solo se non c'è proprio nulla: la categoria predefinita (Info utili: mai più Cronaca per difetto).
// Tutte le parole e i pesi stanno in dati/config/categorie.json.
import { normalizza, trova, parole, similarita, creaDizionario, nomiPropri } from './testo.mjs';

const PESI_PREDEFINITI = { sezioneSito: 6, parteDiSezione: 4, indirizzo: 6, forte: 3, parola: 1, titolo: 2, sottotitolo: 1, sogliaSicura: 3, contesto: 4 };
const GIORNO = 24 * 3600e3;

/** Le parti dell'indirizzo che possono essere una sezione (tutte tranne l'ultima, che è il titolo dell'articolo). */
export function sezioniDaIndirizzo(link) {
  try {
    const u = new URL(link);
    if (/(^|\.)google\./.test(u.hostname)) return [];
    return u.pathname.split('/').filter(Boolean).slice(0, -1).map((s) => decodeURIComponent(s).toLowerCase().replace(/[-_]+/g, ' ').trim());
  } catch { return []; }
}

/** Il calcolo vero e proprio: punti per ogni categoria e il perché. */
export function puntiCategorie(notizia, config) {
  const { categorie, traduzioneSezioniSito = {} } = config;
  const pesi = { ...PESI_PREDEFINITI, ...(config.pesi ?? {}) };
  const punti = {};
  const motivi = {};
  // categorie con almeno un indizio sicuro (sezione del sito o parola forte): servono per Cronaca e Politica
  const sicure = new Set();
  // categorie tolte del tutto da una frase "maiCon" (es. le lotterie non sono mai Eventi e cultura)
  const testoTutto = ` ${normalizza(notizia.titolo)}   ${normalizza(notizia.sottotitolo)} `;
  const vietate = new Map();
  for (const [id, cat] of Object.entries(categorie)) {
    const f = (cat.maiCon ?? []).find((x) => trova(testoTutto, x));
    if (f) vietate.set(id, f.replace(/\$$/, ''));
  }
  const aggiungi = (id, p, motivo, sicuro = false) => {
    if (!categorie[id] || vietate.has(id)) return;
    punti[id] = (punti[id] ?? 0) + p;
    (motivi[id] ??= []).push(motivo);
    if (sicuro) sicure.add(id);
  };
  // 1 e 2: sezioni del sito (una categoria conta una volta sola per tipo di indizio)
  const daSezioni = new Set((notizia.sezioniSito ?? []).map((s) => traduzioneSezioniSito[s.toLowerCase().trim()]).filter(Boolean));
  for (const id of daSezioni) aggiungi(id, pesi.sezioneSito, 'sezione del sito', true);
  // sezioni non tradotte per intero: contano le singole parole (es. "babbo natale in vespa" → natale → Eventi)
  const daParti = new Map();
  for (const s of notizia.sezioniSito ?? []) {
    const chiave = s.toLowerCase().trim();
    if (traduzioneSezioniSito[chiave]) continue;
    for (const p of chiave.split(/[\s,/#-]+/)) {
      const id = traduzioneSezioniSito[p];
      if (id && !daSezioni.has(id) && !daParti.has(id)) daParti.set(id, s);
    }
  }
  for (const [id, s] of daParti) aggiungi(id, pesi.parteDiSezione, `parte della sezione "${s}"`, true);
  const daIndirizzo = new Set(sezioniDaIndirizzo(notizia.link).map((s) => traduzioneSezioniSito[s]).filter(Boolean));
  for (const id of daIndirizzo) aggiungi(id, pesi.indirizzo, 'sezione nell\'indirizzo', true);
  // 3: parole chiave
  const campi = [
    [` ${normalizza(notizia.titolo)} `, pesi.titolo, 'titolo'],
    [` ${normalizza(notizia.sottotitolo)} `, pesi.sottotitolo, 'sottotitolo']
  ];
  // frasi che escludono una categoria (es. "comitato di quartiere" per la Politica): se ci sono, per quella
  // categoria non valgono le parole deboli; valgono ancora le parole forti e le sezioni del sito
  const testoIntero = campi.map(([t]) => t).join(' ');
  for (const [id, cat] of Object.entries(categorie)) {
    const esclusa = (cat.escludi ?? []).find((f) => trova(testoIntero, f));
    if (esclusa) (motivi[id] ??= []).push(`parole deboli escluse da "${esclusa.replace(/\$$/, '')}"`);
    for (const [testo, pesoCampo, nomeCampo] of campi) {
      for (const [lista, pesoParola, forte] of [[cat.forti ?? [], pesi.forte, true], [esclusa ? [] : cat.parole ?? [], pesi.parola, false]]) {
        for (const parola of lista) {
          if (trova(testo, parola)) aggiungi(id, pesoParola * pesoCampo, `"${parola.replace(/\$$/, '')}" nel ${nomeCampo}`, forte);
        }
      }
    }
  }
  for (const [id, f] of vietate) (motivi[id] ??= []).push(`tolta da "${f}"`);
  return { punti, motivi, pesi, sicure, vietate: new Set(vietate.keys()) };
}

function migliore(punti, ordine = []) {
  // a parità di punti vale l'ordine delle categorie in categorie.json
  const voci = Object.entries(punti).sort((a, b) => b[1] - a[1] || ordine.indexOf(a[0]) - ordine.indexOf(b[0]));
  return voci[0] ? { id: voci[0][0], punti: voci[0][1], secondo: voci[1]?.[1] ?? 0 } : null;
}

/**
 * Categoria di una notizia, senza contesto.
 * Restituisce { categoria, certezza, motivo }:
 *  certezza = 'sezione' (il sito lo dice), 'parole' (indizi sufficienti), 'debole' (pochi indizi), 'predefinita' (nessun indizio)
 */
export function spiegaCategoria(notizia, config) {
  const { punti, motivi, pesi, sicure } = puntiCategorie(notizia, config);
  const m = migliore(punti, config.ordine);
  if (!m) return { categoria: config.predefinita, certezza: 'predefinita', motivo: 'nessun indizio', punti };
  const daSito = motivi[m.id].some((x) => x.startsWith('sezione'));
  // Cronaca e Politica (config.richiedonoIndizioForte) non sono mai sicure con le sole parole deboli
  const serveForte = (config.richiedonoIndizioForte ?? []).includes(m.id) && !sicure.has(m.id);
  const certezza = daSito ? 'sezione' : m.punti >= pesi.sogliaSicura && m.punti > m.secondo && !serveForte ? 'parole' : 'debole';
  const nota = serveForte ? ', nessuna parola forte' : '';
  return { categoria: m.id, certezza, motivo: `${motivi[m.id].join(', ')} (${m.punti} punti${nota})`, punti };
}

/** Compatibilità: solo l'id della categoria. */
export function assegnaCategoria(notizia, config) {
  return spiegaCategoria(notizia, config).categoria;
}

/**
 * Le notizie "vicine" per argomento: stesso fatto (titoli simili) o stesso nome proprio raro (es. "Antonino"),
 * entro `giorni` giorni. Serve sia alle categorie (contesto) sia al raggruppamento.
 */
export function stessoArgomento(a, b, { dizionario, rari, luoghi, sogliaTitoli = 0.34 }) {
  const sim = similarita(a._parole ?? parole(a.titolo), b._parole ?? parole(b.titolo));
  if (sim >= sogliaTitoli) return { perche: 'titolo simile', sim };
  const nomiA = nomiPropri(a.titolo, dizionario);
  const nomiB = nomiPropri(b.titolo, dizionario);
  const tuttiA = new Set(normalizza(a.titolo).split(' '));
  const tuttiB = new Set(normalizza(b.titolo).split(' '));
  for (const n of new Set([...nomiA, ...nomiB])) {
    if (luoghi?.has(n)) continue;
    if (tuttiA.has(n) && tuttiB.has(n) && (!rari || rari.has(n))) return { perche: `stesso nome: ${n}`, sim };
  }
  return null;
}

/** Nomi propri che compaiono in pochi titoli (al massimo `massimo`): i nomi ricorrenti (es. il sindaco) non bastano a dire "stesso argomento". */
export function nomiRari(articoli, dizionario, massimo = 3) {
  const conta = new Map();
  for (const a of articoli) {
    const parole = new Set(normalizza(a.titolo).split(' '));
    for (const p of parole) conta.set(p, (conta.get(p) ?? 0) + 1);
  }
  const rari = new Set();
  for (const a of articoli) for (const n of nomiPropri(a.titolo, dizionario)) if ((conta.get(n) ?? 0) <= massimo) rari.add(n);
  return rari;
}

/**
 * Le parole dei nomi di luogo (città e paesi) da un elenco di frasi come quelle di rilevanza.json → luogo
 * ("^roma", "a latina", "castelli romani"): servono a non scambiare "stesso comune" per "stesso argomento".
 */
export function paroleDiLuogo(frasi = []) {
  const out = new Set();
  for (const f of frasi) {
    for (const p of normalizza(String(f).replace(/^\^/, '')).split(' ')) if (p.length >= 4) out.add(p);
  }
  return out;
}

/**
 * Categorie per tutte le notizie insieme (così ognuna può usare le altre come contesto).
 * luoghi: nomi di città e paesi (es. da rilevanza.json → luogo.citta e luogo.altriComuni) che non valgono come "stesso nome".
 * Scrive su ogni articolo: categoria, categoriaCertezza, categoriaMotivo.
 * Un articolo già in archivio che oggi non ha indizi mantiene la categoria che aveva (se non era quella predefinita e se la categoria esiste ancora).
 */
export function categorizzaTutti(articoli, config, { luoghi = [] } = {}) {
  const pesi = { ...PESI_PREDEFINITI, ...(config.pesi ?? {}) };
  const risultati = articoli.map((a) => ({ a, r: spiegaCategoria(a, config), vietate: puntiCategorie(a, config).vietate }));
  const dizionario = creaDizionario(articoli);
  const rari = nomiRari(articoli, dizionario);
  const nomiLuogo = paroleDiLuogo(luoghi);
  const sicuri = risultati.filter(({ r }) => r.certezza === 'sezione' || r.certezza === 'parole');
  for (const x of risultati) {
    const { a, r, vietate } = x;
    if (r.certezza === 'sezione' || r.certezza === 'parole') continue;
    // contesto: le notizie sicure sullo stesso argomento, entro 3 giorni
    const t = new Date(a.data).getTime();
    const voti = {};
    const esempi = {};
    for (const { a: b, r: rb } of sicuri) {
      if (b === a || Math.abs(new Date(b.data).getTime() - t) > 3 * GIORNO) continue;
      const rel = stessoArgomento(a, b, { dizionario, rari, luoghi: nomiLuogo });
      if (!rel || vietate.has(rb.categoria)) continue;
      voti[rb.categoria] = (voti[rb.categoria] ?? 0) + pesi.contesto;
      esempi[rb.categoria] ??= `${rel.perche} con "${b.titolo.slice(0, 60)}"`;
    }
    const tot = { ...r.punti };
    for (const [id, v] of Object.entries(voti)) tot[id] = (tot[id] ?? 0) + v;
    const m = migliore(voti) ? migliore(tot, config.ordine) : null;
    if (m && voti[m.id]) {
      x.r = { categoria: m.id, certezza: 'contesto', motivo: `contesto: ${esempi[m.id]}${r.certezza === 'debole' ? `; indizi deboli: ${r.motivo}` : ''}`, punti: tot };
    } else if (r.certezza === 'predefinita' && config.categorie[a.categoria] && !vietate.has(a.categoria) && a.categoriaCertezza && a.categoriaCertezza !== 'predefinita') {
      x.r = { categoria: a.categoria, certezza: a.categoriaCertezza, motivo: a.categoriaMotivo ?? 'categoria precedente' };
    }
  }
  for (const { a, r } of risultati) {
    a.categoria = r.categoria;
    a.categoriaCertezza = r.certezza;
    a.categoriaMotivo = r.motivo;
  }
  return articoli;
}
