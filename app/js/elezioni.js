// Elezioni comunali: solo logica (nessuna pagina), provata in test/elezioni.test.mjs.
// I candidati sono scritti a mano (dati/elezioni.json), le notizie le raccoglie il raccoglitore (dati/elezioni-notizie.json).
export const GIORNI_SENZA_SONDAGGI = 15; // legge 28/2000, art. 8

export function elezioniValide(d) {
  return !!d && typeof d.aggiornato === 'string' && Array.isArray(d.candidati)
    && d.candidati.every((c) => c && typeof c.id === 'string' && typeof c.nome === 'string' && Array.isArray(c.partiti) && Array.isArray(c.proposte));
}

/** La sezione si vede se i dati ci sono, è accesa e c'è almeno un candidato. */
export const elezioniVisibili = (d) => elezioniValide(d) && d.attiva !== false && d.candidati.length > 0;

/** In ordine alfabetico di cognome: nessuno viene messo prima per scelta nostra. */
export const candidatiInOrdine = (d) => [...d.candidati].sort((a, b) => (a.cognome ?? a.nome).localeCompare(b.cognome ?? b.nome, 'it'));

export const iniziali = (nome) => nome.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

const formato = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
export function giorno(data) {
  const t = Date.parse(data);
  return Number.isFinite(t) ? formato.format(t) : '';
}

/** Le frasi che si alternano nella card del menù. */
export function frasiCard(d) {
  const n = d.candidati.length;
  return [
    n === 1 ? '1 candidato sindaco' : `${n} candidati sindaco`,
    n === 1 ? 'Scopri cosa propone' : 'Scopri cosa propongono',
    d.dataVoto ? `Si vota il ${giorno(d.dataVoto)}` : 'Data da fissare'
  ];
}

/** Le notizie sulle elezioni, di tutti o di un candidato. Nei 15 giorni prima del voto si nascondono i sondaggi. */
export function notizieElezioni(n, d, candidato = null, adesso = Date.now()) {
  const voto = d?.dataVoto ? Date.parse(d.dataVoto) : NaN;
  const silenzio = Number.isFinite(voto) && adesso >= voto - GIORNI_SENZA_SONDAGGI * 86400000;
  return (Array.isArray(n?.notizie) ? n.notizie : [])
    .filter((x) => x?.titolo && x?.link)
    .filter((x) => !candidato || x.candidati?.includes(candidato))
    .filter((x) => !(silenzio && /sondagg/i.test(x.titolo)));
}
