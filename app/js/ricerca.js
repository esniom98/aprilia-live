// Ricerca unica (versione per computer): da una domanda scritta come viene trova la pagina giusta, una farmacia, un numero, dove si butta un oggetto,
// come arrivare in un posto, un annuncio o una notizia. Solo logica, senza grafica: si prova con `node --test`.
import { filtraFarmacie } from './farmacie.js';
import { gruppiDi, corrisponde, semplice } from './numeri.js';
import { cercaPosti } from './bus.js';
import { tuttiRecenti } from './necrologi.js';
import { cercaOggetto } from './rifiuti.js';
import { scegliStorie } from './logica.js';

// Parole che non servono a capire cosa si cerca
const VUOTE = new Set('a ad al alla allo ai agli alle di del della dello dei degli delle da dal dalla in nel nella per con su sul sulla il lo la i gli le un uno una e o che come dove quando quale oggi domani adesso ora aprilia vicino trovo trovare arrivo arrivare andare vado si mi'.split(' '));

// Le parole con cui si cerca ogni pagina. Basta l'inizio di una parola ("farm" trova le farmacie).
const PAGINE = [
  ['farmacie', 'farmacia farmacie turno medicine medicinali notte notturna aperta aperte'],
  ['rifiuti', 'rifiuti rifiuto raccolta differenziata spazzatura immondizia zona calendario butto buttare organico umido carta cartone plastica metalli vetro secco indifferenziata ecocentro isola ecologica'],
  ['bus', 'trasporti autobus bus pullman corriera cotral treno treni stazione fermata fermate orari linea linee percorso'],
  ['oggi', 'meteo tempo previsioni pioggia piove temperatura gradi vento sole neve temporale umidita'],
  ['necrologi', 'necrologi necrologio funerale funerali lutto lutti annunci esequie'],
  ['carburanti', 'carburanti carburante benzina gasolio diesel gpl metano distributore distributori benzinaio prezzo prezzi'],
  ['numeri', 'numeri numero telefono telefoni utili emergenza emergenze'],
  ['home', 'notizie notizia giornale cronaca']
].map(([vista, parole]) => [vista, parole.split(' ')]);
const MEZZI = /^(autobus|bus|pullman|corrier\w*|cotral|tren[oi]|orar[io]\w*|percorso|linea|linee)$/;

/** Le parole utili di una domanda: "treni per Roma" diventa ['treni', 'roma']. */
export const paroleDi = (domanda) => semplice(domanda).split(/[^a-z0-9]+/).filter((p) => p && !VUOTE.has(p));

/**
 * Le risposte a una domanda, divise per tipo: { pagine: [vista], farmacie, numeri, oggetti, posti, annunci, notizie }.
 * dati = { farmacie, numeri, cosaButto, orario (del giorno, tutte le reti), necrologi, storie }; ognuno può mancare.
 */
export function cercaTutto(dati, domanda, { oggi, nascondiAltriComuni = true } = {}) {
  const vuoto = { pagine: [], farmacie: [], numeri: [], oggetti: [], posti: [], annunci: [], notizie: [] };
  const parole = paroleDi(domanda);
  if (!parole.length || parole.join('').length < 2) return vuoto;
  const frase = parole.join(' ');
  const comincia = (elenco, p) => p.length >= 3 && elenco.some((x) => x.startsWith(p));
  const pagine = PAGINE.map(([vista, elenco]) => [vista, parole.filter((p) => comincia(elenco, p)).length]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([vista]) => vista);
  // "farmacia via dei Lauri", "treni per Roma": tolta la parola che dice la pagina, il resto dice quale farmacia o quale posto
  const senza = (vista) => parole.filter((p) => !comincia(PAGINE.find(([v]) => v === vista)[1], p)).join(' ');
  const farmacia = senza('farmacie');
  const posto = parole.filter((p) => !MEZZI.test(p)).join(' ');
  return {
    pagine,
    farmacie: farmacia ? filtraFarmacie(dati.farmacie ?? [], { cerca: farmacia }).slice(0, 4) : [],
    numeri: gruppiDi(dati.numeri).flatMap((g) => g.voci).filter((v) => corrisponde(v, frase)).slice(0, 4),
    oggetti: cercaOggetto(dati.cosaButto, frase, 4),
    posti: posto && dati.orario ? cercaPosti(dati.orario, posto, 3) : [],
    annunci: frase.length >= 3 && dati.necrologi ? tuttiRecenti(dati.necrologi, oggi).filter((a) => parole.every((p) => semplice(a.nome).includes(p))).slice(0, 4) : [],
    notizie: scegliStorie(dati.storie ?? [], { ricerca: frase, nascondiAltriComuni }).slice(0, 8)
  };
}

export const quanteRisposte = (r) => Object.values(r).reduce((n, x) => n + x.length, 0);
