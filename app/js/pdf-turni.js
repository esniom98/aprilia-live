// Il PDF delle farmacie di turno del mese: un foglio A4 da stampare, appendere o mandare. Lo danno la pagina Farmacie per computer (pc-farmacie.js) e l'anteprima sul telefono (viste-farmacie-parti.js).
import { foglio, leggiCarattere, A4 } from './pdf.js';
import { turniDelGiorno, spostaGiorni, daIso, nomeGiorno, settimanaDi, eFestivo, nomeFesta, numeroLeggibile, linkChiama, linkMappa, MESI } from './farmacie.js';
import { INDIRIZZO_APP } from './config.js';
import { eIos } from './installa.js';
import { consegna } from './consegna.js';

const C = { verde: '#0F7A49', scuro: '#0A5E3D', chiaro: '#EAF5EF', lime: '#C6F432', testo: '#10231A', grigio: '#4B5E54', linea: '#D5E3DB', arancio: '#B84A00', pesca: '#FFF0E2', bianco: '#FFFFFF' };
const MARGINE = 34, LARGO = A4.largo - MARGINE * 2, DESTRA = A4.largo - MARGINE;
const PAGINA = `${INDIRIZZO_APP}farmacie`;
const SENZA = 'Turno non ancora pubblicato';
const CORNETTA = '5 4 m 9 4 l 11 9 l 8.5 10.5 l 9.5 12.7 11.3 14.5 13.5 15.5 c 15 13 l 20 15 l 20 19 l 20 20.1 19.1 21 18 21 c 10 20.5 3.5 14 3 6 c 3 4.9 3.9 4 5 4 c h';
// Il codice da inquadrare: apre https://aprilialive.it/farmacie. Se cambia l'indirizzo va rifatto (una prova controlla che sia questo).
export const CODICE_DI = 'https://aprilialive.it/farmacie';
const CODICE = [
  '11111110010010100111101111111',
  '10000010000110001010001000001',
  '10111010011010110100101011101',
  '10111010000011001011101011101',
  '10111010010000000010001011101',
  '10000010101100011111001000001',
  '11111110101010101010101111111',
  '00000000011011011100000000000',
  '10010110101100101001010100000',
  '01011101101101011100111001001',
  '00100011001111110011111111110',
  '01011100111111001010010010110',
  '01101110110000110101111001011',
  '10000100010111111111010000000',
  '11111011110011100010100101111',
  '01000101100000010101100101010',
  '01010011110111000101110100010',
  '00001100100101111100011101001',
  '10000011001010111000101010011',
  '00011101100010100111101100011',
  '10101110010100011000111110100',
  '00000000111100110100100010111',
  '11111110011110001010101010010',
  '10000010101010111010100011101',
  '10111010011100001100111110010',
  '10111010110011000101001011101',
  '10111010011011100010100011101',
  '10000010011101110111101000010',
  '11111110110100110100100011010'];

const maiuscola = (t) => t.replace(/^./, (c) => c.toUpperCase());
const senzaNote = (f) => f.nome.replace(/ \(.*\)/, ''); // "Farmacia Agroverde (comunale)" -> "Farmacia Agroverde"
const dove = (f) => f.indirizzo ?? f.localita ?? '';

export const giorniDelMese = (iso) => { const { y, m } = daIso(iso); return Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => spostaGiorni(`${iso.slice(0, 8)}01`, i)); };
export const nomeMese = (iso) => `${MESI[daIso(iso).m - 1]} ${daIso(iso).y}`;
export const nomeFile = (iso) => `farmacie-di-turno-aprilia-${nomeMese(iso).replace(' ', '-')}.pdf`;
/** I giorni del mese divisi per settimana, da lunedì. */
export function settimaneDelMese(iso) {
  const settimane = [];
  for (const g of giorniDelMese(iso)) { if (!settimane.length || settimanaDi(g) === 1) settimane.push([]); settimane.at(-1).push(g); }
  return settimane;
}

/** I mesi da proporre: questo e il prossimo, che c'è solo quando ha il turno di tutti i giorni: mai un foglio con dei buchi. */
export function mesiPronti(calendario, oggi) {
  const dopo = spostaGiorni(giorniDelMese(oggi).at(-1), 1), pieno = giorniDelMese(dopo).every((iso) => calendario?.giorni?.[iso]?.length);
  return [{ giorno: oggi, id: 'mese', scritta: 'Turni del mese', quando: maiuscola(nomeMese(oggi)) }, ...(pieno ? [{ giorno: dopo, id: 'mese-dopo', scritta: 'Mese prossimo', quando: maiuscola(nomeMese(dopo)) }] : [])];
}

