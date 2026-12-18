// Assegna una categoria a ogni notizia mettendo insieme più indizi, ognuno con un peso:
//  1. la sezione dichiarata dal sito nel feed (es. <category>Eventi</category>). Se la sezione intera non è
//     nell'elenco, valgono le sue singole parole con un peso più basso (es. "spettacolo e cultura" → spettacolo → Eventi)
//  2. la sezione nell'indirizzo dell'articolo (es. aprilianews.it/eventi/...)
//  3. le parole chiave: "forti" (quasi sicure, es. "concerto", "arrestato") e normali (indizi deboli, es. "teatro", "natale")
//     Il titolo pesa il doppio del sottotitolo. Ogni parola conta una volta sola per campo.
//     Vince la frase più lunga: "polizia stradale" (Viabilità) spegne "polizia" (Cronaca); le "frasiNeutre"
//     (es. "partita da") non valgono per nessuna categoria e spengono le parole che contengono.
//  4. se gli indizi sono deboli o assenti: il "contesto", cioè le altre notizie degli stessi giorni sullo stesso
//     argomento (titolo simile, o stesso nome proprio, es. "Antonino", più almeno un'altra parola in comune) che
//     hanno una categoria sicura. Non contano come nomi: città e paesi (Cisterna, Nettuno...), parole chiave delle
//     categorie ("Vinci" di "gratta e vinci", "Fondi") e la prima parola dopo un trattino ("Acqua - Primo ciclo").
//  Cronaca e Politica (elenco richiedonoIndizioForte) sono sicure solo con una parola forte, la sezione del sito
//  o almeno 2 parole deboli diverse senza indizi forti di altre categorie (pesi.deboliDiverse).
//  Le misure su notizie vere: strumenti/misura-categorie.mjs (banco di prova test/fixture/categorie-banco-di-prova.json).
//  Ogni categoria può avere frasi "escludi" che annullano le sue parole deboli (es. "comitato di quartiere").
//  Ogni categoria può avere frasi "maiCon" che la tolgono del tutto, parole forti e sezioni del sito comprese
//  (es. "lotteria" e "gratta e vinci" per Eventi e cultura: le lotterie vanno sempre in Info utili).
//  5. solo se non c'è proprio nulla: la categoria predefinita (Info utili: mai più Cronaca per difetto).
// Tutte le parole e i pesi stanno in dati/config/categorie.json.
import { normalizza, trova, parole, similarita, creaDizionario, nomiPropri } from './testo.mjs';

const PESI_PREDEFINITI = { sezioneSito: 6, parteDiSezione: 4, indirizzo: 6, sezioneLarga: 3, forte: 3, parola: 1, titolo: 2, sottotitolo: 1, sogliaSicura: 3, contesto: 4, deboliDiverse: 0 };
const GIORNO = 24 * 3600e3;

/** Le parti dell'indirizzo che possono essere una sezione (tutte tranne l'ultima, che è il titolo dell'articolo). */
export function sezioniDaIndirizzo(link) {
  try {
    const u = new URL(link);
    if (/(^|\.)google\./.test(u.hostname)) return [];
    return u.pathname.split('/').filter(Boolean).slice(0, -1).map((s) => decodeURIComponent(s).toLowerCase().replace(/[-_]+/g, ' ').trim());
  } catch { return []; }
}

/** Dove una frase compare nel testo normalizzato (con uno spazio prima e dopo): [inizio, fine) di ogni volta.
 *  Stesse regole di trova(): senza $ la frase può essere l'inizio di una parola ("arrest" → fino alla fine di "arrestato"),
 *  con $ deve essere la parola intera, con ^ deve essere all'inizio. */
