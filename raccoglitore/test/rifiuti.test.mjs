import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trovaCalendari, leggiCalendario, unisci, serveControllare, ultimoGiornoCoperto, scaricaCalendari, CODICI } from '../src/rifiuti.mjs';

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const SETTIMANA = { 1: 'O', 2: 'PM', 3: 'V', 4: 'SR', 5: 'O', 6: 'C', 0: '-' }; // come la zona 4
const iso = (d) => d.toISOString().slice(0, 10);
const it = (d) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;

/** Testo nel formato di "pdftotext -layout": tre mesi affiancati, un giorno per riga, la legenda a destra, due colonne di codici (rifiuto e pannolini). */
function testoPdf({ zona = 4, da = '2026-09-01', mesi = 6, cambia = {}, senza = [], singolo = [] } = {}) {
  const giorniPerMese = [];
  let d = new Date(`${da}T12:00:00Z`);
  for (let m = 0; m < mesi; m++) {
    const lista = [];
    const mese = d.getUTCMonth();
    while (d.getUTCMonth() === mese) { lista.push(new Date(d)); d = new Date(d.getTime() + 86400_000); }
    giorniPerMese.push(lista);
  }
  const legenda = ['SR   SECCO RESIDUO', 'PM   PLASTICA E METALLI', 'V    VETRO', 'O    ORGANICO', 'C    CARTA E CARTONE', 'P    PANNOLINI E PANNOLONI (SU ATTIVAZIONE)'];
  const righe = [`                       ZONA ${zona}`];
  for (let g = 0; g < mesi; g += 3) {
    righe.push('      SETTEMBRE            OTTOBRE         NOVEMBRE        LEGENDA');
    for (let i = 0; i < 31; i++) {
      const celle = [];
      for (let k = 0; k < 3; k++) {
        const giorno = giorniPerMese[g + k]?.[i];
        if (!giorno) continue;
        const data = iso(giorno);
        if (senza.includes(data)) continue;
        const codice = cambia[data] ?? SETTIMANA[giorno.getUTCDay()];
        const p = singolo.includes(data) ? '' : codice === 'C' ? '   P' : '   -';
        celle.push(`${it(giorno)} ${GIORNI[giorno.getUTCDay()].padEnd(10)} ${codice.padStart(2)}${p}`);
      }
      if (!celle.length) continue;
      righe.push(celle.join('   ') + (g === 0 && i < legenda.length ? `   ${legenda[i]}` : ''));
    }
  }
  return righe.join('\n');
}

test('legge un calendario completo, anche con la legenda a destra e il giorno con una sola colonna', () => {
  const c = leggiCalendario(testoPdf({ singolo: ['2026-12-08'] }), 4);
  assert.equal(c.zona, 4);
  assert.equal(c.da, '2026-09-01');
  assert.equal(c.a, '2027-02-28');
  assert.equal(Object.keys(c.giorni).length, 181);
  assert.equal(c.giorni['2026-12-21'], 'O'); // lunedì
  assert.equal(c.giorni['2026-12-22'], 'PM');
  assert.equal(c.giorni['2026-12-27'], '-'); // domenica
  assert.equal(c.giorni['2026-12-08'], 'PM'); // una sola colonna: vale il primo codice
});

test('i cambi per le feste si leggono come qualsiasi altro giorno', () => {
  const c = leggiCalendario(testoPdf({ cambia: { '2026-12-23': 'SR', '2026-12-25': '-' } }), 4);
  assert.equal(c.giorni['2026-12-23'], 'SR');
  assert.equal(c.giorni['2026-12-25'], '-');
});

test('"solo pannolini" vale come nessuna raccolta per gli altri', () => {
  const t = testoPdf().replace(/(08\/12\/2026 martedì)\s+PM\s+-/, '$1   P');
  assert.equal(leggiCalendario(t, 4).giorni['2026-12-08'], '-');
});

