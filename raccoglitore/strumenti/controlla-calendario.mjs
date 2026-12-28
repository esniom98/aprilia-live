// Una volta a settimana: guarda se Federfarma Latina ha pubblicato un nuovo calendario dei turni di Aprilia (PDF).
// Se sì il giro diventa rosso, così GitHub manda la sua email a Simone: va ricopiato in dati/calendario-turni.json
// (e gli orari in dati/farmacie.json), poi si scrive qui sotto il nuovo nome del file in GIA_LETTO.
import { fileURLToPath } from 'node:url';

const PAGINA = 'https://www.federfarmalatina.it/farmacie-di-turno';
export const GIA_LETTO = '/media/attachments/2026/02/02/aprilia.pdf'; // calendario 2026

export const linkCalendario = (html) => String(html).match(/href="([^"]*\/aprilia[^"/]*\.pdf)"/i)?.[1] ?? null;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = await fetch(PAGINA, { headers: { 'user-agent': 'aprilia-live' }, signal: AbortSignal.timeout(30000) });
  const link = r.ok ? linkCalendario(await r.text()) : null;
  if (!link) { console.log(`::error::Calendario di Aprilia non trovato su ${PAGINA} (risposta ${r.status}): controllare a mano.`); process.exit(1); }
  if (link !== GIA_LETTO) { console.log(`::error::Federfarma Latina ha un nuovo calendario dei turni: ${new URL(link, PAGINA)}. Chiedere a Claude di inserirlo nell'app.`); process.exit(1); }
  console.log('Nessun calendario nuovo.');
}
