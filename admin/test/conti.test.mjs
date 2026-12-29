// I calcoli delle pagine del pannello.
import test from 'node:test';
import assert from 'node:assert/strict';
import { elencoNotizie, FILTRI, scadenze, scadenzeAccessi, servizi, conteggi, erroreFonte, piuLette, chiLinka, numeriGoogle } from '../pubblico/js/conti.js';

const art = (id, altro) => ({ id, link: `https://x.it/${id}`, titolo: id, fonte: 'X', categoria: 'cronaca', ...altro });
const NOTIZIE = { aggiornato: '2026-12-24T14:00:00Z', limiti: { top: 1 }, storie: [{ ...art('a'), altreFonti: [{ fonte: 'Y', link: 'https://x.it/b' }, { fonte: 'Z', link: 'https://x.it/manca' }] }, { ...art('c'), altreFonti: [] }] };
const elenco = (scelte, dubbie = []) => elencoNotizie({ notizie: NOTIZIE, archivio: { articoli: ['a', 'b', 'c', 'd'].map((x) => art(x)) }, correzioni: { notizie: scelte }, stato: { categorieDubbie: dubbie } });

test('le scelte si vedono subito, anche se l\'app non le ha ancora prese', () => {
  const [a, c] = elenco({ b: { categoria: 'sport', quando: '2026-12-24T14:05:00Z' } }, [{ id: 'a' }, { id: 'c' }]);
  assert.deepEqual([a.ids, a.scelta.categoria, a.attesa, a.dubbia, a.inTop], [['a', 'b'], 'sport', true, null, true]);
  assert.deepEqual([c.attesa, !!c.dubbia, c.inTop], [false, true, false]);
});
test('una notizia nascosta si ritrova anche quando l\'app l\'ha tolta', () => {
  const voci = elenco({ d: { nascondiStoria: true, quando: '2026-12-24T13:00:00Z' }, vecchia: { nascondiStoria: true } });
  assert.deepEqual(voci.filter(FILTRI.nascoste[1]).map((n) => n.id), ['d']);
  assert.deepEqual(voci.filter(FILTRI.tutte[1]).map((n) => n.id), ['a', 'c']);
});
test('una storia unita o separata a mano si riconosce', () => {
  assert.equal(elenco({ d: { unitaA: 'a' } })[0].scelta.aMano, true);
  assert.equal(elenco({})[0].scelta.aMano, false);
});
test('scadenze e servizi', () => {
  const orari = (a) => ({ orari: [{ a: '2026-01-01' }, { a }], controllo: { ok: true } }), ADESSO = Date.parse('2026-12-24T15:00:00Z'), ora = '2026-12-24T14:30:00Z';
  const d = { notizie: { aggiornato: ora }, meteo: { aggiornato: ora }, necrologi: { aggiornato: ora }, turno: { data: '2026-12-24', turni: [1] }, rifiuti: { zone: { 1: { a: '2027-02-28' }, 2: { a: '2027-01-31' } } }, bus: orari('2027-01-31'), cotral: orari('2026-12-01') };
  assert.deepEqual(scadenze(d), { rifiuti: '2027-01-31', farmacie: null, bus: '2027-01-31', cotral: '2026-12-01', treni: null });
  assert.deepEqual(servizi(d, ADESSO).filter(([, va]) => !va).map(([n]) => n), ['Cotral', 'Treni']);
  assert.equal(servizi({ ...d, turno: { data: '2026-12-23', turni: [1] } }, ADESSO).find(([n]) => n === 'Farmacia di turno')[1], false);
});
test('conteggi: giorni senza nessuno valgono zero, prima dell\'inizio non ci sono', () => {
  const riga = (giorno, voce, chiave, dove, numero) => ({ giorno, voce, chiave, dove, numero });
  const c = conteggi({ oggi: '2026-12-24', dal: '2026-12-21', nuoveDaSempre: [{ chiave: 'iphone', numero: 4 }, { chiave: 'sito-computer', numero: 9 }], righe: [riga('2026-12-21', 'persone', 'iphone', 'app', 2), riga('2026-12-23', 'persone', 'sito-computer', 'sito', 3)] });
  assert.deepEqual(c.perGiorno('persone', 30), [['2026-12-21', 2], ['2026-12-22', 0], ['2026-12-23', 3]]);
  assert.equal(c.totale('persone', { dove: 'app' }), 2);
  assert.equal(c.installazioni(), 4);
  assert.equal(c.lunedi, '2026-12-21');
  assert.deepEqual(c.inUso, [['2026-12-24', 0]]);
});
test('app in uso nel tempo e notizie più lette', () => {
  const lette = (chiave, numero) => ({ giorno: '2026-12-24', voce: 'articolo', chiave, dove: 'app', numero });
  const c = conteggi({ oggi: '2026-12-24', dal: '2026-12-21', nuoveDaSempre: [], righe: [lette('a', 2), lette('b', 5), lette('tolta', 9)], dispositivi: { inUso: 7, tipi: {} }, inUso: [{ giorno: '2026-12-23', numero: 5 }, { giorno: '2026-12-24', numero: 6 }] });
  assert.deepEqual(c.inUso, [['2026-12-23', 5], ['2026-12-24', 7]]);
  assert.deepEqual(piuLette(c, [art('a'), art('b')], 4).map(([a, n]) => [a.id, n]), [['b', 5], ['a', 2]]);
});
test('errori delle fonti in parole semplici', () => {
  assert.equal(erroreFonte('fetch failed (ENOTFOUND)'), 'Sito irraggiungibile');
  assert.equal(erroreFonte('risposta 404 | x'), 'Pagina non trovata');
  assert.equal(erroreFonte(), 'Non si riesce a leggere');
});
test('chiavi e dominio: si avvisa un mese prima, o se una chiave non funziona o la copia è ferma', () => {
  const ADESSO = Date.parse('2026-12-25T10:00:00Z'), riga = (cosa, esito, data = null) => ({ cosa, esito, data, controllato: ADESSO });
  const urgenti = (...righe) => scadenzeAccessi({ righe }, ADESSO).filter((s) => s.urgente).map((s) => s.cosa);
  assert.deepEqual(urgenti(riga('github', 'data', '2027-01-24'), riga('dominio', 'data', '2027-01-25'), riga('cloudflare', 'mai'), riga('copia', 'data', '2026-12-23')), ['github']);
  assert.deepEqual(urgenti(riga('github', 'rifiutata'), riga('copia', 'data', '2026-12-22')), ['github', 'copia']);
  assert.deepEqual([urgenti(), scadenzeAccessi(null, ADESSO)], [[], []]);
});
test('chi ti linka: siti nuovi, social, articoli che ci nominano e notizie rilanciate', () => {
  const r = (giorno, chiave, numero, voce = 'arrivo') => ({ giorno, voce, chiave, dove: 'sito', numero });
  const c = conteggi({ oggi: '2026-12-29', dal: '2026-12-01', nuoveDaSempre: [], righe: [r('2026-12-05', 'blog.it', 2), r('2026-12-10', 'blog.it', 6), r('2026-12-28', 'nuovo.it', 1), r('2026-12-28', 'Facebook', 9), r('2026-12-28', 'Google', 30), r('2026-12-28', 'sconosciuto', 50), r('2026-12-28', 'condivisa', 4), r('2026-12-28', 'a', 3, 'condivisa'), r('2026-12-28', 'via', 1, 'condivisa')] });
  const articoli = [art('a', { citaNoi: true, fonte: 'X', data: '2026-12-28T10:00:00Z' }), art('b', { citaNoi: true, fonte: 'X', data: '2026-12-20T10:00:00Z' }), art('c', { data: '2026-12-28T10:00:00Z' })];
  const x = chiLinka(c, articoli, '2026-12-02');
  assert.deepEqual(x.arrivi, [['Google', 30], ['Facebook', 9], ['Altri siti', 9], ['Link condivisi', 4], ['Non si sa', 50]]);
  assert.deepEqual(x.posti.map((p) => [p.nome, p.tipo, p.nuovo]), [['X', 'Articolo', true], ['Facebook', 'Social', true], ['nuovo.it', 'Sito', true], ['blog.it', 'Sito', false]]);
  assert.deepEqual([x.posti[3].prima, x.posti[3].picco], ['2026-12-05', ['2026-12-10', 6]]);
  assert.deepEqual([x.social, x.siti, x.condivisi, x.citati, x.condivise.map(([a, n]) => [a.id, n])], [9, 2, 4, 2, [['a', 3]]]);
  assert.deepEqual(chiLinka(c, [], '2026-12-29').posti, []);
});
test('numeri di Google: il periodo, quello prima e la posizione pesata', () => {
  const dati = { fine: '2026-12-26', giorni: [['2026-12-19', 5, 10, 3], ['2026-12-24', 1, 10, 2], ['2026-12-26', 3, 30, 6]] }, n = numeriGoogle(dati, 7);
  assert.deepEqual([n.visite, n.comparse, n.posizione, n.prima, n.punti.length, n.punti.at(-2)], [4, 40, 5, null, 7, ['2026-12-25', 0]]);
  assert.equal(numeriGoogle({ ...dati, giorni: [['2026-12-10', 2, 5, 1], ...dati.giorni] }, 7).prima, 5);
  assert.deepEqual(numeriGoogle({ fine: '2026-12-26', giorni: [] }, 28), { visite: 0, comparse: 0, posizione: null, prima: null, punti: [] });
});
