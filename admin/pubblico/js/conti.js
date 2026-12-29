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
      scelta: { categoria, evidenza: mie.some((c) => c.evidenza), nascondi: mie.some((c) => c.nascondiStoria || c.nascondi), aMano: mie.some((c) => c.separata || c.unitaA) || ids.some((id) => Object.values(scelte).some((c) => c.unitaA === id)) },
      attesa: mie.some((c) => Date.parse(c.quando) > Date.parse(notizie.aggiornato)), dubbia: categoria ? null : dubbie.get(storia.id) ?? null };
  };
  const elenco = notizie.storie.map((s, i) => conScelta(s, [...new Set([s.id, ...s.altreFonti.map((f) => perLink.get(f.link)?.id).filter(Boolean)])], { inTop: i < notizie.limiti.top }));
  const viste = new Set(elenco.flatMap((s) => s.ids));
  const nascoste = Object.entries(scelte).filter(([id, c]) => (c.nascondiStoria || c.nascondi) && !viste.has(id) && perId.has(id)).map(([id]) => conScelta({ ...perId.get(id), altreFonti: [] }, [id], { inTop: false }));
  return [...elenco, ...nascoste];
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
    ['Bus urbani', orari('bus'), 'gli orari non si leggono o sono finiti'], ['Cotral', orari('cotral'), 'gli orari non si leggono o sono finiti'], ['Treni', orari('treni'), 'gli orari non si leggono o sono finiti']
  ];
}

/** Interroga i totali anonimi. dove: 'app' | 'sito' | null (tutti e due). */
export function conteggi({ oggi, dal, righe, nuoveDaSempre, dispositivi, inUso }) {
  const scegli = (voce, { dove = null, da = '', a = '9', chiave } = {}) => righe.filter((r) => r.voce === voce && (!dove || r.dove === dove) && r.giorno >= da && r.giorno <= a && (!chiave || r.chiave === chiave));
  const totale = (voce, filtro) => scegli(voce, filtro).reduce((n, r) => n + r.numero, 0);
  const lunedi = sposta(oggi, -((new Date(`${oggi}T12:00:00Z`).getUTCDay() + 6) % 7));
  return { oggi, dal, dispositivi: dispositivi ?? { dal: null, tipi: {}, inUso: 0, ferme: 0, sparite: 0 },
    /** App in uso, un punto per sera; l'ultimo è adesso. */
    inUso: [...(inUso ?? []).filter((r) => r.giorno < oggi).map((r) => [r.giorno, r.numero]), [oggi, dispositivi?.inUso ?? 0]],
    ieri: sposta(oggi, -1), lunedi, mese: `${oggi.slice(0, 7)}-01`, totale,
    /** I nomi più frequenti: [[nome, numero]], dal più alto. */
    classifica(voce, filtro) { const m = new Map(); for (const r of scegli(voce, filtro)) m.set(r.chiave, (m.get(r.chiave) ?? 0) + r.numero); return [...m].sort((x, y) => y[1] - x[1]); },
    /** I giorni in cui un nome compare, dal primo: [[giorno, numero]]. */
    giorni: (voce, chiave) => scegli(voce, { chiave }).map((r) => [r.giorno, r.numero]).sort(([x], [y]) => x.localeCompare(y)),
    /** Un punto per giorno, anche quelli a zero, dal primo giorno di conteggio: [[giorno, numero]]. */
    perGiorno(voce, giorni, filtro) { const tutti = Array.from({ length: giorni }, (_, i) => sposta(oggi, i - giorni)); return tutti.filter((g) => g >= dal).map((g) => [g, totale(voce, { ...filtro, da: g, a: g })]); },
    perSettimana(voce, quante, filtro) { const tutte = Array.from({ length: quante }, (_, i) => sposta(lunedi, (i - quante + 1) * 7)); return tutte.filter((g) => sposta(g, 6) >= dal).map((g) => [g, totale(voce, { ...filtro, da: g, a: g })]); },
    installazioni: () => nuoveDaSempre.filter((r) => !r.chiave.startsWith('sito')).reduce((n, r) => n + r.numero, 0)
  };
}

/** Gli articoli più aperti oggi: [[articolo, aperture]], solo quelli ancora in archivio. */
export function piuLette(conti, articoli, quante) {
  const perId = new Map(articoli.map((a) => [a.id, a]));
  return conti.classifica('articolo', { da: conti.oggi }).filter(([id]) => perId.has(id)).slice(0, quante).map(([id, n]) => [perId.get(id), n]);
}

