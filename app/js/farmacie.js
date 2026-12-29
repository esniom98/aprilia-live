// Farmacie di Aprilia: logica senza grafica (facile da provare con `node --test`).
// Gli orari di oggi arrivano da farmaciediturno.org (turno.json); senza, quelli ORDINARI del PDF di Federfarma Latina e Asl Latina.
// Se le due fonti non concordano su aperta/chiusa si scrive "chiama per conferma". Meglio dire meno che dire una cosa sbagliata:
// nei festivi, in ferie, fuori dall'anno dei dati o per le farmacie con dati incerti l'app NON dice "aperta".

const FUSO = 'Europe/Rome';
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

/** Data e ora di Aprilia, qualunque sia il fuso del telefono. */
export function adessoAprilia(quando = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    .formatToParts(quando).filter((x) => x.type !== 'literal').map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month, d: p.day, minuti: p.hour * 60 + p.minute };
}

const giornoSettimana = ({ y, m, d }) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
const piuGiorni = ({ y, m, d }, n) => { const t = new Date(Date.UTC(y, m - 1, d + n)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
const mmdd = ({ m, d }) => `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const aMinuti = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const aOra = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

// Pasqua (calcolo di Gauss/Meeus): serve per il lunedì dell'Angelo.
function pasqua(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
  return { y, m: mese, d: giorno };
}
const FESTE_FISSE = ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '09-29', '10-04', '11-01', '12-08', '12-25', '12-26']; // 29 settembre: San Michele, patrono di Aprilia (documento Asl: aperta solo la farmacia di turno); 4 ottobre: festa nazionale dal 2026 (legge 151/2025)
export function eFestivo(data) {
  if (giornoSettimana(data) === 0) return true;
  if (FESTE_FISSE.includes(mmdd(data))) return true;
  const lunedi = piuGiorni(pasqua(data.y), 1);
  return lunedi.m === data.m && lunedi.d === data.d;
}

const NOMI_FESTE = ['Capodanno', 'Epifania', 'Liberazione', 'Festa del lavoro', 'Repubblica', 'Ferragosto', 'San Michele', 'San Francesco', 'Ognissanti', 'Immacolata', 'Natale', 'Santo Stefano']; // nell'ordine di FESTE_FISSE
/** Il nome della festa di quel giorno; vuoto nei giorni normali e nelle domeniche qualunque. */
export function nomeFesta(iso) {
  const data = daIso(iso), p = pasqua(data.y);
  return iso === isoDi(p) ? 'Pasqua' : iso === isoDi(piuGiorni(p, 1)) ? 'Pasquetta' : NOMI_FESTE[FESTE_FISSE.indexOf(mmdd(data))] ?? '';
}

export const stagione = (data) => (data.m >= 4 && data.m <= 9 ? 'estate' : 'inverno'); // dal PDF: aprile-settembre orario estivo

function inFerie(f, data) {
  const oggi = mmdd(data);
  return (f.ferie ?? []).find(([da, a]) => oggi >= da && oggi <= a) ?? null;
}

/**
 * Per quella data gli orari valgono? 'certi' = anno del PDF; 'soliti' = anno nuovo, PDF nuovo non ancora uscito
 * (fino a 'prorogaFino' in farmacie.json): si mostrano quelli dell'anno prima dicendo "di solito"; null = non si dice nulla.
 */
const VALIDITA = { validoAnno: 2026 };
export function validita(data, { validoAnno, prorogaFino } = VALIDITA) {
  if (data.y === validoAnno) return 'certi';
  return data.y === validoAnno + 1 && prorogaFino && `${data.y}-${mmdd(data)}` <= prorogaFino ? 'soliti' : null;
}

/** Fasce di apertura (in minuti) di una farmacia in un giorno. Vuoto = chiusa; null = non lo sappiamo. */
export function fasce(f, data, dati = VALIDITA) {
  if (!f.orari || f.statoAffidabile === false || !validita(data, dati)) return null;
  if (eFestivo(data) || inFerie(f, data)) return [];
  const gs = giornoSettimana(data);
  let lista = (gs === 6 && f.sabato) || f.orari[stagione(data)];
  lista = lista.map(([da, a]) => [aMinuti(da), aMinuti(a)]);
  if (f.chiusura?.giorno === gs) {
    lista = lista.filter(([da]) => (f.chiusura.parte === 'mattina' ? da >= 14 * 60 : da < 14 * 60));
  }
  return lista;
}

/**
 * Stato di una farmacia adesso: { tipo: 'aperta' | 'chiusa' | 'festivo' | 'ferie', testo } oppure null se non siamo sicuri.
 * Nei festivi c'è solo la farmacia di turno, che non conosciamo: per questo nessuna è mai "aperta" in un festivo.
 */
export function statoFarmacia(f, quando = new Date(), dati = VALIDITA) {
  const vere = fasceVere(f, quando, dati.oggi);
  if (!vere) return statoOrdinario(f, quando, dati);
  const ora = adessoAprilia(quando);
  const ordinario = statoOrdinario(f, quando, dati);
  const dentro = vere.find(([da, a]) => ora.minuti >= da && ora.minuti < a);
  // nei festivi l'elenco del sito non basta per promettere "aperta": resta il messaggio della farmacia di turno
  if (eFestivo(ora) || ordinario?.tipo === 'ferie') return ordinario;
  const conferma = !ordinario || (ordinario.tipo === 'aperta') !== Boolean(dentro);
  const dopo = vere.find(([da]) => da > ora.minuti);
  if (dentro) return { tipo: 'aperta', testo: `Aperta fino alle ${aOra(dentro[1])}`, conferma };
  if (dopo) return { tipo: 'chiusa', testo: `Chiusa · riapre alle ${aOra(dopo[0])}`, conferma };
  // per i giorni dopo valgono gli orari ordinari
  const poi = conferma ? null : ordinario?.testo;
  return { tipo: 'chiusa', testo: poi ?? 'Chiusa', conferma };
}

/** Fasce di oggi lette dal sito (in minuti), solo se sono proprio di oggi; altrimenti null. */
export function fasceVere(f, quando, oggi) {
  const a = adessoAprilia(quando);
  const lista = oggi?.data === `${a.y}-${mmdd(a)}` ? oggi.orari?.[f?.id] : null;
  return Array.isArray(lista) ? lista.map(([da, fine]) => [aMinuti(da), aMinuti(fine)]) : null;
}

/** I dati delle farmacie più gli orari di oggi presi da turno.json. */
export const conOrariDiOggi = (dati, turno) => dati && { ...dati, oggi: turno?.orari ? { data: turno.data, orari: turno.orari } : null };

function statoOrdinario(f, quando, dati) {
  const ora = adessoAprilia(quando);
  const valgono = validita(ora, dati);
  if (!f.orari || f.statoAffidabile === false || !valgono) return null;
  const [APERTA, CHIUSA] = valgono === 'soliti' ? ['Di solito aperta', 'Di solito chiusa'] : ['Aperta', 'Chiusa'];
  if (eFestivo(ora)) return { tipo: 'festivo', testo: 'Oggi festivo: aperta solo la farmacia di turno' };
  const ferie = inFerie(f, ora);
  if (ferie) return { tipo: 'ferie', testo: `In ferie fino al ${Number(ferie[1].slice(3))}/${Number(ferie[1].slice(0, 2))}` };
  const oggi = fasce(f, ora, dati) ?? [];
  const dentro = oggi.find(([da, a]) => ora.minuti >= da && ora.minuti < a);
  if (dentro) return { tipo: 'aperta', testo: `${APERTA} fino alle ${aOra(dentro[1])}` };
  const dopo = oggi.find(([da]) => da > ora.minuti);
  if (dopo) return { tipo: 'chiusa', testo: `${CHIUSA} · riapre alle ${aOra(dopo[0])}` };
  for (let i = 1; i <= 8; i++) { // prossima apertura: salta festivi, ferie e giorni senza orario
    const giorno = piuGiorni(ora, i);
    if (validita(giorno, dati) !== valgono) return { tipo: 'chiusa', testo: CHIUSA };
    const lista = fasce(f, giorno, dati);
    if (lista?.length) return { tipo: 'chiusa', testo: `${CHIUSA} · riapre ${i === 1 ? 'domani' : GIORNI[giornoSettimana(giorno)]} alle ${aOra(lista[0][0])}` };
  }
  return { tipo: 'chiusa', testo: CHIUSA };
}

/** Riga di orari per la scheda: quelli di oggi se li sappiamo, altrimenti quelli ordinari della stagione: "8:30–13:00 · 16:00–19:30". */
export function testoOrari(f, quando = new Date(), dati = null) {
  const vere = fasceVere(f, quando, dati?.oggi);
  if (vere && !eFestivo(adessoAprilia(quando))) return vere.length ? `Oggi ${vere.map(([da, a]) => `${aOra(da)}–${aOra(a)}`).join(' · ')}` : 'Oggi chiusa';
  if (!f.orari) return 'Orari da controllare';
  const ora = adessoAprilia(quando);
  return f.orari[stagione(ora)].map(([da, a]) => `${aOra(aMinuti(da))}–${aOra(aMinuti(a))}`).join(' · ');
}

const NOMI_GIORNO = { 1: 'lunedì', 3: 'mercoledì', 4: 'giovedì', 6: 'sabato' };
export function testoChiusura(f) {
  if (!f.chiusura) return null;
  return `Chiusa il ${NOMI_GIORNO[f.chiusura.giorno] ?? GIORNI[f.chiusura.giorno]} ${f.chiusura.parte}`;
}

const senzaAccenti = (t = '') => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Filtra per zona (tutte / citta / frazioni) e per testo (nome, via, frazione). */
export function filtraFarmacie(elenco, { zona = 'tutte', cerca = '' } = {}) {
  const parole = senzaAccenti(cerca).split(/\s+/).filter(Boolean);
  return elenco.filter((f) => (zona === 'tutte' || f.zona === zona)
    && parole.every((p) => senzaAccenti(`${f.nome} ${f.indirizzo ?? ''} ${f.localita ?? ''}`).includes(p)));
}

/** Gruppi per la lista: aperte adesso, chiuse adesso, e quelle di cui non siamo sicuri (in ordine alfabetico dentro ogni gruppo). */
export function raggruppa(elenco, quando = new Date(), dati = VALIDITA) {
  const g = { aperte: [], chiuse: [], incerte: [] };
  const alfabetico = [...elenco].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  for (const f of alfabetico) {
    const stato = statoFarmacia(f, quando, dati);
    (!stato ? g.incerte : stato.tipo === 'aperta' ? g.aperte : g.chiuse).push({ f, stato });
  }
  return g;
}

/** Collegamenti: chiama (solo con numero confermato) e mappe (solo con indirizzo sicuro). */
export function linkChiama(f) { return /^\d{6,12}$/.test(f.telefono ?? '') ? `tel:${f.telefono}` : null; }
/** Nome da cercare su Google Maps: "Dr Max · via dei Lauri" -> "Farmacia Dr Max"; si può scrivere a mano in 'cercaMaps'. */
export function nomeMaps(f) {
  if (f.cercaMaps) return f.cercaMaps;
  const nome = String(f.nome ?? '').split(' · ')[0].replace(/\s*\(.*?\)\s*/g, ' ').trim();
  return /^farma/i.test(nome) ? nome : `Farmacia ${nome}`;
}
/** Google Maps cerca la farmacia per nome, con l'indirizzo per non confonderla con un'altra: apre la scheda della farmacia, non solo la via. */
export function linkMappa(f) {
  if (!f.indirizzoSicuro || !f.indirizzo) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${nomeMaps(f)}, ${f.indirizzo}, Aprilia LT`)}`;
}
/** Numero per la scheda: "06 9201 2035" non si spezza; si mostra come lo scrive la farmacia. */
export const numeroLeggibile = (t) => (/^06\d{6,8}$/.test(t ?? '') ? `${t.slice(0, 2)} ${t.slice(2)}` : t);

export function farmacieValide(dati) { return Array.isArray(dati?.farmacie) && dati.farmacie.length > 0 && dati.farmacie.every((f) => f.id && f.nome); }

/** Orario di un turno in parole semplici: "8:30-24:00" -> "dalle 8:30 a mezzanotte"; "0:00-13:00 15:00-19:30" -> "fino alle 13:00 e dalle 15:00 alle 19:30". */
export function orarioTurno(t) {
  const testo = String(t ?? '').trim();
  const m = /^(\d{1,2}:\d{2})\s+fino\s+a\s+domani$/i.exec(testo);
  if (m) return `dalle ${m[1]}, tutta la notte`;
  const fasce = testo.split(/\s+(?:e\s+)?/).map((x) => /^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/.exec(x));
  if (!fasce.length || fasce.some((x) => !x)) return '';
  // la prima fascia in parole, le altre in forma breve ("fino alle 13:00 e 15:00–19:30")
  return fasce.map(([, da, a], i) => (a === '24:00' ? `dalle ${da} a mezzanotte` : da === '0:00' ? `fino alle ${a}` : i ? `${da}–${a}` : `dalle ${da} alle ${a}`)).join(' e ');
}

/** Riga sotto il nome nel riquadro di turno. Di notte e nella pausa la farmacia di turno lavora "a chiamata" (Asl). */
export function quandoTurno(adesso, voce) {
  if (!voce) return '';
  const fine = aOra(FINE_NOTTE);
  if (voce.chiamata) return /^STANOTTE/.test(adesso.titolo) ? `Di notte a chiamata, fino alle ${fine}: telefona prima` : 'Ora a chiamata: telefona prima di andare';
  if (voce.finoA) return eNotte(voce.turno) ? `Aperta fino alle ${voce.finoA}, poi a chiamata` : `Aperta fino alle ${voce.finoA}`;
  if (eNotte(voce.turno)) return `Di turno fino alle ${fine} di domani`;
  const o = orarioTurno(voce.turno);
  return o ? `Oggi ${o}` : '';
}

/** Per la farmacia di turno adesso: { chiamata } se è fuori dall'orario di apertura, { finoA } se la porta è aperta. */
function aPorteAperte(voce, a, quando, oggi) {
  let fasceDiOggi = voce.f && fasceVere(voce.f, quando, oggi);
  // senza gli orari di oggi: quelli ordinari (la domenica e nei festivi la farmacia di turno fa l'orario normale)
  if (!fasceDiOggi?.length && voce.f?.orari) fasceDiOggi = voce.f.orari[stagione(a)].map(([da, fine]) => [aMinuti(da), aMinuti(fine)]);
  if (!fasceDiOggi) return a.minuti < FINE_NOTTE || a.minuti >= 20 * 60 ? { chiamata: true } : {};
  const dentro = fasceDiOggi.find(([da, fine]) => a.minuti >= da && a.minuti < fine);
  return dentro ? { finoA: aOra(dentro[1]) } : { chiamata: true };
}

const eNotte = (t) => /fino\s+a\s+domani/i.test(t ?? '');
const daiTurni = (lista, elenco) => (Array.isArray(lista) ? lista : []).filter((t) => typeof t.nome === 'string' && t.nome)
  .map((t) => ({ nome: t.nome, turno: String(t.turno ?? ''), f: elenco.find((x) => x.id === t.id) ?? null }));
const FINE_NOTTE = 8 * 60 + 30; // il turno della notte finisce alle 8:30 (documento Asl 2026: il turno finisce all'apertura della mattina dopo, che per le farmacie di città è alle 8:30)

/** Farmacia di turno adesso e quella successiva (dati/turno.json, letto dal raccoglitore).
 *  Oggi: la farmacia di oggi e, sotto, quella di domani. Dopo la mezzanotte e fino alle 8:30 resta quella della notte (file di ieri), con sotto quella di oggi.
 *  Sotto c'è solo il prossimo cambio: prima delle 8:30 chi entra stamattina (non anche domani); dopo, la farmacia della notte finita non si ripete.
 *  Dati troppo vecchi o di un altro giorno: niente (la striscia sparisce, meglio che mostrare la farmacia sbagliata).
 *  Risultato: { ora: [{ nome, turno, f }], titolo, domani: [{ nome, turno, f }], etichettaDomani } */
export function turniAdesso(turno, elenco, quando = new Date()) {
  const r = turniDelMomento(turno, elenco, quando);
  const a = adessoAprilia(quando), oggi = turno?.orari ? { data: turno.data, orari: turno.orari } : null;
  return { ...r, ora: r.ora.map((v) => ({ ...v, ...aPorteAperte(v, a, quando, oggi) })) };
}

function turniDelMomento(turno, elenco, quando) {
  const vuoto = { ora: [], titolo: '', anche: [], etichettaAnche: '', domani: [], etichettaDomani: 'Domani' };
  if (!Array.isArray(turno?.turni) || !turno.turni.length) return vuoto;
  const a = adessoAprilia(quando);
  const fmt = (d) => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
  const oggi = fmt(a), ieri = fmt(piuGiorni(a, -1)), domani = fmt(piuGiorni(a, 1));
  // la farmacia di stanotte compare nel giorno dopo con orario "0:00-...": è la stessa di prima, non un turno nuovo
  const successivo = (giorno, giaOra = []) => (turno.domani?.data === giorno ? daiTurni(turno.domani.turni, elenco) : [])
    .filter((t) => !(/^0:00-/.test(t.turno) && giaOra.some((o) => o.nome === t.nome)));
  if (turno.data === oggi) {
    const tutti = daiTurni(turno.turni, elenco);
    const notturni = tutti.filter((t) => eNotte(t.turno)); // "8:30 fino a domani": la farmacia che copre anche la notte
    const diurni = tutti.filter((t) => !eNotte(t.turno)); // solo negli orari scritti (es. "0:00-13:00 15:00-19:30")
    const resto = { domani: successivo(domani, notturni), etichettaDomani: 'Domani' };
    if (notturni.length) {
      // fino alle 8:30 è ancora di turno la farmacia della notte appena passata: sul sito ha un orario che parte da 0:00
      const continua = a.minuti < FINE_NOTTE ? diurni.filter((t) => /^0:00-/.test(t.turno)) : [];
      if (continua.length) return { ora: continua, titolo: `STANOTTE, FINO ALLE ${aOra(FINE_NOTTE)}`, anche: notturni, etichettaAnche: `DALLE ${aOra(FINE_NOTTE)}`, domani: [], etichettaDomani: 'Domani' };
      // dopo le 8:30 "0:00-..." è la notte già finita più l'orario normale (la farmacia è nell'elenco sotto): resta solo nei festivi, quando l'elenco non dice chi è aperto
      const altre = eFestivo(a) ? diurni : diurni.filter((t) => !/^0:00-/.test(t.turno));
      return { ora: notturni, titolo: 'OGGI E STANOTTE', anche: altre, etichettaAnche: 'DI GIORNO', ...resto };
    }
    const t = `OGGI${orarioTurno(tutti[0]?.turno) ? `, ${orarioTurno(tutti[0].turno).toUpperCase()}` : ''}`;
    return { ora: tutti, titolo: t, anche: [], etichettaAnche: '', ...resto };
  }
  if (turno.data === ieri && a.minuti < FINE_NOTTE) {
    const ora = daiTurni(turno.turni, elenco).filter((t) => eNotte(t.turno));
    if (!ora.length) return vuoto;
    return { ora, titolo: `STANOTTE, FINO ALLE ${aOra(FINE_NOTTE)}`, anche: [], etichettaAnche: '', domani: successivo(oggi, ora), etichettaDomani: 'Oggi' };
  }
  return vuoto;
}

// ---------- calendario dei turni (dati/calendario-turni.json) ----------

export const isoDi = (d) => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
export const daIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d }; };
export const oggiAprilia = (quando = new Date()) => isoDi(adessoAprilia(quando));
export const spostaGiorni = (iso, n) => isoDi(piuGiorni(daIso(iso), n));
/** 1 = lunedì ... 7 = domenica */
export const settimanaDi = (iso) => giornoSettimana(daIso(iso)) || 7;
export const nomeGiorno = (iso) => GIORNI[giornoSettimana(daIso(iso))];
export const calendarioValido = (c) => Boolean(c?.giorni && Object.keys(c.giorni).length);

/** Le farmacie che cominciano il turno quel giorno: prima turno.json (più fresco, se è di quel giorno), poi il calendario. */
export function turniDelGiorno(calendario, turno, iso, elenco) {
  const trova = (id) => elenco.find((f) => f.id === id);
  const delFile = [turno?.data === iso ? turno.turni : null, turno?.domani?.data === iso ? turno.domani.turni : null]
    .flatMap((l) => l ?? []).filter((t) => eNotte(t.turno) || /-24:00/.test(t.turno ?? '')).map((t) => trova(t.id)).filter(Boolean);
  return delFile.length ? [...new Set(delFile)] : (calendario?.giorni?.[iso] ?? []).map(trova).filter(Boolean);
}

/** Il primo turno di una farmacia da oggi in poi: 'AAAA-MM-GG' oppure null. */
export function prossimoTurno(calendario, turno, f, da, elenco) {
  const date = [...new Set([...Object.keys(calendario?.giorni ?? {}), turno?.data, turno?.domani?.data])].filter((d) => d && d >= da).sort();
  return date.find((d) => turniDelGiorno(calendario, turno, d, elenco).includes(f)) ?? null;
}

/** L'ultimo giorno di cui si conosce il turno. */
export const ultimoGiorno = (calendario) => Object.keys(calendario?.giorni ?? {}).sort().at(-1) ?? null;

/** Com'è una farmacia in un giorno della settimana: { stato: 'turno' | 'aperta' | 'chiusa' | '?', orari } */
export function giornoFarmacia(f, iso, { dati, calendario, turno, elenco, quando = new Date() }) {
  const vere = iso === oggiAprilia(quando) ? fasceVere(f, quando, dati.oggi) : null;
  const lista = vere ?? fasce(f, daIso(iso), dati);
  const orari = lista?.length ? lista.map(([da, a]) => `${aOra(da)}–${aOra(a)}`).join(' · ') : lista ? 'Chiusa' : 'Orari da controllare';
  if (turniDelGiorno(calendario, turno, iso, elenco).includes(f)) return { stato: 'turno', orari: `Di turno, anche la notte${lista?.length ? ` · ${orari}` : ''}` };
  return { stato: lista?.length ? 'aperta' : lista ? 'chiusa' : '?', orari };
}

// ---------- servizi ----------

export const SERVIZI = [
  { id: 'cuore', nome: 'Cuore', simbolo: '❤️', voci: { 'Elettrocardiogramma (ECG)': 'elettrocardiogramma', 'Holter cardiaco': 'holter cardiaco', 'Holter pressorio': 'holter della pressione', 'Misurazione pressione sanguigna': 'pressione' } },
  { id: 'analisi', nome: 'Analisi e test', simbolo: '🩸', voci: { 'Analisi del sangue': 'analisi del sangue', 'Test diagnostici mediante prelievo di campione biologico a livello nasale, salivare orofaringeo': 'tamponi', 'Tampone rapido Covid-19': 'tampone Covid', 'Test per infezioni urinarie': 'infezioni urinarie', 'Screening colon-retto': 'screening del colon', Spirometria: 'spirometria', 'Analisi udito': 'udito' } },
  { id: 'vaccini', nome: 'Vaccini', simbolo: '💉', voci: { 'Vaccinazione antinfluenzale': 'antinfluenzale', 'Vaccinazione anti Covid-19': 'anti Covid' } },
  { id: 'cup', nome: 'Prenotazioni CUP', simbolo: '📅', voci: { 'Servizio CUP': 'CUP', 'Prenotazioni CUP': 'CUP' } },
  { id: 'casa', nome: 'Consegna a casa', simbolo: '🛵', voci: { 'Consegna a domicilio': 'consegna a domicilio' } }
];
/** I servizi di una farmacia per un gruppo, in parole brevi: "holter cardiaco, pressione". */
export function serviziDi(f, gruppo) {
  const g = SERVIZI.find((s) => s.id === gruppo);
  return g ? [...new Set((f.servizi ?? []).map((v) => g.voci[v]).filter(Boolean))] : [];
}
export const conServizio = (elenco, gruppo) => (gruppo ? elenco.filter((f) => serviziDi(f, gruppo).length) : elenco);

// ---------- distanze ----------

/** Chilometri in linea d'aria; null se la farmacia non ha una posizione. */
export function distanzaKm(da, f) {
  if (!da || typeof f.lat !== 'number' || typeof f.lon !== 'number') return null;
  const r = Math.PI / 180, x = Math.sin(((f.lat - da.lat) * r) / 2) ** 2 + Math.cos(da.lat * r) * Math.cos(f.lat * r) * Math.sin(((f.lon - da.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export function testoDistanza(km, indicativa) {
  if (km == null) return '';
  const t = km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toFixed(1).replace('.', ',')} km`;
  return indicativa ? `circa ${t}` : t;
}
export const piuVicine = (elenco, da) => [...elenco].sort((a, b) => (distanzaKm(da, a) ?? Infinity) - (distanzaKm(da, b) ?? Infinity));

