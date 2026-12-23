// Trasporti di Aprilia: logica degli orari, senza pagine. Tre reti, scritte dal raccoglitore dalle fonti ufficiali: bus urbani AP
// (dati/bus.json, Astral), bus Cotral (dati/cotral.json) e treni (dati/treni.json, Trenitalia). Qui diventano una rete sola.
// Regola: meglio niente che un orario sbagliato. Di ogni rete si usa solo l'orario che copre il giorno; se manca, quella rete non si propone.
// Gli orari sono quelli programmati, non in tempo reale (i ritardi sono solo sui siti di Astral, Cotral e Trenitalia).
export const SITO_ASTRAL = 'https://udr10.astralspa.it/';

/** Il file è usabile? (forma giusta e almeno un orario) */
export function busValidi(b) {
  return !!(b && Array.isArray(b.orari) && b.orari.length && b.orari.every((o) => o && o.da && o.a && o.giorni && Array.isArray(o.corse) && Array.isArray(o.percorsi) && Array.isArray(o.fermate)));
}

/** Le tre reti insieme, dai file (quelli mancanti o non validi si saltano): { aggiornato, reti: { urbani, cotral, treni } } o null se non ce n'è nessuna. */
export function unisciReti(file) {
  const reti = Object.fromEntries(Object.entries(file).filter(([, f]) => busValidi(f)));
  return Object.keys(reti).length ? { reti } : null;
}

const orarioDellaRete = (f, data) => f?.orari.find((o) => data >= o.da && data <= o.a && data in o.giorni) ?? null;
/** L'orario dei soli bus urbani in una data, o null. */
export const urbaniDel = (b, data) => orarioDellaRete(b?.reti?.urbani, data);

const pronti = new WeakMap(); // reti → (data → orario unito): unire costa, e la stessa giornata serve a ogni ridisegno
/**
 * L'orario che vale in una data ('AAAA-MM-GG') con tutte le reti unite, o null. Stessa forma dei file, più:
 * reti = [rete di ogni fermata], linee[].rete, mete = [{ nome, capolinea, corse, fermate }] (i comuni fuori Aprilia).
 */
export function orarioDel(b, data) {
  if (!b?.reti) return null;
  if (!pronti.has(b)) pronti.set(b, new Map());
  const fatti = pronti.get(b);
  if (!fatti.has(data)) fatti.set(data, unisciOrari(Object.entries(b.reti).map(([rete, f]) => [rete, orarioDellaRete(f, data)]).filter(([, o]) => o), data));
  return fatti.get(data);
}

