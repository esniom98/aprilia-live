// Tiene solo le notizie sulla CITTÀ di Aprilia: scarta l'Aprilia motocicletta e le altre omonimie.
import { normalizza } from './testo.mjs';

const contiene = (testo, lista) => lista.some((p) => testo.includes(` ${normalizza(p)}`));

/**
 * modo:
 *  - "provincia": giornale locale, basta che nomini Aprilia e non sia moto/omonimia
 *  - "nazionale": giornale nazionale, serve anche una conferma di luogo (Latina, Lazio, sindaco di Aprilia...)
 */
export function eAprilia(notizia, filtro, modo = 'provincia') {
  const titolo = ` ${normalizza(notizia.titolo)} `;
  const resto = ` ${normalizza(`${notizia.sottotitolo} ${notizia.link} ${(notizia.sezioniSito ?? []).join(' ')}`)} `;
  const testo = titolo + resto;
  if (!/\baprilia\b/.test(testo)) return false;
  if (contiene(testo, filtro.altroLuogo ?? [])) return false;
  // Se il titolo cita Aprilia e parla di moto: è la moto. Se ne parla solo il testo si guarda anche lì.
  if (contiene(testo, filtro.moto ?? [])) {
    // eccezione: conferma forte di città nel titolo ("ad Aprilia", "comune di Aprilia") e nessuna parola moto nel titolo
    const motoNelTitolo = contiene(titolo, filtro.moto ?? []);
    const cittaNelTitolo = /\b(ad|a|di|in|comune di|sindaco di|citta di)\s+aprilia\b/.test(titolo) || /^ aprilia /.test(titolo);
    if (motoNelTitolo || !cittaNelTitolo) return false;
  }
  if (modo === 'nazionale') return contiene(testo, filtro.conferme ?? []);
  return true;
}

/**
 * Una notizia entra solo se il luogo principale è la città di Aprilia.
 *  - ambito "aprilia" (giornali dedicati alla città): basta che non sia moto/omonimia né chiaramente di un altro comune
 *  - ambito "provincia" (giornali della provincia o generalisti): deve citare Aprilia nel titolo, nel sottotitolo o nell'indirizzo
 */
export function ammessa(articolo, ambito, filtro, luogoCfg, luogoPrincipale) {
  const titolo = ` ${normalizza(articolo.titolo)} `;
  const testo = titolo + ` ${normalizza(`${articolo.sottotitolo ?? ''} ${articolo.link ?? ''}`)} `;
  if (contiene(testo, filtro.altroLuogo ?? [])) return false;
  const citaAprilia = /\baprilia\b/.test(testo);
  if (citaAprilia && contiene(testo, filtro.moto ?? [])) {
    const motoNelTitolo = contiene(titolo, filtro.moto ?? []);
    const cittaNelTitolo = /\b(ad|a|di|in|comune di|sindaco di|citta di)\s+aprilia\b/.test(titolo) || /^ aprilia /.test(titolo);
    if (motoNelTitolo || !cittaNelTitolo) return false;
  }
  const { luogo } = luogoPrincipale(articolo, luogoCfg);
  if (luogo === 'altro') return false;
  if (ambito === 'aprilia') return true;
  return luogo === 'aprilia';
}
