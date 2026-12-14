// Scarica notizie e informazioni di versione, provando più indirizzi.
export async function scaricaJson(indirizzi, attesaMs = 8000) {
  let ultimoErrore;
  for (const url of indirizzi) {
    try {
      const r = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(attesaMs) });
      if (!r.ok) throw new Error(`risposta ${r.status}`);
      return await r.json();
    } catch (e) {
      ultimoErrore = e;
    }
  }
  throw ultimoErrore ?? new Error('nessun indirizzo');
}