test('rifiuta un PDF della zona sbagliata', () => {
  assert.throws(() => leggiCalendario(testoPdf({ zona: 5 }), 4), /zona 5, non della 4/);
});

test('rifiuta un giorno della settimana che non corrisponde alla data', () => {
  const t = testoPdf().replace('21/12/2026 lunedì', '21/12/2026 martedì');
  assert.throws(() => leggiCalendario(t, 4), /non è un martedì/);
});

test('rifiuta un tipo di rifiuto sconosciuto (o la colonna spostata)', () => {
  const t = testoPdf().replace(/(22\/12\/2026 martedì)\s+PM/, '$1   ZZ');
  assert.throws(() => leggiCalendario(t, 4), /non ha un tipo di rifiuto riconosciuto|lette/);
});

test('rifiuta un calendario con giorni mancanti o troppo corto', () => {
  assert.throws(() => leggiCalendario(testoPdf({ senza: ['2026-11-10'] }), 4), /mancano dei giorni/);
  assert.throws(() => leggiCalendario(testoPdf({ mesi: 3 }), 4), /incompleto/);
});

test('rifiuta un testo senza intestazione', () => {
  assert.throws(() => leggiCalendario('niente di utile', 4), /intestazione/);
});

test('trova i 6 link nella pagina delle zone, anche con indirizzi nuovi', () => {
  const pagina = [1, 2, 3, 4, 5, 6].map((z) => `<a href="https://www.progettoambientespa.it/wp-content/uploads/2027/03/CALENDARI-RACCOLTA-DOMICILIARE-DAL-01-03-AL-31-08-2027-ZONA-${z}.pdf">Zona ${z}</a>`).join('\n');
  const l = trovaCalendari(pagina);
  assert.match(l[4], /2027\/03\/.*ZONA-4\.pdf$/);
  assert.equal(Object.keys(l).length, 6);
  assert.equal(trovaCalendari(pagina.replace(/ZONA-6/, 'ZONA-9')), null); // ne manca uno: pagina cambiata
  assert.equal(trovaCalendari('<html>niente</html>'), null);
});

