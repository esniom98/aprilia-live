// Gli archivi (database D1) su Cloudflare, usati direttamente da GitHub Actions.
const API = 'https://api.cloudflare.com/client/v4';

export async function chiediCloudflare(via, { token, corpo, fetchFn = fetch }) {
  const r = await fetchFn(`${API}${via}`, { method: corpo ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, ...(corpo && { body: JSON.stringify(corpo) }) });
  const dati = await r.json().catch(() => null);
  if (!r.ok || !dati?.success) throw new Error(`Cloudflare risponde ${r.status}: ${dati?.errors?.map((e) => e.message).join('; ') || 'nessuna spiegazione'}`);
  return dati.result;
}

/** Apre l'archivio con quel nome; con crea: true lo crea se non c'è. Restituisce chiedi(sql, valori) → righe. */
export async function apriArchivio(nome, { conto, crea = false, ...accesso }) {
  const base = `/accounts/${conto}/d1/database`;
  let trovato = (await chiediCloudflare(`${base}?name=${encodeURIComponent(nome)}&per_page=100`, accesso)).find((d) => d.name === nome);
  if (!trovato && crea) trovato = await chiediCloudflare(base, { ...accesso, corpo: { name: nome, primary_location_hint: 'weur' } });
  if (!trovato) throw new Error(`Su Cloudflare non c'è l'archivio ${nome}`);
  return async (sql, valori = []) => (await chiediCloudflare(`${base}/${trovato.uuid}/query`, { ...accesso, corpo: { sql, params: valori } }))[0].results;
}

/** I due valori di Cloudflare presi dai segreti; null se mancano. */
export const daAmbiente = (env) => (env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_ACCOUNT_ID ? { token: env.CLOUDFLARE_API_TOKEN, conto: env.CLOUDFLARE_ACCOUNT_ID } : null);
