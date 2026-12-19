// Tiene solo le notizie sulla CITTÀ di Aprilia: scarta l'Aprilia motocicletta e le altre omonimie.
import { normalizza } from './testo.mjs';

const contiene = (testo, lista) => lista.some((p) => testo.includes(` ${normalizza(p)}`));
const dominio = (url) => { try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

/**
 * Testata di moto e motori (es. Motorcycle Sports da Google Notizie): scartata sempre, anche se il titolo
 * non ha parole da moto ("Márquez: avvisai Ducati di Aprilia..."). Guarda il sito del giornale (fonteUrl,
 * o il link se non è di Google) e il nome della testata. Elenchi in filtro-aprilia.json → fontiMoto.
 */
export function fonteMoto(notizia, filtro) {
  const cfg = filtro.fontiMoto ?? {};
  const domini = (cfg.domini ?? []).map((d) => d.toLowerCase());
  for (const url of [notizia.fonteUrl, notizia.link]) {
    const d = dominio(url);
    if (d && domini.some((x) => d === x || d.endsWith(`.${x}`))) return true;
  }
  // nome della testata: solo per Google Notizie (per i siti letti direttamente è il nome scelto da noi)
  const nome = ` ${normalizza(notizia.fonteNome ?? (notizia.fonteId === 'googlenews' ? notizia.fonte ?? '' : ''))} `;
  return contiene(nome, cfg.paroleNelNome ?? []);
}

/**
 * Conferma forte che si parla della città: titolo che inizia con "Aprilia", "ad/a/in Aprilia", "comune/sindaco di Aprilia"
 * nel titolo, oppure una delle "conferme" di luogo (Latina, Pontina, Campoverde...). "di Aprilia" da solo NON basta:
 * può essere la casa motociclistica ("Márquez: avvisai Ducati di Aprilia...", 16/12).
 */
export function cittaCerta(notizia, filtro) {
  const titolo = ` ${normalizza(notizia.titolo)} `;
  if (/^ aprilia /.test(titolo) || /\b(ad|a|in|comune di|sindaco di|citta di)\s+aprilia\b/.test(titolo)) return true;
  const testo = titolo + ` ${normalizza(`${notizia.sottotitolo ?? ''} ${(notizia.sezioniSito ?? []).join(' ')}`)} `;
  return contiene(testo, filtro.conferme ?? []);
}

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
  if (fonteMoto(notizia, filtro)) return false;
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

// Una frase vale se una parola del testo inizia così; con '$' in fondo deve essere la parola intera.
const haFrase = (testo, lista) => lista.some((p) => {
  const intera = p.endsWith('$');
  const f = normalizza(intera ? p.slice(0, -1) : p);
  return f && testo.includes(intera ? ` ${f} ` : ` ${f}`);
});

/**
 * Notizia senza legame con la città, anche se arriva da un giornale locale (19/12: "Se Gesù nascesse oggi in Italia,
 * avrebbe diritto all'assegno unico?" di Sfera Magazine, che mette tutti gli articoli sotto /aprilia/).
 * Vale solo se Aprilia (o un suo quartiere) NON è nel titolo né nel sottotitolo ('dove' di luogoPrincipale):
 *  - argomenti religiosi o generici (filtro.fuoriTema.temiGenerali): scartata;
 *  - frasi da notizia nazionale, "in Italia", "gli italiani" (filtro.fuoriTema.portataNazionale): scartata solo se
 *    Aprilia sta soltanto nell'indirizzo dell'articolo.
 */
export function fuoriTema(articolo, filtro, dove) {
  if (dove === 'titolo' || dove === 'sottotitolo') return false;
  const cfg = filtro.fuoriTema ?? {};
  const testo = ` ${normalizza(`${articolo.titolo ?? ''} ${articolo.sottotitolo ?? ''}`)} `;
  if (haFrase(testo, cfg.temiGenerali ?? [])) return true;
  return dove === 'indirizzo' && haFrase(testo, cfg.portataNazionale ?? []);
}

/**
 * Una notizia entra solo se il luogo principale è la città di Aprilia.
 *  - ambito "aprilia" (giornali dedicati alla città): basta che non sia moto/omonimia né chiaramente di un altro comune
 *  - ambito "provincia" (giornali della provincia o generalisti): deve citare Aprilia nel titolo, nel sottotitolo o nell'indirizzo
 */
export function ammessa(articolo, ambito, filtro, luogoCfg, luogoPrincipale) {
  const titolo = ` ${normalizza(articolo.titolo)} `;
  const testo = titolo + ` ${normalizza(`${articolo.sottotitolo ?? ''} ${articolo.link ?? ''}`)} `;
  if (fonteMoto(articolo, filtro)) return false;
  if (contiene(testo, filtro.altroLuogo ?? [])) return false;
  const citaAprilia = /\baprilia\b/.test(testo);
  if (citaAprilia && contiene(testo, filtro.moto ?? [])) {
    const motoNelTitolo = contiene(titolo, filtro.moto ?? []);
    const cittaNelTitolo = /\b(ad|a|di|in|comune di|sindaco di|citta di)\s+aprilia\b/.test(titolo) || /^ aprilia /.test(titolo);
    if (motoNelTitolo || !cittaNelTitolo) return false;
  }
  const { luogo, dove } = luogoPrincipale(articolo, luogoCfg);
  if (luogo === 'altro') return false;
  if (fuoriTema(articolo, filtro, dove)) return false;
  if (ambito === 'aprilia') return true;
  return luogo === 'aprilia';
}

/**
 * "Solo come fonte": articolo scartato da ammessa() SOLO perché il titolo inizia con un altro comune,
 * ma che nel titolo cita anche Aprilia (o un suo quartiere). Es. Il Caffè: "Nettuno, tentato omicidio la notte
 * di Halloween: arrestato ad Aprilia il quinto componente del gruppo".
 * Non crea una notizia sua: compare solo tra le fonti di una storia già ammessa sullo stesso fatto
 * (vedi costruisciStorie in classifica.mjs). Così la regola del comune in testa al titolo resta com'è.
 */
export function soloComeFonte(articolo, filtro, luogoCfg, luogoPrincipale) {
  if (!luogoCfg) return false;
  const titolo = ` ${normalizza(articolo.titolo)} `;
  const testo = titolo + ` ${normalizza(`${articolo.sottotitolo ?? ''} ${articolo.link ?? ''}`)} `;
  if (contiene(testo, filtro.altroLuogo ?? [])) return false;
  if (contiene(testo, filtro.moto ?? []) || fonteMoto(articolo, filtro)) return false;
  if (luogoPrincipale(articolo, luogoCfg).dove !== 'inizio-titolo') return false;
  // Aprilia nel resto del titolo: si toglie il comune in testa e si guarda se resta un luogo di Aprilia
  const resto = { titolo: String(articolo.titolo ?? '').replace(/^[^,:\-–—]*[,:\-–—]/, ''), sottotitolo: '', link: '' };
  return luogoPrincipale(resto, luogoCfg).luogo === 'aprilia';
}
