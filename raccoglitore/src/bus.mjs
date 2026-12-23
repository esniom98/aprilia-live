// Orari dei bus urbani di Aprilia (linee AP), letti dal GTFS ufficiale di Astral per l'Unità di Rete 10 Litorale Sud.
// GTFS = il formato standard degli orari (lo stesso di Google Maps): uno zip con file di testo (linee, fermate, corse, orari).
// Astral lo pubblica nel suo repository pubblico github.com/astral-spa/UDR10 e lo cambia spesso (circa ogni due settimane):
// ogni zip vale dalla data di avvio dei suoi calendari, finché non arriva uno zip con una data di avvio successiva
// (la stessa regola del sito udr10.astralspa.it). Il programma trova da solo gli zip nuovi: nessuna manutenzione a mano.
// Di ogni zip si tengono solo le linee AP, i giorni da ieri a 60 giorni avanti e quello che serve all'app; tutto si controlla
// prima di essere accettato: se qualcosa non torna l'orario NON si aggiorna e l'app non mostra mai una corsa inventata.
import { inflateRawSync } from 'node:zlib';
import { USER_AGENT } from './immagini.mjs';

export const REPO = 'astral-spa/UDR10';
export const FONTE = { nome: 'Astral · Unità di Rete 10 Litorale Sud', link: 'https://udr10.astralspa.it/' };
export const TEMPO_REALE = 'https://udr10.astralspa.it/'; // ritardi e posizione dei bus: solo sul sito di Astral (nessun permesso di riuso)
export const GIORNI_AVANTI = 60;
const PREFISSO_LINEE = /^AP/i;

// Il nome del calendario finisce con un codice (README del repository di Astral)
export const NOMI_SERVIZI = {
  10: 'Feriale scolastico', 11: 'Feriale non scolastico', 12: 'Feriale ridotto', 20: 'Sabato scolastico',
  21: 'Sabato non scolastico', 30: 'Festivo', 42: 'Orario ridotto (24 e 31 dicembre)'
};

// ---------- zip e testo ----------

/** Legge uno zip (solo i file che servono): { 'stops.txt': Buffer, ... }. Niente librerie: zip "store" e "deflate". */
export function leggiZip(buf, servono = null) {
  const b = Buffer.from(buf);
  let fine = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (b.readUInt32LE(i) === 0x06054b50) { fine = i; break; }
  if (fine < 0) throw new Error('non è uno zip');
  const quanti = b.readUInt16LE(fine + 10);
  let p = b.readUInt32LE(fine + 16);
  const file = {};
  for (let k = 0; k < quanti; k++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('zip rovinato');
    const metodo = b.readUInt16LE(p + 10), compresso = b.readUInt32LE(p + 20);
    const lNome = b.readUInt16LE(p + 28), lExtra = b.readUInt16LE(p + 30), lNota = b.readUInt16LE(p + 32), locale = b.readUInt32LE(p + 42);
    const nome = b.toString('utf8', p + 46, p + 46 + lNome).split('/').pop();
    p += 46 + lNome + lExtra + lNota;
    if (servono && !servono.includes(nome)) continue;
    const inizio = locale + 30 + b.readUInt16LE(locale + 26) + b.readUInt16LE(locale + 28);
    const dati = b.subarray(inizio, inizio + compresso);
    if (metodo === 0) file[nome] = Buffer.from(dati);
    else if (metodo === 8) file[nome] = inflateRawSync(dati);
    else throw new Error(`zip con compressione non gestita (${metodo})`);
  }
  return file;
}

