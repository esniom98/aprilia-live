// "Quanto è importante questa notizia per chi vive ad Aprilia?"
// Guarda parole e frasi nel titolo e nel sottotitolo e restituisce un moltiplicatore:
// > 1 notizia importante, < 1 notizia leggera/futile. Tutti i pesi stanno in dati/config/rilevanza.json.
import { normalizza } from './testo.mjs';

const limita = (x, min, max) => Math.min(max, Math.max(min, x));

function trova(testo, frase) {
  const inizio = frase.startsWith('^');
  const f = normalizza(inizio ? frase.slice(1) : frase);
  if (!f) return false;
  return inizio ? testo.startsWith(` ${f} `) || testo.startsWith(` ${f}`) : testo.includes(` ${f}`);
}

export function calcolaRilevanza(notizia, categoria, cfg) {
  const titolo = ` ${normalizza(notizia.titolo)} `;
  const sotto = ` ${normalizza(notizia.sottotitolo ?? '')} `;
  let punti = 0;
  const motivi = [];
  for (const [nome, gruppo] of Object.entries(cfg.gruppi)) {
    const trovate = [];
    for (const frase of gruppo.frasi) {
      const nelTitolo = trova(titolo, frase);
      const nelSotto = !nelTitolo && trova(sotto, frase);
      if (nelTitolo) trovate.push({ frase, valore: gruppo.peso * cfg.pesoTitolo });
      else if (nelSotto) trovate.push({ frase, valore: gruppo.peso * cfg.pesoSottotitolo });
    }
    // di ogni gruppo contano solo le parole più forti
    trovate.sort((a, b) => Math.abs(b.valore) - Math.abs(a.valore));
    for (const t of trovate.slice(0, cfg.maxParoleGruppo)) {
      punti += t.valore;
      motivi.push(`${nome}: ${t.frase} (${t.valore > 0 ? '+' : ''}${t.valore})`);
    }
  }
  // collegamento con la città di Aprilia
  let localita = 'non-indicata';
  const l = cfg.luogo;
  if (l) {
    if (l.citta.some((x) => trova(titolo, x))) { punti += l.bonusCitta; motivi.push(`luogo: Aprilia nel titolo (+${l.bonusCitta})`); localita = 'aprilia'; }
    else if (l.citta.some((x) => trova(sotto, x))) { punti += l.bonusCitta / 2; motivi.push(`luogo: Aprilia nel sottotitolo (+${l.bonusCitta / 2})`); localita = 'aprilia'; }
    else if (l.altriComuni.some((x) => trova(titolo, x) || trova(sotto, x))) { motivi.push(`luogo: solo altri comuni (x${l.moltiplicatoreAltriComuni})`); localita = 'altro'; }
  }
  const base = cfg.categorie[categoria] ?? 1;
  const fuoriCitta = localita === 'altro' ? l.moltiplicatoreAltriComuni : 1;
  const moltiplicatore = limita(base * Math.pow(2, punti / cfg.scala), cfg.min, cfg.max) * fuoriCitta;
  return { moltiplicatore: Math.round(moltiplicatore * 1000) / 1000, punti, motivi, localita };
}