test('unisci: la zona con calendario nuovo prende i giorni nuovi, quelle senza restano, i giorni vecchi spariscono', () => {
  const vecchio = { aggiornato: '2026-12-01T00:00:00.000Z', zone: { 1: { pdf: 'a', giorni: { '2026-11-30': 'O', '2026-12-20': 'C', '2026-12-21': 'O' } }, 2: { pdf: 'b', giorni: { '2026-12-21': 'V' } } } };
  const nuovi = { 1: { pdf: 'c', giorni: { '2026-12-22': 'PM', '2026-12-23': 'SR' } } };
  const f = unisci(vecchio, nuovi, { oggi: '2026-12-21', adesso: new Date('2026-12-21T08:00:00Z') });
  assert.deepEqual(Object.keys(f.zone[1].giorni), ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23']); // il 30/11 ha più di 14 giorni ed è del mese prima
  assert.equal(f.zone[1].pdf, 'c');
  assert.equal(f.zone[2].giorni['2026-12-21'], 'V');
  assert.equal(f.controllo.ok, true);
  assert.equal(f.aggiornato, '2026-12-21T08:00:00.000Z');
});

test('unisci: se un controllo va male i giorni restano e si scrive l\'errore; se nulla cambia "aggiornato" non cambia', () => {
  const vecchio = unisci(null, { 1: { pdf: 'a', giorni: { '2026-12-21': 'O' } } }, { oggi: '2026-12-21', adesso: new Date('2026-12-21T08:00:00Z') });
  const f = unisci(vecchio, {}, { oggi: '2026-12-21', adesso: new Date('2026-12-22T08:00:00Z'), errore: 'Zona 2: HTTP 500' });
  assert.equal(f.zone[1].giorni['2026-12-21'], 'O');
  assert.equal(f.controllo.ok, false);
  assert.equal(f.controllo.errore, 'Zona 2: HTTP 500');
  assert.equal(f.aggiornato, vecchio.aggiornato);
});

test('serveControllare: un controllo al giorno, ogni 3 ore se il calendario sta per finire o l\'ultimo è andato male', () => {
  const pieno = (fine, ok = true, quando = '2026-12-21T00:00:00.000Z') => ({ controllo: { ultimoControllo: quando, ok }, zone: Object.fromEntries([1, 2, 3, 4, 5, 6].map((z) => [z, { a: fine, giorni: {} }])) });
  const adesso = Date.parse('2026-12-21T08:00:00Z');
  assert.equal(serveControllare(null, '2026-12-21', adesso), true);
  assert.equal(serveControllare(pieno('2027-02-28'), '2026-12-21', adesso), false); // 8 ore fa, calendario lungo
  assert.equal(serveControllare(pieno('2027-02-28', true, '2026-12-20T07:00:00.000Z'), '2026-12-21', adesso), true); // più di un giorno
  assert.equal(serveControllare(pieno('2027-01-05'), '2026-12-21', adesso), true); // finisce tra 15 giorni: ogni 3 ore
  assert.equal(serveControllare(pieno('2027-02-28', false), '2026-12-21', adesso), true); // ultimo controllo fallito
  assert.equal(ultimoGiornoCoperto(pieno('2027-02-28')), '2027-02-28');
});

test('scaricaCalendari: legge pagina e PDF, una zona rotta non ferma le altre, robots.txt rispettato', async () => {
  const pagina = [1, 2, 3, 4, 5, 6].map((z) => `<a href="https://www.progettoambientespa.it/wp-content/uploads/2026/09/CALENDARI-RACCOLTA-DOMICILIARE-DAL-01-09-AL-29-02-2027-ZONA-${z}.pdf">z</a>`).join('');
  const risposta = (testo, ok = true) => ({ ok, status: ok ? 200 : 500, text: async () => testo, arrayBuffer: async () => new TextEncoder().encode(testo).buffer });
  const fetchFn = async (url) => {
    if (url.endsWith('/robots.txt')) return risposta('User-agent: *\nDisallow: /wp-admin/\n');
    if (url.endsWith('/zone/')) return risposta(pagina);
    if (url.endsWith('ZONA-3.pdf')) return risposta('', false);
    return risposta(`ZONA ${/ZONA-(\d)/.exec(url)[1]}`);
  };
  const leggiPdf = async (buffer) => testoPdf({ zona: Number(/ZONA (\d)/.exec(new TextDecoder().decode(buffer))[1]) });
  const r = await scaricaCalendari({ fetchFn, leggiPdf });
  assert.deepEqual(Object.keys(r.nuovi), ['1', '2', '4', '5', '6']);
  assert.deepEqual(r.errori, ['Zona 3: HTTP 500']);
  const vietatoTutto = async (url) => (url.endsWith('/robots.txt') ? risposta('User-agent: *\nDisallow: /\n') : risposta(pagina));
  await assert.rejects(() => scaricaCalendari({ fetchFn: vietatoTutto, leggiPdf }), /robots/);
});

test('i nomi dei rifiuti sono quelli del calendario', () => {
  assert.deepEqual(Object.keys(CODICI), ['O', 'C', 'PM', 'V', 'SR']);
});

test('unisci: di tutto il mese in corso non si perde nessun giorno (serve al foglio del mese)', () => {
  const giorni = Object.fromEntries(['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'].map((d) => [d, 'O']));
  const date = (oggi) => Object.keys(unisci(null, { 1: { pdf: 'a', giorni } }, { oggi }).zone[1].giorni);
  assert.deepEqual(date('2026-12-31'), ['2026-12-01', '2026-12-31', '2027-01-01']);
  assert.deepEqual(date('2027-01-02'), ['2026-12-31', '2027-01-01']);
});