// ---------- testata e fondo ----------

function testata(F, titolo) {
  F.riquadro(0, 0, A4.largo, 90, { colore: C.verde });
  F.riquadro(0, 90, A4.largo, 4, { colore: C.lime });
  // la croce delle farmacie, a sinistra
  F.riquadro(MARGINE, 19, 52, 52, { colore: C.bianco, raggi: 14 });
  F.riquadro(MARGINE + 19.5, 27, 13, 36, { colore: C.verde, raggi: 2.5 });
  F.riquadro(MARGINE + 8, 38.5, 36, 13, { colore: C.verde, raggi: 2.5 });
  const x = MARGINE + 66;
  F.testo('Farmacie di turno ad Aprilia', x, 34, { misura: 13, peso: 'forte', colore: C.lime });
  F.testo(titolo, x, 65, { misura: 30, peso: 'forte', colore: C.bianco, stretto: -0.5, entro: 360 });
  F.riquadro(DESTRA - 38, 20, 38, 19, { colore: C.lime, raggi: 5 });
  F.testo('LIVE', DESTRA - 19, 33.8, { misura: 12, peso: 'forte', colore: C.testo, da: 'centro' });
  F.testo('Aprilia', DESTRA - 43, 34.5, { misura: 15, peso: 'forte', colore: C.bianco, da: 'destra', stretto: -0.2 });
  F.legame(INDIRIZZO_APP, DESTRA - 95, 16, 95, 27);
}

function fondo(F, { calendario }) {
  const y = 733, a = 64, qr = 54;
  F.riquadro(MARGINE, y, LARGO, a, { colore: C.chiaro, raggi: 12 });
  F.riquadro(MARGINE + 6, y + 6, qr, qr, { colore: C.bianco, raggi: 6 });
  F.quadretti(CODICE, MARGINE + 9, y + 9, qr - 6, C.testo);
  F.testo('Controlla chi è di turno oggi', MARGINE + 72, y + 20, { misura: 9.4, peso: 'medio', colore: C.grigio });
  F.testo('aprilialive.it/farmacie', MARGINE + 72, y + 38, { misura: 15, peso: 'forte', colore: C.testo });
  F.testo('Inquadra il codice con il telefono', MARGINE + 72, y + 53, { misura: 9.4, peso: 'medio', colore: C.grigio });
  F.legame(PAGINA, MARGINE, y, 280, a);
  const numero = (x, l, nome, cifre, tinta) => { F.riquadro(x, y + 9, l, a - 18, { colore: C.bianco, raggi: 9 }); F.testo(nome, x + l / 2, y + 24, { misura: 9, peso: 'medio', colore: C.grigio, da: 'centro' }); F.testo(cifre, x + l / 2, y + 45, { misura: 18, peso: 'forte', colore: tinta, da: 'centro' }); F.legame(`tel:${cifre}`, x, y + 9, l, a - 18); };
  numero(DESTRA - 199, 88, 'Emergenza', '112', C.arancio); numero(DESTRA - 103, 94, 'Guardia medica', '116117', C.verde);
  // Sul foglio non si scrive a che ora comincia o finisce un turno: non ne siamo sicuri (richiesta di Simone, 29/12)
  F.testo('Possono esserci errori: telefona sempre prima di andare.', A4.largo / 2, 813, { misura: 11, peso: 'forte', colore: C.testo, da: 'centro' });
  F.testo(`A cura di Aprilia Live, sito indipendente. Fonti: ${calendario?.fonte?.nome ?? 'farmaciediturno.org'}.`, A4.largo / 2, 826, { misura: 8.4, peso: 'medio', colore: C.grigio, da: 'centro', entro: LARGO });
}

/** Il numero di telefono con la cornetta: toccandolo dal telefono parte la chiamata. I numeri sono lunghi uguali o quasi: si parte sempre dallo stesso punto, così stanno in colonna. */
function telefono(F, f, x, centro, misura) {
  if (!linkChiama(f)) return;
  const s = misura / 17, stacco = misura * 1.5, posto = F.larghezza('06 00000000', { misura, peso: 'forte' }), l = posto + stacco, sinistra = x - l;
  F.forma(CORNETTA, sinistra - 3 * s, centro - 12.5 * s, s, C.verde);
  F.testo(numeroLeggibile(f.telefono), sinistra + stacco, centro + misura * 0.35, { misura, peso: 'forte', colore: C.testo, entro: posto });
  F.legame(linkChiama(f), sinistra, centro - misura, l, misura * 2);
}

