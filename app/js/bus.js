// Bus urbani di Aprilia (linee AP): logica degli orari, senza pagine. Dati in dati/bus.json (li scrive il raccoglitore dal GTFS di Astral).
// Regola: meglio niente che un orario sbagliato. Si usa solo l'orario che copre il giorno; senza, la scheda manda al sito di Astral.
// Gli orari sono quelli programmati, non in tempo reale (il tempo reale è solo sul sito di Astral).
import { adessoAprilia } from './farmacie.js';
import { piuGiorni } from './rifiuti.js';

export const SITO_ASTRAL = 'https://udr10.astralspa.it/';
const iso = ({ y, m, d }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Il file è usabile? (forma giusta e almeno un orario) */
export function busValidi(b) {
  return !!(b && Array.isArray(b.orari) && b.orari.length && b.orari.every((o) => o && o.da && o.a && o.giorni && Array.isArray(o.corse) && Array.isArray(o.percorsi) && Array.isArray(o.fermate)));
}

/** L'orario che vale in una data ('AAAA-MM-GG'), o null. */
export function orarioDel(b, data) {
  if (!busValidi(b)) return null;
  return b.orari.find((o) => data >= o.da && data <= o.a && data in o.giorni) ?? null;
}

/** "08:02" da minuti (anche oltre la mezzanotte: 24:10 → "00:10"). */
export const ora = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** "tra 7 min", "tra 1 h 5 min", "adesso"; oltre 3 ore niente (basta l'orario). */
export function tra(minuti) {
  if (minuti <= 0) return 'adesso';
  if (minuti < 60) return `tra ${minuti} min`;
  if (minuti > 180) return '';
  const h = Math.floor(minuti / 60), m = minuti % 60;
  return m ? `tra ${h} h ${m} min` : `tra ${h} h`;
}

/** La fermata con quell'id (in un orario): { i, id, nome, lat, lon } o null. */
export function fermata(o, id) {
  const i = o?.fermate.findIndex((f) => f[0] === id) ?? -1;
  if (i < 0) return null;
  const [, nome, lat, lon] = o.fermate[i];
  return { i, id, nome, lat, lon };
}

/** Le corse di una data, con il loro percorso: [{ linea, servizio, percorso: [fermata, minuti, ...], pali: [un palo per fermata] o null, partenza, verso }]. */
export function corseDel(o, data) {
  const servizi = new Set(o?.giorni?.[data] ?? []);
  if (!servizi.size) return [];
  return o.corse.filter((c) => servizi.has(c[1])).map(([linea, servizio, p, partenza, v]) => ({ linea, servizio, percorso: o.percorsi[p], pali: o.paliPercorsi?.[p] ?? null, partenza, verso: o.capolinea[v] }));
}

const senzaAccenti = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const PAROLE_VUOTE = ['via', 'viale', 'piazza', 'di', 'del', 'della', 'dei', 'delle'];
/** Ricerca di una fermata per nome (anche con parole sparse: "via matteotti", "stazione"). */
export function cercaFermate(o, testo, quante = 12) {
  const parole = senzaAccenti(testo).split(/[^a-z0-9]+/).filter((w) => w && !PAROLE_VUOTE.includes(w));
  if (!o || !parole.length) return [];
  return o.fermate.map((f, i) => ({ f, i, n: senzaAccenti(f[1]) }))
    .filter((x) => parole.every((w) => x.n.includes(w)))
    .sort((x, y) => x.n.indexOf(parole[0]) - y.n.indexOf(parole[0]) || x.n.localeCompare(y.n))
    .slice(0, quante).map((x) => ({ id: x.f[0], nome: x.f[1] }));
}

/** Distanza in metri (va bene per pochi chilometri). */
export function metri(a, b) {
  return Math.round(Math.hypot((a.lat - b.lat) * 111_195, (a.lon - b.lon) * 111_195 * Math.cos((a.lat * Math.PI) / 180)));
}

/** "350 m", "1,2 km". */
export const distanza = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

// ---------- dove vuoi andare ----------

/** I gruppi di mete, nell'ordine in cui si mostrano (il primo a tasti grandi, gli altri a elenco). */
export const GRUPPI_METE = [
  { id: 'principali', nome: 'I posti più cercati' },
  { id: 'scuole', nome: 'Scuole' },
  { id: 'zone', nome: 'Quartieri e vie' },
  { id: 'frazioni', nome: 'Frazioni e campagna' },
  { id: 'ardea', nome: 'Mare e Ardea' },
  { id: 'lavoro', nome: 'Zone di lavoro' }
];

/** I posti tra cui scegliere: ognuno vale per una o più fermate (id di dati/bus.json). Si mostrano solo quelli che l'orario del giorno conosce. */
export const METE = [
  // I posti più cercati
  { gruppo: 'principali', id: 'stazione', nome: 'Stazione di Aprilia', simbolo: 'treno', fermate: ['stazione-fs'] },
  { gruppo: 'principali', id: 'campoleone', nome: 'Stazione di Campoleone', simbolo: 'treno', fermate: ['stazione-fs-campoleone'] },
  { gruppo: 'principali', id: 'centro', nome: 'Centro (Piazza Roma)', simbolo: 'centro', fermate: ['piazza-roma'] },
  { gruppo: 'principali', id: 'comune', nome: 'Uffici comunali', simbolo: 'comune', fermate: ['piazza-mostardas-uffici-comunali'] },
  { gruppo: 'principali', id: 'villa-silvana', nome: 'Casa di cura Villa Silvana', simbolo: 'salute', fermate: ['casa-di-cura-villa-silvana'] },
  { gruppo: 'principali', id: 'cimitero', nome: 'Cimitero', simbolo: 'cimitero', fermate: ['via-cattaneo-cimitero'] },
  { gruppo: 'principali', id: 'campo-di-carne', nome: 'Campo di Carne', simbolo: 'casa', fermate: ['campo-di-carne-fs'] },
  { gruppo: 'principali', id: 'tor-san-lorenzo', nome: 'Tor San Lorenzo', simbolo: 'mare', fermate: ['tor-san-lorenzo-ardea', 'lungomare-tor-san-lorenzo'] },
  // Scuole
  { gruppo: 'scuole', id: 'rosselli', nome: 'Istituto superiore Rosselli', fermate: ['ist-superiore-carlo-e-nello-rosselli'] },
  { gruppo: 'scuole', id: 'meucci', nome: 'Liceo Meucci', fermate: ['via-carroceto-liceo-meucci'] },
  { gruppo: 'scuole', id: 'pascoli', nome: 'Scuola media Pascoli', fermate: ['via-alcide-de-gasperi-scuola-media-pascoli'] },
  { gruppo: 'scuole', id: 'primaria-vallelata', nome: 'Scuola primaria di via Vallelata', fermate: ['via-vallelata-17-scuola-primaria'] },
  // Quartieri e vie
  { gruppo: 'zone', id: 'aldo-moro', nome: 'Via Aldo Moro', fermate: ['via-aldo-moro', 'via-tiberio-via-aldo-moro'] },
  { gruppo: 'zone', id: 'carroceto', nome: 'Via Carroceto', fermate: ['via-carroceto', 'via-carroceto-via-cattaneo'] },
  { gruppo: 'zone', id: 'giovanni-xxiii', nome: 'Corso Giovanni XXIII', fermate: ['corso-giovanni-xxiii', 'corso-giovanni-xxiii-47'] },
  { gruppo: 'zone', id: 'de-gasperi', nome: 'Via De Gasperi', fermate: ['via-de-gasperi'] },
  { gruppo: 'zone', id: 'inghilterra', nome: 'Via Inghilterra', fermate: ['via-inghilterra', 'via-inghilterra-via-glasgow', 'via-inghilterra-via-lione'] },
  { gruppo: 'zone', id: 'lauri', nome: 'Via dei Lauri', fermate: ['via-dei-lauri-110', 'via-dei-lauri-142', 'via-dei-lauri-202'] },
  { gruppo: 'zone', id: 'margherite', nome: 'Via delle Margherite', fermate: ['via-delle-margherite', 'via-margherite-via-isonzo', 'via-margherite-via-fermi', 'via-margherite-via-umbria'] },
  { gruppo: 'zone', id: 'mascagni', nome: 'Via Mascagni', fermate: ['via-p-mascagni', 'via-p-mascagni-via-a-toscanini', 'via-p-mascagni-via-mozart'] },
  { gruppo: 'zone', id: 'parco-grattacielo', nome: 'Parco grattacielo', fermate: ['parco-grattacielo'] },
  { gruppo: 'zone', id: 'repubblica', nome: 'Piazza Repubblica', fermate: ['piazza-repubblica'] },
  { gruppo: 'zone', id: 'di-giacomo', nome: 'Via Salvatore Di Giacomo', fermate: ['via-salvatore-di-giacomo', 'via-salvatore-di-giacomo-via-tiberio'] },
  { gruppo: 'zone', id: 'toscanini', nome: 'Via Toscanini', fermate: ['via-toscanini-8', 'via-toscanini-10', 'via-toscanini-37', 'via-toscanini-50', 'via-toscanini-58', 'via-toscanini-via-cagliari', 'via-toscanini-via-messina', 'via-toscanini-via-pizzetti'] },
  { gruppo: 'zone', id: 'viale-europa', nome: 'Viale Europa', fermate: ['viale-europa'] },
  // Frazioni e campagna
  { gruppo: 'frazioni', id: 'camilleri', nome: 'Camilleri', fermate: ['camilleri'] },
  { gruppo: 'frazioni', id: 'campoverde', nome: 'Campoverde', fermate: ['campoverde'] },
  { gruppo: 'frazioni', id: 'carano', nome: 'Carano', fermate: ['via-carano-via-giannottola', 'via-carano-via-retarola'] },
  { gruppo: 'frazioni', id: 'cogna', nome: 'La Cogna', fermate: ['via-della-cogna', 'via-cogna-via-nettunense', 'via-cogna-via-salici'] },
  { gruppo: 'frazioni', id: 'fossignano', nome: 'Fossignano', fermate: ['fossignano', 'fossignano-via-acqua-solfa', 'fossignano-via-biferno', 'fossignano-via-boite', 'fossignano-via-del-nibbio', 'fossignano-via-delle-ghiandaie', 'fossignano-via-livenza', 'fossignano-via-sacco', 'fossignano-via-tresa'] },
  { gruppo: 'frazioni', id: 'gattone', nome: 'Gattone', fermate: ['via-carroceto-gattone'] },
  { gruppo: 'frazioni', id: 'genio-civile', nome: 'Via Genio Civile', fermate: ['via-genio-civile-298', 'via-genio-civile-via-albenga', 'via-genio-civile-via-arianna', 'via-genio-civile-via-callas', 'via-genio-civile-via-frassine', 'via-genio-civile-via-minerva'] },
  { gruppo: 'frazioni', id: 'salzare', nome: 'Le Salzare', fermate: ['le-salzare'] },
  { gruppo: 'frazioni', id: 'vallelata', nome: 'Vallelata', fermate: ['via-vallelata', 'via-vallelata-via-dei-prati', 'via-vallelata-via-monte-luco', 'via-vallelata-via-velino'] },
  // Mare e Ardea
  { gruppo: 'ardea', id: 'nuova-florida', nome: 'Nuova Florida', fermate: ['via-laurentina-via-nuova-florida-ardea'] },
  { gruppo: 'ardea', id: 'taormina', nome: 'Via Taormina (Ardea)', fermate: ['via-taormina-ardea'] },
  // Zone di lavoro
  { gruppo: 'lavoro', id: 'chimica', nome: 'Via della Chimica', fermate: ['via-nettunense-via-chimica'] },
  { gruppo: 'lavoro', id: 'commercio', nome: 'Via del Commercio', fermate: ['via-del-commercio', 'via-nettunense-via-commercio'] },
  { gruppo: 'lavoro', id: 'meccanica', nome: 'Via della Meccanica', fermate: ['via-della-meccanica', 'via-nettunense-via-meccanica'] }
];

/** La posizione esatta di un palo (la fermata su un lato della strada): { lat, lon } o null. */
export const palo = (o, i) => { const p = o.pali?.[i]; return p ? { lat: p[0], lon: p[1] } : null; };

// "Via Toscanini 37" e "Via Toscanini via Cagliari" sono la stessa strada: "Via Toscanini"
const nomeStrada = (nome) => nome.replace(/(?<=\S)\s+(via|viale)\s.*$/, '').replace(/\s+\d+.*$/, '').trim();
// "Via De Gasperi" e "Via Alcide De Gasperi (scuola media Pascoli)" pure: conta l'ultima parola
const parolaStrada = (nome) => senzaAccenti(nomeStrada(nome)).replace(/\(.*$/, '').split(/[^a-z0-9]+/).filter((w) => w && w !== 'fs').at(-1);

/**
 * Da che lato della strada si aspetta: il nome del posto verso cui va il bus da quella fermata (in Italia il bus si ferma sempre
 * a destra della sua marcia, quindi il lato giusto è quello dove le auto vanno di là). passaggi = [[fermata, minuti]], k = quale.
 * È la prima fermata dopo su un'altra strada (al massimo 6 fermate dopo), altrimenti la prossima.
 * null se non si può dire con certezza: capolinea di partenza, o un palo solo usato nei due sensi.
 */
export function latoFermata(o, corsa, k) {
  if (!corsa.pali || k <= 0 || k * 2 >= corsa.percorso.length - 2) return null;
  const f = (j) => corsa.percorso[j * 2];
  const mio = corsa.pali[k], prossima = f(k + 1);
  const neiDueSensi = o.paliPercorsi.some((pali, p) => pali.some((x, j) => j > 0 && x === mio && o.percorsi[p][(j - 1) * 2] === prossima));
  if (neiDueSensi) return null;
  const nome = (i) => o.fermate[i][1];
  for (let j = k + 1; j <= k + 6 && j * 2 < corsa.percorso.length; j++) if (parolaStrada(nome(f(j))) !== parolaStrada(nome(f(k)))) return nomeStrada(nome(f(j)));
  return nome(prossima);
}

/** Ricerca di un posto per nome: prima i posti di METE, poi le fermate con altri nomi. [{ id, nome }] con id adatti a metaDi. */
export function cercaPosti(o, testo, quanti = 12) {
  const parole = senzaAccenti(testo).split(/[^a-z0-9]+/).filter((w) => w && !PAROLE_VUOTE.includes(w));
  if (!o || !parole.length) return [];
  const mete = METE.filter((m) => m.fermate.some((f) => fermata(o, f)) && parole.every((w) => senzaAccenti(m.nome).includes(w))).map(({ id, nome }) => ({ id, nome }));
  const fermate = cercaFermate(o, testo, quanti).filter((f) => !mete.some((m) => m.nome === f.nome)).map((f) => ({ id: `fermata:${f.id}`, nome: f.nome }));
  return [...mete, ...fermate].slice(0, quanti);
}

/** La meta con quell'id: uno dei posti di METE, oppure una fermata qualsiasi ("fermata:<id>"). null se l'orario non la conosce. */
export function metaDi(o, id) {
  if (!o || !id) return null;
  if (id.startsWith('fermata:')) { const f = fermata(o, id.slice(8)); return f && { id, nome: f.nome, fermate: [f.id] }; }
  const m = METE.find((x) => x.id === id);
  return m && m.fermate.some((f) => fermata(o, f)) ? m : null;
}

// ---------- linee e orari ----------

/**
 * I giorni da mostrare nelle Linee: oggi, il prossimo sabato e la prossima domenica (se l'orario li copre).
 * [{ data, etichetta: 'Oggi' | 'Sabato' | 'Domenica', servizio: 'Feriale scolastico' | ... | null (niente bus) }]
 */
export function giorniLinee(b, quando = new Date()) {
  const oggi = iso(adessoAprilia(quando));
  const g = new Date(`${oggi}T12:00:00Z`).getUTCDay();
  const voci = [{ data: oggi, etichetta: 'Oggi' }];
  if (g !== 6) voci.push({ data: piuGiorni(oggi, (6 - g + 7) % 7), etichetta: 'Sabato' });
  if (g !== 0) voci.push({ data: piuGiorni(oggi, (7 - g) % 7), etichetta: 'Domenica' });
  return voci.map((v) => {
    const o = orarioDel(b, v.data);
    if (!o) return null;
    const s = o.giorni[v.data] ?? [];
    return { ...v, servizio: s.length ? s.map((x) => o.servizi?.[x] ?? 'Orario').join(' · ') : null };
  }).filter(Boolean);
}

/** Le linee in una data: [{ id, nome, descrizione, colore, corse }] (corse = quante partono quel giorno, in tutti e due i versi). */
export function lineeDel(b, data) {
  const o = orarioDel(b, data);
  if (!o) return [];
  const conta = new Map();
  for (const c of corseDel(o, data)) conta.set(c.linea, (conta.get(c.linea) ?? 0) + 1);
  return o.linee.map((l) => ({ ...l, corse: conta.get(l.id) ?? 0 }));
}

/** I versi di una linea in una data: [{ verso, corse }] (le circolari ne hanno uno). In tutti i giorni dell'orario, se quel giorno non ha corse. */
export function versiDella(b, data, linea) {
  const o = orarioDel(b, data);
  if (!o) return [];
  const conta = new Map();
  const tutte = o.corse.filter((c) => c[0] === linea);
  for (const c of tutte) conta.set(o.capolinea[c[4]], 0);
  for (const c of corseDel(o, data)) if (c.linea === linea) conta.set(c.verso, conta.get(c.verso) + 1);
  return [...conta].map(([verso, corse]) => ({ verso, corse })).sort((x, y) => y.corse - x.corse || x.verso.localeCompare(y.verso));
}

/**
 * Avvisi per chi prende il bus, presi dalle notizie degli ultimi 3 giorni: scioperi e deviazioni di bus, Cotral, Astral.
 * [{ titolo, link, data }] al massimo 2.
 */
export function avvisiBus(storie, quando = new Date()) {
  const tema = /\b(bus|autobus|pullman|cotral|astral|trasporto pubblico|tpl|linea ap\s?\d|ap\d)\b/i;
  const fatto = /\b(sciopero|scioperi|deviazion\w*|sospes\w*|soppress\w*|modific\w+ (?:del|di|al)\w* (?:percors|orari)\w*|nuovi orari|cambi\w* (?:di )?percorso)\b/i;
  const da = quando.getTime() - 3 * 86400_000;
  const visti = new Set();
  return (storie ?? [])
    .filter((s) => s?.titolo && s.link && Date.parse(s.data) >= da && tema.test(s.titolo) && fatto.test(s.titolo))
    .sort((x, y) => Date.parse(y.data) - Date.parse(x.data))
    .filter((s) => { const k = s.titolo.toLowerCase().slice(0, 40); if (visti.has(k)) return false; visti.add(k); return true; })
    .slice(0, 2).map((s) => ({ titolo: s.titolo, link: s.link, data: s.data }));
}
