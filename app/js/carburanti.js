// Carburanti: solo logica (dati/carburanti.json, lo scrive il raccoglitore con i file del Ministero). Provata in test/carburanti.test.mjs.
export const TIPI_CARBURANTE = [['benzina', 'Benzina'], ['gasolio', 'Gasolio'], ['gpl', 'GPL'], ['metano', 'Metano']];
export const CENTRO = { lat: 41.5946, lon: 12.6542 }; // piazza Roma: da qui si misura finché non si sa dove si è
const GIORNI_VALIDI = 3; // con un file più vecchio i prezzi non si mostrano
export const LITRI_PIENO = 50;

export const nomeTipo = (tipo) => (TIPI_CARBURANTE.find(([t]) => t === tipo) ?? TIPI_CARBURANTE[0])[1];
export const tipoValido = (tipo) => (TIPI_CARBURANTE.some(([t]) => t === tipo) ? tipo : 'benzina');
export const carburantiValidi = (d) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d.estrazione ?? '') && Array.isArray(d.distributori) && d.distributori.every((x) => x && x.id && x.prezzi);
/** oggi: 'AAAA-MM-GG'. */
/** Il giorno dell'ultima lettura: quella in tempo reale ("vivo"), se c'è, è più fresca del file. */
export const giornoDati = (d) => (d.vivo ?? '').slice(0, 10) || d.estrazione;
export const carburantiRecenti = (d, oggi) => carburantiValidi(d) && (Date.parse(oggi) - Date.parse(giornoDati(d))) / 864e5 <= GIORNI_VALIDI;

const ROMA = { timeZone: 'Europe/Rome' };
/** "Prezzi letti il 28 dicembre alle 19:00", oppure quelli del file delle 8. */
export function quandoLetti(d) {
  const giorno = (iso) => new Date(iso).toLocaleDateString('it-IT', { ...ROMA, day: 'numeric', month: 'long' });
  if (!d.vivo) return `Prezzi in vigore alle 8 del ${giorno(`${d.estrazione}T12:00:00Z`)}`;
  return `Prezzi letti il ${giorno(d.vivo)} alle ${new Date(d.vivo).toLocaleTimeString('it-IT', { ...ROMA, hour: '2-digit', minute: '2-digit' })}`;
}

export const euro = (n) => n.toFixed(3).replace('.', ',');
export const giornoMese = (data) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;

/** Distanza in linea d'aria, in chilometri. */
export function km(a, b) {
  return Math.hypot((a.lat - b.lat) * 111.2, (a.lon - b.lon) * 111.2 * Math.cos((b.lat * Math.PI) / 180));
}
export const testoKm = (n) => `${n.toFixed(1).replace('.', ',')} km`;

/** I distributori che vendono quel carburante, dal più economico (a pari prezzo, il dato più fresco). Con "da": anche la distanza. */
export function classifica(dati, tipo, da = null) {
  return (dati?.distributori ?? []).filter((x) => !x.nascosto && x.prezzi[tipo])
    .map((x) => ({ ...x, ...x.prezzi[tipo], km: da && x.lat != null ? km(x, da) : null }))
    .sort((a, b) => a.prezzo - b.prezzo || b.data.localeCompare(a.data) || a.nome.localeCompare(b.nome));
}
export const piuVicini = (elenco) => elenco.filter((x) => x.km != null).sort((a, b) => a.km - b.km);

/** Fascia di prezzo tra quelli di oggi: 'basso' (il terzo più economico), 'alto' (il terzo più caro) o 'medio'. */
export function fascia(prezzo, elenco) {
  const p = elenco.map((x) => x.prezzo).sort((a, b) => a - b);
  if (p.length < 3) return prezzo === p[0] ? 'basso' : 'alto';
  if (prezzo <= p[Math.floor((p.length - 1) / 3)]) return 'basso';
  return prezzo >= p[Math.ceil(((p.length - 1) * 2) / 3)] && prezzo > p[0] ? 'alto' : 'medio';
}

/** Quanto si risparmia su un pieno rispetto al più caro; 0 se non ha senso dirlo (il metano si vende a chili). */
export function risparmio(prezzo, elenco, tipo) {
  if (tipo === 'metano' || !elenco.length) return 0;
  return Math.round((Math.max(...elenco.map((x) => x.prezzo)) - prezzo) * LITRI_PIENO * 100) / 100;
}

/** Il navigatore del telefono, verso il distributore. */
export const linkPortami = (x) => (x.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lon}`
  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x.nome} ${x.indirizzo}, Aprilia LT`)}`);
