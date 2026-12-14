// Assegna una categoria a ogni notizia: sezione del sito, poi parole chiave.
import { normalizza } from './testo.mjs';

export function assegnaCategoria(notizia, config) {
  const { categorie, traduzioneSezioniSito, predefinita } = config;
  // 1. sezione dichiarata dal sito
  for (const s of notizia.sezioniSito ?? []) {
    const trovata = traduzioneSezioniSito[s];
    if (trovata && categorie[trovata]) return trovata;
  }
  // 2. parole chiave (il titolo pesa il doppio del sottotitolo)
  const titolo = ' ' + normalizza(notizia.titolo) + ' ';
  const sotto = ' ' + normalizza(notizia.sottotitolo) + ' ';
  let migliore = null;
  let punti = 0;
  for (const [id, cat] of Object.entries(categorie)) {
    let p = 0;
    for (const parola of cat.parole) {
      const w = normalizza(parola);
      if (!w) continue;
      // la parola deve iniziare una parola del testo ("asl" non vale dentro "basilica")
      if (titolo.includes(` ${w}`)) p += 2;
      if (sotto.includes(` ${w}`)) p += 1;
    }
    if (p > punti) { punti = p; migliore = id; }
  }
  return migliore ?? predefinita;
}
