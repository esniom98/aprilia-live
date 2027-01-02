// I calcoli del pannello, senza pagina: così si possono provare da soli.
const GIORNO = 864e5;
export const oggiRoma = (adesso) => new Date(adesso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
export const sposta = (g, n) => new Date(Date.parse(`${g}T12:00:00Z`) + n * GIORNO).toISOString().slice(0, 10);

/**
 * Le notizie come le vede l'admin: quelle dell'app con sopra le sue scelte, anche se l'app non le ha ancora prese.
 * Ognuna: { ...storia, ids (articoli della storia), scelta, attesa, dubbia, inTop }. In fondo quelle nascoste, prese dall'archivio.
 */
export function elencoNotizie({ notizie, archivio, correzioni, stato }) {
  const perLink = new Map(archivio.articoli.map((a) => [a.link, a])), perId = new Map(archivio.articoli.map((a) => [a.id, a]));
  const scelte = correzioni?.notizie ?? {};
  const dubbie = new Map((stato?.categorieDubbie ?? []).map((d) => [d.id, d]));
  const conScelta = (storia, ids, altro) => {
    const mie = ids.map((id) => scelte[id]).filter(Boolean);
    const categoria = mie.map((c) => c.categoria).find(Boolean) ?? null;
    return { ...storia, ids, ...altro,
      scelta: { categoria, evidenza: mie.some((c) => c.evidenza), nascondi: mie.some((c) => c.nascondiStoria || c.nascondi), aMano: mie.some((c) => c.separata || c.unitaA) || ids.some((id) => Object.values(scelte).some((c) => legami(c).includes(id))) },
      attesa: mie.some((c) => Date.parse(c.quando) > Date.parse(notizie.aggiornato)), dubbia: categoria ? null : dubbie.get(storia.id) ?? null };
  };
  const storie = notizie.storie.map((s, i) => ({ ...s, ids: [...new Set([s.id, ...s.altreFonti.map((f) => perLink.get(f.link)?.id).filter(Boolean)])], inTop: i < notizie.limiti.top }));
  const elenco = unite(storie, scelte, perId).map(({ ids, inTop, ...s }) => conScelta(s, ids, { inTop }));
  const viste = new Set(elenco.flatMap((s) => s.ids));
  const nascoste = Object.entries(scelte).filter(([id, c]) => (c.nascondiStoria || c.nascondi) && !viste.has(id) && perId.has(id)).map(([id]) => conScelta({ ...perId.get(id), altreFonti: [] }, [id], { inTop: false }));
  return [...elenco, ...nascoste];
}
export const legami = (c) => [c?.unitaA ?? []].flat();

/** Mette insieme le storie che l'admin ha già unito, anche se l'app non le ha ancora prese. */
function unite(storie, scelte, perId) {
  let gruppi = storie.map((s) => [s]);
  for (const [id, c] of Object.entries(scelte)) for (const con of legami(c)) {
    const di = (x) => gruppi.find((g) => g.some((s) => s.ids.includes(x))), una = di(id), altra = di(con);
    if (una && altra && una !== altra) gruppi = gruppi.filter((g) => g !== una).map((g) => (g === altra ? [...altra, ...una] : g));
  }
  return gruppi.map((g) => {
    if (g.length === 1) return g[0];
    const ids = g.flatMap((s) => s.ids), titolo = ids.find((id) => scelte[id]?.principale), prima = g.find((s) => s.id === titolo) ?? g[0];
    const capo = titolo && prima.id !== titolo && perId.get(titolo) ? { ...prima, ...perId.get(titolo), altreFonti: prima.altreFonti } : prima;
    const fonti = new Map(g.flatMap((s) => [s, ...s.altreFonti]).filter((f) => f.fonte !== capo.fonte).map(({ fonte, titolo: t, link, data }) => [fonte, { fonte, titolo: t, link, data }]));
    return { ...capo, ids, inTop: g.some((s) => s.inTop), altreFonti: [...fonti.values()], data: g.map((s) => s.data).sort().at(-1) };
  });
}

const QUASI_CERTA = 0.3; // da qui in su la notizia proposta ha già la spunta
/** I gruppi della scheda "Da unire": [{ chiave, voci: [{ notizia, si }] }], dal più somigliante. Via quelli già uniti, nascosti o segnati diversi. */
export function daUnire({ stato, correzioni }, notizie) {
  const viste = notizie.filter((n) => !n.scelta.nascondi), di = (id) => viste.find((n) => n.ids.includes(id));
  const diverse = (a, b) => (correzioni?.diverse ?? []).some(({ ids }) => { const x = ids.filter((i) => a.ids.includes(i)), y = ids.filter((i) => b.ids.includes(i)); return x.length > 0 && y.length > 0; });
  const separate = (n) => n.ids.length === 1 && correzioni?.notizie?.[n.ids[0]]?.separata;
  let gruppi = []; const quanto = new Map();
  for (const [x, y, punti] of stato?.daUnire ?? []) {
    const a = di(x), b = di(y);
    if (!a || !b || a === b || separate(a) || separate(b) || diverse(a, b)) continue;
    for (const n of [a, b]) quanto.set(n, Math.max(quanto.get(n) ?? 0, punti));
    const ga = gruppi.find((g) => g.includes(a)) ?? [a], gb = gruppi.find((g) => g.includes(b)) ?? [b];
    if (ga !== gb) gruppi = [...gruppi.filter((g) => g !== ga && g !== gb), [...ga, ...gb]];
  }
  const forza = (g) => Math.max(...g.map((n) => quanto.get(n)));
  return gruppi.sort((a, b) => forza(b) - forza(a)).map((g) => {
    const voci = g.sort((a, b) => b.altreFonti.length - a.altreFonti.length || b.data.localeCompare(a.data)).map((notizia) => ({ notizia, si: quanto.get(notizia) >= QUASI_CERTA }));
    if (voci.filter((v) => v.si).length < 2) voci.forEach((v) => { v.si = true; });
    return { chiave: voci.map((v) => v.notizia.id).sort().join(), voci };
  });
}
export const FILTRI = {
  top: ['In Top', (n) => n.inTop && !n.scelta.nascondi], tutte: ['Tutte', (n) => !n.scelta.nascondi], dubbie: ['Da controllare', (n) => n.dubbia && !n.scelta.nascondi],
  evidenza: ['In evidenza', (n) => n.scelta.evidenza && !n.scelta.nascondi], nascoste: ['Nascoste', (n) => n.scelta.nascondi]
};

/** L'errore di una fonte in parole semplici. */
export const erroreFonte = (e = '') => (/ENOTFOUND|ECONN|EAI_AGAIN|fetch failed|timeout|aborted/i.test(e) ? 'Sito irraggiungibile' : /robots/i.test(e) ? 'Il sito non vuole essere letto' : /risposta 40[13]/.test(e) ? 'Accesso rifiutato dal sito' : /risposta 404/.test(e) ? 'Pagina non trovata' : /risposta 5/.test(e) ? 'Il sito ha un guasto' : 'Non si riesce a leggere');

const fine = (giorni) => [...giorni].filter(Boolean).sort().at(-1) ?? null;
/** Fino a quando valgono i calendari: { rifiuti, farmacie, bus, cotral, treni } (date o null). */
export const scadenze = (d) => ({
  rifiuti: [...Object.values(d.rifiuti?.zone ?? {}).map((z) => z.a)].sort()[0] ?? null, // la zona che finisce per prima
  farmacie: d.farmacie?.prorogaFino ?? null,
  ...Object.fromEntries(['bus', 'cotral', 'treni'].map((r) => [r, fine((d[r]?.orari ?? []).map((o) => o.a))]))
});

const ACCESSI = { github: 'Chiave GitHub del pannello', cloudflare: 'Token di Cloudflare', dominio: 'Dominio aprilialive.it', copia: 'Copia di sicurezza' };
export const GIORNI_ACCESSI = 30; // rinnovare richiede qualche passo: si avvisa un mese prima
/** Chiavi, dominio e copia di sicurezza: [{ cosa, nome, esito, data, giorni, urgente, controllato }]. esito 'manca' = mai letta. */
export function scadenzeAccessi(sicurezza, adesso) {
  if (!sicurezza) return [];
  const oggi = oggiRoma(adesso);
  return Object.entries(ACCESSI).map(([cosa, nome]) => {
    const r = sicurezza.righe.find((x) => x.cosa === cosa) ?? { esito: 'manca', data: null, controllato: null };
    const giorni = r.data ? Math.round((Date.parse(r.data) - Date.parse(oggi)) / GIORNO) : null;
    // la copia è giornaliera: se l'ultima ha più di due giorni qualcosa non va
    const urgente = r.esito === 'rifiutata' || (giorni !== null && (cosa === 'copia' ? giorni < -2 : giorni <= GIORNI_ACCESSI));
    return { cosa, nome, esito: r.esito, data: r.data, giorni, urgente, controllato: r.controllato };
  });
}

const SILENZIO = 12, ABBASTANZA = 10; // ore senza segnali; con meno dispositivi di così un giorno a zero può essere vero
/** Cosa non va nei conteggi, o null. totali: quelli di leggiTotali (admin/server/totali.mjs). Lo usa anche il controllo di ogni giorno (sicurezza/conteggi.mjs). */
export function guastoConteggi(totali, adesso) {
  if (!totali?.dal) return null; // non si è ancora cominciato
  if (!totali.ultimo || adesso - totali.ultimo > SILENZIO * 36e5) return 'non arrivano segnali da più di dodici ore';
  const ieri = sposta(totali.oggi, -1), di = (voce) => totali.righe.filter((r) => r.giorno === ieri && r.voce === voce).reduce((n, r) => n + r.numero, 0);
  if (di('dispositivi') < ABBASTANZA) return null;
  return di('scheda') === 0 ? 'ieri non si è contata nessuna pagina' : di('articolo') === 0 ? 'ieri non si è contato nessun articolo' : null;
}

/** I servizi e se vanno: [nome, va, spiegazione]. */
export function servizi(d, adesso) {
  const oggi = oggiRoma(adesso), s = scadenze(d);
  const fresco = (iso, ore) => adesso - Date.parse(iso) < ore * 36e5;
  const orari = (r) => s[r] >= oggi && d[r]?.controllo?.ok !== false;
  return [
    ['Notizie', fresco(d.notizie?.aggiornato, 2), 'non si aggiornano da più di due ore'],
    ['Meteo', fresco(d.meteo?.aggiornato, 3), 'non si aggiorna da più di tre ore'],
    ['Farmacia di turno', d.turno?.data === oggi && d.turno.turni.length > 0, 'manca il turno di oggi'],
    ['Rifiuti', s.rifiuti >= oggi && d.rifiuti?.controllo?.ok !== false, 'il calendario non si legge o è finito'],
    ['Necrologi', fresco(d.necrologi?.aggiornato, 12), 'non si aggiornano da più di dodici ore'],
    ['Bus urbani', orari('bus'), 'gli orari non si leggono o sono finiti'], ['Cotral', orari('cotral'), 'gli orari non si leggono o sono finiti'], ['Treni', orari('treni'), 'gli orari non si leggono o sono finiti'],
    ['Statistiche', !guastoConteggi(d.conteggi, adesso), guastoConteggi(d.conteggi, adesso)]
  ];
}

/** Interroga i totali anonimi. dove: 'app' | 'sito' | null (tutti e due). */
export function conteggi({ oggi, dal, righe, dispositivi, lettori = null, lettoriDal = null, sere = [] }) {
  const scegli = (voce, { dove = null, da = '', a = '9', chiave } = {}) => righe.filter((r) => r.voce === voce && (!dove || r.dove === dove) && r.giorno >= da && r.giorno <= a && (!chiave || r.chiave === chiave));
  const totale = (voce, filtro) => scegli(voce, filtro).reduce((n, r) => n + r.numero, 0);
  return { oggi, dal, dispositivi, lettori, lettoriDal, ieri: sposta(oggi, -1), totale,
    /** I dispositivi con l'app nei 7 giorni prima di questi; null se allora non si contava ancora da una settimana. */
    settimanaPrima: sposta(oggi, -13) >= dal ? sere.find((s) => s.dove === 'app' && s.giorno === sposta(oggi, -7))?.numero ?? null : null,
    /** I nomi più frequenti: [[nome, numero]], dal più alto. */
    classifica(voce, filtro) { const m = new Map(); for (const r of scegli(voce, filtro)) m.set(r.chiave, (m.get(r.chiave) ?? 0) + r.numero); return [...m].sort((x, y) => y[1] - x[1]); },
    /** Un punto per giorno, anche quelli a zero, dal primo giorno di conteggio: [[giorno, numero]]. */
    perGiorno(voce, giorni, filtro) { const tutti = Array.from({ length: giorni }, (_, i) => sposta(oggi, i - giorni)); return tutti.filter((g) => g >= dal).map((g) => [g, totale(voce, { ...filtro, da: g, a: g })]); }
  };
}

/**
 * Gli articoli aperti in un periodo, dall'app, dal sito (o da uno solo, con dove) e dai link condivisi, che valgono come sito.
 * { totale, daLink, elenco: [[articolo | null, volte, di cui da link]] }, dal più aperto. null: non è più in archivio.
 */
export function articoliAperti(conti, articoli, da, dove = null) {
  const perId = new Map(articoli.map((a) => [a.id, a])), link = new Map(conti.classifica('condivisa', { da, dove })), tutti = new Map(conti.classifica('articolo', { da, dove }));
  for (const [id, n] of link) tutti.set(id, (tutti.get(id) ?? 0) + n);
  const somma = (m) => [...m.values()].reduce((t, n) => t + n, 0);
  return { totale: somma(tutti), daLink: somma(link), elenco: [...tutti].sort((a, b) => b[1] - a[1]).map(([id, n]) => [perId.get(id) ?? null, n, link.get(id) ?? 0]) };
}

/** Gli articoli più aperti oggi: [[articolo, aperture]], solo quelli ancora in archivio. */
export function piuLette(conti, articoli, quante) {
  return articoliAperti(conti, articoli, conti.oggi).elenco.filter(([a]) => a).slice(0, quante).map(([a, n]) => [a, n]);
}