// ---------- messaggi da condividere ----------

const dataParole = (iso) => `${nomeGiorno(iso)} ${daIso(iso).d} ${MESI[daIso(iso).m - 1]}`;
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export { MESI, dataParole };

export function messaggioTurno(farmacie, iso, indirizzoApp) {
  const righe = ['💊 Farmacia di turno ad Aprilia', dataParole(iso).replace(/^./, (c) => c.toUpperCase()), ''];
  for (const f of farmacie) righe.push([f.nome, f.indirizzo].filter(Boolean).join(', '), ...(linkChiama(f) ? [`📞 ${numeroLeggibile(f.telefono)}`] : []), '');
  righe.push('Di notte e nella pausa è a chiamata: telefona prima.', '', `${indirizzoApp}farmacie`);
  return { title: 'Farmacia di turno ad Aprilia', text: righe.join('\n') };
}

export function messaggioSettimana(calendario, turno, da, elenco, indirizzoApp) {
  const righe = ['💊 Farmacie di turno ad Aprilia', ''];
  for (let i = 0; i < 7; i++) {
    const iso = spostaGiorni(da, i), di = turniDelGiorno(calendario, turno, iso, elenco);
    if (di.length) righe.push(`${nomeGiorno(iso).slice(0, 3).replace(/^./, (c) => c.toUpperCase())} ${daIso(iso).d}: ${di.map((f) => [pulisciNome(f.nome), f.indirizzo].filter(Boolean).join(', ')).join(' e ')}`);
  }
  righe.push('', `${indirizzoApp}farmacie`);
  return { title: 'Farmacie di turno ad Aprilia', text: righe.join('\n') };
}
export const pulisciNome = (nome) => nome.replace(/^Farmacia /i, '').replace(/\s*\(.*\)$/, '');