// ---------- il mese ----------

/** Un blocco per settimana, una riga per giorno. */
function disegnaMese(F, mese, di) {
  const settimane = settimaneDelMese(mese), quanti = settimane.flat().length;
  const sopra = 107, stacco = 7, alta = Math.min(22, (725 - sopra - stacco * (settimane.length - 1)) / quanti);
  let y = sopra;
  for (const settimana of settimane) {
    settimana.forEach((iso, i) => {
      const festa = eFestivo(daIso(iso)), prima = i === 0, ultima = i === settimana.length - 1, centro = y + alta / 2, base = centro + 3.7, l = di(iso), r = 8;
      const tinta = festa ? C.arancio : C.verde, raggi = [prima ? r : 0, prima ? r : 0, ultima ? r : 0, ultima ? r : 0];
      if (festa) F.riquadro(MARGINE, y, LARGO, alta, { colore: C.pesca, raggi });
      F.riquadro(MARGINE, y, 30, alta, { colore: tinta, raggi: [raggi[0], 0, 0, raggi[3]] });
      if (!prima) F.linea(MARGINE, y, DESTRA, y, { colore: festa ? C.bianco : C.linea, spesso: 0.7 });
      F.testo(String(daIso(iso).d), MARGINE + 15, base + 0.5, { misura: 12, peso: 'forte', colore: C.bianco, da: 'centro' });
      const g = F.testo(maiuscola(nomeGiorno(iso)), MARGINE + 40, base, { misura: 9.8, peso: festa ? 'forte' : 'medio', colore: festa ? C.arancio : C.grigio });
      if (nomeFesta(iso)) F.testo(nomeFesta(iso), MARGINE + 44 + g, base, { misura: 8.4, peso: 'medio', colore: C.arancio, entro: 84 - g });
      if (!l.length) F.testo(SENZA, MARGINE + 138, base, { misura: 9.8, peso: 'medio', colore: C.grigio });
      else {
        F.testo(l.map(senzaNote).join(' e '), MARGINE + 138, base, { misura: 11, peso: 'forte', colore: C.testo, entro: l.length > 1 ? 380 : 142 });
        if (l.length === 1) { // con due farmacie lo stesso giorno restano i nomi: la via e il numero non ci starebbero
          F.testo(dove(l[0]), MARGINE + 288, base, { misura: 9.4, peso: 'medio', colore: C.grigio, entro: 140 });
          F.legame(linkMappa(l[0]), MARGINE + 138, y, 290, alta);
          telefono(F, l[0], DESTRA - 8, centro, 10.8);
        }
      }
      y += alta;
    });
    F.riquadro(MARGINE, y - alta * settimana.length, LARGO, alta * settimana.length, { bordo: C.linea, raggi: 8, spesso: 0.8 });
    y += stacco;
  }
}

/** Il file del mese in cui cade quel giorno. caratteri: { medio, forte } letti con leggiCarattere. */
export function pdfTurni(giorno, { calendario, turno, elenco, caratteri }) {
  const F = foglio(caratteri, { titolo: `Farmacie di turno ad Aprilia, ${nomeMese(giorno)}` });
  testata(F, maiuscola(nomeMese(giorno)));
  disegnaMese(F, giorno, (iso) => turniDelGiorno(calendario, turno, iso, elenco));
  fondo(F, { calendario });
  return F.file();
}

let pronti; // i caratteri si scaricano solo al primo PDF (li usa anche pdf-rifiuti.js)
export const caratteri = () => (pronti ??= Promise.all(['medio', 'forte'].map(async (peso) => {
  const r = await fetch(`font/manrope-${peso}.ttf`);
  if (!r.ok) throw new Error(`Carattere non trovato: ${r.status}`);
  return [peso, leggiCarattere(await r.arrayBuffer())];
})).then(Object.fromEntries).catch((e) => { pronti = null; throw e; }));

/** iPhone apre il menù di condivisione solo subito dopo il tocco: i caratteri si prendono prima. */
export const preparaPdf = () => { if (eIos()) caratteri().catch(() => {}); };

/** Prepara il PDF del mese e lo dà (consegna.js). */
export const daiPdf = (giorno, dati) => consegna(nomeFile(giorno), async () => pdfTurni(giorno, { ...dati, caratteri: await caratteri() }));
