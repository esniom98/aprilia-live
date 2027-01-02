// I calcoli delle pagine del pannello.
import test from 'node:test';
import assert from 'node:assert/strict';
import { elencoNotizie, daUnire, FILTRI, scadenze, scadenzeAccessi, servizi, conteggi, erroreFonte, piuLette, articoliAperti, guastoConteggi } from '../pubblico/js/conti.js';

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
test('le storie unite a mano si vedono subito come una sola, con il titolo scelto', () => {
  const [una, ...altre] = elenco({ b: { unitaA: 'c' }, c: { principale: true } });
  assert.deepEqual([una.id, una.ids, altre.length, una.inTop, una.altreFonti.map((f) => f.fonte)], ['c', ['c', 'a', 'b'], 0, true, ['Y', 'Z']]);
});
test('da unire: gruppi di storie, senza quelli uniti, nascosti o segnati diversi', () => {
  const notizie = { ...NOTIZIE, storie: ['a', 'b', 'c', 'd'].map((x) => ({ ...art(x), data: '2026-12-24T10:00:00Z', altreFonti: [] })) }, archivio = { articoli: notizie.storie };
  const stato = { daUnire: [['a', 'b', 0.5], ['b', 'c', 0.29], ['d', 'sparita', 0.9]] };
  const gruppi = (correzioni) => daUnire({ stato, correzioni }, elencoNotizie({ notizie, archivio, correzioni, stato })).map((g) => g.voci.map((v) => `${v.notizia.id}${v.si ? '+' : ''}`).join(' '));
  assert.deepEqual(gruppi({}), ['a+ b+ c'], 'la meno simile senza spunta');
  assert.deepEqual(gruppi({ diverse: [{ ids: ['a', 'b'] }] }), ['b+ c+']);
  assert.deepEqual(gruppi({ notizie: { a: { nascondiStoria: true }, c: { nascondiStoria: true } } }), []);
  assert.deepEqual(gruppi({ notizie: { a: { unitaA: 'b' } }, diverse: [{ ids: ['b', 'c'] }] }), []);
  assert.deepEqual(daUnire({ stato: {}, correzioni: {} }, []), []);
});
test('scadenze e servizi', () => {
  const orari = (a) => ({ orari: [{ a: '2026-01-01' }, { a }], controllo: { ok: true } }), ADESSO = Date.parse('2026-12-24T15:00:00Z'), ora = '2026-12-24T14:30:00Z';
  const d = { notizie: { aggiornato: ora }, meteo: { aggiornato: ora }, necrologi: { aggiornato: ora }, turno: { data: '2026-12-24', turni: [1] }, rifiuti: { zone: { 1: { a: '2027-02-28' }, 2: { a: '2027-01-31' } } }, bus: orari('2027-01-31'), cotral: orari('2026-12-01') };
  assert.deepEqual(scadenze(d), { rifiuti: '2027-01-31', farmacie: null, bus: '2027-01-31', cotral: '2026-12-01', treni: null });
  assert.deepEqual(servizi(d, ADESSO).filter(([, va]) => !va).map(([n]) => n), ['Cotral', 'Treni']);
  assert.equal(servizi({ ...d, turno: { data: '2026-12-23', turni: [1] } }, ADESSO).find(([n]) => n === 'Farmacia di turno')[1], false);
});
test('conteggi: giorni senza nessuno valgono zero, prima dell\'inizio non ci sono', () => {
  const riga = (giorno, dove, numero) => ({ giorno, voce: 'dispositivi', chiave: 'x', dove, numero }), sere = [{ giorno: '2026-12-17', dove: 'sito', numero: 9 }, { giorno: '2026-12-17', dove: 'app', numero: 5 }];
  const c = conteggi({ oggi: '2026-12-24', dal: '2026-12-21', righe: [riga('2026-12-21', 'app', 2), riga('2026-12-23', 'sito', 3)], sere });
  assert.deepEqual(c.perGiorno('dispositivi', 30), [['2026-12-21', 2], ['2026-12-22', 0], ['2026-12-23', 3]]);
  assert.equal(c.totale('dispositivi', { dove: 'app' }), 2);
  assert.equal(c.settimanaPrima, null, 'non c\'è ancora una settimana intera prima');
  assert.equal(conteggi({ oggi: '2026-12-24', dal: '2026-12-11', righe: [], sere }).settimanaPrima, 5);
});
test('notizie più lette', () => {
  const lette = (chiave, numero) => ({ giorno: '2026-12-24', voce: 'articolo', chiave, dove: 'app', numero });
  const c = conteggi({ oggi: '2026-12-24', dal: '2026-12-21', righe: [lette('a', 2), lette('b', 5), lette('tolta', 9)] });
  assert.deepEqual(piuLette(c, [art('a'), art('b')], 4).map(([a, n]) => [a.id, n]), [['b', 5], ['a', 2]]);
});
test('articoli aperti: app, sito e link condivisi insieme, anche quelli non più in archivio', () => {
  const r = (voce, chiave, numero, giorno = '2026-12-24') => ({ giorno, voce, chiave, dove: 'sito', numero });
  const c = conteggi({ oggi: '2026-12-24', dal: '2026-12-21', righe: [r('articolo', 'a', 2), r('condivisa', 'a', 3), r('condivisa', 'b', 1), r('articolo', 'tolta', 4), r('articolo', 'b', 9, '2026-12-22')] });
  const { totale, daLink, elenco } = articoliAperti(c, [art('a'), art('b')], '2026-12-24');
  assert.deepEqual([totale, daLink, elenco.map(([a, n, l]) => [a?.id ?? null, n, l])], [10, 4, [['a', 5, 3], [null, 4, 0], ['b', 1, 1]]]);
});
test('statistiche ferme: si avvisa se non arriva niente o se mancano pagine o articoli', () => {
  const ADESSO = Date.parse('2026-12-24T14:00:00Z');
  const r = (voce, numero) => ({ giorno: '2026-12-23', voce, chiave: 'x', dove: 'app', numero }), t = (righe, altro) => ({ dal: '2026-12-20', oggi: '2026-12-24', ultimo: ADESSO - 36e5, righe, ...altro });
  const tutto = [r('dispositivi', 20), r('scheda', 9), r('articolo', 1)];
  assert.equal(guastoConteggi(t(tutto), ADESSO), null);
  assert.equal(guastoConteggi(null, ADESSO), null);
  assert.match(guastoConteggi(t(tutto, { ultimo: null }), ADESSO), /segnali/);
  assert.match(guastoConteggi(t([tutto[0], tutto[2]]), ADESSO), /pagina/);
  assert.match(guastoConteggi(t(tutto.slice(0, 2)), ADESSO), /articolo/);
  assert.equal(guastoConteggi(t([r('dispositivi', 3)]), ADESSO), null, 'con pochi dispositivi può essere vero');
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
