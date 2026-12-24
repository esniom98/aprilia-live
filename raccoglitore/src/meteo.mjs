// Meteo di Aprilia da Open-Meteo (https://open-meteo.com, dati sotto licenza CC BY 4.0, uso gratuito senza pubblicità).
// Il raccoglitore scarica il meteo e lo salva in dati/meteo.json: i telefoni leggono quel file, non Open-Meteo.
import { USER_AGENT } from './immagini.mjs';

// Centro di Aprilia (LT).
export const LATITUDINE = 41.5934;
export const LONGITUDINE = 12.6528;

export function indirizzoMeteo() {
  const p = new URLSearchParams({
    latitude: String(LATITUDINE),
    longitude: String(LONGITUDINE),
    timezone: 'Europe/Rome',
    forecast_days: '7',
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day',
    hourly: 'temperature_2m,weather_code,precipitation_probability,wind_speed_10m,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset'
  });
  return `https://api.open-meteo.com/v1/forecast?${p}`;
}

// Modelli meteo confrontati per rendere più precisi gradi e pioggia in millimetri (tutti letti tramite Open-Meteo).
// Il valore pubblicato è la MEDIANA dei modelli che rispondono: un modello che sbaglia di molto non pesa.
export const MODELLI = ['italia_meteo_arpae_icon_2i', 'icon_eu', 'ecmwf_ifs025', 'arpege_europe'];

export function indirizzoModelli() {
  const p = new URLSearchParams({
    latitude: String(LATITUDINE), longitude: String(LONGITUDINE), timezone: 'Europe/Rome', forecast_days: '7', models: MODELLI.join(','),
    hourly: 'temperature_2m', daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum'
  });
  return `https://api.open-meteo.com/v1/forecast?${p}`;
}

