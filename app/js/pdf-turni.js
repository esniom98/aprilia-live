// I PDF delle farmacie di turno: il mese e la settimana, un foglio A4 da stampare, appendere o mandare. Li scarica la pagina Farmacie per computer (pc-farmacie.js).
import { foglio, leggiCarattere, A4 } from './pdf.js';
import { turniDelGiorno, spostaGiorni, daIso, nomeGiorno, settimanaDi, eFestivo, nomeFesta, numeroLeggibile, linkChiama, linkMappa, MESI } from './farmacie.js';
import { INDIRIZZO_APP } from './config.js';

const C = { verde: '#0F7A49', scuro: '#0A5E3D', chiaro: '#EAF5EF', lime: '#C6F432', testo: '#10231A', grigio: '#4B5E54', linea: '#D5E3DB', arancio: '#B84A00', pesca: '#FFF0E2', bianco: '#FFFFFF', giallo: '#FFF3C4', bordoGiallo: '#EBCB62' };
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
export const giorniDellaSettimana = (iso) => Array.from({ length: 7 }, (_, i) => spostaGiorni(iso, i));
export const nomeMese = (iso) => `${MESI[daIso(iso).m - 1]} ${daIso(iso).y}`;
/** "Dal 21 al 27 dicembre 2026", "Dal 29 dicembre 2026 al 4 gennaio 2027" */
export function nomeSettimana(iso) {
  const a = daIso(iso), b = daIso(spostaGiorni(iso, 6)), mese = (d) => MESI[d.m - 1];
  return `Dal ${a.d}${a.m === b.m ? '' : ` ${mese(a)}`}${a.y === b.y ? '' : ` ${a.y}`} al ${b.d} ${mese(b)} ${b.y}`;
}
/** Per il pulsante: "29 dic – 4 gen", "21 – 27 dic" */
export function settimanaBreve(iso) {
  const a = daIso(iso), b = daIso(spostaGiorni(iso, 6)), mese = (d) => MESI[d.m - 1].slice(0, 3);
  return `${a.d}${a.m === b.m ? '' : ` ${mese(a)}`} – ${b.d} ${mese(b)}`;
}
export const nomeFile = (tipo, iso) => (tipo === 'mese' ? `farmacie-di-turno-aprilia-${nomeMese(iso).replace(' ', '-')}.pdf` : `farmacie-di-turno-aprilia-settimana-dal-${daIso(iso).d}-${nomeMese(iso).replace(' ', '-')}.pdf`);

// ---------- pezzi uguali nei due fogli ----------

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
  // L'avviso si legge prima dei turni. Sul foglio non si scrive a che ora comincia o finisce un turno: non ne siamo sicuri (richiesta di Simone, 29/12)
  F.riquadro(MARGINE, 104, LARGO, 34, { colore: C.giallo, bordo: C.bordoGiallo, raggi: 9 });
  F.riquadro(MARGINE + 9, 112, 18, 18, { colore: C.testo, raggi: 9 });
  F.testo('!', MARGINE + 18, 125.6, { misura: 13, peso: 'forte', colore: C.giallo, da: 'centro' });
  F.testo('Telefona sempre prima di andare', MARGINE + 36, 118.5, { misura: 11.5, peso: 'forte', colore: C.testo });
  F.testo('Turni e orari possono cambiare e in questo foglio potrebbero esserci errori.', MARGINE + 36, 131, { misura: 9.4, peso: 'medio', colore: C.testo });
}

