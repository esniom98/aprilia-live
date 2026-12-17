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
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,sunrise,sunset'
  });
  return `https://api.open-meteo.com/v1/forecast?${p}`;
}

const numero = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const intero = (v) => (numero(v) === null ? null : Math.round(v));
const decimo = (v) => (numero(v) === null ? null : Math.round(v * 10) / 10);
const orario = (t) => (typeof t === 'string' && /T\d{2}:\d{2}/.test(t) ? t.slice(11, 16) : null); // "2026-12-16T07:12" -> "07:12"

// Trasforma la risposta di Open-Meteo nel piccolo file che serve all'app. Se mancano i dati essenziali restituisce null
// (così non si pubblica mai un meteo a metà). Gli orari sono quelli di Aprilia, come li dà Open-Meteo ("2026-12-16T16:15").
export function normalizzaMeteo(r, adesso = new Date()) {
  const c = r?.current;
  const gradi = intero(c?.temperature_2m);
  if (!c || gradi === null || numero(c.weather_code) === null || typeof c.time !== 'string') return null;

  // prossime 12 fasce, ogni 2 ore (24 ore), a partire dall'ora piena successiva a quella attuale
  const ore = [];
  const h = r.hourly;
  if (h && Array.isArray(h.time)) {
    const dopo = h.time.findIndex((t) => t > c.time);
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
        mm: decimo(d.precipitation_sum?.[i]), ventoMax: intero(d.wind_speed_10m_max?.[i]), alba: orario(d.sunrise?.[i]), tramonto: orario(d.sunset?.[i]) });
    }
  }
  if (!giorni.length) return null;

  return {
    aggiornato: adesso.toISOString(),
    oraLocale: c.time,
    adesso: { temp: gradi, percepita: intero(c.apparent_temperature), umidita: intero(c.relative_humidity_2m), vento: intero(c.wind_speed_10m), codice: c.weather_code, giorno: c.is_day !== 0 },
    ore,
    giorni,
    fonte: { nome: 'Open-Meteo.com', link: 'https://open-meteo.com/', licenza: 'CC BY 4.0' }
  };
}

export async function scaricaMeteo({ fetchFn = fetch, adesso = new Date() } = {}) {
  const r = await fetchFn(indirizzoMeteo(), { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Open-Meteo ha risposto ${r.status}`);
  const meteo = normalizzaMeteo(await r.json(), adesso);
  if (!meteo) throw new Error('risposta di Open-Meteo incompleta');
  return meteo;
}