/** Mediana dei numeri validi (null se non ce n'è nessuno). */
export function mediana(valori) {
  const v = valori.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

// Migliora gradi (ore, minime, massime) e millimetri di pioggia con la mediana dei modelli. Servono almeno 2 modelli che hanno
// il dato: altrimenti resta quello del meteo di base. Restituisce i modelli che hanno contribuito (per mostrarli in basso).
export function affinaConModelli(meteo, r) {
  if (!r?.hourly?.time || !r?.daily?.time) return [];
  const usati = new Set();
  const per = (blocco, nome, i) => MODELLI.map((m) => {
    const x = blocco[`${nome}_${m}`]?.[i];
    if (typeof x === 'number' && Number.isFinite(x)) usati.add(m);
    return x;
  }).filter((x) => typeof x === 'number' && Number.isFinite(x));
  const tempi = new Map(r.hourly.time.map((t, i) => [t, i]));
  for (const o of [...meteo.ore, ...(meteo.oraPerOra ?? [])]) {
    const v = per(r.hourly, 'temperature_2m', tempi.get(o.ora));
    if (v.length >= 2) o.temp = Math.round(mediana(v));
  }
  const giorni = new Map(r.daily.time.map((t, i) => [t, i]));
  for (const g of meteo.giorni) {
    for (const o of g.ore ?? []) {
      const v = per(r.hourly, 'temperature_2m', tempi.get(`${g.data}T${o.ora}`));
      if (v.length >= 2) o.temp = Math.round(mediana(v));
    }
    const i = giorni.get(g.data);
    const max = per(r.daily, 'temperature_2m_max', i);
    const min = per(r.daily, 'temperature_2m_min', i);
    const mm = per(r.daily, 'precipitation_sum', i);
    if (max.length >= 2 && min.length >= 2) { g.max = Math.round(mediana(max)); g.min = Math.round(mediana(min)); if (g.min > g.max) g.min = g.max; }
    if (mm.length >= 2) g.mm = decimo(mediana(mm));
  }
  return MODELLI.filter((m) => usati.has(m));
}

// Qualità dell'aria (servizio gratuito a parte di Open-Meteo): indice europeo, da 0 a 100 e oltre.
export function indirizzoAria() {
  const p = new URLSearchParams({ latitude: String(LATITUDINE), longitude: String(LONGITUDINE), timezone: 'Europe/Rome', current: 'european_aqi,pm2_5' });
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${p}`;
}

export const FASCE_GIORNO = ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];

const numero = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const intero = (v) => (numero(v) === null ? null : Math.round(v));
const decimo = (v) => (numero(v) === null ? null : Math.round(v * 10) / 10);
const orario = (t) => (typeof t === 'string' && /T\d{2}:\d{2}/.test(t) ? t.slice(11, 16) : null); // "2026-12-16T07:12" -> "07:12"

// Trasforma la risposta di Open-Meteo nel piccolo file che serve all'app. Se mancano i dati essenziali restituisce null
// (così non si pubblica mai un meteo a metà). Gli orari sono quelli di Aprilia, come li dà Open-Meteo ("2026-12-16T16:15").
export function normalizzaMeteo(r, adesso = new Date(), aria = null) {
  const c = r?.current;
  const gradi = intero(c?.temperature_2m);
  if (!c || gradi === null || numero(c.weather_code) === null || typeof c.time !== 'string') return null;

  // prossime 12 fasce, ogni 2 ore (24 ore), a partire dall'ora piena successiva a quella attuale
  const ore = [];
  // le stesse 24 ore, ma una per una e con il vento: le usa solo la pagina Meteo su computer (sul telefono restano le fasce di 2 ore)
  const oraPerOra = [];
  const h = r.hourly;
  if (h && Array.isArray(h.time)) {
    const dopo = h.time.findIndex((t) => t > c.time);
    for (let i = dopo; i >= 0 && i < h.time.length && oraPerOra.length < 24; i++) {
      const t = intero(h.temperature_2m?.[i]);
      const codice = numero(h.weather_code?.[i]);
      if (t === null || codice === null) continue;
      oraPerOra.push({ ora: h.time[i], temp: t, codice, giorno: h.is_day?.[i] !== 0, pioggia: intero(h.precipitation_probability?.[i]), vento: intero(h.wind_speed_10m?.[i]) });
    }
    for (let i = dopo; i >= 0 && i < h.time.length && ore.length < 12; i += 2) {
      const t = intero(h.temperature_2m?.[i]);
      const codice = numero(h.weather_code?.[i]);
      if (t === null || codice === null) continue;
      ore.push({ ora: h.time[i], temp: t, codice, giorno: h.is_day?.[i] !== 0, pioggia: intero(h.precipitation_probability?.[i]) });
    }
  }

  const giorni = [];
  const d = r.daily;
  if (d && Array.isArray(d.time)) {
    for (let i = 0; i < d.time.length && giorni.length < 7; i++) {
      const min = intero(d.temperature_2m_min?.[i]);
      const max = intero(d.temperature_2m_max?.[i]);
      const codice = numero(d.weather_code?.[i]);
      if (min === null || max === null || codice === null) continue;
      giorni.push({ data: d.time[i], codice, min, max, pioggia: intero(d.precipitation_probability_max?.[i]),
        mm: decimo(d.precipitation_sum?.[i]), ventoMax: intero(d.wind_speed_10m_max?.[i]), uv: decimo(d.uv_index_max?.[i]), alba: orario(d.sunrise?.[i]), tramonto: orario(d.sunset?.[i]) });
    }
  }
  if (!giorni.length) return null;
  // per ogni giorno 6 fasce (ogni 3 ore, dalle 6 alle 21) per la finestra dei dettagli
  if (h && Array.isArray(h.time)) {
    for (const g of giorni) {
      g.ore = [];
      for (const ora of FASCE_GIORNO) {
        const i = h.time.indexOf(`${g.data}T${ora}`);
        const t = i >= 0 ? intero(h.temperature_2m?.[i]) : null;
        const codice = i >= 0 ? numero(h.weather_code?.[i]) : null;
        if (t !== null && codice !== null) g.ore.push({ ora, temp: t, codice, giorno: h.is_day?.[i] !== 0, pioggia: intero(h.precipitation_probability?.[i]) });
      }
    }
  }

  return {
    aggiornato: adesso.toISOString(),
    oraLocale: c.time,
    adesso: { temp: gradi, percepita: intero(c.apparent_temperature), umidita: intero(c.relative_humidity_2m), vento: intero(c.wind_speed_10m), direzione: intero(c.wind_direction_10m), raffiche: intero(c.wind_gusts_10m), codice: c.weather_code, giorno: c.is_day !== 0 },
    ore,
    oraPerOra,
    giorni,
    aria: normalizzaAria(aria),
    fonte: { nome: 'Open-Meteo.com', link: 'https://open-meteo.com/', licenza: 'CC BY 4.0' }
  };
}

// Qualità dell'aria: se manca o non è un numero giusto resta null e l'app non mostra il riquadro.
export function normalizzaAria(r) {
  const aqi = intero(r?.current?.european_aqi);
  if (aqi === null || aqi < 0) return null;
  return { aqi, pm25: decimo(r.current.pm2_5) };
}

export async function scaricaMeteo({ fetchFn = fetch, adesso = new Date() } = {}) {
  const r = await fetchFn(indirizzoMeteo(), { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Open-Meteo ha risposto ${r.status}`);
  // la qualità dell'aria è un extra: se non risponde il meteo si pubblica lo stesso, senza quel riquadro
  const aria = await fetchFn(indirizzoAria(), { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(10000) }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  const meteo = normalizzaMeteo(await r.json(), adesso, aria);
  if (!meteo) throw new Error('risposta di Open-Meteo incompleta');
  // confronto tra più modelli: è un extra, se non risponde restano i dati di base
  const modelli = await fetchFn(indirizzoModelli(), { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15000) }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  meteo.modelli = modelli ? affinaConModelli(meteo, modelli) : [];
  return meteo;
}
