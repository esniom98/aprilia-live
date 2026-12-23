// Orari dei bus Cotral e dei treni che passano da Aprilia, per la scheda Trasporti. Stessa forma di un orario di dati/bus.json
// (vedi orarioAprilia in bus.mjs), così l'app li unisce ai bus urbani e cerca un viaggio in tutta la rete.
//  - Cotral: GTFS ufficiale di cotralspa.it/open-data, rifatto ogni giorno, con circa 5 settimane di corse. Riserva: la copia di BusOne.
//  - Treni: NeTEx ufficiale di Trenitalia sul punto di accesso nazionale (cciss.it), rifatto a ogni cambio d'orario.
// Si tengono solo le corse che fermano nel comune di Aprilia. Se qualcosa non torna si lancia un errore e restano gli orari di prima.
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { createGunzip } from 'node:zlib';
import { leggiZip, leggiCsv, calendari, raggruppaFermate, chiaveFermata, piuGiorni } from './bus.mjs';

export const FONTI = {
  cotral: {
    nome: 'Cotral', link: 'https://www.cotralspa.it/', tempoReale: 'https://www.cotralspa.it/',
    indirizzi: ['http://travel.mob.cotralspa.it:7777/GTFS/GTFS_COTRAL.zip', 'https://proxy.busone.app/cotral/gtfs.zip'],
    giorni: 35, minimo: 300 // corse diverse: sotto questa soglia il file è incompleto
  },
  treni: {
    nome: 'Trenitalia', link: 'https://www.trenitalia.com/', tempoReale: 'http://www.viaggiatreno.it/',
    indirizzi: ['https://www.cciss.it/nap/mmtis/public/api/v1/download/blob/Asset/1080596/resource'],
    giorni: 60, minimo: 60
  }
};

