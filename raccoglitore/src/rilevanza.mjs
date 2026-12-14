// "Quanto è importante questa notizia per chi vive ad Aprilia?"
// Guarda parole e frasi nel titolo e nel sottotitolo e restituisce un moltiplicatore:
// > 1 notizia importante, < 1 notizia leggera/futile. Tutti i pesi stanno in dati/config/rilevanza.json.
import { normalizza } from './testo.mjs';

const limita = (x, min, max) => Math.min(max, Math.max(min, x));

// Una frase vale se inizia una parola del testo ("arrest" trova "arrestato"). Con $ in fondo vale solo come parola intera
// ("dia$" non trova "diabete"). Con ^ davanti vale solo all'inizio del titolo.
function trova(testo, frase) {
  const inizio = frase.startsWith('^');
  const intera = frase.endsWith('$');
  const f = normalizza(frase.slice(inizio ? 1 : 0, intera ? -1 : undefined));
  if (!f) return false;
  if (inizio) return intera ? testo.startsWith(` ${f} `) : testo.startsWith(` ${f}`);
  return intera ? testo.includes(` ${f} `) : testo.includes(` ${f}`);
}

/**
 * Dove si svolge la notizia? Restituisce 'aprilia', 'altro' (un altro comune) o 'non-indicata', e dove è stato trovato.
 * Regole (in ordine):
 *  1. Il titolo INIZIA con un altro comune ("Nettuno, ...", "Latina - ...", "Roma: ..."): è quel comune, anche se più avanti cita Aprilia.
 *  2. Aprilia (o un suo quartiere) nel titolo: Aprilia.
 *  3. Nel titolo c'è un altro comune e Aprilia compare solo nel sottotitolo: l'altro comune.
 *  4. Aprilia nel sottotitolo o nell'indirizzo (URL) dell'articolo: Aprilia.
 *  5. Solo altri comuni nel testo: altro. Altrimenti: non indicata.
 */
export function luogoPrincipale(notizia, luogo) {
  const titolo = ` ${normalizza(notizia.titolo)} `;
  const sotto = ` ${normalizza(notizia.sottotitolo ?? '')} `;
  const indirizzo = ` ${normalizza(String(notizia.link ?? '').replace(/^https?:\/\/[^/]+/, ''))} `;
  if (!luogo) return { luogo: 'non-indicata', dove: null };
  const altro = (testo) => luogo.altriComuni.some((x) => trova(testo, x));
  const aprilia = (testo) => luogo.citta.some((x) => trova(testo, x));
  const inizioAltro = (luogo.comuniInizioTitolo ?? []).some((c) => {
    const re = new RegExp(`^\\s*${normalizza(c)}\\s*(,|-|:|–|—)`);
    return re.test(String(notizia.titolo).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  });
  if (inizioAltro) return { luogo: 'altro', dove: 'inizio-titolo' };
  if (aprilia(titolo)) return { luogo: 'aprilia', dove: 'titolo' };
  if (altro(titolo)) return { luogo: 'altro', dove: 'titolo' };
  if (aprilia(sotto)) return { luogo: 'aprilia', dove: 'sottotitolo' };
  if (/ aprilia /.test(indirizzo)) return { luogo: 'aprilia', dove: 'indirizzo' };
  if (altro(sotto)) return { luogo: 'altro', dove: 'sottotitolo' };
  return { luogo: 'non-indicata', dove: null };
}

export function calcolaRilevanza(notizia, categoria, cfg) {
  const titolo = ` ${normalizza(notizia.titolo)} `;
  const sotto = ` ${normalizza(notizia.sottotitolo ?? '')} `;
  let punti = 0;
  const motivi = [];
  for (const [nome, gruppo] of Object.entries(cfg.gruppi)) {
    const trovate = [];
    const intero = `${titolo} ${sotto}`;
    for (const frase of gruppo.frasi) {
      // contesti che annullano la frase (es. "operazione sconti" non è un'operazione di polizia)
      if (gruppo.escludi?.[frase]?.some((x) => trova(intero, x))) continue;
      const nelTitolo = trova(titolo, frase);
      const nelSotto = !nelTitolo && trova(sotto, frase);
      if (nelTitolo) trovate.push({ frase, valore: gruppo.peso * cfg.pesoTitolo });
      else if (nelSotto) trovate.push({ frase, valore: gruppo.peso * cfg.pesoSottotitolo });
    }
    // di ogni gruppo contano solo le parole più forti
    trovate.sort((a, b) => Math.abs(b.valore) - Math.abs(a.valore));
    // niente doppioni: "arrest" e "arrestato" sono la stessa cosa, contano una volta sola
    const distinte = [];
    for (const t of trovate) {
      const n = normalizza(t.frase.replace(/^\^|\$$/g, ''));
      if (distinte.some((d) => d.n.startsWith(n) || n.startsWith(d.n))) continue;
      distinte.push({ ...t, n });
    }
    for (const t of distinte.slice(0, cfg.maxParoleGruppo)) {
      punti += t.valore;
      motivi.push(`${nome}: ${t.frase} (${t.valore > 0 ? '+' : ''}${t.valore})`);
    }
  }
  // collegamento con la città di Aprilia
  let localita = 'non-indicata';
  const l = cfg.luogo;
  if (l) {
    const r = luogoPrincipale(notizia, l);
    localita = r.luogo;
    if (r.luogo === 'aprilia') {
      const v = r.dove === 'titolo' ? l.bonusCitta : l.bonusCitta / 2;
      punti += v;
      motivi.push(`luogo: Aprilia ${r.dove === 'titolo' ? 'nel titolo' : r.dove === 'sottotitolo' ? 'nel sottotitolo' : "nell'indirizzo"} (+${v})`);
    } else if (r.luogo === 'altro') motivi.push(`luogo: solo altri comuni (x${l.moltiplicatoreAltriComuni})`);
  }
  const base = cfg.categorie[categoria] ?? 1;
  const fuoriCitta = localita === 'altro' ? l.moltiplicatoreAltriComuni : 1;
  const moltiplicatore = limita(base * Math.pow(2, punti / cfg.scala), cfg.min, cfg.max) * fuoriCitta;
  return { moltiplicatore: Math.round(moltiplicatore * 1000) / 1000, punti, motivi, localita };
}
