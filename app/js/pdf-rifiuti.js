// Il PDF della raccolta differenziata: un mese e una zona, un foglio A4 con una casella colorata per giorno, da stampare, appendere o mandare.
import { foglio, A4 } from './pdf.js';
import { giorniDelMese, nomeMese, caratteri } from './pdf-turni.js';
import { consegna } from './consegna.js';
import { nomeFesta } from './farmacie.js';
import { GLIFI, ZONE, giorniZona, tipoDelGiorno, tipoUsuale, numeroGiorno, piuGiorni } from './rifiuti.js';
import { INDIRIZZO_APP } from './config.js';

const C = { viola: '#5B2FB0', chiaro: '#F2ECFB', lime: '#C6F432', testo: '#1B1330', grigio: '#5A5270', bianco: '#FFFFFF', rosso: '#B3382B', rosa: '#FBEDEB', niente: '#F6F4FA' };
// Per ogni rifiuto: fondo e scritte, gli stessi colori della scheda (css/stile.css)
const T = { O: ['#8B5E3C', '#FFFFFF'], C: ['#2F6FD6', '#FFFFFF'], PM: ['#EDB500', '#2B2100'], V: ['#1F9D5C', '#FFFFFF'], SR: ['#6B7893', '#FFFFFF'] };
const RIGHE = { O: ['Organico'], C: ['Carta', 'e cartone'], PM: ['Plastica', 'e metalli'], V: ['Vetro'], SR: ['Secco', 'residuo'] };
const M = 34, L = A4.largo - M * 2, D = A4.largo - M;
const PAGINA = `${INDIRIZZO_APP}rifiuti`;
// Il codice da inquadrare: apre https://aprilialive.it/rifiuti. Se cambia l'indirizzo va rifatto (una prova controlla che sia questo).
export const CODICE_RIFIUTI_DI = 'https://aprilialive.it/rifiuti';
const CODICE = [
  '11111110101001000001101111111',
  '10000010011001101110101000001',
  '10111010011000001010001011101',
  '10111010000110010101101011101',
  '10111010110111010011101011101',
  '10000010110110101000001000001',
  '11111110101010101010101111111',
  '00000000010010011000000000000',
  '01111111011001100100000110001',
  '01101101011000111101111011001',
  '00011011000110001010011010100',
  '11101100110001110001111111010',
  '11111111001111001100110100111',
  '01100001010100101011111011001',
  '10110011101001010000101100000',
  '00001001100100100010001011000',
  '01010110011111000100000101111',
  '10101001101100111111101111011',
  '10100110001001100000101111000',
  '10111101110110001010001000011',
  '10011011100110000101111110101',
  '00000000101111001110100011011',
  '11111110111101111011101010000',
  '10000010111100010001100011010',
  '10111010110110110010111111101',
  '10111010111110010111110101100',
  '10111010100101110011111110110',
  '10000010100011010000110011010',
  '11111110011000010101011010100'];
const maiuscola = (t) => t[0].toUpperCase() + t.slice(1);

export const nomeFileRifiuti = (zona, iso) => `raccolta-differenziata-aprilia-zona-${zona}-${nomeMese(iso).replace(' ', '-')}.pdf`;

/** I mesi da proporre per la zona, questo e il prossimo: [{ giorno, id, scritta, quando }]. Solo quelli di cui si conoscono tutti i giorni: mai un foglio con dei buchi. */
export function mesiPronti(dati, zona, oggi) {
  if (!giorniZona(dati, zona)) return [];
  const dopo = piuGiorni(giorniDelMese(oggi).at(-1), 1);
  return [{ giorno: oggi, id: 'mese', scritta: 'Calendario del mese' }, { giorno: dopo, id: 'mese-dopo', scritta: 'Mese prossimo' }]
    .filter(({ giorno }) => giorniDelMese(giorno).every((iso) => tipoDelGiorno(dati, zona, iso) != null))
    .map((x) => ({ ...x, quando: maiuscola(nomeMese(x.giorno)) }));
}

function testata(F, zona, giorno) {
  F.riquadro(0, 0, A4.largo, 90, { colore: C.viola }); F.riquadro(0, 90, A4.largo, 4, { colore: C.lime });
  F.riquadro(M, 19, 52, 52, { colore: C.bianco, raggi: 14 }); F.tratto(GLIFI.SR, M + 8, 27, 36, C.viola, 1.9);
  const x = M + 66;
  F.testo('Raccolta differenziata ad Aprilia', x, 34, { misura: 13, peso: 'forte', colore: C.lime });
  F.testo(maiuscola(nomeMese(giorno)), x, 65, { misura: 30, peso: 'forte', colore: C.bianco, stretto: -0.5 });
  F.riquadro(D - 38, 20, 38, 19, { colore: C.lime, raggi: 5 }); F.testo('LIVE', D - 19, 33.8, { misura: 12, peso: 'forte', colore: C.testo, da: 'centro' });
  F.testo('Aprilia', D - 43, 34.5, { misura: 15, peso: 'forte', colore: C.bianco, da: 'destra', stretto: -0.2 });
  F.legame(INDIRIZZO_APP, D - 95, 16, 95, 27);
  F.testo(`Zona ${zona}`, D, 67, { misura: 24, peso: 'forte', colore: C.lime, da: 'destra', stretto: -0.3 });
  F.testo(ZONE[zona - 1].luoghi, A4.largo / 2, 110, { misura: 9, peso: 'medio', colore: C.grigio, da: 'centro', entro: L });
}