const minuti = (s) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(s ?? '').trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const arrotonda = (x) => Math.round(Number(x) * 1e5) / 1e5;
const PICCOLE = new Set(['di', 'del', 'della', 'delle', 'dei', 'e', 'al', 'a']);
/** "ROMA TERMINI" → "Roma Termini"; "CAMPO DI CARNE" → "Campo di Carne". */
export const nomeProprio = (s) => String(s ?? '').trim().toLowerCase().split(/(\s+|-|\.|\()/).map((w, i) => (i && PICCOLE.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join('').replace(/\bFs\b/g, 'FS').replace(/([.-])(?=\S)/g, '$1');

// Cotral e Trenitalia scrivono lo stesso posto in modi diversi: un nome solo per ogni comune (gli altri restano come sono scritti)
const COMUNI = {
  Albano: 'Albano Laziale', Cisterna: 'Cisterna di Latina', Fondi: 'Fondi', 'Fondi-Sperlonga': 'Fondi', 'Lido di Lavinio': 'Lavinio', 'Monte S. Biagio-Terracina Mare': 'Monte San Biagio',
  'S.Maria delle Mole': 'Santa Maria delle Mole', 'San Felice': 'San Felice Circeo', 'Sezze Romano': 'Sezze', 'Tor S.Lorenzo': 'Tor San Lorenzo'
};
const nomeComune = (s) => { const n = nomeProprio(s.replace(/\s*\(.*\)\s*$/, '')); return COMUNI[n] ?? n; };

/**
 * Mette le corse nella forma dell'app.
 * corse = [{ linea, verso, date: [AAAA-MM-GG], tappe: [[palo, minuti]] }]; pali = Map(palo → { gruppo, lat, lon });
 * gruppi = [{ id, nome, lat, lon, comune }]. Le corse uguali in giorni diversi diventano una sola, con l'elenco dei suoi giorni.
 */
export function componi({ corse, pali, gruppi, linee, da, a, principali }) {
  const giorni = {};
  for (let d = da; d <= a; d = piuGiorni(d, 1)) giorni[d] = [];
  const uniche = new Map();
  for (const c of corse) {
    const date = c.date.filter((d) => d in giorni);
    if (!date.length || c.tappe.length < 2) continue;
    const partenza = c.tappe[0][1], passi = [], suoi = [];
    for (const [p, min] of c.tappe) {
      const g = pali.get(p).gruppo;
      if (passi.at(-2) === g) continue; // due pali dello stesso posto di fila: vale il primo
      passi.push(g, min - partenza); suoi.push(p);
    }
    if (passi.length < 4) continue;
    const chiave = JSON.stringify([c.linea, c.verso, partenza, passi, suoi]);
    if (!uniche.has(chiave)) uniche.set(chiave, { ...c, partenza, passi, suoi, insieme: new Set() });
    for (const d of date) uniche.get(chiave).insieme.add(d);
  }
  const percorsi = [], paliPercorsi = [], chiaviPercorsi = new Map(), capolinea = [], listaPali = [], indicePali = new Map();
  const usati = [...new Set([...uniche.values()].flatMap((c) => c.passi.filter((_, k) => k % 2 === 0)))].sort((x, y) => x - y);
  const nuovo = new Map(usati.map((g, i) => [g, i]));
  const idPalo = (p) => { if (!indicePali.has(p)) { indicePali.set(p, listaPali.length); const { lat, lon } = pali.get(p); listaPali.push([arrotonda(lat), arrotonda(lon)]); } return indicePali.get(p); };
  const servizi = new Map(); // giorni in cui vale → numero del servizio
  const fatte = [...uniche.values()].map((c) => {
    const passi = c.passi.map((x, k) => (k % 2 ? x : nuovo.get(x))), suoi = c.suoi.map(idPalo);
    const k = `${passi}|${suoi}`;
    if (!chiaviPercorsi.has(k)) { chiaviPercorsi.set(k, percorsi.length); percorsi.push(passi); paliPercorsi.push(suoi); }
    const date = [...c.insieme].sort(), kd = date.join();
    if (!servizi.has(kd)) { servizi.set(kd, String(servizi.size)); for (const d of date) giorni[d].push(servizi.get(kd)); }
    let v = capolinea.indexOf(c.verso);
    if (v < 0) { v = capolinea.length; capolinea.push(c.verso); }
    return [c.linea, servizi.get(kd), chiaviPercorsi.get(k), c.partenza, v];
  }).sort((x, y) => x[3] - y[3] || x[2] - y[2]);
  const fermate = usati.map((g) => [gruppi[g].id, gruppi[g].nome, arrotonda(gruppi[g].lat), arrotonda(gruppi[g].lon)]);
  return { da, a, giorni, linee, fermate, percorsi, pali: listaPali, paliPercorsi, capolinea, corse: fatte, mete: metePerComune({ corse: fatte, percorsi, usati, gruppi, principali }) };
}

/**
 * Per ogni comune raggiungibile, le fermate a cui conviene arrivare: i capolinea (stazioni, autostazioni, metro) se ci sono,
 * altrimenti le fermate con più corse. Si calcola dalle corse, così una destinazione nuova compare da sola.
 * [{ nome: 'Roma', capolinea: true, corse: quante, fermate: [indici] }] (capolinea = le fermate sono arrivi diversi tra cui scegliere)
 */
function metePerComune({ corse, percorsi, usati, gruppi, principali = [] }) {
  const passano = new Map(), finiscono = new Set();
  for (const [, , p] of corse) {
    const f = percorsi[p].filter((_, k) => k % 2 === 0);
    for (const x of new Set(f)) passano.set(x, (passano.get(x) ?? 0) + 1);
    finiscono.add(f[0]).add(f.at(-1));
  }
  const comuni = new Map();
  usati.forEach((g, i) => { const c = gruppi[g].comune; if (c && !/^aprilia$/i.test(c)) { if (!comuni.has(c)) comuni.set(c, []); comuni.get(c).push(i); } });
  return [...comuni].map(([nome, tutte]) => {
    const scelte = tutte.filter((i) => finiscono.has(i) || principali.includes(gruppi[usati[i]].id));
    const massimo = Math.max(...tutte.map((i) => passano.get(i)));
    return { nome, capolinea: scelte.length > 0, corse: massimo, fermate: scelte.length ? scelte : tutte.filter((i) => passano.get(i) >= massimo * 0.8) };
  }).sort((x, y) => x.nome.localeCompare(y.nome));
}

// ---------- Cotral ----------

/** "APRILIA | Via Toscanini Via Messina # f2730" → { comune: 'APRILIA', nome: 'Via Toscanini Via Messina' }. Senza "|" il comune non c'è. */
export function fermataCotral(s) {
  const t = String(s ?? '').replace(/\s*#\s*\S+\s*$/, '').trim();
  const m = /^([^|]+)\|(.+)$/.exec(t);
  return m ? { comune: m[1].trim(), nome: m[2].trim() } : { comune: /^aprilia\b/i.test(t) ? 'APRILIA' : null, nome: t.replace(/^aprilia\s+/i, '') };
}

/** Le righe di stop_times (oltre 100 MB) si leggono una alla volta, tenendo solo le corse che fermano ad Aprilia. */
function corseCheFermano(buf, nostre) {
  const tenute = new Map();
  let inizio = 0, testa = null, corsa = null, tappe = [], ferma = false;
  const chiudi = () => { if (ferma) tenute.set(corsa, [...(tenute.get(corsa) ?? []), ...tappe]); };
  while (inizio < buf.length) {
    let fine = buf.indexOf(10, inizio);
    if (fine < 0) fine = buf.length;
    const r = buf.toString('utf8', inizio, fine).replace(/["\r\uFEFF]/g, '').split(',');
    inizio = fine + 1;
    if (!testa) { testa = ['trip_id', 'departure_time', 'arrival_time', 'stop_id', 'stop_sequence'].map((k) => r.indexOf(k)); if (testa.includes(-1)) throw new Error('stop_times.txt ha colonne diverse'); continue; }
    const [t, p, arr, s, n] = testa.map((k) => r[k]);
    if (!t) continue;
    if (t !== corsa) { chiudi(); corsa = t; tappe = []; ferma = false; }
    tappe.push([s, minuti(p || arr), Number(n)]);
    if (nostre.has(s)) ferma = true;
  }
  chiudi();
  return tenute;
}

/** Dallo zip GTFS di Cotral all'orario dell'app, tra le date da e a. */
export function orarioCotral(zip, { da, a }) {
  const f = leggiZip(zip, ['stops.txt', 'trips.txt', 'stop_times.txt', 'calendar.txt', 'calendar_dates.txt']);
  for (const n of ['stops.txt', 'trips.txt', 'stop_times.txt']) if (!f[n]) throw new Error(`manca ${n}`);
  const testo = (n) => leggiCsv(f[n]?.toString('utf8') ?? '');
  const stops = new Map(testo('stops.txt').map((s) => [s.stop_id, { ...s, ...fermataCotral(s.stop_name) }]));
  const nostre = new Set([...stops.values()].filter((s) => /^aprilia$/i.test(s.comune ?? '')).map((s) => s.stop_id));
  if (!nostre.size) throw new Error('nessuna fermata ad Aprilia');
  const cal = calendari(testo('calendar.txt'), testo('calendar_dates.txt'));
  const ultimo = [a, cal.fine].sort()[0], dateDi = new Map();
  for (let d = da; d <= ultimo; d = piuGiorni(d, 1)) for (const s of cal.attivi(d)) { if (!dateDi.has(s)) dateDi.set(s, []); dateDi.get(s).push(d); }
  const servizio = new Map(testo('trips.txt').map((t) => [t.trip_id, t.service_id]));
  const tenute = corseCheFermano(f['stop_times.txt'], nostre);

  const usate = new Set([...tenute.values()].flatMap((t) => t.map((x) => x[0])));
  const mancano = [...usate].filter((s) => !Number(stops.get(s)?.stop_lat));
  if (mancano.length) throw new Error(`${mancano.length} fermate senza posizione`);
  // le fermate con lo stesso nome sui due lati della strada diventano una (stessa regola dei bus urbani)
  const { gruppi, diGtfs } = raggruppaFermate([...usate].map((id) => { const s = stops.get(id); return { stop_id: id, stop_name: s.comune ? `${s.comune}/${s.nome}` : nomeProprio(s.nome), stop_lat: s.stop_lat, stop_lon: s.stop_lon }; }));
  const pali = new Map();
  for (const id of usate) {
    const s = stops.get(id), g = diGtfs.get(id);
    pali.set(id, { gruppo: g, lat: s.stop_lat, lon: s.stop_lon });
    if (s.comune) gruppi[g].comune ??= nomeComune(s.comune);
  }
  for (const g of gruppi) g.id = `cotral-${g.id}`;
  const corse = [];
  for (const [t, righe] of tenute) {
    const tappe = righe.sort((x, y) => x[2] - y[2]).map(([s, m]) => [s, m]);
    if (tappe.some(([, m], k) => m == null || (k && m < tappe[k - 1][1]))) throw new Error(`corsa ${t}: orari non in ordine`);
    corse.push({ linea: 'Cotral', verso: gruppi[pali.get(tappe.at(-1)[0]).gruppo].nome, date: dateDi.get(servizio.get(t)) ?? [], tappe });
  }
  return componi({ corse, pali, gruppi, linee: [{ id: 'Cotral', nome: 'Bus Cotral', descrizione: '', colore: '#B3261E', rete: 'cotral' }], da, a: ultimo });
}

// ---------- Treni ----------

const STAZIONI = ['APRILIA', 'CAMPOLEONE', 'CAMPO DI CARNE']; // le stazioni nel comune di Aprilia
const attributo = (riga, nome) => new RegExp(`\\b${nome}="([^"]*)"`).exec(riga)?.[1] ?? null;
const dentro = (riga, nome) => new RegExp(`<${nome}>([^<]*)<`).exec(riga)?.[1] ?? null;

/**
 * Dal NeTEx di Trenitalia (tutta Italia, oltre 300 MB di XML) all'orario dell'app. Si legge una riga alla volta:
 * stazioni, giorni di ogni treno (un bit per giorno), fermate dei percorsi e infine i treni.
 */
export async function orarioTreni(gz, { da, a }) {
  const stazioni = new Map(), periodi = new Map(), giorniTipo = new Map(), percorsi = new Map(), treni = [];
  let sezione = '', stazione = null, periodo = null, assegna = null, percorso = null, treno = null, orari = false;
  const righe = createInterface({ input: Readable.from([gz]).pipe(createGunzip()), crlfDelay: Infinity });
  for await (const r of righe) {
    if (r.includes('Frame id="')) { const s = /<(Site|ServiceCalendar|Service|Timetable)Frame /.exec(r); if (s) sezione = s[1]; }
    if (sezione === 'Site') {
      if (r.includes('<StopPlace ')) { stazione = { id: attributo(r, 'id').split(':').at(-1) }; continue; }
      if (!stazione) continue;
      if (!stazione.nome && r.includes('<Name>')) stazione.nome = dentro(r, 'Name');
      else if (r.includes('<Longitude>')) stazione.lon = Number(dentro(r, 'Longitude'));
      else if (r.includes('<Latitude>')) { stazione.lat = Number(dentro(r, 'Latitude')); stazioni.set(stazione.id, stazione); stazione = null; }
    } else if (sezione === 'ServiceCalendar') {
      if (r.includes('<UicOperatingPeriod ')) periodo = { id: attributo(r.slice(r.indexOf('<UicOperatingPeriod ')), 'id') };
      else if (periodo && r.includes('<FromDate>')) periodo.da = dentro(r, 'FromDate').slice(0, 10);
      else if (periodo && r.includes('<ValidDayBits>')) { periodi.set(periodo.id, { da: periodo.da, bit: dentro(r, 'ValidDayBits') }); periodo = null; }
      if (r.includes('<OperatingPeriodRef ')) assegna = attributo(r, 'ref');
      else if (assegna && r.includes('<DayTypeRef ')) { const t = attributo(r, 'ref'); giorniTipo.set(t, [...(giorniTipo.get(t) ?? []), assegna]); assegna = null; }
    } else if (sezione === 'Service') {
      if (r.includes('<ServiceJourneyPattern ')) { percorso = []; percorsi.set(attributo(r.slice(r.indexOf('<ServiceJourneyPattern ')), 'id'), percorso); }
      else if (percorso && r.includes('<ScheduledStopPointRef ')) percorso.push(attributo(r, 'ref').split(':').at(-1));
      else if (r.includes('</ServiceJourneyPattern>')) percorso = null;
    } else if (sezione === 'Timetable') {
      if (r.includes('<ServiceJourney ')) { treno = { tipi: [], ore: [] }; orari = false; treni.push(treno); continue; }
      if (!treno) continue;
      if (r.includes('<TimetabledPassingTime ')) { orari = true; treno.ore.push({}); }
      if (!orari) {
        if (r.includes('<TransportMode>')) treno.mezzo = dentro(r, 'TransportMode');
        else if (r.includes('<DayTypeRef ')) treno.tipi.push(attributo(r, 'ref'));
        else if (r.includes('<ServiceJourneyPatternRef ')) { treno.fermate = percorsi.get(attributo(r, 'ref')); if (!treno.fermate?.some((s) => STAZIONI.includes(stazioni.get(s)?.nome))) { treni.pop(); treno = null; } }
      } else {
        const o = treno.ore.at(-1);
        for (const [tag, k] of [['ArrivalTime', 'arr'], ['DepartureTime', 'par']]) if (r.includes(`<${tag}>`)) o[k] = minuti(dentro(r, tag));
        for (const [tag, k] of [['ArrivalDayOffset', 'arr'], ['DepartureDayOffset', 'par']]) if (r.includes(`<${tag}>`)) o[k] += 1440 * Number(dentro(r, tag));
      }
    }
  }
  if (!stazioni.size || !treni.length) throw new Error('nessun treno ad Aprilia: il file ha cambiato forma');
  const dateDi = (tipi) => {
    const date = new Set();
    for (const p of tipi.flatMap((t) => giorniTipo.get(t) ?? []).map((x) => periodi.get(x))) if (p) for (let k = 0; k < p.bit.length; k++) if (p.bit[k] === '1') { const d = piuGiorni(p.da, k); if (d >= da && d <= a) date.add(d); }
    return [...date].sort();
  };
  const ultimo = [a, [...periodi.values()].map((p) => piuGiorni(p.da, p.bit.length - 1)).sort().at(-1)].sort()[0];
  const gruppi = [], pali = new Map();
  const corse = treni.map((t) => {
    if (t.fermate.length !== t.ore.length) throw new Error('un treno ha fermate e orari diversi');
    for (const s of t.fermate) if (!pali.has(s)) {
      const { nome, lat, lon } = stazioni.get(s), bello = nomeProprio(nome.replace(/\s*\((NEW|NUOVA STAZIONE)\)/i, ''));
      const comune = STAZIONI.includes(nome) ? 'Aprilia' : /^(ROMA|LATINA|ANZIO|NETTUNO|NAPOLI|FORMIA|POMEZIA)\b/.exec(nome)?.[0] ?? nome;
      pali.set(s, { gruppo: gruppi.length, lat, lon });
      gruppi.push({ id: `treno-${chiaveFermata(nome)}`, nome: `Stazione ${bello}`, lat, lon, comune: nomeComune(comune) });
    }
    // un treno si ferma: vale l'ora di partenza, all'ultima stazione quella di arrivo
    const tappe = t.fermate.map((s, k) => [s, k === t.ore.length - 1 ? t.ore[k].arr : t.ore[k].par]);
    if (tappe.some(([, m], k) => !Number.isFinite(m) || (k && m < tappe[k - 1][1]))) throw new Error('un treno ha orari non in ordine');
    return { linea: t.mezzo === 'bus' ? 'Bus sostitutivo' : 'Treno', verso: nomeProprio(stazioni.get(t.fermate.at(-1)).nome), date: dateDi(t.tipi), tappe };
  });
  const linee = [{ id: 'Treno', nome: 'Treno', descrizione: '', colore: '#0B7F4F', rete: 'treni' }, { id: 'Bus sostitutivo', nome: 'Bus al posto del treno', descrizione: '', colore: '#0B7F4F', rete: 'treni' }].filter((l) => corse.some((c) => c.linea === l.id));
  return componi({ corse, pali, gruppi, linee, da, a: ultimo, principali: ['treno-roma-termini'] });
}

// ---------- controlli e file dell'app ----------

const corseAlGiorno = (o, oggi) => Math.max(...Array.from({ length: 7 }, (_, k) => { const s = new Set(o.giorni[piuGiorni(oggi, k)] ?? []); return o.corse.filter((c) => s.has(c[1])).length; }));

/** Un orario nuovo si accetta solo se è credibile: vale oggi e ha abbastanza corse. */
export function controlla(nuovo, { oggi, minimo }) {
  if (nuovo.corse.length < minimo) throw new Error(`solo ${nuovo.corse.length} corse (almeno ${minimo})`);
  if (!(oggi in nuovo.giorni)) throw new Error('non vale oggi');
  if (!corseAlGiorno(nuovo, oggi)) throw new Error('nessuna corsa nei prossimi giorni');
  return nuovo;
}

/** Ha perso di colpo più della metà delle corse? Può essere un file incompleto o un taglio vero: vedi GIORNI_DUBBIO. */
export const dimezzato = (nuovo, prima, oggi) => !!prima && piuGiorni(oggi, 6) <= prima.a && corseAlGiorno(nuovo, oggi) < corseAlGiorno(prima, oggi) / 2;
export const GIORNI_DUBBIO = 2; // se dopo due giorni la fonte dice ancora la stessa cosa, il taglio è vero e si accetta

/** Serve ricontrollare? Ogni 6 ore; se l'ultima volta è andata male, ogni ora. */
export function serveControllareRete(attuale, adesso = Date.now()) {
  const t = Date.parse(attuale?.controllo?.ultimoControllo ?? '');
  return !Number.isFinite(t) || adesso - t > (attuale.controllo.ok ? 6 * 60 - 5 : 55) * 60_000;
}

/** Il file nuovo: l'orario nuovo se c'è, altrimenti quello di prima finché vale; in "controllo" com'è andata. */
export function fileRete(rete, attuale, nuovo, { errore = null, origine = null, dubbioDal = null, adesso = new Date().toISOString() }) {
  const { nome, link, tempoReale } = FONTI[rete];
  return {
    aggiornato: nuovo ? adesso : attuale?.aggiornato ?? adesso, rete, fonte: { nome, link }, tempoReale,
    controllo: { ultimoControllo: adesso, ok: !errore, errore, origine: origine ?? attuale?.controllo?.origine ?? null, dubbioDal },
    orari: nuovo ? [nuovo] : attuale?.orari ?? []
  };
}

/**
 * Un giro per una rete: prova gli indirizzi in ordine (prima la fonte ufficiale, poi la riserva), tiene il primo orario credibile.
 * leggi(buffer, { da, a }) → orario; scarica(url) → buffer. Non lancia mai: gli errori finiscono in "controllo".
 */
export async function aggiornaRete(rete, attuale, { oggi, scarica, leggi, adesso = new Date().toISOString() }) {
  const { indirizzi, giorni, minimo } = FONTI[rete];
  const errori = [];
  for (const url of indirizzi) {
    try {
      const nuovo = controlla(await leggi(await scarica(url), { da: piuGiorni(oggi, -1), a: piuGiorni(oggi, giorni) }), { oggi, minimo });
      if (dimezzato(nuovo, attuale?.orari?.[0], oggi)) {
        const dal = attuale.controllo?.dubbioDal ?? adesso;
        if (Date.parse(adesso) - Date.parse(dal) < GIORNI_DUBBIO * 86400_000) return fileRete(rete, attuale, null, { errore: 'corse più che dimezzate: aspetto due giorni prima di crederci', dubbioDal: dal, adesso });
      }
      return fileRete(rete, attuale, nuovo, { origine: url, adesso });
    } catch (e) { errori.push(`${new URL(url).hostname}: ${e.message}`); }
  }
  return fileRete(rete, attuale, null, { errore: errori.join(' · '), dubbioDal: attuale?.controllo?.dubbioDal ?? null, adesso });
}
