// Bus urbani di Aprilia (linee AP): logica degli orari, senza pagine. Dati in dati/bus.json (li scrive il raccoglitore dal GTFS di Astral).
// Regola: meglio niente che un orario sbagliato. Si usa solo l'orario che copre il giorno; senza, la scheda manda al sito di Astral.
// Gli orari sono quelli programmati, non in tempo reale (il tempo reale è solo sul sito di Astral).
import { adessoAprilia } from './farmacie.js';
import { piuGiorni } from './rifiuti.js';

export const SITO_ASTRAL = 'https://udr10.astralspa.it/';
export const MAX_FERMATE_SALVATE = 3;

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

/** Ultimo giorno coperto dagli orari (per dire "validi fino al ..."). */
export const validiFino = (b) => (busValidi(b) ? b.orari.map((o) => o.a).sort().at(-1) : null);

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

const lineaDi = (o, id) => o.linee.find((l) => l.id === id) ?? { id, nome: id, descrizione: '', colore: '#5B6B86' };

/** La fermata con quell'id (in un orario): { i, id, nome, lat, lon } o null. */
export function fermata(o, id) {
  const i = o?.fermate.findIndex((f) => f[0] === id) ?? -1;
  if (i < 0) return null;
  const [, nome, lat, lon] = o.fermate[i];
  return { i, id, nome, lat, lon };
}

/** Le corse di una data, con il loro percorso: [{ linea, servizio, percorso: [...], partenza, verso }]. */
export function corseDel(o, data) {
  const servizi = new Set(o?.giorni?.[data] ?? []);
  if (!servizi.size) return [];
  return o.corse.filter((c) => servizi.has(c[1])).map(([linea, servizio, p, partenza, v]) => ({ linea, servizio, percorso: o.percorsi[p], idPercorso: p, partenza, verso: o.capolinea[v] }));
}

/** Le linee che passano da una fermata (in ordine). */
export function lineeDellaFermata(o, idFermata) {
  const f = fermata(o, idFermata);
  if (!f) return [];
  const passa = new Set();
  o.corse.forEach((c) => { const p = o.percorsi[c[2]]; for (let k = 0; k < p.length - 2; k += 2) if (p[k] === f.i) { passa.add(c[0]); break; } });
  return o.linee.filter((l) => passa.has(l.id)).map((l) => l.id);
}

/**
 * I prossimi bus da una fermata: [{ linea, colore, verso, partenza (minuti di oggi), ora, attesa, arrivo (al capolinea) }].
 * Conta anche le corse di ieri dopo la mezzanotte. Non conta le corse che alla fermata finiscono (lì non si sale).
 */
export function prossimiBus(b, idFermata, quando = new Date(), quanti = 6) {
  const a = adessoAprilia(quando);
  const oggi = iso(a);
  const risultati = [];
  for (const [data, spost] of [[piuGiorni(oggi, -1), -1440], [oggi, 0], [piuGiorni(oggi, 1), 1440]]) {
    const o = orarioDel(b, data);
    const f = o && fermata(o, idFermata);
    if (!f) continue;
    for (const c of corseDel(o, data)) {
      const p = c.percorso;
      for (let k = 0; k < p.length - 2; k += 2) {
        if (p[k] !== f.i) continue;
        const quandoParte = c.partenza + p[k + 1] + spost; // minuti contati da mezzanotte di oggi
        if (quandoParte < a.minuti || quandoParte > a.minuti + 24 * 60) continue;
        const l = lineaDi(o, c.linea);
        risultati.push({ linea: c.linea, colore: l.colore, verso: c.verso, partenza: quandoParte, ora: ora(((quandoParte % 1440) + 1440) % 1440), attesa: quandoParte - a.minuti, arrivo: ora((c.partenza + p.at(-1) + spost + 1440) % 1440), domani: quandoParte >= 1440 });
      }
    }
  }
  // stessa linea, stesso verso e stesso minuto (corse doppie nel GTFS): una sola
  const visti = new Set();
  return risultati.sort((x, y) => x.partenza - y.partenza || x.linea.localeCompare(y.linea))
    .filter((r) => { const k = `${r.linea}|${r.verso}|${r.partenza}`; if (visti.has(k)) return false; visti.add(k); return true; })
    .slice(0, quanti);
}

