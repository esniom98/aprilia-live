// IL GIUDICE: per i casi dubbi del raggruppamento (due storie che si somigliano ma non abbastanza per le regole)
// si chiede a Claude, un modello linguistico, di leggere i due articoli e dire se raccontano lo STESSO fatto.
//  - Si accende solo se c'è la chiave ANTHROPIC_API_KEY (segreto di GitHub Actions). Senza chiave, o se Claude non risponde,
//    restano le regole di sempre: i casi dubbi restano separati.
//  - Ogni coppia si chiede UNA volta sola: la risposta si salva in dati/giudizi.json e vale per sempre (anche nei giri dopo).
//  - Al massimo 'massimoPerGiro' domande a ogni giro e 'massimoAlGiorno' nelle ultime 24 ore (spesa sotto controllo, anche se
//    qualcosa va storto); le altre ai giri dopo.
//  - Severo contro le unioni sbagliate: si unisce solo con "stesso fatto" e sicurezza "alta".
// Regole in dati/config/ranking.json → raggruppamento.giudice.

export const ISTRUZIONI = `Sei il redattore di un'app di notizie locali di Aprilia (provincia di Latina).
Ricevi due notizie (titolo, sottotitolo e l'inizio del testo, se c'è), uscite a poche ore di distanza su giornali diversi o sullo stesso giornale.
Devi dire se raccontano lo STESSO FATTO, cioè lo stesso episodio o la stessa vicenda puntuale, e quindi vanno mostrate come una notizia sola con più fonti.

Stesso fatto: lo stesso arresto, incidente, incendio, delibera, nomina, partita, evento, comunicato, anche scritto con parole diverse,
con numeri arrotondati in modo diverso (8mila o 11mila euro) o con un dettaglio in più; anche un aggiornamento della stessa vicenda
(es. l'arresto e poi la convalida dell'arresto della stessa persona) se esce entro due giorni.
NON stesso fatto: due episodi diversi dello stesso tipo (due incidenti, due arresti di persone diverse, due partite, due eventi
nello stesso teatro), due notizie diverse sullo stesso argomento generale (es. due avvisi diversi del Comune, due notizie diverse
sulla stessa scuola o sulla stessa società), persone, età, luoghi o date che non coincidono.

Nel dubbio rispondi che NON è lo stesso fatto: unire per errore due notizie diverse è peggio che lasciarle separate.
Rispondi solo con il JSON richiesto. "motivo": una frase breve in italiano.`;

const SCHEMA = {
  type: 'object',
  properties: {
    stesso_fatto: { type: 'boolean' },
    sicurezza: { type: 'string', enum: ['alta', 'media', 'bassa'] },
    motivo: { type: 'string' }
  },
  required: ['stesso_fatto', 'sicurezza', 'motivo'],
  additionalProperties: false
};

export const VALORI_GIUDICE = { attivo: true, modello: 'claude-opus-5-5', sforzo: 'low', massimoPerGiro: 10, massimoAlGiorno: 40, caratteriTesto: 1500 };

/** Chiave della coppia: gli id dei due articoli scelti, in ordine (così A-B e B-A sono la stessa domanda). */
export const chiaveCoppia = (a, b) => [a.id, b.id].sort().join('|');

function scheda(a, testo, caratteri) {
  const righe = [`Giornale: ${a.fonte ?? a.fonteId ?? ''}`, `Uscita: ${a.data ?? ''}`, `Titolo: ${a.titolo ?? ''}`];
  if (a.sottotitolo) righe.push(`Sottotitolo: ${a.sottotitolo}`);
  if (testo) righe.push(`Testo: ${testo.slice(0, caratteri)}`);
  return righe.join('\n');
}

export function domanda(a, b, testoA, testoB, caratteri = VALORI_GIUDICE.caratteriTesto) {
  return `NOTIZIA 1\n${scheda(a, testoA, caratteri)}\n\nNOTIZIA 2\n${scheda(b, testoB, caratteri)}\n\nSono lo stesso fatto?`;
}

/**
 * Crea il giudice. chiedi(a, b, testoA, testoB) → { stesso, sicurezza, motivo } oppure null (non disponibile o errore).
 * 'cliente' serve alle prove (finto Claude); di solito si crea dal pacchetto ufficiale @anthropic-ai/sdk.
 */
export async function creaGiudice(cfg = {}, { cliente = null, env = process.env, log = () => {} } = {}) {
  const G = { ...VALORI_GIUDICE, ...(cfg.raggruppamento?.giudice ?? {}) };
  if (!G.attivo) return null;
  let client = cliente;
  if (!client) {
    if (!env.ANTHROPIC_API_KEY) return null;
    try {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 60_000 });
    } catch (e) { log(`giudice non disponibile: ${e.message}`); return null; }
  }
  let domande = 0;
  const giudice = {
    regole: G,
    get domande() { return domande; },
    async chiedi(a, b, testoA, testoB) {
      if (domande >= G.massimoPerGiro) return null;
      domande++;
      try {
        const richiesta = {
          model: G.modello,
          max_tokens: 2000,
          system: ISTRUZIONI,
          output_config: { effort: G.sforzo, format: { type: 'json_schema', schema: SCHEMA } },
          messages: [{ role: 'user', content: domanda(a, b, testoA, testoB, G.caratteriTesto) }]
        };
        // Opus e Sonnet: se il modello rifiuta una domanda, risponde un altro modello (riserva gestita da Anthropic)
        const conRiserva = /^claude-(opus|sonnet|fable)-/.test(G.modello);
        const risposta = conRiserva
          ? await client.beta.messages.create({ ...richiesta, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
          : await client.messages.create(richiesta);
        if (risposta.stop_reason === 'refusal') return null;
        const blocco = risposta.content.find((c) => c.type === 'text');
        const r = JSON.parse(blocco?.text ?? '');
        if (typeof r.stesso_fatto !== 'boolean') return null;
        return { stesso: r.stesso_fatto, sicurezza: r.sicurezza, motivo: String(r.motivo ?? '').slice(0, 200) };
      } catch (e) {
        log(`giudice: ${e.status ?? ''} ${e.message}`);
        return null;
      }
    }
  };
  return giudice;
}