function fondo(F, { calendario }) {
  const y = 737, a = 64, qr = 54;
  F.riquadro(MARGINE, y, LARGO, a, { colore: C.chiaro, raggi: 12 });
  F.riquadro(MARGINE + 6, y + 6, qr, qr, { colore: C.bianco, raggi: 6 });
  F.quadretti(CODICE, MARGINE + 9, y + 9, qr - 6, C.testo);
  F.testo('Controlla chi è di turno oggi', MARGINE + 72, y + 20, { misura: 9.4, peso: 'medio', colore: C.grigio });
  F.testo('aprilialive.it/farmacie', MARGINE + 72, y + 38, { misura: 15, peso: 'forte', colore: C.testo });
  F.testo('Inquadra il codice con il telefono', MARGINE + 72, y + 53, { misura: 9.4, peso: 'medio', colore: C.grigio });
  F.legame(PAGINA, MARGINE, y, 280, a);
  const numero = (x, l, nome, cifre, tinta) => { F.riquadro(x, y + 9, l, a - 18, { colore: C.bianco, raggi: 9 }); F.testo(nome, x + l / 2, y + 24, { misura: 9, peso: 'medio', colore: C.grigio, da: 'centro' }); F.testo(cifre, x + l / 2, y + 45, { misura: 18, peso: 'forte', colore: tinta, da: 'centro' }); F.legame(`tel:${cifre}`, x, y + 9, l, a - 18); };
  numero(DESTRA - 199, 88, 'Emergenza', '112', C.arancio); numero(DESTRA - 103, 94, 'Guardia medica', '116117', C.verde);
  const letto = calendario?.letto && daIso(calendario.letto);
  const riga = (testo, y2, peso) => F.testo(testo, A4.largo / 2, y2, { misura: 8.4, peso, colore: C.grigio, da: 'centro', entro: LARGO });
  riga('Foglio preparato da Aprilia Live, sito indipendente. Non è un documento della Asl, del Comune o delle farmacie.', 814, 'forte');
  riga(`Turni presi da ${calendario?.fonte?.nome ?? 'farmaciediturno.org'}${letto ? `, controllati il ${letto.d} ${nomeMese(calendario.letto)}` : ''}.`, 825, 'medio');
}

/** Il numero di telefono con la cornetta: toccandolo dal telefono parte la chiamata. I numeri sono lunghi uguali o quasi: si parte sempre dallo stesso punto, così stanno in colonna. */
function telefono(F, f, x, centro, { misura, pieno = false }) {
  if (!linkChiama(f)) return;
  const testo = numeroLeggibile(f.telefono), s = misura / 17, stacco = misura * 1.5, posto = F.larghezza('06 00000000', { misura, peso: 'forte' }), l = posto + stacco + (pieno ? 24 : 0), sinistra = x - l, dentro = sinistra + (pieno ? 11 : 0);
  if (pieno) F.riquadro(sinistra, centro - misura, l, misura * 2, { colore: C.verde, raggi: misura });
  F.forma(CORNETTA, dentro - 3 * s, centro - 12.5 * s, s, pieno ? C.lime : C.verde);
  F.testo(testo, dentro + stacco, centro + misura * 0.35, { misura, peso: 'forte', colore: pieno ? C.bianco : C.testo, entro: posto });
  F.legame(linkChiama(f), sinistra, centro - misura, l, misura * 2);
}

// ---------- il mese ----------

/** Un blocco per settimana, una riga per giorno. */
function disegnaMese(F, giorni, di) {
  const settimane = [];
  for (const iso of giorni) { if (!settimane.length || settimanaDi(iso) === 1) settimane.push([]); settimane.at(-1).push(iso); }
  const sopra = 147, stacco = 6, alta = Math.min(21, (730 - sopra - stacco * (settimane.length - 1)) / giorni.length);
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
          telefono(F, l[0], DESTRA - 8, centro, { misura: 10.8 });
        }
      }
      y += alta;
    });
    F.riquadro(MARGINE, y - alta * settimana.length, LARGO, alta * settimana.length, { bordo: C.linea, raggi: 8, spesso: 0.8 });
    y += stacco;
  }
}

// ---------- la settimana ----------

