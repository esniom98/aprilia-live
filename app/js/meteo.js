// Meteo: logica senza grafica (facile da provare con `node --test`). I dati li scrive il raccoglitore in dati/meteo.json.

// Dopo quanti minuti dall'ultimo aggiornamento il meteo non si mostra più (meglio niente che un meteo vecchio).
export const MINUTI_METEO_VECCHIO = 180;

// Codici meteo internazionali (WMO) di Open-Meteo: descrizione in italiano e simbolo.
const CODICI = [
  [[0], 'Sereno', '☀️', '🌙'],
  [[1], 'Poco nuvoloso', '🌤️', '🌙'],
  [[2], 'Parzialmente nuvoloso', '⛅', '☁️'],
  [[3], 'Coperto', '☁️', '☁️'],
  [[45, 48], 'Nebbia', '🌫️', '🌫️'],
  [[51, 53, 55], 'Pioggerella', '🌦️', '🌧️'],
  [[56, 57], 'Pioggerella gelata', '🌧️', '🌧️'],
  [[61], 'Pioggia debole', '🌦️', '🌧️'],
  [[63], 'Pioggia', '🌧️', '🌧️'],
  [[65], 'Pioggia forte', '🌧️', '🌧️'],
  [[66, 67], 'Pioggia gelata', '🌧️', '🌧️'],
  [[71, 73, 75, 77], 'Neve', '🌨️', '🌨️'],
  [[80], 'Rovesci deboli', '🌦️', '🌧️'],
  [[81], 'Rovesci', '🌧️', '🌧️'],
  [[82], 'Rovesci violenti', '⛈️', '⛈️'],
  [[85, 86], 'Rovesci di neve', '🌨️', '🌨️'],
  [[95], 'Temporale', '⛈️', '⛈️'],
  [[96, 99], 'Temporale con grandine', '⛈️', '⛈️']
];

/** Descrizione e simbolo per un codice meteo; di notte il sereno diventa una luna. */
export function descrizioneMeteo(codice, giorno = true) {
  const voce = CODICI.find(([codici]) => codici.includes(codice));
  if (!voce) return { testo: 'Meteo', simbolo: '🌡️' };
  return { testo: voce[1], simbolo: giorno ? voce[2] : voce[3] };
}

/** Il meteo si può mostrare solo se è completo e abbastanza recente. */
export function meteoValido(meteo, adesso = Date.now()) {
  if (!meteo || typeof meteo.adesso?.temp !== 'number' || !Array.isArray(meteo.giorni) || !meteo.giorni.length) return false;
  const t = Date.parse(meteo.aggiornato);
  if (!Number.isFinite(t)) return false;
  const minuti = (adesso - t) / 60000;
  return minuti >= -5 && minuti <= MINUTI_METEO_VECCHIO; // un orologio del telefono in ritardo di pochi minuti non conta
}

const GIORNI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];

/** "Oggi", "Domani" o il nome del giorno. `oggi` è la data di Aprilia ("2026-12-16"), non quella del telefono. */
export function nomeGiorno(data, oggi) {
  const giorno = (d) => Date.UTC(...d.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n))));
  const diff = Math.round((giorno(data) - giorno(oggi)) / 86400000);
  if (diff === 0) return 'Oggi';
  if (diff === 1) return 'Domani';
  return GIORNI[new Date(giorno(data)).getUTCDay()];
}

/** "2026-12-16T17:00" -> "17:00" */
export const oraDi = (dataOra) => String(dataOra).slice(11, 16);

/** La data di Aprilia a cui si riferisce il meteo ("2026-12-16"). */
export const dataLocale = (meteo) => String(meteo.oraLocale).slice(0, 10);

/** Frase per il lettore di schermo della striscia in Home. */
export function frasePerLettore(meteo) {
  const { temp, codice, giorno } = meteo.adesso;
  const oggi = meteo.giorni[0];
  return `Meteo ad Aprilia: ${temp} gradi, ${descrizioneMeteo(codice, giorno).testo.toLowerCase()}. Massima ${oggi.max}, minima ${oggi.min}. Apri la pagina Aprilia oggi.`;
}

// Indice UV: parola e livello (0 = niente da segnalare ... 3 = alto) per colorare il riquadro.
export function livelloUv(uv) {
  if (typeof uv !== 'number' || !Number.isFinite(uv) || uv < 0) return null;
  if (uv < 3) return { testo: 'Basso', livello: 0 };
  if (uv < 6) return { testo: 'Moderato', livello: 1 };
  if (uv < 8) return { testo: 'Alto', livello: 2 };
  if (uv < 11) return { testo: 'Molto alto', livello: 3 };
  return { testo: 'Estremo', livello: 3 };
}

// Qualità dell'aria (indice europeo): parola e livello come sopra.
export function livelloAria(aqi) {
  if (typeof aqi !== 'number' || !Number.isFinite(aqi) || aqi < 0) return null;
  if (aqi <= 20) return { testo: 'Buona', livello: 0 };
  if (aqi <= 40) return { testo: 'Discreta', livello: 0 };
  if (aqi <= 60) return { testo: 'Moderata', livello: 1 };
  if (aqi <= 80) return { testo: 'Scadente', livello: 2 };
  return { testo: 'Molto scadente', livello: 3 };
}

const VENTI = ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ovest', 'Ovest', 'Nord-Ovest'];
/** Da dove soffia il vento: 79 gradi -> { sigla: 'E', nome: 'Est' }. */
export function direzioneVento(gradi) {
  if (typeof gradi !== 'number' || !Number.isFinite(gradi)) return null;
  const i = Math.round((((gradi % 360) + 360) % 360) / 45) % 8;
  return { nome: VENTI[i], sigla: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][i] };
}

// Modelli meteo di cui il raccoglitore fa la mediana (scritti in `meteo.modelli`): nome breve e chi li produce.
const NOMI_MODELLI = {
  italia_meteo_arpae_icon_2i: 'ICON-2I (ItaliaMeteo-Arpae)',
  icon_eu: 'ICON-EU (DWD)',
  ecmwf_ifs025: 'IFS (ECMWF)',
  arpege_europe: 'ARPEGE (Météo-France)'
};

/** Modelli usati, nell'ordine di quelli noti; i nomi sconosciuti si ignorano. */
export function modelliUsati(meteo) {
  const usati = Array.isArray(meteo?.modelli) ? meteo.modelli : [];
  return Object.keys(NOMI_MODELLI).filter((k) => usati.includes(k)).map((k) => NOMI_MODELLI[k]);
}