const senzaAccenti = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Ricerca di una fermata per nome (anche con parole sparse: "via matteotti", "stazione"). */
export function cercaFermate(o, testo, quante = 12) {
  const parole = senzaAccenti(testo).split(/[^a-z0-9]+/).filter((w) => w && !['via', 'viale', 'piazza', 'di', 'del', 'della'].includes(w));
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

/** Le fermate più vicine a una posizione: [{ id, nome, metri }]. Solo entro 3 km (fuori Aprilia non serve). */
export function fermateVicine(o, posizione, quante = 5) {
  if (!o || !posizione) return [];
  return o.fermate.map(([id, nome, lat, lon]) => ({ id, nome, metri: metri(posizione, { lat, lon }) }))
    .filter((x) => x.metri <= 3000).sort((x, y) => x.metri - y.metri).slice(0, quante);
}

/** "350 m", "1,2 km". */
export const distanza = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

/** Le fermate salvate (la prima è "la mia fermata"); toccandone una diventa la prima. Al massimo 3. */
export function scegliFermata(salvate, id) {
  return [id, ...(salvate ?? []).filter((x) => x !== id)].slice(0, MAX_FERMATE_SALVATE);
}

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
  { gruppo: 'principali', id: 'campoleone', nome: 'Stazione di Campoleone', simbolo: 'treno', fermate: ['stazione-fs-campoleone', 'campoleone', 'campoleone-lanuvio'] },
  { gruppo: 'principali', id: 'centro', nome: 'Centro · Piazza Roma', simbolo: 'centro', fermate: ['piazza-roma'] },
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

/** La meta con quell'id: uno dei posti di METE, oppure una fermata qualsiasi ("fermata:<id>"). null se l'orario non la conosce. */
export function metaDi(o, id) {
  if (!o || !id) return null;
  if (id.startsWith('fermata:')) { const f = fermata(o, id.slice(8)); return f && { id, nome: f.nome, fermate: [f.id] }; }
  const m = METE.find((x) => x.id === id);
  return m && m.fermate.some((f) => fermata(o, f)) ? m : null;
}

/** I posti proposti partendo da una fermata (senza quello in cui si è già). */
export const metePer = (o, da) => METE.filter((m) => !m.fermate.includes(da) && m.fermate.some((f) => fermata(o, f)));

/**
 * I prossimi bus diretti (senza cambi) da una fermata a una di queste, nelle prossime 36 ore:
 * [{ linea, colore, verso, parte, arriva (minuti contati da mezzanotte di oggi), attesa, domani, da, a: { id, nome }, idPercorso, partenza }]
 * Si toglie un bus se ce n'è uno che parte dopo e arriva prima (o insieme): conviene quello.
 */
export function viaggi(b, da, verso, quando = new Date(), quanti = 4) {
  const a = adessoAprilia(quando);
  const oggi = iso(a);
  const tutti = [];
  for (const [data, spost] of [[piuGiorni(oggi, -1), -1440], [oggi, 0], [piuGiorni(oggi, 1), 1440]]) {
    const o = orarioDel(b, data);
    const f = o && fermata(o, da);
    if (!f) continue;
    const arrivi = new Set(verso.map((id) => fermata(o, id)?.i).filter((i) => i != null));
    for (const c of corseDel(o, data)) {
      const p = c.percorso;
      let su = null;
      for (let k = 0; k < p.length; k += 2) {
        if (p[k] === f.i) su = k;
        else if (su != null && arrivi.has(p[k])) {
          const parte = c.partenza + p[su + 1] + spost, arriva = c.partenza + p[k + 1] + spost;
          if (parte >= a.minuti && parte <= a.minuti + 36 * 60) {
            const l = lineaDi(o, c.linea);
            tutti.push({ linea: c.linea, colore: l.colore, verso: c.verso, parte, arriva, attesa: parte - a.minuti, domani: parte >= 1440, da: { id: f.id, nome: f.nome }, a: { id: o.fermate[p[k]][0], nome: o.fermate[p[k]][1] }, partenza: c.partenza, data });
          }
          break;
        }
      }
    }
  }
  tutti.sort((x, y) => x.parte - y.parte || x.arriva - y.arriva);
  const utili = [];
  let migliore = Infinity;
  for (let i = tutti.length - 1; i >= 0; i--) if (tutti[i].arriva < migliore) { migliore = tutti[i].arriva; utili.unshift(tutti[i]); }
  return utili.slice(0, quanti);
}

/** Se dalla propria fermata non c'è un bus diretto: la fermata più vicina (entro 700 m) da cui c'è. { fermata, metri, viaggi } o null. */
export function altraPartenza(b, o, da, verso, quando = new Date()) {
  const f = fermata(o, da);
  if (!f) return null;
  for (const v of fermateVicine(o, f, 12)) {
    if (v.id === da || v.metri > 700 || verso.includes(v.id)) continue;
    const cammino = Math.ceil((v.metri * 1.25) / 75); // il tempo di arrivarci: i bus che partono prima non servono
    const r = viaggi(b, v.id, verso, quando).filter((x) => x.attesa >= cammino);
    if (r.length) return { fermata: v, metri: v.metri, viaggi: r };
  }
  return null;
}

/** Quanto è lontana la meta in linea d'aria (metri) e i minuti a piedi, se è vicina (entro 700 m). */
export function aPiedi(o, da, verso) {
  const f = fermata(o, da);
  if (!f) return null;
  const d = Math.min(...verso.map((id) => fermata(o, id)).filter(Boolean).map((x) => metri(f, x)));
  return d <= 700 ? { metri: d, minuti: Math.max(1, Math.round(d * 1.25 / 75)) } : null; // 1,25: le strade non vanno in linea retta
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
 * Quadro orario di una linea in un verso: le fermate (principali o tutte) e le corse del giorno.
 * { fermate: [{ id, nome }], corse: [{ partenza, orari: [minuti | null] }], prossima: indice della prima corsa non ancora partita (oggi) }
 * Fermate principali: capolinea, nodi (fermate dove passano almeno 4 linee, a 2 minuti o più dalla precedente) e almeno una ogni 5 minuti di viaggio.
 */
export function quadroOrario(b, data, linea, verso, { tutte = false, quando = new Date(), includi = [] } = {}) {
  const o = orarioDel(b, data);
  if (!o) return null;
  const delVerso = (c) => c.linea === linea && c.verso === verso;
  const corse = corseDel(o, data).filter(delVerso).sort((x, y) => x.partenza - y.partenza);
  // il percorso più usato dà l'ordine delle fermate (anche nei giorni senza corse: si guarda tutto l'orario)
  const usi = new Map();
  for (const c of o.corse) if (c[0] === linea && o.capolinea[c[4]] === verso) usi.set(c[2], (usi.get(c[2]) ?? 0) + 1);
  const principale = [...usi].sort((x, y) => y[1] - x[1])[0]?.[0];
  if (principale == null) return null;
  const p = o.percorsi[principale];
  const passaggi = new Map(); // fermata → quante linee
  o.corse.forEach((c) => { const q = o.percorsi[c[2]]; for (let k = 0; k < q.length; k += 2) { if (!passaggi.has(q[k])) passaggi.set(q[k], new Set()); passaggi.get(q[k]).add(c[0]); } });
  const scelte = [];
  let ultimo = -Infinity;
  for (let k = 0; k < p.length; k += 2) {
    const primo = k === 0, fine = k === p.length - 2;
    const nodo = (passaggi.get(p[k])?.size ?? 0) >= 4;
    // un nodo a meno di 2 minuti dalla fermata precedente non aggiunge niente (es. due fermate della stessa piazza)
    if (tutte || primo || fine || includi.includes(o.fermate[p[k]][0]) || (nodo && p[k + 1] - ultimo >= 2) || p[k + 1] - ultimo >= 5) { scelte.push(k); ultimo = p[k + 1]; }
  }
  // una fermata principale troppo vicina al capolinea finale (meno di 2 minuti) si toglie: resta il capolinea
  if (!tutte && scelte.length > 2 && p[scelte.at(-1) + 1] - p[scelte.at(-2) + 1] < 2 && !((passaggi.get(p[scelte.at(-2)])?.size ?? 0) >= 4) && !includi.includes(o.fermate[p[scelte.at(-2)]][0])) scelte.splice(-2, 1);
  const fermate = scelte.map((k) => ({ id: o.fermate[p[k]][0], nome: o.fermate[p[k]][1], i: p[k] }));
  const righe = corse.map((c) => ({
    partenza: c.partenza,
    orari: fermate.map((f) => { for (let k = 0; k < c.percorso.length; k += 2) if (c.percorso[k] === f.i) return c.partenza + c.percorso[k + 1]; return null; })
  }));
  const a = adessoAprilia(quando);
  const prossima = iso(a) === data ? righe.findIndex((r) => Math.max(...r.orari.filter((x) => x != null)) >= a.minuti) : 0;
  return { fermate: fermate.map(({ id, nome }) => ({ id, nome })), corse: righe, prossima: prossima < 0 ? righe.length : prossima };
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