/** CSV del GTFS (virgole, campi tra virgolette, BOM iniziale) → array di oggetti. */
export function leggiCsv(testo) {
  const t = String(testo ?? '').replace(/^\uFEFF/, '');
  const righe = [];
  let campo = '', riga = [], virgolette = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (virgolette) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else virgolette = false; } else campo += c;
    } else if (c === '"') virgolette = true;
    else if (c === ',') { riga.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      riga.push(campo); campo = '';
      if (riga.length > 1 || riga[0] !== '') righe.push(riga);
      riga = [];
    } else campo += c;
  }
  if (campo !== '' || riga.length) { riga.push(campo); righe.push(riga); }
  const [testa, ...resto] = righe;
  if (!testa) return [];
  const chiavi = testa.map((x) => x.trim());
  return resto.map((r) => Object.fromEntries(chiavi.map((k, i) => [k, (r[i] ?? '').trim()])));
}

// ---------- date e calendari ----------

const isoDaGtfs = (s) => /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null;
export const piuGiorni = (data, n) => new Date(Date.parse(`${data}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const giornoSettimana = (data) => new Date(`${data}T12:00:00Z`).getUTCDay();
const CAMPI_GIORNI = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** Calendari del GTFS: per ogni data, i calendari (service_id) attivi. calendar.txt + eccezioni di calendar_dates.txt. */
export function calendari(calendar, calendarDates) {
  const base = (calendar ?? []).map((c) => ({ id: c.service_id, da: isoDaGtfs(c.start_date), a: isoDaGtfs(c.end_date), giorni: CAMPI_GIORNI.map((g) => c[g] === '1') }));
  const aggiunti = new Map(), tolti = new Map();
  for (const e of calendarDates ?? []) {
    const d = isoDaGtfs(e.date);
    if (!d) continue;
    const m = e.exception_type === '1' ? aggiunti : e.exception_type === '2' ? tolti : null;
    if (!m) continue;
    if (!m.has(d)) m.set(d, new Set());
    m.get(d).add(e.service_id);
  }
  const date = [...base.flatMap((c) => [c.da, c.a]), ...aggiunti.keys()].filter(Boolean).sort();
  const inizio = date[0] ?? null, fine = date.at(-1) ?? null;
  const attivi = (data) => {
    const s = new Set();
    for (const c of base) if (c.da && c.a && data >= c.da && data <= c.a && c.giorni[giornoSettimana(data)]) s.add(c.id);
    for (const id of aggiunti.get(data) ?? []) s.add(id);
    for (const id of tolti.get(data) ?? []) s.delete(id);
    return s;
  };
  return { inizio, fine, attivi };
}

/** Il codice corto del calendario ("udr10_10" → "10"). */
export const codiceServizio = (id) => (/(\d+)$/.exec(id)?.[1] ?? id);

/** Nome del calendario per l'app: dal codice, altrimenti dai giorni in cui vale. */
export function nomeServizio(id, giorniSettimana = []) {
  const c = codiceServizio(id);
  if (NOMI_SERVIZI[c]) return NOMI_SERVIZI[c];
  const g = new Set(giorniSettimana);
  if (g.size === 1 && g.has(0)) return 'Festivo';
  if (g.size === 1 && g.has(6)) return 'Sabato';
  if (g.size && [...g].every((x) => x >= 1 && x <= 5)) return 'Feriale';
  return 'Orario speciale';
}

// ---------- nomi ----------

const MINUSCOLE = new Set(['di', 'del', 'della', 'delle', 'dei', 'degli', 'da', 'e', 'a', 'in', 'via', 'viale', 'piazza', 'corso', 'largo', 'lungomare']);
/** "CASA DI CURA VILLA SILVANA (APRILIA)" → "Casa di Cura Villa Silvana"; "VIA TAORMINA (COMUNE DI ARDEA)" → "Via Taormina (Ardea)". */
export function nomeCapolinea(s) {
  let t = String(s ?? '').trim().replace(/\s*\((?:comune di\s+)?aprilia\)\s*$/i, '').replace(/\((?:comune di\s+)/i, '(');
  if (t === t.toUpperCase()) {
    t = t.toLowerCase().split(/(\s+|\(|\))/).map((w, i) => (!w.trim() || (i > 0 && MINUSCOLE.has(w) && !['via', 'viale', 'piazza', 'corso', 'largo'].includes(w))) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join('');
    t = t.replace(/\bFs\b/g, 'FS');
  }
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const titolo = (s) => s.toLowerCase().replace(/(^|[\s.])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
/** "APRILIA/via Giacomo Matteotti" → "Via Giacomo Matteotti"; "ARDEA/Tor San Lorenzo" → "Tor San Lorenzo (Ardea)". */
export function nomeFermata(s) {
  const t = String(s ?? '').trim();
  const m = /^([^/]+)\/(.+)$/.exec(t);
  if (!m) return nomeCapolinea(t);
  const comune = m[1].trim(), resto = m[2].trim();
  const bello = resto.charAt(0).toUpperCase() + resto.slice(1);
  return /^aprilia$/i.test(comune) ? bello : `${bello} (${titolo(comune)})`;
}

/** Chiave stabile di una fermata per l'app (resta uguale tra un GTFS e l'altro se il nome non cambia). */
export const chiaveFermata = (nome) => nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const metri = (a, b) => Math.hypot((a.lat - b.lat) * 111_195, (a.lon - b.lon) * 111_195 * Math.cos((a.lat * Math.PI) / 180));
const paroleForti = (s) => new Set(String(s).toLowerCase().split(/[^a-zà-ù0-9]+/).filter((w) => w.length >= 5));

/**
 * Unisce le fermate dello stesso posto: stesso nome entro 400 metri (i due lati della strada), e i capolinea scritti
 * senza comune ("Stazione FS Aprilia") alla fermata vicina con una parola in comune ("APRILIA/stazione FS") o entro 50 metri.
 * Restituisce { gruppi: [{ id, nome, lat, lon }], diGtfs: Map(stop_id → indice del gruppo) }.
 */
export function raggruppaFermate(fermate) {
  const conComune = fermate.filter((f) => f.stop_name.includes('/'));
  const senza = fermate.filter((f) => !f.stop_name.includes('/'));
  const gruppi = [], diGtfs = new Map();
  const punto = (f) => ({ lat: Number(f.stop_lat), lon: Number(f.stop_lon) });
  for (const f of conComune) {
    const nome = nomeFermata(f.stop_name);
    const p = punto(f);
    let g = gruppi.findIndex((x) => x.nome === nome && metri(x, p) < 400);
    if (g < 0) { g = gruppi.length; gruppi.push({ nome, ...p, n: 0 }); }
    gruppi[g].n++;
    diGtfs.set(f.stop_id, g);
  }
  for (const f of senza) {
    const p = punto(f), nome = nomeFermata(f.stop_name), forti = paroleForti(f.stop_name);
    let migliore = -1, dist = Infinity;
    gruppi.forEach((x, i) => {
      const d = metri(x, p);
      const legato = d < 50 || (d < 250 && [...paroleForti(x.nome)].some((w) => forti.has(w)));
      if (legato && d < dist) { migliore = i; dist = d; }
    });
    if (migliore < 0) { migliore = gruppi.findIndex((x) => x.nome === nome && metri(x, p) < 400); }
    if (migliore < 0) { migliore = gruppi.length; gruppi.push({ nome, ...p, n: 0 }); }
    gruppi[migliore].n++;
    diGtfs.set(f.stop_id, migliore);
  }
  // id unici (due posti lontani con lo stesso nome prendono "-2")
  const visti = new Map();
  for (const g of gruppi) {
    const base = chiaveFermata(g.nome) || 'fermata';
    const k = visti.get(base) ?? 0;
    visti.set(base, k + 1);
    g.id = k ? `${base}-${k + 1}` : base;
  }
  return { gruppi, diGtfs };
}

const minuti = (s) => { const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(s ?? '').trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

// ---------- da un GTFS all'orario dell'app ----------

/**
 * Dai file di un GTFS (già letti come testo) prepara l'orario delle linee di Aprilia tra le date da e a (comprese).
 * config = { linee: { AP4: { colore, descrizione, nome } }, ordine: [...] } (dati/config/linee-bus.json).
 * Lancia un errore con la spiegazione se qualcosa non torna.
 */
export function orarioAprilia(testi, { da, a, config = {}, nomeZip = '', minimoCorse = 20 }) {
  for (const f of ['routes.txt', 'trips.txt', 'stop_times.txt', 'stops.txt']) if (!testi[f]) throw new Error(`manca ${f}`);
  const routes = leggiCsv(testi['routes.txt']);
  const nostre = new Map(routes.filter((r) => PREFISSO_LINEE.test(r.route_short_name)).map((r) => [r.route_id, r]));
  if (nostre.size < 3) throw new Error(`trovate solo ${nostre.size} linee AP`);
  const cal = calendari(leggiCsv(testi['calendar.txt'] ?? ''), leggiCsv(testi['calendar_dates.txt'] ?? ''));

  // giorni: data → codici dei calendari attivi (solo quelli usati dalle linee AP)
  const trips = leggiCsv(testi['trips.txt']).filter((t) => nostre.has(t.route_id));
  const usati = new Set(trips.map((t) => t.service_id));
  const giorni = {}, giorniDiServizio = new Map();
  for (let d = da; d <= a; d = piuGiorni(d, 1)) {
    const attivi = [...cal.attivi(d)].filter((s) => usati.has(s));
    giorni[d] = attivi.map(codiceServizio);
    for (const s of attivi) { if (!giorniDiServizio.has(s)) giorniDiServizio.set(s, new Set()); giorniDiServizio.get(s).add(giornoSettimana(d)); }
  }
  if (!Object.values(giorni).some((x) => x.length)) throw new Error(`nessuna corsa tra ${da} e ${a}`);
  const servizi = {};
  for (const [s, g] of giorniDiServizio) servizi[codiceServizio(s)] = nomeServizio(s, [...g]);

  // fermate toccate dalle linee AP
  const perCorsa = new Map(trips.map((t) => [t.trip_id, []]));
  for (const r of leggiCsv(testi['stop_times.txt'])) perCorsa.get(r.trip_id)?.push(r);
  const usate = new Set([...perCorsa.values()].flat().map((r) => r.stop_id));
  const stops = leggiCsv(testi['stops.txt']).filter((s) => usate.has(s.stop_id));
  if (stops.length < usate.size) throw new Error(`${usate.size - stops.length} fermate senza nome o posizione`);
  if (stops.some((s) => !Number.isFinite(Number(s.stop_lat)) || !Number(s.stop_lat))) throw new Error('fermate senza posizione');
  const { gruppi, diGtfs } = raggruppaFermate(stops);

  // percorsi (sequenza di fermate con i minuti dalla partenza) e corse
  // pali: la posizione esatta di ogni fermata (i due lati della strada sono due pali diversi della stessa fermata)
  const posizioni = new Map(leggiCsv(testi['stops.txt']).map((f) => [f.stop_id, [Math.round(Number(f.stop_lat) * 1e5) / 1e5, Math.round(Number(f.stop_lon) * 1e5) / 1e5]]));
  const pali = [], indicePali = new Map(), paliPercorsi = [];
  const idPalo = (stop) => { if (!indicePali.has(stop)) { indicePali.set(stop, pali.length); pali.push(posizioni.get(stop)); } return indicePali.get(stop); };
  const percorsi = [], chiaviPercorsi = new Map(), capolinea = [], corse = [];
  const idCapolinea = (s) => { let i = capolinea.indexOf(s); if (i < 0) { i = capolinea.length; capolinea.push(s); } return i; };
  for (const t of trips) {
    const righe = perCorsa.get(t.trip_id).sort((x, y) => Number(x.stop_sequence) - Number(y.stop_sequence));
    if (righe.length < 2) continue;
    if (!servizi[codiceServizio(t.service_id)]) continue; // calendario che non vale nei giorni tenuti
    const partenza = minuti(righe[0].departure_time || righe[0].arrival_time);
    if (partenza == null) throw new Error(`corsa ${t.trip_id}: orario di partenza non valido`);
    const passi = [], suoiPali = [];
    let prima = partenza;
    for (const r of righe) {
      const m = minuti(r.departure_time || r.arrival_time);
      if (m == null || m < prima || m - partenza > 300) throw new Error(`corsa ${t.trip_id}: orari non in ordine`);
      prima = m;
      const g = diGtfs.get(r.stop_id);
      if (passi.length && passi.at(-2) === g) continue; // due fermate dello stesso posto di fila: una sola (vale il primo orario)
      passi.push(g, m - partenza);
      suoiPali.push(idPalo(r.stop_id));
    }
    if (passi.length < 4) continue;
    const chiave = `${passi.join(',')}|${suoiPali.join(',')}`;
    let p = chiaviPercorsi.get(chiave);
    if (p == null) { p = percorsi.length; percorsi.push(passi); paliPercorsi.push(suoiPali); chiaviPercorsi.set(chiave, p); }
    const linea = nostre.get(t.route_id).route_short_name.toUpperCase().replace(/CIRC$/, '');
    const verso = nomeCapolinea(t.trip_headsign || gruppi[passi.at(-2)].nome);
    corse.push([linea, codiceServizio(t.service_id), p, partenza, idCapolinea(verso)]);
  }
  if (corse.length < minimoCorse) throw new Error(`solo ${corse.length} corse delle linee AP`);
  corse.sort((x, y) => x[0].localeCompare(y[0], 'it', { numeric: true }) || x[3] - y[3]);

  // fermate: si tengono solo quelle usate (indice nuovo), con la posizione arrotondata (circa 1 metro)
  const usateGruppi = [...new Set(percorsi.flatMap((p) => p.filter((_, i) => i % 2 === 0)))].sort((x, y) => x - y);
  const nuovo = new Map(usateGruppi.map((g, i) => [g, i]));
  for (const p of percorsi) for (let i = 0; i < p.length; i += 2) p[i] = nuovo.get(p[i]);
  const fermate = usateGruppi.map((g) => [gruppi[g].id, gruppi[g].nome, Math.round(gruppi[g].lat * 1e5) / 1e5, Math.round(gruppi[g].lon * 1e5) / 1e5]);

  // linee: nome, colore e descrizione dalla configurazione (scritta a mano); una linea nuova compare lo stesso, grigia
  const sigle = [...new Set(corse.map((c) => c[0]))];
  const ordine = config.ordine ?? [];
  sigle.sort((x, y) => (ordine.indexOf(x) + 1 || 999) - (ordine.indexOf(y) + 1 || 999) || x.localeCompare(y, 'it', { numeric: true }));
  const linee = sigle.map((id) => {
    const c = config.linee?.[id] ?? {};
    const r = [...nostre.values()].find((x) => x.route_short_name.toUpperCase().replace(/CIRC$/, '') === id);
    return { id, nome: c.nome ?? r?.route_long_name ?? id, descrizione: c.descrizione ?? '', colore: c.colore ?? '#5B6B86' };
  });

  return { zip: nomeZip, da, a, giorni, servizi, linee, fermate, percorsi, pali, paliPercorsi, capolinea, corse };
}

// ---------- quali zip valgono e quando ----------

/**
 * zip = [{ nome, sha, inizio, fine, caricato }]: per ogni giorno vale lo zip con la data di avvio più recente
 * (a pari data quello caricato per ultimo). Restituisce gli zip che valgono tra ieri e GIORNI_AVANTI, con il loro intervallo.
 */
export function scegliZip(zip, oggi) {
  const ok = zip.filter((z) => z.inizio && z.fine).sort((x, y) => x.inizio.localeCompare(y.inizio) || String(x.caricato ?? '').localeCompare(String(y.caricato ?? '')) || x.nome.localeCompare(y.nome));
  const primo = piuGiorni(oggi, -1), ultimo = piuGiorni(oggi, GIORNI_AVANTI);
  const scelti = [];
  ok.forEach((z, i) => {
    const dopo = ok.slice(i + 1).find((y) => y.inizio > z.inizio);
    const pari = ok.slice(i + 1).some((y) => y.inizio === z.inizio);
    if (pari) return; // a pari data vale quello caricato dopo
    const da = [z.inizio, primo].sort().at(-1);
    const a = [z.fine, dopo ? piuGiorni(dopo.inizio, -1) : z.fine, ultimo].sort()[0];
    if (da <= a) scelti.push({ ...z, da, a });
  });
  return scelti;
}

// ---------- rete ----------

async function scarica(url, { json = false, token } = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: json ? 'application/vnd.github+json' : '*/*', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`${url}: risposta ${r.status}`);
  return json ? r.json() : Buffer.from(await r.arrayBuffer());
}

/** Gli zip nella cartella principale del repository di Astral: [{ nome, sha, url }]. */
export async function elencoZip(token = process.env.GITHUB_TOKEN) {
  const voci = await scarica(`https://api.github.com/repos/${REPO}/contents/`, { json: true, token });
  if (!Array.isArray(voci)) throw new Error('elenco dei file di Astral non leggibile');
  return voci.filter((v) => v.type === 'file' && /\.zip$/i.test(v.name)).map((v) => ({ nome: v.name, sha: v.sha, url: v.download_url }));
}

/** Data dell'ultimo caricamento di un file (serve solo quando due zip hanno la stessa data di avvio). */
export async function dataCaricamento(nome, token = process.env.GITHUB_TOKEN) {
  const c = await scarica(`https://api.github.com/repos/${REPO}/commits?path=${encodeURIComponent(nome)}&per_page=1`, { json: true, token });
  return c?.[0]?.commit?.committer?.date ?? null;
}

export const scaricaZip = (url) => scarica(url);

const SERVONO = ['routes.txt', 'trips.txt', 'stop_times.txt', 'stops.txt', 'calendar.txt', 'calendar_dates.txt'];
/** Testi dei file del GTFS che servono, da uno zip. */
export function testiGtfs(buf) {
  const f = leggiZip(buf, SERVONO);
  return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.toString('utf8')]));
}
/** Data di avvio e di fine di un GTFS. */
export function periodoGtfs(testi) {
  const c = calendari(leggiCsv(testi['calendar.txt'] ?? ''), leggiCsv(testi['calendar_dates.txt'] ?? ''));
  return { inizio: c.inizio, fine: c.fine };
}

// ---------- il file dell'app ----------

/** Serve ricontrollare? Una volta all'ora (Astral carica spesso uno zip nuovo il giorno prima che valga). */
export function serveControllare(attuale, adesso = Date.now()) {
  const t = Date.parse(attuale?.controllo?.ultimoControllo ?? '');
  return !Number.isFinite(t) || adesso - t > 55 * 60_000;
}

/**
 * Il file nuovo: gli orari nuovi se ci sono, altrimenti quelli di prima finché coprono i giorni (mai un orario a metà).
 * conosciuti = { sha: { nome, inizio, fine, caricato } } (per non riscaricare gli zip già visti).
 */
export function unisci(attuale, nuovi, { oggi, errore = null, conosciuti = {}, adesso = new Date().toISOString() }) {
  const vecchi = (attuale?.orari ?? []).filter((o) => o.a >= piuGiorni(oggi, -1));
  const orari = nuovi?.length ? nuovi : vecchi;
  return {
    aggiornato: nuovi?.length ? adesso : attuale?.aggiornato ?? adesso,
    fonte: FONTE,
    tempoReale: TEMPO_REALE,
    controllo: { ultimoControllo: adesso, ok: !errore, errore, zip: conosciuti },
    orari
  };
}
