// Scrive un file PDF senza librerie: testo con i nostri caratteri, forme piene, linee e collegamenti. Non sa niente delle farmacie: i fogli si disegnano altrove (pdf-turni.js).
// Misure in punti (A4 = 595 x 842), con lo zero in alto a sinistra come sullo schermo.

export const A4 = { largo: 595.28, alto: 841.89 };
const n = (x) => String(Math.round(x * 100) / 100);
const byte = (t) => Uint8Array.from(t, (c) => c.charCodeAt(0));
const colore = (esa) => [1, 3, 5].map((i) => n(parseInt(esa.slice(i, i + 2), 16) / 255)).join(' ');
const SPECIALI = { '–': 0x96, '’': 0x92 };
/** Una lettera nel codice dei PDF (Windows-1252). Quelle che il carattere non ha diventano "?". */
const codice = (c) => { const k = SPECIALI[c] ?? c.charCodeAt(0); return (k >= 32 && k < 127) || k >= 160 && k <= 255 || Object.values(SPECIALI).includes(k) ? k : 63; };
const unicode = (k) => Number(Object.entries(SPECIALI).find(([, v]) => v === k)?.[0].charCodeAt(0) ?? k);

/** Legge da un file .ttf le larghezze delle lettere, che il PDF deve conoscere. */
export function leggiCarattere(dati) {
  const file = dati instanceof Uint8Array ? dati : new Uint8Array(dati), v = new DataView(file.buffer, file.byteOffset, file.byteLength), tavole = {};
  for (let i = 0; i < v.getUint16(4); i++) { const p = 12 + i * 16; tavole[String.fromCharCode(...file.subarray(p, p + 4))] = v.getUint32(p + 8); }
  const em = v.getUint16(tavole.head + 18), quante = v.getUint16(tavole.hhea + 34), scala = 1000 / em;
  let mappa = 0;
  for (let i = 0; i < v.getUint16(tavole.cmap + 2); i++) { const p = tavole.cmap + v.getUint32(tavole.cmap + 8 + i * 8); if (v.getUint16(p) === 4) mappa = p; }
  if (!mappa) throw new Error('Carattere senza la tabella delle lettere');
  const doppi = v.getUint16(mappa + 6);
  const segno = (u) => {
    for (let i = 0; i < doppi; i += 2) {
      if (v.getUint16(mappa + 14 + i) < u) continue;
      const da = v.getUint16(mappa + 16 + doppi + i), delta = v.getUint16(mappa + 16 + doppi * 2 + i), dove = mappa + 16 + doppi * 3 + i, salto = v.getUint16(dove);
      if (da > u) return 0;
      const g = salto ? v.getUint16(dove + salto + (u - da) * 2) : u;
      return g && (g + delta) & 0xffff;
    }
    return 0;
  };
  const larghezza = (k) => Math.round(v.getUint16(tavole.hmtx + Math.min(segno(unicode(k)), quante - 1) * 4) * scala);
  return { file, larghezze: Array.from({ length: 224 }, (_, i) => larghezza(i + 32)), sale: Math.round(v.getInt16(tavole.hhea + 4) * scala), scende: Math.round(v.getInt16(tavole.hhea + 6) * scala),
    riquadro: [36, 38, 40, 42].map((p) => Math.round(v.getInt16(tavole.head + p) * scala)) };
}

