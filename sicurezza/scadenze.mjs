// Legge le date di scadenza vere (chiave GitHub del pannello, token di Cloudflare, dominio) e le scrive nell'archivio del pannello,
// insieme al giorno dell'ultima copia di sicurezza. I passi per rinnovare sono in admin/pubblico/js/sicurezza.js.
import { readFile } from 'node:fs/promises';
import { connect } from 'node:net';
import { fileURLToPath } from 'node:url';
import { apriArchivio, chiediCloudflare, daAmbiente } from './cloudflare.mjs';

const DOMINIO = 'aprilialive.it';
// Nei giorni giusti l'operazione finisce con un errore: così GitHub può mandare la sua email a Simone
const GIORNI_EMAIL = [30, 14, 7, 3, 1, 0];
const TABELLA = await readFile(new URL('../admin/server/sicurezza.sql', import.meta.url), 'utf8');

// Ogni lettura dà { esito: 'data', data } | { esito: 'mai' } (non scade) | { esito: 'rifiutata' } (scaduta o annullata); se non si riesce a leggere, un errore.
const conData = (testo) => { const data = String(testo).match(/\d{4}-\d{2}-\d{2}/)?.[0]; if (!data) throw new Error('data non riconosciuta'); return { esito: 'data', data }; };

export async function chiaveGithub(chiave, progetto, fetchFn = fetch) {
  const r = await fetchFn(`https://api.github.com/repos/${progetto}`, { headers: { authorization: `Bearer ${chiave}`, accept: 'application/vnd.github+json', 'user-agent': 'aprilia-live' } });
  if (r.status === 401) return { esito: 'rifiutata' };
  if (!r.ok) throw new Error(`GitHub risponde ${r.status}`);
  const fine = r.headers.get('github-authentication-token-expiration');
  return fine ? conData(fine) : { esito: 'mai' };
}

export async function tokenCloudflare(accesso, fetchFn = fetch) {
  // il token può essere della persona o del conto: si chiede in tutti e due i posti
  let errore;
  for (const via of ['/user/tokens/verify', `/accounts/${accesso.conto}/tokens/verify`]) {
    try { const t = await chiediCloudflare(via, { ...accesso, fetchFn }); return t.expires_on ? conData(t.expires_on) : { esito: 'mai' }; } catch (e) { errore = e; }
  }
  throw errore;
}

const chiediNic = (dominio) => new Promise((bene, male) => {
  let testo = '';
  const c = connect({ host: 'whois.nic.it', port: 43, timeout: 15000 }, () => c.write(`${dominio}\r\n`));
  c.on('data', (d) => { testo += d; }).on('end', () => bene(testo)).on('error', male).on('timeout', () => c.destroy(new Error('il registro .it non risponde')));
});
export async function dominio(nome, chiedi = chiediNic) {
  return conData((await chiedi(nome)).match(/^Expire Date:\s*(\S+)/m)?.[1]);
}

export const oggiRoma = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
export const giorniA = (data, adesso) => Math.round((Date.parse(data) - Date.parse(oggiRoma(adesso))) / 864e5);

/** Scrive quello che si è riusciti a leggere. Se una lettura fallisce resta il valore di prima, con la sua data di controllo. */
export async function aggiorna(chiedi, letture, adesso) {
  await chiedi(TABELLA);
  const esiti = [];
  for (const [cosa, leggi] of letture) {
    try {
      const { esito, data = null } = await leggi();
      await chiedi('INSERT INTO sicurezza (cosa, esito, data, controllato) VALUES (?, ?, ?, ?) ON CONFLICT (cosa) DO UPDATE SET esito = excluded.esito, data = excluded.data, controllato = excluded.controllato', [cosa, esito, data, adesso]);
      esiti.push({ cosa, esito, data });
    } catch (e) { esiti.push({ cosa, esito: 'non letta', perche: e.message }); }
  }
  return esiti;
}
export const daAvvisare = (esiti, adesso) => esiti.filter((e) => e.cosa !== 'copia' && (e.esito === 'rifiutata' || (e.esito === 'data' && GIORNI_EMAIL.includes(giorniA(e.data, adesso)))));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env, accesso = daAmbiente(env), adesso = Date.now();
  if (!accesso) throw new Error('Servono CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID');
  // Per una chiave nuova: si aggiunge qui una riga e i suoi passi in admin/pubblico/js/sicurezza.js
  const esiti = await aggiorna(await apriArchivio('aprilia-live-conteggi', accesso), [
    env.COPIA_FATTA === 'si' && ['copia', async () => ({ esito: 'data', data: oggiRoma(adesso) })],
    env.PANNELLO_GITHUB_TOKEN && ['github', () => chiaveGithub(env.PANNELLO_GITHUB_TOKEN, env.GITHUB_REPOSITORY)],
    // chiave che collega il codice privato ai dati pubblici (docs/piano-codice-privato.md): c'è solo dopo la divisione
    env.CHIAVE_PONTE && ['ponte', () => chiaveGithub(env.CHIAVE_PONTE, env.GITHUB_REPOSITORY)],
    ['cloudflare', () => tokenCloudflare(accesso)],
    ['dominio', () => dominio(DOMINIO)]
  ].filter(Boolean), adesso);
  for (const e of esiti) console.log(`${e.cosa}: ${e.data ?? e.esito}${e.perche ? ` (${e.perche})` : ''}`);
  for (const e of esiti.filter((x) => x.esito === 'non letta')) console.log(`::warning::Non riesco a leggere la scadenza: ${e.cosa}`);
  const avvisi = daAvvisare(esiti, adesso);
  for (const e of avvisi) console.log(`::error::${e.cosa}: ${e.data ? `scade il ${e.data}` : 'non funziona più'}. I passi per rinnovare sono in https://admin.aprilialive.it/#sicurezza`);
  if (avvisi.length) process.exitCode = 1;
}