function disegnaSettimana(F, giorni, di) {
  const sopra = 148, stacco = 7, alta = (729 - sopra - stacco * 6) / 7;
  giorni.forEach((iso, i) => {
    const y = sopra + i * (alta + stacco), centro = y + alta / 2, festa = eFestivo(daIso(iso)), tinta = festa ? C.arancio : C.verde, l = di(iso), x = MARGINE + 104, nome = nomeFesta(iso);
    F.riquadro(MARGINE, y, LARGO, alta, { colore: festa ? C.pesca : C.bianco, bordo: festa ? '#F3CFAE' : C.linea, raggi: 12 });
    F.riquadro(MARGINE, y, 86, alta, { colore: tinta, raggi: [12, 0, 0, 12] });
    F.testo(maiuscola(nomeGiorno(iso)), MARGINE + 43, y + 20, { misura: 11, peso: 'forte', colore: C.bianco, da: 'centro' });
    F.testo(String(daIso(iso).d), MARGINE + 43, y + 50, { misura: 30, peso: 'forte', colore: C.bianco, da: 'centro', stretto: -0.6 });
    F.testo(MESI[daIso(iso).m - 1], MARGINE + 43, y + 66, { misura: 10, peso: 'medio', colore: C.bianco, da: 'centro' });
    if (!l.length) { if (nome) F.testo(nome, x, centro - 21, { misura: 10, peso: 'forte', colore: C.arancio }); F.testo(SENZA, x, centro - 1, { misura: 14, peso: 'forte', colore: C.grigio }); F.testo('Controlla su aprilialive.it/farmacie', x, centro + 16, { misura: 10.5, peso: 'medio', colore: C.grigio }); return; }
    const passo = alta / l.length;
    l.forEach((f, k) => {
      const c = y + passo * (k + 0.5), piccolo = l.length > 1, conFesta = nome && !piccolo;
      if (conFesta) F.testo(nome, x, c - 20, { misura: 10, peso: 'forte', colore: C.arancio });
      F.testo(senzaNote(f), x, c + (conFesta ? 2 : -2), { misura: piccolo ? 13 : 18, peso: 'forte', colore: C.testo, stretto: -0.2, entro: 262 });
      F.testo(dove(f), x, c + (piccolo ? 12 : conFesta ? 19 : 16), { misura: piccolo ? 10 : 12, peso: 'medio', colore: C.grigio, entro: 262 });
      F.legame(linkMappa(f), x, c - passo / 2, 262, passo);
      telefono(F, f, DESTRA - 14, c, { misura: piccolo ? 11 : 15, pieno: true });
    });
  });
}

/** Il file del mese o della settimana (da quel giorno in poi). caratteri: { medio, forte } letti con leggiCarattere. */
export function pdfTurni(tipo, giorno, { calendario, turno, elenco, caratteri }) {
  const mese = tipo === 'mese', titolo = mese ? maiuscola(nomeMese(giorno)) : nomeSettimana(giorno), di = (iso) => turniDelGiorno(calendario, turno, iso, elenco);
  const F = foglio(caratteri, { titolo: `Farmacie di turno ad Aprilia, ${mese ? nomeMese(giorno) : nomeSettimana(giorno).toLowerCase()}` });
  testata(F, titolo);
  if (mese) disegnaMese(F, giorniDelMese(giorno), di); else disegnaSettimana(F, giorniDellaSettimana(giorno), di);
  fondo(F, { calendario });
  return F.file();
}

let pronti; // i caratteri si scaricano solo al primo PDF
const caratteri = () => (pronti ??= Promise.all(['medio', 'forte'].map(async (peso) => {
  const r = await fetch(`font/manrope-${peso}.ttf`);
  if (!r.ok) throw new Error(`Carattere non trovato: ${r.status}`);
  return [peso, leggiCarattere(await r.arrayBuffer())];
})).then(Object.fromEntries).catch((e) => { pronti = null; throw e; }));

/** Prepara il PDF e lo salva tra i download. */
export async function salvaPdf(tipo, giorno, dati) {
  const file = await pdfTurni(tipo, giorno, { ...dati, caratteri: await caratteri() });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([file], { type: 'application/pdf' })), download: nomeFile(tipo, giorno) });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