async function stringi(dati) {
  if (typeof CompressionStream === 'undefined') return null;
  return new Uint8Array(await new Response(new Blob([dati]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}

/** Da un disegno SVG ai comandi del PDF. Gli archi (solo di cerchio, senza rotazione) diventano curve. */
export function viaSvg(d) {
  const p = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)/gi), out = [];
  let i = 0, com = '', x = 0, y = 0, x0 = 0, y0 = 0, leva = null;
  const num = () => Number(p[i++]), f = (...v) => v.map((k) => Math.round(k * 1000) / 1000).join(' ');
  while (i < p.length) {
    if (/[a-z]/i.test(p[i])) com = p[i++];
    const C = com.toUpperCase(), r = com !== C, dx = () => (r ? x : 0), dy = () => (r ? y : 0);
    if (C === 'Z') { out.push('h'); x = x0; y = y0; continue; }
    if (C === 'M') { [x, y] = [dx() + num(), dy() + num()]; [x0, y0] = [x, y]; out.push(`${f(x, y)} m`); com = r ? 'l' : 'L'; }
    else if (C === 'L') { [x, y] = [dx() + num(), dy() + num()]; out.push(`${f(x, y)} l`); }
    else if (C === 'H') { x = dx() + num(); out.push(`${f(x, y)} l`); }
    else if (C === 'V') { y = dy() + num(); out.push(`${f(x, y)} l`); }
    else if (C === 'C' || C === 'S') { const v = Array.from({ length: C === 'C' ? 6 : 4 }, (_, k) => num() + (k % 2 ? dy() : dx())); if (C === 'S') v.unshift(2 * x - (leva?.[0] ?? x), 2 * y - (leva?.[1] ?? y)); out.push(`${f(...v)} c`); leva = v.slice(2, 4); [x, y] = v.slice(4); continue; }
    else if (C === 'A') {
      const R = num(); num(); num(); const grande = num(), verso = num(), X = dx() + num(), Y = dy() + num();
      const mx = (x - X) / 2, my = (y - Y) / 2, q = mx * mx + my * my, raggio = Math.max(R, Math.sqrt(q)), k = (grande === verso ? -1 : 1) * Math.sqrt(Math.max(0, raggio * raggio / q - 1));
      const cx = k * my + (x + X) / 2, cy = -k * mx + (y + Y) / 2, a = Math.atan2(y - cy, x - cx);
      let giro = Math.atan2(Y - cy, X - cx) - a;
      if (verso && giro < 0) giro += 2 * Math.PI; if (!verso && giro > 0) giro -= 2 * Math.PI;
      const pezzi = Math.ceil(Math.abs(giro) / (Math.PI / 2) - 1e-6), t = giro / pezzi, h = 4 / 3 * Math.tan(t / 4) * raggio;
      for (let j = 0; j < pezzi; j++) { const u = a + j * t, w = u + t, [cu, su, cw, sw] = [Math.cos(u), Math.sin(u), Math.cos(w), Math.sin(w)]; out.push(`${f(cx + raggio * cu - h * su, cy + raggio * su + h * cu, cx + raggio * cw + h * sw, cy + raggio * sw - h * cw, cx + raggio * cw, cy + raggio * sw)} c`); }
      [x, y] = [X, Y];
    } else throw new Error(`Comando sconosciuto nel disegno: ${com}`);
    leva = null;
  }
  return out.join(' ');
}

/** Un foglio A4 verticale. caratteri: { nome: leggiCarattere(...) }. */
export function foglio(caratteri, { titolo }) {
  const segni = [], legami = [], nomi = Object.keys(caratteri), y = (v) => A4.alto - v;
  const riempi = (c) => segni.push(`${colore(c)} rg`);
  const F = {
    larghezza: (testo, { misura, peso, stretto = 0 }) => [...testo].reduce((t, c) => t + caratteri[peso].larghezze[codice(c) - 32], 0) * misura / 1000 + stretto * testo.length,
    /** Testo su una riga: x è il bordo sinistro (o destro, o il centro), py la linea su cui poggiano le lettere. entro: si rimpicciolisce per starci. Ritorna la larghezza. */
    testo(testo, x, py, { misura, peso = nomi[0], colore: c, da = 'sinistra', entro, stretto = 0 }) {
      const largo = F.larghezza(testo, { misura, peso, stretto });
      if (entro && largo > entro) return F.testo(testo, x, py, { misura: misura * entro / largo, peso, colore: c, da, stretto: stretto * entro / largo });
      const px = da === 'destra' ? x - largo : da === 'centro' ? x - largo / 2 : x;
      riempi(c);
      segni.push(`BT /${peso} ${n(misura)} Tf ${n(stretto)} Tc ${n(px)} ${n(y(py))} Td <${[...testo].map((l) => codice(l).toString(16).padStart(2, '0')).join('')}> Tj ET`);
      return largo;
    },
    /** Rettangolo. raggi: uno per tutti o [alto sx, alto dx, basso dx, basso sx]. bordo: colore della linea attorno. */
    riquadro(x, py, l, a, { colore: c, raggi = 0, bordo, spesso = 1 }) {
      const [r1, r2, r3, r4] = Array.isArray(raggi) ? raggi : [raggi, raggi, raggi, raggi], k = 0.5523, X = x + l, Y = py + a, p = (px, qy) => `${n(px)} ${n(y(qy))}`;
      const via = [`${p(x + r1, py)} m ${p(X - r2, py)} l`, r2 && `${p(X - r2 + r2 * k, py)} ${p(X, py + r2 - r2 * k)} ${p(X, py + r2)} c`, `${p(X, Y - r3)} l`, r3 && `${p(X, Y - r3 + r3 * k)} ${p(X - r3 + r3 * k, Y)} ${p(X - r3, Y)} c`,
        `${p(x + r4, Y)} l`, r4 && `${p(x + r4 - r4 * k, Y)} ${p(x, Y - r4 + r4 * k)} ${p(x, Y - r4)} c`, `${p(x, py + r1)} l`, r1 && `${p(x, py + r1 - r1 * k)} ${p(x + r1 - r1 * k, py)} ${p(x + r1, py)} c`].filter(Boolean).join(' ');
      if (c) riempi(c);
      if (bordo) segni.push(`${colore(bordo)} RG ${n(spesso)} w`);
      segni.push(`${via} h ${c && bordo ? 'B' : c ? 'f' : 'S'}`);
    },
    linea(x1, y1, x2, y2, { colore: c, spesso = 1 }) { segni.push(`${colore(c)} RG ${n(spesso)} w ${n(x1)} ${n(y(y1))} m ${n(x2)} ${n(y(y2))} l S`); },
    /** Una forma piena già scritta con i comandi m, l, c del PDF, con la y verso il basso. */
    forma(comandi, x, py, scala, c) { segni.push(`q ${n(scala)} 0 0 ${n(-scala)} ${n(x)} ${n(y(py))} cm ${colore(c)} rg ${comandi} f Q`); },
    /** Un simbolo a linee, scritto come nelle icone SVG (comandi M L H V C A Z, anche minuscoli), nel riquadro 24 x 24. */
    tratto(d, x, py, lato, c, spesso = 1.8) { const s = lato / 24; segni.push(`q ${n(s)} 0 0 ${n(-s)} ${n(x)} ${n(y(py))} cm 1 J 1 j ${colore(c)} RG ${n(spesso)} w ${viaSvg(d)} S Q`); },
    /** Un quadratino per ogni 1 delle righe (il codice da inquadrare). */
    quadretti(righe, x, py, lato, c) {
      const q = lato / righe.length;
      riempi(c);
      righe.forEach((r, i) => { for (const m of r.matchAll(/1+/g)) segni.push(`${n(x + m.index * q)} ${n(y(py + (i + 1) * q))} ${n(m[0].length * q)} ${n(q + 0.05)} re`); });
      segni.push('f');
    },
    /** Una zona che si tocca: apre un indirizzo o chiama un numero. */
    legame(indirizzo, x, py, l, a) { if (indirizzo) legami.push({ indirizzo, zona: [x, y(py + a), x + l, y(py)].map(n).join(' ') }); },

    /** Il file finito. */
    async file() {
      const pezzi = [], posti = [];
      let lungo = 0;
      const scrivi = (...cose) => cose.forEach((c) => { const b = typeof c === 'string' ? byte(c) : c; pezzi.push(b); lungo += b.length; });
      const oggetto = (i, ...cose) => { posti[i] = lungo; scrivi(`${i} 0 obj\n`, ...cose, '\nendobj\n'); };
      const flusso = async (i, dati, altro = '') => { const piccolo = await stringi(dati), d = piccolo ?? dati; oggetto(i, `<< /Length ${d.length}${piccolo ? ' /Filter /FlateDecode' : ''}${altro} >>\nstream\n`, d, '\nendstream'); };
      const parole = (t) => `<FEFF${[...t].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}>`;
      const primoFont = 6, primoLegame = primoFont + nomi.length * 3;
      scrivi('%PDF-1.4\n', Uint8Array.of(37, 226, 227, 207, 211, 10));
      oggetto(1, '<< /Type /Catalog /Pages 2 0 R /Lang (it-IT) /ViewerPreferences << /DisplayDocTitle true >> >>');
      oggetto(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
      oggetto(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.largo} ${A4.alto}] /Contents 4 0 R /Resources << /Font << ${nomi.map((f, i) => `/${f} ${primoFont + i * 3} 0 R`).join(' ')} >> >> /Annots [${legami.map((_, i) => `${primoLegame + i} 0 R`).join(' ')}] >>`);
      await flusso(4, byte(segni.join('\n')));
      oggetto(5, `<< /Title ${parole(titolo)} /Author (Aprilia Live) /Creator (aprilialive.it) >>`);
      for (const [i, nome] of nomi.entries()) {
        const c = caratteri[nome], o = primoFont + i * 3, detto = `Manrope-${nome}`;
        oggetto(o, `<< /Type /Font /Subtype /TrueType /BaseFont /${detto} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${c.larghezze.join(' ')}] /FontDescriptor ${o + 1} 0 R >>`);
        oggetto(o + 1, `<< /Type /FontDescriptor /FontName /${detto} /Flags 32 /FontBBox [${c.riquadro.join(' ')}] /ItalicAngle 0 /Ascent ${c.sale} /Descent ${c.scende} /CapHeight 720 /StemV 90 /FontFile2 ${o + 2} 0 R >>`);
        await flusso(o + 2, c.file, ` /Length1 ${c.file.length}`);
      }
      legami.forEach((l, i) => oggetto(primoLegame + i, `<< /Type /Annot /Subtype /Link /Rect [${l.zona}] /Border [0 0 0] /A << /S /URI /URI (${l.indirizzo.replace(/[\\()]/g, '\\$&')}) >> >>`));
      const tavola = lungo, quanti = primoLegame + legami.length;
      scrivi(`xref\n0 ${quanti}\n0000000000 65535 f \n`, ...Array.from({ length: quanti - 1 }, (_, i) => `${String(posti[i + 1]).padStart(10, '0')} 00000 n \n`), `trailer\n<< /Size ${quanti} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${tavola}\n%%EOF\n`);
      const tutto = new Uint8Array(lungo);
      let p = 0;
      for (const b of pezzi) { tutto.set(b, p); p += b.length; }
      return tutto;
    }
  };
  return F;
}