export function posizioni(testo, frase) {
  const inizio = frase.startsWith('^');
  const intera = frase.endsWith('$');
  const f = normalizza(frase.slice(inizio ? 1 : 0, intera ? -1 : undefined));
  if (!f) return [];
  const out = [];
  for (let i = testo.indexOf(` ${f}`); i >= 0; i = testo.indexOf(` ${f}`, i + 1)) {
    if (inizio && i !== 0) break;
    let e = i + 1 + f.length;
    if (intera && testo[e] !== ' ') continue;
    while (e < testo.length && testo[e] !== ' ') e++;
    out.push([i + 1, e]);
  }
  return out;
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
  // 1 e 2: sezioni del sito (una categoria conta una volta sola per tipo di indizio).
  //  Le "sezioniLarghe" (es. "cronaca") sono i contenitori in cui i giornali grandi mettono tutte le notizie della
  //  città, anche sport ed eventi (La Nazione: /grosseto/cronaca/torneo-...): valgono come una parola forte
  //  (pesi.sezioneLarga), non come una sezione sicura, così una parola forte di un'altra categoria nel titolo vince
  const larghe = new Set((config.sezioniLarghe ?? []).map((s) => s.toLowerCase().trim()));
  const sezione = (s, id, peso, motivo) => {
    if (larghe.has(s)) return { id, peso: Math.min(peso, pesi.sezioneLarga), motivo: `sezione larga "${s}" (${motivo})` };
    return { id, peso, motivo };
  };
  const unaVolta = (voci) => [...new Map(voci.filter((v) => v.id).sort((a, b) => a.peso - b.peso).map((v) => [v.id, v])).values()];
  const daSezioni = new Set();
  for (const v of unaVolta((notizia.sezioniSito ?? []).map((s) => s.toLowerCase().trim()).map((s) => sezione(s, traduzioneSezioniSito[s], pesi.sezioneSito, 'sezione del sito')))) {
    daSezioni.add(v.id);
    aggiungi(v.id, v.peso, v.motivo, true);
  }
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
  for (const v of unaVolta(sezioniDaIndirizzo(notizia.link).map((s) => sezione(s, traduzioneSezioniSito[s], pesi.indirizzo, 'sezione nell\'indirizzo')))) {
    aggiungi(v.id, v.peso, v.motivo, true);
  }
  // 3: parole chiave. Vince la frase più lunga: se una parola sta dentro una frase più lunga trovata nello stesso
  //    punto (di qualsiasi categoria, o tra le "frasiNeutre"), conta solo la frase lunga. Così "polizia stradale"
  //    (Viabilità) non vale anche "polizia" (Cronaca), "spettacolo viaggiante" non vale "spettacolo" (Eventi),
  //    "partita da Aprilia" (neutra) non vale "partita" (Sport)
  const campi = [
    [` ${normalizza(notizia.titolo)} `, pesi.titolo, 'titolo'],
    [` ${normalizza(notizia.sottotitolo)} `, pesi.sottotitolo, 'sottotitolo']
  ];
  // frasi che escludono una categoria (es. "comitato di quartiere" per la Politica): se ci sono, per quella
  // categoria non valgono le parole deboli; valgono ancora le parole forti e le sezioni del sito
  const testoIntero = campi.map(([t]) => t).join(' ');
  const escluse = new Map();
  for (const [id, cat] of Object.entries(categorie)) {
    const esclusa = (cat.escludi ?? []).find((f) => trova(testoIntero, f));
    if (esclusa) {
      escluse.set(id, esclusa);
      (motivi[id] ??= []).push(`parole deboli escluse da "${esclusa.replace(/\$$/, '')}"`);
    }
  }
  const deboli = {};
  for (const [testo, pesoCampo, nomeCampo] of campi) {
    const trovate = [];
    for (const f of config.frasiNeutre ?? []) for (const [s, e] of posizioni(testo, f)) trovate.push({ s, e });
    for (const [id, cat] of Object.entries(categorie)) {
      for (const [lista, pesoParola, forte] of [[cat.forti ?? [], pesi.forte, true], [escluse.has(id) ? [] : cat.parole ?? [], pesi.parola, false]]) {
        for (const parola of lista) for (const [s, e] of posizioni(testo, parola)) trovate.push({ s, e, id, parola, pesoParola, forte });
      }
    }
    const contate = new Set();
    for (const t of trovate) {
      if (!t.id || contate.has(`${t.id}|${t.parola}`)) continue;
      if (trovate.some((u) => u !== t && u.s <= t.s && u.e >= t.e && u.e - u.s > t.e - t.s)) continue;
      contate.add(`${t.id}|${t.parola}`);
      if (!t.forte) (deboli[t.id] ??= new Set()).add(t.parola);
      aggiungi(t.id, t.pesoParola * pesoCampo, `"${t.parola.replace(/\$$/, '')}" nel ${nomeCampo}`, t.forte);
    }
  }
  // più parole deboli diverse della stessa categoria valgono come un indizio sicuro (es. "tribunale" + "processo"
  // per la Cronaca): un indizio solo può ingannare (il "comitato" di quartiere), due diversi molto meno.
  // Solo se arrivano alla soglia e le altre categorie hanno meno della metà dei punti (indizi non mescolati)
  for (const [id, set] of Object.entries(deboli)) {
    if (!pesi.deboliDiverse || set.size < pesi.deboliDiverse || vietate.has(id) || !(punti[id] >= pesi.sogliaSicura)) continue;
    if (Object.entries(punti).every(([altra, p]) => altra === id || p < punti[id] / 2)) sicure.add(id);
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
  const daSito = motivi[m.id].some((x) => x.startsWith('sezione') && !x.startsWith('sezione larga'));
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
export function stessoArgomento(a, b, { dizionario, rari, luoghi, chiave, sogliaTitoli = 0.34 }) {
  const sim = similarita(a._parole ?? parole(a.titolo), b._parole ?? parole(b.titolo));
  if (sim >= sogliaTitoli) return { perche: 'titolo simile', sim };
  // stesso nome proprio: deve essere davvero un nome (non la prima parola dopo un trattino o i due punti, che ha
  // sempre la maiuscola, es. "Acqua - Primo ciclo"), non una parola chiave delle categorie (es. "Vinci" di
  // "gratta e vinci", "Fondi") e non un luogo; e i due titoli devono avere almeno un'altra parola in comune
  // (es. "Antonino" + "Natale"). Un nome da solo non basta: "Gratta e Vinci" e "scuola Da Vinci" non c'entrano.
  const nomiA = nomiDelTitolo(a.titolo, dizionario);
  const nomiB = nomiDelTitolo(b.titolo, dizionario);
  for (const n of nomiA) {
    if (!nomiB.has(n) || luoghi?.has(n) || chiave?.has(n) || (rari && !rari.has(n))) continue;
    const pa = a._parole ?? parole(a.titolo);
    const pb = b._parole ?? parole(b.titolo);
    const radiceNome = [...parole(n)][0];
    const altre = [...pa].filter((p) => p !== radiceNome && pb.has(p) && !/^\d/.test(p) && !luoghi?.has(p) && ![...(luoghi ?? [])].some((l) => l.startsWith(p)));
    if (altre.length) return { perche: `stesso nome: ${n}, e "${altre[0]}"`, sim };
  }
  return null;
}

/** I nomi propri di un titolo, senza la prima parola dei pezzi dopo un trattino o i due punti ("Acqua - Primo ciclo", "Latina: Nuovo..."). */
export function nomiDelTitolo(titolo, dizionario) {
  const out = new Set();
  String(titolo ?? '').split(/\s[–—\-|]\s|:\s|\|/).forEach((pezzo, i) => {
    for (const n of nomiPropri(pezzo, dizionario, { soloInMezzo: i > 0 })) out.add(n);
  });
  return out;
}

/** Tutte le parole che compaiono nelle parole chiave delle categorie (e nelle frasi maiCon e neutre): non sono nomi propri. */
export function paroleChiave(config) {
  const out = new Set();
  const metti = (f) => { for (const p of normalizza(String(f).replace(/^\^|\$$/g, '')).split(' ')) if (p.length >= 3) out.add(p); };
  for (const cat of Object.values(config.categorie ?? {})) for (const l of ['forti', 'parole', 'maiCon', 'escludi']) (cat[l] ?? []).forEach(metti);
  (config.frasiNeutre ?? []).forEach(metti);
  return out;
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
  const chiave = paroleChiave(config);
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
      const rel = stessoArgomento(a, b, { dizionario, rari, luoghi: nomiLuogo, chiave });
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
