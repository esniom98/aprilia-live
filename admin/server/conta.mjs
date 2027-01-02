// Riceve dall'app i conteggi anonimi e li somma. Non salva indirizzi di rete, cookie o codici del dispositivo; l'indirizzo si legge solo quando si vota, per fermare i voti ripetuti (voti.mjs).
import siti from '../../dati/config/siti.json' with { type: 'json' };
import { righeDa, somma, presenza, lettura, presente, chiudiGiornata } from './totali.mjs';
import { vota, letto, pulisciVotanti } from './voti.mjs';

const TESTATE = siti.map((s) => s.nome);
const DA_DOVE = ['https://aprilialive.it', 'https://www.aprilialive.it', 'https://esniom98.github.io', 'https://localhost'];

export async function conta(richiesta, env, adesso = Date.now(), fetchFn = fetch) {
  if (richiesta.method !== 'POST' || !DA_DOVE.includes(richiesta.headers.get('origin'))) return new Response(null, { status: 404 });
  const corpo = await richiesta.text();
  if (corpo.length > 2000) return new Response(null, { status: 413 });
  let segnale; try { segnale = JSON.parse(corpo); } catch { return new Response(null, { status: 400 }); }
  if (segnale?.voto !== undefined) {
    const chi = { indirizzo: richiesta.headers.get('cf-connecting-ip') ?? '', browser: (richiesta.headers.get('user-agent') ?? '').slice(0, 300) };
    const esito = await vota(env.CONTEGGI, segnale, chi, adesso, fetchFn);
    return Response.json(esito === 'contato' ? { contato: true } : { errore: esito === 'ripetuto' ? 'Voto già arrivato' : 'Sondaggio chiuso' }, { status: { contato: 200, ripetuto: 403, chiuso: 409 }[esito], headers: { 'access-control-allow-origin': richiesta.headers.get('origin') } });
  }
  if (segnale?.letto !== undefined) { await letto(env.CONTEGGI, segnale, adesso, fetchFn); return new Response(null, { status: 204 }); }
  if (segnale?.adesso !== undefined) { await presente(env.CONTEGGI, segnale, adesso); return new Response(null, { status: 204 }); }
  if (segnale?.presenza !== undefined) { await presenza(env.CONTEGGI, segnale, adesso); return new Response(null, { status: 204 }); }
  if (segnale?.lettura !== undefined) { await lettura(env.CONTEGGI, segnale, adesso); return new Response(null, { status: 204 }); }
  const righe = righeDa(segnale, adesso, TESTATE);
  if (righe.length) await somma(env.CONTEGGI, righe);
  return new Response(null, { status: 204 });
}

export default {
  async fetch(richiesta, env) {
    try { return await conta(richiesta, env); } catch (e) { console.error(e); return new Response(null, { status: 500 }); }
  },
  async scheduled(evento, env) { await chiudiGiornata(env.CONTEGGI, evento.scheduledTime); await pulisciVotanti(env.CONTEGGI, evento.scheduledTime); }
};