const RICERCA = ['Google', 'Bing', 'DuckDuckGo', 'Yahoo', 'Ecosia'], SOCIAL = ['Facebook', 'Instagram', 'X', 'LinkedIn', 'TikTok', 'Threads', 'YouTube', 'Reddit'], CHAT = ['WhatsApp', 'Telegram', 'Messenger', 'Gmail'];
const tipoDi = (nome) => (SOCIAL.includes(nome) ? 'Social' : CHAT.includes(nome) ? 'Chat' : 'Sito');
/**
 * Da dove arrivano le visite al sito e chi ha messo il link, dal giorno 'da' a oggi.
 * { arrivi: [[nome, visite]], posti: [{ nome, tipo, visite, prima, picco: [giorno, visite], nuovo } o { nome, tipo: 'Articolo', articolo, nuovo }], condivise: [[articolo, aperture]], social, condivisi, siti }
 */
export function chiLinka(conti, articoli, da) {
  const tutti = conti.classifica('arrivo', { da }), nuovoDa = sposta(conti.oggi, -6), perId = new Map(articoli.map((a) => [a.id, a]));
  const veri = tutti.filter(([n]) => !RICERCA.includes(n) && !['sconosciuto', 'condivisa'].includes(n));
  const posti = veri.map(([nome, visite]) => {
    const giorni = conti.giorni('arrivo', nome), prima = giorni[0][0];
    return { nome, tipo: tipoDi(nome), visite, prima, picco: giorni.filter(([g]) => g >= da).reduce((m, x) => (x[1] > m[1] ? x : m)), nuovo: prima >= nuovoDa };
  });
  // di ogni giornale l'articolo più recente: l'archivio va dal più nuovo al più vecchio
  const citati = articoli.filter((a) => a.citaNoi && oggiRoma(a.data) >= da), giornali = citati.filter((a, i) => citati.findIndex((x) => x.fonte === a.fonte) === i);
  const resto = tutti.filter(([n]) => tipoDi(n) === 'Sito' && veri.some(([v]) => v === n)), nomi = { condivisa: 'Link condivisi', sconosciuto: 'Non si sa' }, altri = resto.reduce((n, [, x]) => n + x, 0);
  const arrivi = [...tutti.filter(([n]) => !resto.some(([r]) => r === n) && n !== 'sconosciuto').map(([n, x]) => [nomi[n] ?? n, x]), ...(altri ? [['Altri siti', altri]] : [])].sort((a, b) => b[1] - a[1]);
  const ignoti = tutti.find(([n]) => n === 'sconosciuto')?.[1];
  return {
    arrivi: [...arrivi, ...(ignoti ? [[nomi.sconosciuto, ignoti]] : [])],
    posti: [...giornali.map((a) => ({ nome: a.fonte, tipo: 'Articolo', articolo: a, nuovo: oggiRoma(a.data) >= nuovoDa })), ...posti.sort((a, b) => b.nuovo - a.nuovo || b.visite - a.visite)],
    condivise: conti.classifica('condivisa', { da }).filter(([id]) => perId.has(id)).map(([id, n]) => [perId.get(id), n]),
    condivisi: conti.totale('condivisa', { da }), social: veri.filter(([n]) => SOCIAL.includes(n)).reduce((n, [, x]) => n + x, 0), siti: resto.length, citati: citati.length
  };
}

/** I numeri di Search Console di un periodo, confrontati con quello prima. prima: null se Google non arriva così indietro. */
export function numeriGoogle({ giorni, fine }, quanti) {
  const inizio = sposta(fine, 1 - quanti), somma = (righe) => righe.reduce((t, [, v, c, p]) => ({ visite: t.visite + v, comparse: t.comparse + c, peso: t.peso + p * c }), { visite: 0, comparse: 0, peso: 0 });
  const perGiorno = new Map(giorni.map((g) => [g[0], g])), di = (da, a) => giorni.filter(([g]) => g >= da && g <= a), adesso = somma(di(inizio, fine));
  const primo = giorni[0]?.[0], partenza = primo > inizio ? primo : inizio; // prima che Google conosca il sito non ci sono giorni
  const punti = []; if (primo) for (let g = partenza; g <= fine; g = sposta(g, 1)) punti.push([g, perGiorno.get(g)?.[1] ?? 0]);
  const vecchio = sposta(inizio, -quanti);
  return { visite: adesso.visite, comparse: adesso.comparse, posizione: adesso.comparse ? adesso.peso / adesso.comparse : null, prima: primo && primo <= vecchio ? somma(di(vecchio, sposta(inizio, -1))).visite : null, punti };
}