function fondo(F) {
  const y = 733, a = 64;
  F.riquadro(M, y, L, a, { colore: C.chiaro, raggi: 12 }); F.riquadro(M + 6, y + 6, 54, 54, { colore: C.bianco, raggi: 6 }); F.quadretti(CODICE, M + 9, y + 9, 48, C.testo);
  F.testo('Guarda cosa si ritira oggi', M + 72, y + 20, { misura: 9.4, peso: 'medio', colore: C.grigio });
  F.testo('aprilialive.it/rifiuti', M + 72, y + 38, { misura: 15, peso: 'forte', colore: C.testo });
  F.testo('Inquadra il codice con il telefono', M + 72, y + 53, { misura: 9.4, peso: 'medio', colore: C.grigio });
  F.legame(PAGINA, M, y, 280, a);
  F.riquadro(D - 175, y + 9, 166, a - 18, { colore: C.bianco, raggi: 9 });
  F.testo('Numero verde Progetto Ambiente', D - 92, y + 24, { misura: 9, peso: 'medio', colore: C.grigio, da: 'centro' });
  F.testo('800 066 006', D - 92, y + 45, { misura: 18, peso: 'forte', colore: C.viola, da: 'centro' });
  F.legame('tel:800066006', D - 175, y + 9, 166, a - 18);
  F.testo("Scioperi e avvisi dell'ultimo momento sono sul sito di Progetto Ambiente.", A4.largo / 2, 813, { misura: 11, peso: 'forte', colore: C.testo, da: 'centro' });
  F.testo('A cura di Aprilia Live, sito indipendente. Fonte: calendario di Progetto Ambiente.', A4.largo / 2, 826, { misura: 8.4, peso: 'medio', colore: C.grigio, da: 'centro' });
}

/** Una casella per giorno, dal lunedì alla domenica. */
function disegnaMese(F, giorni, dati, zona) {
  const g = 5, l = (L - g * 6) / 7, sopra = 142, primo = (new Date(`${giorni[0]}T12:00Z`).getUTCDay() + 6) % 7, righe = Math.ceil((primo + giorni.length) / 7), a = Math.min(112, (725 - sopra - g * (righe - 1)) / righe);
  ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].forEach((x, i) => F.testo(x, M + i * (l + g) + l / 2, 134, { misura: 12, peso: 'forte', colore: i === 6 ? C.rosso : C.testo, da: 'centro' }));
  giorni.forEach((iso, i) => {
    const p = primo + i, x = M + (p % 7) * (l + g), y = sopra + Math.floor(p / 7) * (a + g), t = tipoDelGiorno(dati, zona, iso), cx = x + l / 2, dom = p % 7 === 6;
    if (t === '-') {
      F.riquadro(x, y, l, a, { colore: dom ? C.niente : C.rosa, raggi: 10 });
      F.testo(String(numeroGiorno(iso)), x + 9, y + 21, { misura: 17, peso: 'forte', colore: dom ? C.grigio : C.rosso });
      const f = nomeFesta(iso);
      if (f && !dom) F.testo(f, x + 9, y + 34, { misura: 8.4, peso: 'forte', colore: C.rosso, entro: l - 14 });
      F.testo('Nessuna', cx, y + a - 22, { misura: 10, peso: 'medio', colore: dom ? C.grigio : C.rosso, da: 'centro' }); F.testo('raccolta', cx, y + a - 10, { misura: 10, peso: 'medio', colore: dom ? C.grigio : C.rosso, da: 'centro' });
      return;
    }
    const [tinta, su] = T[t], r = RIGHE[t];
    F.riquadro(x, y, l, a, { colore: tinta, raggi: 10 });
    F.testo(String(numeroGiorno(iso)), x + 9, y + 21, { misura: 17, peso: 'forte', colore: su });
    if (tipoUsuale(dati, zona, iso) !== t) { F.riquadro(x + l - 37, y + 8, 32, 13, { colore: C.bianco, raggi: 4 }); F.testo('Cambia', x + l - 21, y + 17.2, { misura: 7.4, peso: 'forte', colore: C.testo, da: 'centro' }); }
    const lato = Math.min(38, a - 62);
    F.tratto(GLIFI[t], cx - lato / 2, y + 27 + (a - 62 - lato) / 2, lato, su, 1.7);
    r.forEach((q, k) => F.testo(q, cx, y + a - 10 - (r.length - 1 - k) * 12.5 - (r.length === 1 ? 5 : 0), { misura: 11.6, peso: 'forte', colore: su, da: 'centro', entro: l - 8 }));
  });
}

/** Il file del mese in cui cade quel giorno. caratteri: { medio, forte } letti con leggiCarattere. */
export function pdfRifiuti(giorno, { dati, zona, caratteri: lettere }) {
  const F = foglio(lettere, { titolo: `Raccolta differenziata ad Aprilia, zona ${zona}, ${nomeMese(giorno)}` });
  testata(F, zona, giorno);
  disegnaMese(F, giorniDelMese(giorno), dati, zona);
  fondo(F);
  return F.file();
}

/** Prepara il PDF del mese della zona e lo dà (consegna.js). */
export const daiPdfRifiuti = (giorno, { dati, zona }) => consegna(nomeFileRifiuti(zona, giorno), async () => pdfRifiuti(giorno, { dati, zona, caratteri: await caratteri() }));
