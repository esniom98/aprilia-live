// Legge e scrive i file del progetto su GitHub. Ogni salvataggio è una modifica con il suo nome: si può sempre tornare indietro.
const API = 'https://api.github.com';
// Solo questi file si possono leggere dal pannello
export const FILE = Object.fromEntries([
  ...['notizie', 'archivio', 'stato', 'suggerimenti-siti', 'meteo', 'turno', 'farmacie', 'rifiuti', 'necrologi', 'bus', 'cotral', 'treni', 'versione'].map((n) => [n, `dati/${n}.json`]),
  ...['siti', 'siti-ignorati', 'correzioni', 'pagine-google'].map((n) => [n, `dati/config/${n}.json`])
]);
// Chi firma le modifiche: il programma, così l'email di Simone non finisce nella storia pubblica del progetto
const FIRMA = { name: 'Pannello Aprilia Live', email: 'aprilia-live-bot@users.noreply.github.com' };

const inBase64 = (testo) => { let s = ''; for (const b of new TextEncoder().encode(testo)) s += String.fromCharCode(b); return btoa(s); };
const daBase64 = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

// Questi stanno nel repository privato del codice (GITHUB_REPO_CODICE, messo da pubblica-pannello.yml); gli altri in quello
// pubblico dei dati (GITHUB_REPO). Prima della divisione (docs/piano-codice-privato.md) i due sono lo stesso repository.
export const PRIVATI = new Set(['siti', 'siti-ignorati', 'correzioni', 'pagine-google', 'suggerimenti-siti']);
const repository = (env, nome) => (PRIVATI.has(nome) && env.GITHUB_REPO_CODICE) || env.GITHUB_REPO;

export function archivio(env, fetchFn = fetch) {
  const chiedi = (nome, altro = {}, accetta = 'application/vnd.github+json') => fetchFn(`${API}/repos/${repository(env, nome)}/contents/${FILE[nome]}${altro.method ? '' : '?ref=main'}`, {
    ...altro, headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: accetta, 'user-agent': 'aprilia-live-admin', 'x-github-api-version': '2022-11-28' }
  });
  return {
    /** Il file così com'è, senza aprirlo (alcuni sono grandi). */
    async leggi(nome) {
      const r = await chiedi(nome, {}, 'application/vnd.github.raw+json');
      if (!r.ok) throw new Error(`GitHub non dà ${nome} (${r.status})`);
      return r.body;
    },
    /** Rilegge il file, applica la modifica e lo salva. Se intanto è cambiato riprova con quello nuovo. */
    async cambia(nome, modifica, descrizione) {
      for (let prova = 0; prova < 3; prova++) {
        const r = await chiedi(nome);
        if (!r.ok && r.status !== 404) throw new Error(`GitHub non dà ${nome} (${r.status})`);
        const file = r.ok ? await r.json() : null;
        const prima = file ? daBase64(file.content) : null;
        const dati = modifica(prima ? JSON.parse(prima) : null);
        const dopo = `${JSON.stringify(dati, null, 2)}\n`;
        if (dopo === prima) return dati;
        const s = await chiedi(nome, { method: 'PUT', body: JSON.stringify({ message: `Pannello: ${descrizione}`, content: inBase64(dopo), branch: 'main', ...(file && { sha: file.sha }), author: FIRMA, committer: FIRMA }) });
        if (s.ok) return dati;
        if (s.status !== 409 && s.status !== 422) throw new Error(`GitHub non salva ${nome} (${s.status})`);
      }
      throw new Error('Il file cambia di continuo, riprova tra un minuto');
    }
  };
}