function unisciOrari(pezzi, data) {
  if (!pezzi.length) return null;
  const u = { giorni: { [data]: [] }, linee: [], fermate: [], reti: [], percorsi: [], pali: [], paliPercorsi: [], capolinea: [], corse: [], mete: [] };
  for (const [rete, o] of pezzi) {
    const f0 = u.fermate.length, p0 = u.percorsi.length, l0 = u.pali.length, c0 = u.capolinea.length;
    const servizi = new Set(o.giorni[data]);
    u.giorni[data].push(...[...servizi].map((s) => `${rete}:${s}`));
    u.linee.push(...o.linee.map((l) => ({ ...l, rete })));
    u.fermate.push(...o.fermate);
    u.reti.push(...o.fermate.map(() => rete));
    u.percorsi.push(...o.percorsi.map((p) => p.map((x, k) => (k % 2 ? x : x + f0))));
    u.pali.push(...(o.pali ?? []));
    u.paliPercorsi.push(...o.percorsi.map((_, k) => o.paliPercorsi?.[k]?.map((x) => x + l0) ?? null));
    u.capolinea.push(...o.capolinea);
    for (const [linea, s, p, partenza, v] of o.corse) if (servizi.has(s)) u.corse.push([linea, `${rete}:${s}`, p + p0, partenza, v + c0]);
    for (const m of o.mete ?? []) {
      const gia = u.mete.find((x) => x.nome === m.nome);
      const fermate = m.fermate.map((i) => i + f0);
      if (!gia) u.mete.push({ ...m, fermate });
      // un capolinea vale più di una fermata qualsiasi dello stesso comune
      else if (gia.capolinea === m.capolinea) { gia.fermate.push(...fermate); gia.corse += m.corse; }
      else if (m.capolinea) Object.assign(gia, { capolinea: true, fermate, corse: gia.corse + m.corse });
    }
  }
  return u;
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

const COMUNE_IN_FONDO = /^(.*) \(([^()]+)\)$/;
const comuneDi = (o, nome) => { const m = nome.match(COMUNE_IN_FONDO); return m && o.mete?.some((c) => c.nome === m[2]) ? m : null; };
/** "Via Toscanini Via Cagliari" → "Via Toscanini, angolo Via Cagliari": due strade di seguito sono un incrocio. */
const incrocio = (nome) => nome.replace(/^((?:via|viale|piazza|largo|corso) .+?) (via|viale|piazza|largo|corso) (?=\S)/i, (_, prima, strada) => `${prima}, angolo ${strada[0].toUpperCase()}${strada.slice(1).toLowerCase()} `);
/** Le stazioni di Aprilia hanno un nome diverso in ogni rete ("Stazione FS", "Stazione Aprilia"): se ne usa uno solo. */
const stazione = (nome) => nome.replace(/^Stazione(?: FS)?(?: (Aprilia|Campoleone|Campo di Carne))?$/i, (_, dove) => `Stazione di ${dove ?? 'Aprilia'}`);
/** Nome di una fermata da leggere: stazioni e incroci chiari e, fuori Aprilia, il comune davanti: "Terminal Bus (Latina)" → "Latina, Terminal Bus". */
export const nomeChiaro = (o, nome) => { const m = comuneDi(o, nome); return m ? `${m[2]}, ${incrocio(m[1])}` : stazione(incrocio(nome)); };

const STAZIONE = { lat: 41.592, lon: 12.6416 }, TERRITORIO = 9000; // metri dalla stazione di Aprilia
/** La fermata (indice) è ad Aprilia? Solo lì si conoscono tutte le corse: fuori, nei file ci sono solo quelle che passano da Aprilia. */
export const adAprilia = (o, i) => o.reti?.[i] === 'urbani' || (metri(STAZIONE, punto(o.fermate[i])) < TERRITORIO && !comuneDi(o, o.fermate[i][1]));

const PAROLE_VUOTE = ['via', 'viale', 'piazza', 'di', 'del', 'della', 'dei', 'delle'];
/** Ricerca di una fermata per nome (anche con parole sparse: "via matteotti", "stazione"), prima quelle di Aprilia. */
export function cercaFermate(o, testo, quante = 12) {
  const parole = senzaAccenti(testo).split(/[^a-z0-9]+/).filter((w) => w && !PAROLE_VUOTE.includes(w));
  if (!o || !parole.length) return [];
  return o.fermate.map((f, i) => ({ f, i, n: senzaAccenti(f[1]), qui: adAprilia(o, i) }))
    .filter((x) => parole.every((w) => x.n.includes(w)))
    .sort((x, y) => y.qui - x.qui || x.n.indexOf(parole[0]) - y.n.indexOf(parole[0]) || x.n.localeCompare(y.n))
    // la stessa fermata usata da due reti (bus urbani e Cotral) si mostra una volta sola
    .filter((x, k, tutte) => !tutte.slice(0, k).some((y) => y.n === x.n && metri(punto(y.f), punto(x.f)) < 400))
    .slice(0, quante).map((x) => ({ id: x.f[0], nome: nomeChiaro(o, x.f[1]), qui: x.qui }));
}
const punto = ([, , lat, lon]) => ({ lat, lon });

/** Distanza in metri (va bene per pochi chilometri). */
export function metri(a, b) {
  return Math.round(Math.hypot((a.lat - b.lat) * 111_195, (a.lon - b.lon) * 111_195 * Math.cos((a.lat * Math.PI) / 180)));
}

/** "350 m", "1,2 km". */
export const distanza = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

// ---------- dove vuoi andare ----------

/** I gruppi di mete, nell'ordine in cui si mostrano (i principali a tasti grandi, gli altri a elenco). */
export const GRUPPI_METE = [
  { id: 'principali', nome: 'I posti più cercati' },
  { id: 'salute', nome: 'Salute' },
  { id: 'servizi', nome: 'Uffici, spesa e tempo libero' },
  { id: 'treni', nome: 'Altre stazioni' },
  { id: 'scuole', nome: 'Scuole' },
  { id: 'zone', nome: 'Quartieri e vie' },
  { id: 'frazioni', nome: 'Frazioni e campagna' },
  { id: 'ardea', nome: 'Mare e Ardea' },
  { id: 'lavoro', nome: 'Zone di lavoro' }
];

/** I posti tra cui scegliere: ognuno vale per una o più fermate (id di dati/bus.json, cotral.json e treni.json). Si mostrano solo quelli che l'orario del giorno conosce. */
export const METE = [
  // I posti più cercati: sono i tasti grandi della prima pagina
  { gruppo: 'principali', id: 'stazione', nome: 'Stazione di Aprilia', breve: 'Stazione', simbolo: 'treno', fermate: ['stazione-fs', 'cotral-stazione-fs', 'treno-aprilia'] },
  { gruppo: 'principali', id: 'centro', nome: 'Centro e Municipio (Piazza Roma)', breve: 'Centro', simbolo: 'centro', fermate: ['piazza-roma'] },
  { gruppo: 'principali', id: 'ospedale', nome: 'Ospedale Città di Aprilia', breve: 'Ospedale', simbolo: 'salute', punto: [41.5876, 12.6485], fermate: ['via-de-gasperi', 'piazza-repubblica'] },
  { gruppo: 'principali', id: 'poliambulatorio', nome: 'Poliambulatorio ASL e guardia medica (Via Giustiniano)', breve: 'ASL e guardia medica', simbolo: 'medico', fermate: ['via-aldo-moro'] },
  { gruppo: 'principali', id: 'comune', nome: 'Uffici comunali (Piazza dei Bersaglieri)', breve: 'Uffici comunali', simbolo: 'comune', punto: [41.5888, 12.6513], fermate: ['via-de-gasperi', 'cotral-via-de-gasperi'] },
  { gruppo: 'principali', id: 'cimitero', nome: 'Cimitero', simbolo: 'cimitero', fermate: ['via-cattaneo-cimitero', 'cotral-via-cattaneo-cimitero'] },
  // Salute
  { gruppo: 'salute', id: 'villa-silvana', nome: 'Casa di cura Villa Silvana', fermate: ['casa-di-cura-villa-silvana'] },
  { gruppo: 'salute', id: 'ospedale-castelli', nome: 'Ospedale dei Castelli (Ariccia)', fermate: ['cotral-ospedale-dei-castelli-ariccia'] },
  { gruppo: 'salute', id: 'ospedale-latina', nome: 'Ospedale di Latina (Santa Maria Goretti)', fermate: ['cotral-viale-marconi-ospedale-latina', 'cotral-viale-marconi-ospedale-ist-marconi-latina'] },
  { gruppo: 'salute', id: 'ospedale-anzio', nome: 'Ospedale di Anzio', fermate: ['cotral-ospedale-anzio'] },
  // Uffici, spesa e tempo libero
  { gruppo: 'servizi', id: 'posta', nome: 'Ufficio postale del centro', punto: [41.5946, 12.6492], fermate: ['piazza-roma'] },
  { gruppo: 'servizi', id: 'mercato', nome: 'Mercato del sabato (Via La Malfa)', fermate: ['piazza-mostardas-uffici-comunali'] },
  { gruppo: 'servizi', id: 'aprilia2', nome: 'Centro commerciale Aprilia2', punto: [41.5935, 12.6283], raggio: 1300, fermate: ['via-della-valletta-3', 'stazione-fs'] },
  { gruppo: 'servizi', id: 'aprilia1', nome: 'Parco commerciale Aprilia1', punto: [41.5819, 12.6515], raggio: 900, fermate: ['via-p-mascagni-via-mozart'] },
  { gruppo: 'servizi', id: 'piscina', nome: 'Piscina comunale', fermate: ['piazza-mostardas-uffici-comunali'] },
  // Altre stazioni
  { gruppo: 'treni', id: 'campoleone', nome: 'Stazione di Campoleone', fermate: ['stazione-fs-campoleone', 'treno-campoleone'] },
  { gruppo: 'treni', id: 'campo-di-carne', nome: 'Campo di Carne', fermate: ['campo-di-carne-fs', 'treno-campo-di-carne'] },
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
  { gruppo: 'ardea', id: 'tor-san-lorenzo', nome: 'Tor San Lorenzo', fermate: ['tor-san-lorenzo-ardea', 'lungomare-tor-san-lorenzo'] },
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
  const neiDueSensi = o.paliPercorsi.some((pali, p) => pali?.some((x, j) => j > 0 && x === mio && o.percorsi[p][(j - 1) * 2] === prossima));
  if (neiDueSensi) return null;
  const nome = (i) => o.fermate[i][1];
  for (let j = k + 1; j <= k + 6 && j * 2 < corsa.percorso.length; j++) if (parolaStrada(nome(f(j))) !== parolaStrada(nome(f(k)))) return nomeStrada(nome(f(j)));
  return nome(prossima);
}

/** Un posto di METE si può usare se l'orario conosce almeno una delle sue fermate. punto = dov'è davvero, quando la fermata non è davanti; raggio = fin dove cercare le fermate. */
export const metaNota = (o, m) => m.fermate.some((f) => fermata(o, f));

const idComune = (nome) => `comune:${senzaAccenti(nome).replace(/[^a-z0-9]+/g, '-')}`;
/** I comuni fuori Aprilia che si raggiungono, dai più serviti: [{ id, nome }]. Cambiano da soli con le corse. */
export const comuniDi = (o) => [...(o?.mete ?? [])].sort((x, y) => y.corse - x.corse || x.nome.localeCompare(y.nome)).map(({ nome }) => ({ id: idComune(nome), nome }));

/** Ricerca di un posto per nome: prima i comuni e i posti di METE, poi le fermate con altri nomi. [{ id, nome }] con id adatti a metaDi. */
export function cercaPosti(o, testo, quanti = 12) {
  const parole = senzaAccenti(testo).split(/[^a-z0-9]+/).filter((w) => w && !PAROLE_VUOTE.includes(w));
  if (!o || !parole.length) return [];
  const mete = METE.filter((m) => metaNota(o, m) && parole.every((w) => senzaAccenti(m.nome).includes(w))).map(({ id, nome }) => ({ id, nome }));
  const fermate = cercaFermate(o, testo, quanti).filter((f) => !mete.some((m) => m.nome === f.nome)).map((f) => ({ id: `fermata:${f.id}`, nome: f.nome }));
  const comuni = comuniDi(o).filter((c) => parole.every((w) => senzaAccenti(c.nome).includes(w)));
  return [...comuni, ...mete, ...fermate].slice(0, quanti);
}

/**
 * La meta con quell'id: uno dei posti di METE, una fermata qualsiasi ("fermata:<id>") o un comune ("comune:roma"). null se l'orario non la conosce.
 * arrivi: vero se le fermate del comune sono arrivi diversi tra cui scegliere (Roma Termini, Laurentina...).
 */
export function metaDi(o, id) {
  if (!o || !id) return null;
  if (id.startsWith('fermata:')) { const f = fermata(o, id.slice(8)); return f && { id, nome: nomeChiaro(o, f.nome), fermate: [f.id] }; }
  if (id.startsWith('comune:')) { const c = o.mete?.find((x) => idComune(x.nome) === id); return c ? { id, nome: c.nome, arrivi: c.capolinea && c.fermate.length > 1, fermate: c.fermate.map((i) => o.fermate[i][0]) } : null; }
  const m = METE.find((x) => x.id === id);
  return m && metaNota(o, m) ? m : null;
}

// ---------- avvisi ----------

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
