// Ogni giorno controlla che le statistiche arrivino: il programma risponde e ieri si sono contate pagine e articoli.
// Se qualcosa non va l'operazione finisce con un errore, così GitHub manda la sua email a Simone; lo stesso avviso è nel pannello, in Oggi.
// Il registro è pubblico: qui non si scrivono mai i numeri.
import { fileURLToPath } from 'node:url';
import { guastoConteggi } from '../admin/pubblico/js/conti.js';
import { leggiTotali } from '../admin/server/totali.mjs';
import { INDIRIZZO_CONTEGGIO } from '../app/js/config.js';
import { apriArchivio, daAmbiente } from './cloudflare.mjs';

/** L'archivio visto come lo vede il pannello (D1), sopra chiedi(sql, valori). Solo per leggere. */
export const comeD1 = (chiedi) => ({ prepare(sql) {
  const con = (valori) => ({ bind: (...altri) => con(altri), all: async () => ({ results: await chiedi(sql, valori) }), first: async () => (await chiedi(sql, valori))[0] ?? null });
  return con([]);
} });

/** Cosa non va, o null. Il segnale vuoto non conta niente (admin/server/conta.mjs). */
export async function controlla(chiedi, adesso, fetchFn = fetch) {
  const stato = await fetchFn(INDIRIZZO_CONTEGGIO, { method: 'POST', headers: { origin: 'https://aprilialive.it' }, body: '{}' }).then((r) => r.status, () => 0);
  if (stato !== 204) return `il programma dei conteggi non risponde bene (${stato || 'irraggiungibile'})`;
  return guastoConteggi(await leggiTotali(comeD1(chiedi), adesso), adesso);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const accesso = daAmbiente(process.env);
  if (!accesso) throw new Error('Servono CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID');
  const guasto = await controlla(await apriArchivio('aprilia-live-conteggi', accesso), Date.now());
  if (guasto) { console.log(`::error::Statistiche: ${guasto}. Si vedono in https://admin.aprilialive.it/#numeri`); process.exitCode = 1; } else console.log('Statistiche: arrivano');
}
