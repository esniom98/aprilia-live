// Legge e scrive i file del progetto su GitHub. Ogni salvataggio è una modifica con il suo nome: si può sempre tornare indietro.
const API = 'https://api.github.com';
// Solo questi file si possono leggere dal pannello
export const FILE = Object.fromEntries([
  ...['notizie', 'archivio', 'stato', 'suggerimenti-siti', 'meteo', 'turno', 'farmacie', 'rifiuti', 'necrologi', 'bus', 'cotral', 'treni', 'versione', 'carburanti', 'messaggi'].map((n) => [n, `dati/${n}.json`]),
  ...['siti', 'siti-ignorati', 'correzioni', 'pagine-google'].map((n) => [n, `dati/config/${n}.json`]),
  ['distributori', 'dati/config/carburanti.json']
]);
// Chi firma le modifiche: il programma, così l'email di Simone non finisce nella storia pubblica del progetto
const FIRMA = { name: 'Pannello Aprilia Live', email: 'aprilia-live-bot@users.noreply.github.com' };

const inBase64 = (testo) => { let s = ''; for (const b of new TextEncoder().encode(testo)) s += String.fromCharCode(b); return btoa(s); };
const daBase64 = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export function archivio(env, fetchFn = fetch) {
  const chiedi = (nome, altro = {}, accetta = 'application/vnd.github+json') => fetchFn(`${API}/repos/${env.GITHUB_REPO}/contents/${FILE[nome] ?? nome}${altro.method ? '' : '?ref=main'}`, {
    ...altro, headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: accetta, 'user-agent': 'aprilia-live-admin', 'x-github-api-version': '2022-11-28' }
  });
  return {
    /** Il file così com'è, senza aprirlo (alcuni sono grandi). */
    async leggi(nome) {
      const r = await chiedi(nome, {}, 'application/vnd.github.raw+json');
      if (!r.ok) throw new Error(`GitHub non dà ${nome} (${r.status})`);
      return r.body;
    },
    /** Le ultime modifiche fatte dal pannello a un file: [{ quando, frase }]. */
    async storia(nome) {
      const r = await fetchFn(`${API}/repos/${env.GITHUB_REPO}/commits?sha=main&per_page=30&path=${encodeURIComponent(FILE[nome])}`, { headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'aprilia-live-admin', 'x-github-api-version': '2022-11-28' } });
      if (!r.ok) throw new Error(`GitHub non dà la storia di ${nome} (${r.status})`);
      return (await r.json()).filter((c) => c.commit.message.startsWith('Pannello: ')).map((c) => ({ quando: c.commit.author.date, frase: c.commit.message.split('\n')[0].slice(10) }));
    },
    /** Salva un'immagine nuova (base64) in dati/messaggi/. Il nome è sempre nuovo: non si sovrascrive niente. */
    async immagine({ nome, contenuto }) {
      const s = await chiedi(`dati/messaggi/${nome}`, { method: 'PUT', body: JSON.stringify({ message: 'Pannello: immagine di un messaggio', content: contenuto, branch: 'main', author: FIRMA, committer: FIRMA }) });
      if (!s.ok) throw new Error(`GitHub non salva l'immagine (${s.status})`);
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
