// Il PDF della raccolta differenziata: un mese e una zona, un foglio A4 con una riga per giorno del colore del rifiuto, da stampare, appendere o mandare.
import { foglio, A4 } from './pdf.js';
import { giorniDelMese, settimaneDelMese, nomeMese, caratteri } from './pdf-turni.js';
import { consegna } from './consegna.js';
import { nomeFesta } from './farmacie.js';
import { GLIFI, ZONE, giorniZona, tipoDelGiorno, tipoUsuale, numeroGiorno, nomeGiorno, piuGiorni, NOMI } from './rifiuti.js';
import { INDIRIZZO_APP } from './config.js';

const C = { viola: '#5B2FB0', chiaro: '#F2ECFB', lime: '#C6F432', testo: '#1B1330', grigio: '#5A5270', bianco: '#FFFFFF', rosso: '#B3382B', linea: '#DDD5EA', niente: '#F6F4FA' };
// Per ogni rifiuto: tessera, simbolo e fondo della riga, gli stessi colori della scheda (css/stile.css)
const T = { O: ['#8B5E3C', '#FFFFFF', '#F5EDE6'], C: ['#2F6FD6', '#FFFFFF', '#E8F0FC'], PM: ['#EDB500', '#2B2100', '#FFF6D6'], V: ['#1F9D5C', '#FFFFFF', '#E5F6EC'], SR: ['#6B7893', '#FFFFFF', '#ECEEF3'] };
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
  return [{ giorno: oggi, id: 'mese', scritta: `Calendario Zona ${zona}` }, { giorno: dopo, id: 'mese-dopo', scritta: `Calendario Zona ${zona}` }]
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

/** Un blocco per settimana, una riga per giorno. */
function disegnaMese(F, giorno, dati, zona) {
  const sett = settimaneDelMese(giorno);
  const s = 7; let y = 121; const a = Math.min(22, (725 - y - s * (sett.length - 1)) / sett.flat().length);
  for (const w of sett) {
    const y0 = y;
    w.forEach((iso, i) => {
      const t = tipoDelGiorno(dati, zona, iso), no = t === '-', b = y + a / 2 + 3.7, R = [i ? 0 : 8, i ? 0 : 8, i === w.length - 1 ? 8 : 0, i === w.length - 1 ? 8 : 0], [tinta, su, tenue] = no ? [C.linea, C.grigio, C.niente] : T[t];
      F.riquadro(M, y, L, a, { colore: tenue, raggi: R }); F.riquadro(M + 130, y, 30, a, { colore: tinta });
      if (i) F.linea(M, y, D, y, { colore: C.bianco, spesso: 1 });
      F.testo(String(numeroGiorno(iso)), M + 22, b + 0.5, { misura: 12.5, peso: 'forte', colore: C.testo, da: 'centro' });
      F.testo(maiuscola(nomeGiorno(iso)), M + 42, b, { misura: 10.4, peso: 'medio', colore: C.testo });
      F.tratto(GLIFI[t], M + 145 - 8, y + a / 2 - 8, 16, su, 1.9);
      F.testo(NOMI[t], M + 172, b, { misura: 12, peso: no ? 'medio' : 'forte', colore: no ? C.grigio : C.testo });
      const nota = nomeFesta(iso) && nomeGiorno(iso) !== 'domenica' ? nomeFesta(iso) : tipoUsuale(dati, zona, iso) !== t ? 'Giorno cambiato' : '';
      if (nota) F.testo(nota, D - 12, b, { misura: 9.8, peso: 'forte', colore: C.rosso, da: 'destra' });
      y += a;
    });
    F.riquadro(M, y0, L, y - y0, { bordo: C.linea, raggi: 8, spesso: 0.8 }); y += s;
  }
}

/** Il file del mese in cui cade quel giorno. caratteri: { medio, forte } letti con leggiCarattere. */
export function pdfRifiuti(giorno, { dati, zona, caratteri: lettere }) {
  const F = foglio(lettere, { titolo: `Raccolta differenziata ad Aprilia, zona ${zona}, ${nomeMese(giorno)}` });
  testata(F, zona, giorno);
  disegnaMese(F, giorno, dati, zona);
  fondo(F);
  return F.file();
}

/** Prepara il PDF del mese della zona e lo dà (consegna.js). */
export const daiPdfRifiuti = (giorno, { dati, zona }) => consegna(nomeFileRifiuti(zona, giorno), async () => pdfRifiuti(giorno, { dati, zona, caratteri: await caratteri() }));
