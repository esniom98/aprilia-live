import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leggiTurni, leggiFasce, leggiGiorniDiTurno, unisciCalendario, completaConCalendario, costruisciTurno, serveAggiornare } from '../src/turni.mjs';

const html = new TextDecoder('iso-8859-1').decode(readFileSync(new URL('./fixture/farmaciediturno.html', import.meta.url)));
// la pagina vera ha 19 farmacie: la prova ne usa 3, quindi duplichiamo i blocchi per arrivare a 5
const box = html.split('class="farmacia-box"');
const html5 = html.replace('</body>', box.slice(1).map((b) => `<div class="farmacia-box"${b.replace(/<\/body>[\s\S]*/, '')}`).join('') + '</body>');

test('legge la data e la farmacia di turno', () => {
  const r = leggiTurni(html5);
  assert.equal(r.data, '2026-12-16');
  assert.equal(r.turni.length, 2); // Asole due volte (blocchi duplicati nella prova)
  assert.equal(r.turni[0].nome, 'ASOLE');
  assert.equal(r.turni[0].id, 'asole');
  assert.match(r.turni[0].turno, /8:30 fino a domani/);
});

test('pagina diversa dal solito: niente turno', () => {
  assert.equal(leggiTurni('<html>boh</html>'), null);
  assert.equal(leggiTurni(html), null, 'troppo poche farmacie: la pagina è cambiata');
});

test('data diversa da oggi: niente turno', () => {
  assert.equal(costruisciTurno(html5, '2026-12-17'), null);
  const t = costruisciTurno(html5, '2026-12-16', new Date('2026-12-16T17:00:00Z'));
  assert.equal(t.fonte.nome, 'farmaciediturno.org');
  assert.equal(t.controllato, '2026-12-16T17:00:00.000Z');
});

test('si rilegge la pagina solo se serve', () => {
  const adesso = Date.parse('2026-12-16T12:00:00Z');
  assert.equal(serveAggiornare(null, '2026-12-16', adesso), true);
  assert.equal(serveAggiornare({ data: '2026-12-15', controllato: '2026-12-16T11:59:00Z' }, '2026-12-16', adesso), true);
  assert.equal(serveAggiornare({ data: '2026-12-16', controllato: '2026-12-16T11:00:00Z', domani: null, orari: {} }, '2026-12-16', adesso), false);
  assert.equal(serveAggiornare({ data: '2026-12-16', controllato: '2026-12-16T08:00:00Z', domani: null }, '2026-12-16', adesso), true);
  assert.equal(serveAggiornare({ data: '2026-12-16', controllato: '2026-12-16T11:59:00Z' }, '2026-12-16', adesso), true, 'file senza "domani": si rilegge una volta');
});

test('la pagina di domani si legge e finisce in "domani"', () => {
  const domani = html5.replace('di oggi 16/12/2026', 'di domani 17/12/2026');
  assert.equal(leggiTurni(domani).data, '2026-12-17');
  const t = costruisciTurno(html5, '2026-12-16', new Date('2026-12-16T17:00:00Z'), domani);
  assert.equal(t.domani.data, '2026-12-17');
  assert.ok(t.domani.turni.length > 0);
  assert.equal(costruisciTurno(html5, '2026-12-16', new Date(), null).domani, null, 'senza pagina di domani: null');
  assert.equal(costruisciTurno(html5, '2026-12-16', new Date(), html5).domani, null, 'una pagina con la data sbagliata non vale come domani');
});

test('legge anche "Turno*:" con l\'asterisco e gli spazi &nbsp;', () => {
  const v = html5.replace(/Turno:/g, 'Turno*:').replace('8:30 fino a domani', '0:00-13:00&nbsp;&nbsp;&nbsp;15:00-19:30');
  assert.equal(leggiTurni(v).turni[0].turno, '0:00-13:00 15:00-19:30');
});

test('legge gli orari di apertura di oggi e riconosce L\'Orologio', () => {
  const r = leggiTurni(html5);
  assert.ok(Object.keys(r.orari).length > 0);
  assert.deepEqual(leggiFasce('8:30-13:00 e 15:00-19:30 '), [['8:30', '13:00'], ['15:00', '19:30']]);
  assert.deepEqual(leggiFasce('Chiusa'), []);
  assert.equal(leggiFasce('boh'), null);
  assert.equal(leggiTurni(html5.replace(/>ASOLE</g, ">L'OROLOGIO<")).turni[0].id, 'san-michele');
});

test('calendario: dai turni segnati con * si prende il giorno di inizio, non la coda della notte', () => {
  const h = '<td>lunedì, 28/12/26</td><td>8:30-13:00</td><td>0:00-13:00, 15:00-19:30*</td><td>martedì, 29/12/26</td><td>8:30-13:00&nbsp;e&nbsp;16:00-19:30</td><td>8:30-24:00*</td>';
  assert.deepEqual(leggiGiorniDiTurno(h), ['2026-12-29']);
  const c = unisciCalendario({ fonte: 1, giorni: { '2027-01-01': ['a'], '2026-12-29': ['b'] } }, { savo: ['2026-12-29'] });
  assert.deepEqual(c.giorni, { '2026-12-29': ['savo'], '2027-01-01': ['a'] });
  assert.equal(c.fonte, 1);
});

test('controllo del calendario nuovo: trova il PDF di Aprilia', async () => {
  const { linkCalendario, GIA_LETTO } = await import('../strumenti/controlla-calendario.mjs');
  assert.equal(linkCalendario(`<a href="${GIA_LETTO}">Aprilia</a>`), GIA_LETTO);
  assert.equal(linkCalendario('<a href="/media/attachments/2027/01/20/aprilia-2027.pdf">'), '/media/attachments/2027/01/20/aprilia-2027.pdf');
  assert.equal(linkCalendario('<a href="/media/latina.pdf">'), null);
});

test('se il sito non dice il turno si usa il calendario (Capodanno 2027)', () => {
  const cal = { fonte: { nome: 'Calendario', link: 'https://x' }, giorni: { '2026-12-31': ['aprilia-nord'], '2027-01-01': ['farma-aprilia'], '2027-01-02': ['dr-max-ponchielli'] } };
  const sito = { data: '2027-01-01', controllato: 'x', turni: [], orari: { quarta: [['8:30', '13:00']] }, domani: null, fonte: { nome: 'farmaciediturno.org' } };
  const ids = (l) => l.map((t) => `${t.id} ${t.turno}`);
  const mattina = new Date('2027-01-01T10:33:00Z'), notte = new Date('2027-01-01T02:00:00Z');
  const t = completaConCalendario(sito, cal, mattina);
  assert.deepEqual(ids(t.turni), ['farma-aprilia 8:30 fino a domani']);
  assert.deepEqual(ids(t.domani.turni), ['dr-max-ponchielli 8:30 fino a domani']);
  assert.equal(t.fonte.nome, 'Calendario');
  assert.deepEqual(t.orari, sito.orari);
  assert.deepEqual(completaConCalendario(t, cal, mattina), t, 'rifatto non cambia niente');

  // di notte resta la farmacia cominciata ieri, e alle 8:30 sparisce
  const n = completaConCalendario(sito, cal, notte);
  assert.deepEqual(ids(n.turni), ['aprilia-nord 0:00-8:30', 'farma-aprilia 8:30 fino a domani']);
  assert.deepEqual(completaConCalendario(n, cal, mattina).turni, t.turni);
  const coda = { ...sito, turni: [{ nome: 'COMUNALE APRILIA NORD', id: 'aprilia-nord', turno: '0:00-8:30' }] };
  assert.deepEqual(completaConCalendario(coda, cal, notte).turni, n.turni, 'la notte data dal sito non si ripete');

  // il sito, quando parla, vince
  const detto = { ...sito, turni: [{ nome: 'SAVO', id: 'savo', turno: '8:30 fino a domani' }] };
  assert.deepEqual(completaConCalendario(detto, cal, mattina).turni, detto.turni);
  assert.equal(completaConCalendario(detto, cal, mattina).fonte.nome, 'farmaciediturno.org');

  // sito fermo: file di oggi, da ricontrollare al giro dopo; calendario vuoto: niente di inventato
  const fermo = completaConCalendario({ ...sito, data: '2026-12-31' }, cal, mattina);
  assert.equal(fermo.data, '2027-01-01');
  assert.equal(serveAggiornare(fermo, '2027-01-01', mattina.getTime()), true);
  assert.equal(completaConCalendario(sito, { giorni: {} }, mattina), sito);
});

test('la notte vecchia ripetuta dal sito non passa (2 gennaio 2027: ancora Aprilia Nord del 31 dicembre)', () => {
  const cal = { giorni: { '2026-12-31': ['aprilia-nord'], '2027-01-01': ['farma-aprilia'], '2027-01-02': ['dr-max-ponchielli'] } };
  const nord = { nome: 'COMUNALE APRILIA NORD', id: 'aprilia-nord', turno: '0:00-8:30' };
  const sito = { data: '2027-01-02', controllato: 'x', turni: [nord], orari: {}, domani: null, fonte: {} };
  const ids = (l) => l.map((t) => `${t.id} ${t.turno}`), notte = new Date('2027-01-01T23:09:00Z');
  const giusto = ['farma-aprilia 0:00-8:30', 'dr-max-ponchielli 8:30 fino a domani'];
  assert.deepEqual(ids(completaConCalendario(sito, cal, notte).turni), giusto);
  // anche il file già scritto sbagliato si corregge, e anche la forma con gli orari del giorno
  assert.deepEqual(ids(completaConCalendario({ ...sito, daCalendario: true, turni: [nord, { id: 'dr-max-ponchielli', turno: '8:30 fino a domani' }] }, cal, notte).turni), giusto);
  assert.deepEqual(ids(completaConCalendario({ ...sito, turni: [{ ...nord, turno: '0:00-13:00 15:00-19:30' }] }, cal, notte).turni), giusto);
  assert.deepEqual(ids(completaConCalendario(sito, cal, new Date('2027-01-02T09:00:00Z')).turni), [giusto[1]]);
  // il sito dice la notte giusta: resta com'è
  const bene = { ...sito, turni: [{ ...nord, id: 'farma-aprilia' }, { id: 'savo', turno: '8:30 fino a domani' }] };
  assert.deepEqual(completaConCalendario(bene, cal, notte).turni, bene.turni);
  // la sera del 1° la notte vecchia non compare come "domani"
  const sera = completaConCalendario({ ...sito, data: '2027-01-01', turni: [], domani: { data: '2027-01-02', turni: [nord] } }, cal, new Date('2027-01-01T20:00:00Z'));
  assert.deepEqual(ids(sera.domani.turni), ['dr-max-ponchielli 8:30 fino a domani']);
});
