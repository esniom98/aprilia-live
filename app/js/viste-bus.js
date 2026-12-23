// Schermata "Bus", aperta dalla scheda del menù. Due parti nella barra in basso:
//  - Viaggio: una domanda alla volta ("Dove vuoi andare?", "Da dove parti?") e poi le istruzioni: cammina, sali, scendi
//  - Orari: si sceglie il bus, la direzione e la fermata, e si legge a che ora passa, come sul foglio alla fermata
// Gli orari sono quelli programmati di Astral (dati/bus.json), non in tempo reale: lo si dice sempre, con il link al sito di Astral.
// La posizione del telefono si usa solo per trovare la fermata vicina e non si salva; l'ultimo viaggio resta solo sul telefono.
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { tempoFa } from './logica.js';
import { adessoAprilia } from './farmacie.js';
import { oggiIso } from './rifiuti.js';
import { busValidi, orarioDel, fermata, giorniLinee, lineeDel, versiDella, tra, ora, distanza, avvisiBus, metri, cercaPosti, metaDi, GRUPPI_METE, METE, SITO_ASTRAL } from './bus.js';
import { cercaViaggi, viaggiDel, giorniSenzaBus, orariFermata, fermataPiuVicina } from './viaggio.js';

// Simbolo della sezione (un autobus visto davanti, a linee)
export const AUTOBUS = 'M6 3h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 11h16M4 6.5h16M7.5 14.5h.01M16.5 14.5h.01M7 18v2.5M17 18v2.5';
const SIMBOLI = {
  salute: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  treno: 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M9 13.5h.01M15 13.5h.01M8 21l2-4M16 21l-2-4',
  centro: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  comune: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  cimitero: 'M12 3v18M7 8h10',
  casa: 'M3 11l9-7 9 7v9H3z',
  mare: 'M3 9c2 0 2 2 4.5 2S10 9 12 9s2 2 4.5 2S19 9 21 9M3 15c2 0 2 2 4.5 2S10 15 12 15s2 2 4.5 2 2.5-2 4.5-2',
  qui: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  piedi: 'M13 3.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM12.5 8.5L10 14l3 2.5V21M10.5 13L8 20.5M12.5 8.5L8.5 10.5V13M12.5 8.5l2.5 3 2.5.8',
  posto: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  ritorno: 'M4 9h12a4 4 0 0 1 0 8H9M4 9l4-4M4 9l4 4'
};
const PARTI_DEL_GIORNO = [['Mattina', 0, 720], ['Pomeriggio', 720, 1080], ['Sera', 1080, 1800]];
const ORARI_SUBITO = 6; // orari mostrati insieme nella risposta; gli altri con "Vedi tutti gli orari"

/** Lo stato della pagina (si azzera uscendo dai Bus). passo: 'dove' | 'da' | 'risposta'. */
export const statoBus = () => ({ passo: 'dove', a: null, da: null, cerca: '', tuttiPosti: false, posizione: null, gps: null, corsa: null, tutte: false, linea: null, verso: null, giorno: null, scegliFermata: false });

const inCima = () => { document.getElementById('contenuto').scrollTop = 0; };
const cambia = (ctx, parziale) => { Object.assign(ctx.busStato, parziale); ctx.ridisegna(); };
const vaiA = (ctx, parziale) => { cambia(ctx, { cerca: '', tuttiPosti: false, ...parziale }); inCima(); };

const giornoLungo = (g) => new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${g}T12:00:00Z`));
const durata = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);

/** Riquadro colorato con la sigla della linea (colore della linea, scritta bianca). */
export const sigla = (id, colore, classe = '') => h('span', { class: `bus-linea ${classe}`.trim(), style: `--lc:${colore}` }, id);
const testaBus = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo bus-titolo-icona', 'aria-hidden': 'true' }, icona(AUTOBUS)), 'Bus')]);
const titolo = (testo) => h('h1', { class: 'titolo-vista bus-titolo' }, testo);
const sezione = (testo) => h('h2', { class: 'rif-sezione' }, testo);
const indietro = (testo, azione) => h('button', { type: 'button', class: 'nota-link bus-indietro', onclick: azione }, `‹ ${testo}`);
const riga = ({ simbolo, segno, nome, sotto, nota, azione, fuoco, forte }) => h('button', { type: 'button', class: `bus-riga${forte ? ' forte' : ''}`, 'data-fuoco': fuoco, onclick: azione },
  segno ?? (simbolo && h('span', { class: 'bus-tondo', 'aria-hidden': 'true' }, icona(simbolo))),
  h('span', { class: 'bus-testi' }, h('b', {}, nome), sotto && h('small', {}, sotto), nota && h('small', { class: 'bus-n' }, nota)),
  h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'));
const linkAstral = (ctx, testo, sotto) => h('button', { type: 'button', class: 'rif-link bus-link', onclick: () => ctx.apri({ link: ctx.bus?.tempoReale ?? SITO_ASTRAL }) },
  h('span', { class: 'rif-link-icona', 'aria-hidden': 'true' }, icona(AUTOBUS)), h('span', { class: 'rif-link-testi' }, h('strong', {}, testo), h('small', {}, sotto)), h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗'));
const chiusura = (ctx) => [h('p', { class: 'nota' }, 'Sono gli orari previsti: il bus può arrivare un po\' in ritardo. Fonte: Astral.'), linkAstral(ctx, 'Dove sono i bus adesso', 'Sito di Astral, con i ritardi')];

/** Avvisi in alto: giorni di festa senza bus, scioperi e deviazioni presi dalle notizie. */
function avvisi(ctx, quando) {
  const fermi = giorniSenzaBus(ctx.bus, quando);
  const pezzi = avvisiBus(ctx.dati?.storie, quando).map((a) => h('button', { type: 'button', class: 'bus-notizia', onclick: () => ctx.apri({ link: a.link }) },
    h('span', {}, h('b', {}, a.titolo), h('small', {}, `Dalle notizie · ${tempoFa(a.data, quando.getTime())}`)), h('i', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗')));
  if (fermi.length) {
    const oggi = fermi[0] === oggiIso(quando);
    // "venerdì 25 e sabato 26 dicembre": il mese si scrive una volta sola se è lo stesso
    const nomi = fermi.map((g, k) => (k === 0 && oggi ? 'oggi' : fermi[k + 1]?.slice(0, 7) === g.slice(0, 7) ? giornoLungo(g).split(' ').slice(0, 2).join(' ') : giornoLungo(g)));
    const elenco = nomi.length > 1 ? `${nomi.slice(0, -1).join(', ')} e ${nomi.at(-1)}` : nomi[0];
    pezzi.unshift(h('p', { class: 'bus-avviso' }, h('b', {}, 'Niente bus: '), `${elenco}.`));
  }
  return pezzi;
}

// ---------- posti ----------

/** Un posto da cui partire o in cui arrivare: { id, nome, punti }. "qui" = la posizione del telefono. null se non si conosce. */
function luogo(ctx, o, id) {
  if (id === 'qui') return ctx.busStato.posizione && { id, nome: 'dove sei ora', punti: [ctx.busStato.posizione] };
  const m = metaDi(o, id);
  return m && { id, nome: m.nome, punti: m.fermate.map((f) => fermata(o, f)).filter(Boolean) };
}

/** Ricerca, tasti grandi con i posti più cercati e, a richiesta, tutti gli altri. */
function sceltaPosto(ctx, o, { senza, scegli, sopra }) {
  const S = ctx.busStato;
  const lista = h('div', { class: 'bus-lista' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { S.cerca = ''; campo.value = ''; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Scrivi una via o un posto', 'aria-label': 'Cerca una via o un posto', autocomplete: 'off', value: S.cerca, oninput: (e) => { S.cerca = e.target.value; mostra(); } });
  const ci = METE.filter((m) => m.id !== senza && m.fermate.some((f) => fermata(o, f)));
  const voci = (posti) => h('div', { class: 'bus-gruppo' }, ...posti.map((p) => riga({ nome: p.nome, fuoco: `posto-${p.id}`, azione: () => scegli(p.id) })));
  const mostra = () => {
    x.hidden = !S.cerca;
    const q = S.cerca.trim();
    if (q) {
      const trovati = cercaPosti(o, q).filter((p) => p.id !== senza);
      return lista.replaceChildren(trovati.length ? voci(trovati) : h('p', { class: 'vuoto' }, `Non trovo "${q}" tra i posti dove si fermano i bus. Prova con una via vicina.`));
    }
    const altri = ci.filter((m) => m.gruppo !== 'principali');
    lista.replaceChildren(...[
      sopra && sezione(sopra),
      h('div', { class: 'bus-griglia' }, ...ci.filter((m) => m.gruppo === 'principali').map((m) => h('button', { type: 'button', class: 'bus-tessera', 'data-fuoco': `posto-${m.id}`, onclick: () => scegli(m.id) }, h('span', { class: 'bus-tondo', 'aria-hidden': 'true' }, icona(SIMBOLI[m.simbolo])), h('b', {}, m.nome)))),
      ...(S.tuttiPosti
        ? GRUPPI_METE.filter((g) => g.id !== 'principali').flatMap((g) => { const suoi = altri.filter((m) => m.gruppo === g.id); return suoi.length ? [sezione(g.nome), voci(suoi)] : []; })
        : [h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { S.tuttiPosti = true; mostra(); } }, `Altri posti (${altri.length})`)])
    ].filter(Boolean));
  };
  mostra();
  return [h('div', { class: 'cerca-box' }, lente(), campo, x), lista];
}

// ---------- Viaggio ----------

const passi = (n) => h('div', { class: 'bus-passi' }, h('i', { class: 'si' }), h('i', { class: n > 1 ? 'si' : '' }), h('span', {}, `Passo ${n} di 2`));

function quandoPassa(r) {
  const parte = r.viaggi[0].tratti[0].parte;
  return `${r.traGiorni ? (r.traGiorni === 1 ? 'domani' : giornoLungo(r.giorno)) : 'oggi'} alle ${ora(parte)}`;
}

function ultimoViaggio(ctx, o, quando) {
  const u = ctx.impostazioni.ultimoViaggioBus;
  const da = u && luogo(ctx, o, u.da), a = u && luogo(ctx, o, u.a);
  if (!da || !a) return null;
  const r = cercaViaggi(ctx.bus, da.punti, a.punti, quando);
  return { ...u, da, a, prossimo: r.viaggi[0] ?? null, r };
}

function dove(ctx, o, quando) {
  const u = ultimoViaggio(ctx, o, quando);
  return [
    passi(1), titolo('Dove vuoi andare?'), ...avvisi(ctx, quando),
    u && riga({ simbolo: AUTOBUS, fuoco: 'ultimo', nome: `${u.da.nome} → ${u.a.nome}`, sotto: u.prossimo ? `Il tuo ultimo viaggio. Prossimo bus ${quandoPassa(u.r)}` : 'Il tuo ultimo viaggio', azione: () => vaiA(ctx, { da: u.da.id, a: u.a.id, passo: 'risposta', corsa: null, tutte: false }) }),
    ...sceltaPosto(ctx, o, { scegli: (id) => vaiA(ctx, { a: id, passo: 'da', gps: null }) })
  ];
}

/** Chiede la posizione una volta sola e passa alla risposta. */
function parteDaQui(ctx) {
  const S = ctx.busStato;
  const errore = (testo) => { if (ctx.busStato !== S || S.gps !== 'cerco') return; S.gps = testo; if (ctx.vista === 'bus') ctx.ridisegna(); };
  cambia(ctx, { gps: 'cerco' });
  if (!navigator.geolocation) return errore('Questo telefono non dà la posizione all\'app. Scrivi la via o tocca un posto.');
  navigator.geolocation.getCurrentPosition(
    (p) => { if (ctx.busStato !== S || S.gps !== 'cerco') return; Object.assign(S, { gps: null, posizione: { lat: p.coords.latitude, lon: p.coords.longitude } }); mostraRisposta(ctx, 'qui'); },
    (e) => errore(e.code === 1 ? 'L\'app non ha il permesso di usare la posizione. Scrivi la via da cui parti o tocca un posto.' : 'Non riesco a trovare la posizione. Riprova, oppure scrivi la via da cui parti.'),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

function daDove(ctx, o) {
  const S = ctx.busStato;
  return [
    indietro('Indietro', () => vaiA(ctx, { passo: 'dove', gps: null })), passi(2),
    h('p', { class: 'bus-verso' }, 'Vai a ', h('b', {}, luogo(ctx, o, S.a).nome)), titolo('Da dove parti?'),
    riga({ simbolo: SIMBOLI.qui, forte: true, fuoco: 'qui', nome: S.gps === 'cerco' ? 'Cerco dove sei…' : 'Da dove sono ora', sotto: 'Uso la posizione del telefono', azione: () => parteDaQui(ctx) }),
    S.gps && S.gps !== 'cerco' && h('p', { class: 'bus-avviso', role: 'alert' }, S.gps),
    ...sceltaPosto(ctx, o, { senza: S.a, sopra: 'Oppure tocca un posto', scegli: (id) => mostraRisposta(ctx, id) })
  ];
}

/** Va alla risposta e ricorda il viaggio (partendo dalla posizione si ricorda la fermata, mai la posizione). */
function mostraRisposta(ctx, idDa) {
  const S = ctx.busStato, quando = new Date();
  Object.assign(S, { da: idDa, passo: 'risposta', cerca: '', tuttiPosti: false, gps: null, corsa: null, tutte: false });
  const o = orarioDel(ctx.bus, oggiIso(quando));
  const da = luogo(ctx, o, idDa), a = luogo(ctx, o, S.a);
  const primo = idDa === 'qui' && da && a ? cercaViaggi(ctx.bus, da.punti, a.punti, quando).viaggi[0] : null;
  const ricorda = idDa === 'qui' ? primo && `fermata:${primo.tratti[0].da.id}` : idDa;
  if (ricorda) ctx.cambiaImpostazioni({ ultimoViaggioBus: { da: ricorda, a: S.a } }); else ctx.ridisegna();
  inCima();
}

const portami = (f) => h('a', { class: 'bus-mappa', href: `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lon}&travelmode=walking`, target: '_blank', rel: 'noopener', 'aria-label': `Portami alla fermata ${f.nome}, su Google Maps` }, icona(SIMBOLI.posto), 'Portami alla fermata');

/**
 * Da che lato della strada aspettare, disegnato: la strada, il bus che va verso destra e il punto dove aspettare in basso
 * (il bus si ferma sempre alla destra della sua marcia, quindi il disegno vale per tutte le fermate).
 */
function latoStrada(f) {
  if (f.capolinea) return h('small', {}, 'Il bus parte da qui: è il capolinea');
  if (!f.lato) return null;
  return h('div', { class: 'bus-lato' },
    h('p', {}, 'Aspetta dal lato dove le auto vanno verso ', h('b', {}, f.lato)),
    h('div', { class: 'bus-via', 'aria-hidden': 'true' },
      h('div', { class: 'bus-corsia opposta' }, '←'),
      h('div', { class: 'bus-corsia' }, icona(AUTOBUS), h('b', {}, f.lato), h('span', {}, '→')),
      h('div', { class: 'bus-aspetta' }, icona(SIMBOLI.posto), 'Aspetta qui')));
}

/** Dove si prende il secondo bus: la stessa fermata, quella di fronte o un'altra vicina. */
function doveCambia(arrivo, t) {
  if (arrivo.palo == null) return arrivo.id === t.id ? 'Aspetta qui, o alla fermata di fronte' : `Vai alla fermata ${t.nome}`;
  if (arrivo.palo === t.palo) return 'Resta a questa fermata';
  const m = metri(arrivo, t);
  return `${arrivo.id === t.id ? 'Vai all\'altra fermata con lo stesso nome' : `Vai alla fermata ${t.nome}`}${m >= 15 ? `, a circa ${distanza(m)}` : ', qui vicino'}`;
}

/** Le istruzioni, una sotto l'altra: cammina, sali, (cambia), scendi. */
function istruzioni(v) {
  const passo = (tipo, simbolo, min, ...corpo) => h('li', { class: `bus-passo ${tipo}` }, h('span', { class: 'bus-segno', 'aria-hidden': 'true' }, icona(simbolo)), h('div', { class: 'bus-corpo' }, ...corpo), min != null && h('span', { class: 'bus-ora' }, ora(min)));
  const righe = [];
  v.tratti.forEach((t, k) => {
    const prima = v.tratti[k - 1], ultimo = k === v.tratti.length - 1;
    if (!prima) righe.push(passo('piedi', v.piedi1 ? SIMBOLI.piedi : SIMBOLI.posto, v.piedi1 ? v.esci : null, h('b', {}, v.piedi1 ? 'Cammina fino alla fermata' : 'Vai alla fermata'), h('span', {}, t.da.nome), v.piedi1 > 0 && h('small', {}, `Circa ${v.piedi1} min a piedi`), latoStrada(t.da), portami(t.da)));
    else righe.push(passo('piedi', SIMBOLI.piedi, null, h('b', {}, 'Cambia bus'), h('span', {}, doveCambia(prima.a, t.da)), h('small', {}, `Hai ${t.parte - prima.arriva} min di tempo`), prima.a.palo !== t.da.palo && latoStrada(t.da), prima.a.palo !== t.da.palo && portami(t.da)));
    righe.push(passo('bus', AUTOBUS, t.parte, h('b', {}, 'Sali sul bus ', sigla(t.linea, t.colore)), h('span', {}, `Direzione ${t.verso}`), h('small', {}, `${t.fermate === 1 ? '1 fermata' : `${t.fermate} fermate`}, ${durata(t.arriva - t.parte)}`)));
    righe.push(passo('scendi', SIMBOLI.posto, t.arriva, h('b', {}, `Scendi a ${t.a.nome}`), ultimo && h('small', {}, v.piedi2 ? `Poi circa ${v.piedi2} min a piedi` : 'Sei arrivato')));
  });
  return h('ol', { class: 'bus-strada' }, ...righe);
}

function risposta(ctx, o, quando) {
  const S = ctx.busStato, da = luogo(ctx, o, S.da), a = luogo(ctx, o, S.a);
  const { giorno, traGiorni, viaggi, piedi } = cercaViaggi(ctx.bus, da.punti, a.punti, quando);
  const pezzi = [indietro('Cambia viaggio', () => vaiA(ctx, { passo: 'dove', a: null, da: null })), h('p', { class: 'bus-verso' }, 'Da ', h('b', {}, da.nome), ' a ', h('b', {}, a.nome)), ...avvisi(ctx, quando)];
  if (piedi <= 15) pezzi.push(h('p', { class: 'bus-consiglio' }, piedi ? `È vicino: a piedi ci metti circa ${piedi} min.` : 'Sei già arrivato: è qui vicino.'));
  if (!viaggi.length) {
    if (piedi > 15) {
      const lontana = S.da === 'qui' ? fermataPiuVicina(o, da.punti) : 0;
      pezzi.push(h('p', { class: 'vuoto' }, lontana > 1500 ? `Qui vicino non ci sono fermate dei bus di Aprilia: la più vicina è a ${distanza(lontana)}. Scegli un altro punto di partenza.` : 'Non trovo un bus per questo viaggio nei prossimi giorni, nemmeno con un cambio.'));
    }
    return [...pezzi, ...chiusura(ctx)];
  }
  const chiave = (v) => `${v.tratti[0].linea}-${v.tratti[0].parte}`;
  const k = Math.max(0, viaggi.findIndex((v) => chiave(v) === S.corsa));
  const v = viaggi[k], parte = v.tratti[0].parte;
  const attesa = traGiorni ? '' : tra(parte - adessoAprilia(quando).minuti);
  const quale = traGiorni === 1 ? 'domani' : giornoLungo(giorno);
  if (traGiorni) pezzi.push(h('p', { class: 'bus-avviso' }, h('b', {}, 'Per oggi non ci sono più bus. '), `Questi sono gli orari di ${quale}.`));
  pezzi.push(h('section', { class: 'bus-risposta' },
    h('p', { class: 'bus-grande' }, h('small', {}, traGiorni ? `Il bus passa ${quale} alle` : k ? 'Il bus passa alle' : 'Il prossimo bus passa alle'), h('span', {}, ora(parte)), attesa && h('em', {}, attesa)),
    istruzioni(v),
    h('p', { class: 'bus-arrivi' }, 'Arrivi alle ', h('b', {}, ora(v.arrivo)), v.tratti.length > 1 ? ', con un cambio' : ', senza cambiare bus')));
  if (viaggi.length > 1) {
    const inizio = S.tutte ? 0 : Math.max(0, Math.min(k - 1, viaggi.length - ORARI_SUBITO));
    pezzi.push(sezione(traGiorni ? `Orari di ${quale}` : 'Altri orari di oggi'),
      h('div', { class: 'bus-orari' }, ...viaggi.slice(inizio, S.tutte ? undefined : inizio + ORARI_SUBITO).map((x) => h('button', { type: 'button', class: 'bus-chip', 'aria-pressed': String(x === v), 'data-fuoco': `corsa-${chiave(x)}`, onclick: () => { cambia(ctx, { corsa: chiave(x) }); inCima(); } }, ora(x.tratti[0].parte), h('small', {}, x.tratti.length > 1 ? '1 cambio' : 'diretto')))));
    if (viaggi.length > ORARI_SUBITO && !S.tutte) pezzi.push(h('button', { type: 'button', class: 'pulsante secondario', onclick: () => cambia(ctx, { tutte: true }) }, `Vedi tutti gli orari (${viaggi.length})`));
  }
  const ritorno = viaggiDel(ctx.bus, giorno, a.punti, da.punti, v.arrivo).at(-1);
  pezzi.push(ritorno
    ? riga({ simbolo: SIMBOLI.ritorno, nome: 'Viaggio di ritorno', sotto: `L'ultimo bus per tornare è alle ${ora(ritorno.tratti[0].parte)}`, azione: () => vaiA(ctx, { da: S.a, a: S.da, corsa: null, tutte: false }) })
    : h('p', { class: 'bus-avviso' }, h('b', {}, 'Attenzione: '), `dopo questo viaggio non ci sono più bus per tornare ${traGiorni ? 'lo stesso giorno' : 'oggi'}.`));
  return [...pezzi, ...chiusura(ctx)];
}

// ---------- Orari ----------

function elencoLinee(ctx, quando) {
  const data = oggiIso(quando);
  const volte = (l) => { const versi = versiDella(ctx.bus, data, l.id).filter((v) => v.corse); return !l.corse ? 'Oggi non passa' : versi.length > 1 ? `Oggi ${versi[0].corse === versi[1].corse ? versi[0].corse : versi.map((v) => v.corse).join(' e ')} volte per direzione` : `Oggi ${l.corse === 1 ? '1 volta' : `${l.corse} volte`}`; };
  return [titolo('Quale bus prendi?'), h('p', { class: 'nota' }, 'Tocca un bus per vedere a che ora passa.'), ...avvisi(ctx, quando),
    h('div', { class: 'bus-lista' }, ...lineeDel(ctx.bus, data).map((l) => riga({ segno: sigla(l.id, l.colore, 'bus-linea-grande'), nome: l.nome, sotto: l.descrizione, nota: volte(l), fuoco: `linea-${l.id}`, azione: () => vaiA(ctx, { linea: l.id, verso: null, giorno: data, scegliFermata: false }) }))),
    ...chiusura(ctx)];
}

const nomeVerso = (v) => v.replace('Casa di Cura ', '').replace('Stazione FS', 'Stazione').replace('Stazione Aprilia', 'Stazione di Aprilia').replace('Stazione Campoleone', 'Stazione di Campoleone');

function unaLinea(ctx, quando) {
  const S = ctx.busStato, oggi = oggiIso(quando);
  const giorni = giorniLinee(ctx.bus, quando);
  const data = giorni.some((g) => g.data === S.giorno) ? S.giorno : oggi;
  const l = orarioDel(ctx.bus, data)?.linee.find((x) => x.id === S.linea);
  if (!l) { S.linea = null; return elencoLinee(ctx, quando); }
  const versi = versiDella(ctx.bus, data, l.id);
  const verso = versi.find((v) => v.verso === S.verso)?.verso ?? versi[0].verso;
  const q = orariFermata(ctx.bus, data, l.id, verso, ctx.impostazioni.fermataOrariBus);
  const testa = h('div', { class: 'bus-testa' }, sigla(l.id, l.colore, 'bus-linea-grande'), titolo(l.nome));
  const sceltaVerso = versi.length > 1 && h('div', { class: 'bus-versi', role: 'group', 'aria-label': 'Dove va il bus' }, ...versi.map((v) => h('button', { type: 'button', 'aria-pressed': String(v.verso === verso), 'data-fuoco': `verso-${v.verso}`, onclick: () => cambia(ctx, { verso: v.verso }) }, h('small', {}, 'Va verso'), nomeVerso(v.verso))));
  if (S.scegliFermata) {
    return [indietro('Torna agli orari', () => vaiA(ctx, { scegliFermata: false })), testa, sceltaVerso, sezione('Tocca la tua fermata'),
      h('ol', { class: 'bus-tappe', style: `--lc:${l.colore}` }, ...q.fermate.map((f) => h('li', {}, h('button', { type: 'button', class: `bus-tappa${f.id === q.fermata.id ? ' mia' : ''}`, 'aria-current': f.id === q.fermata.id ? 'true' : null, onclick: () => { S.scegliFermata = false; ctx.cambiaImpostazioni({ fermataOrariBus: f.id }); inCima(); } }, h('span', { class: 'bus-filo', 'aria-hidden': 'true' }), h('span', { class: 'bus-tappa-nome' }, f.nome)))))];
  }
  const adesso = data === oggi ? adessoAprilia(quando).minuti : -1;
  const prossimo = data === oggi ? q.orari.find((m) => m >= adesso) : null;
  const attesa = prossimo != null ? tra(prossimo - adesso) : '';
  const tasto = (m) => h('span', { class: `bus-t${m < adesso ? ' andato' : ''}${m === prossimo ? ' pross' : ''}` }, ora(m));
  return [
    indietro('Tutti i bus', () => vaiA(ctx, { linea: null })), testa, sceltaVerso,
    h('button', { type: 'button', class: 'bus-fermata', 'data-fuoco': 'fermata', onclick: () => vaiA(ctx, { scegliFermata: true }) }, h('span', { class: 'bus-testi' }, h('small', {}, 'A che ora passa alla fermata'), h('b', {}, q.fermata.nome)), h('span', { class: 'nota-link' }, 'Cambia')),
    h('div', { class: 'bus-pills', role: 'group', 'aria-label': 'Giorno' }, ...giorni.map((g) => h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(g.data === data), 'data-fuoco': `giorno-${g.etichetta}`, onclick: () => cambia(ctx, { giorno: g.data }) }, g.etichetta))),
    h('section', { class: 'bus-tabella' }, h('p', { class: 'bus-oggi' }, `${data === oggi ? 'Oggi, ' : ''}${giornoLungo(data)}`),
      ...(q.orari.length ? PARTI_DEL_GIORNO.map(([nome, da, a]) => [nome, q.orari.filter((m) => m >= da && m < a)]).filter(([, m]) => m.length).map(([nome, m]) => h('div', { class: 'bus-fascia' }, h('b', {}, nome), h('div', {}, ...m.map(tasto)))) : [h('p', { class: 'vuoto' }, 'In questo giorno non passa.')]),
      q.orari.length > 0 && data === oggi && h('p', { class: 'bus-legenda' }, ...(prossimo != null ? [tasto(prossimo), `è il prossimo${attesa ? `, ${attesa}` : ''}`] : ['Per oggi non passa più.']))),
    (q.fermata.lato || q.fermata.capolinea) && h('section', { class: 'bus-tabella bus-dove-aspetto' }, h('p', { class: 'bus-oggi' }, 'Dove aspettare'), latoStrada(q.fermata)),
    ...avvisi(ctx, quando), ...chiusura(ctx)
  ];
}

// ---------- pagina ----------

export function vistaBus(ctx) {
  testaBus(ctx);
  const quando = new Date();
  const o = orarioDel(ctx.bus, oggiIso(quando));
  if (!busValidi(ctx.bus) || !o) {
    return [
      h('p', { class: 'vuoto' }, ctx.bus === undefined ? 'Carico gli orari dei bus…' : 'Gli orari dei bus non sono disponibili in questo momento. Li trovi sul sito di Astral, che gestisce i bus di Aprilia.'),
      linkAstral(ctx, 'Orari e mappa dei bus', 'Sito di Astral')
    ];
  }
  const S = ctx.busStato;
  if (S.passo !== 'dove' && !luogo(ctx, o, S.a)) S.passo = 'dove'; // un orario nuovo può non avere più quel posto
  if (S.passo === 'risposta' && !luogo(ctx, o, S.da)) S.passo = 'da';
  const corpo = ctx.busStrumento === 'orari' ? (S.linea ? unaLinea(ctx, quando) : elencoLinee(ctx, quando))
    : S.passo === 'da' ? daDove(ctx, o) : S.passo === 'risposta' ? risposta(ctx, o, quando) : dove(ctx, o, quando);
  return [h('div', { class: 'bus-pagina' }, ...corpo.filter(Boolean))];
}

/** Indietro del telefono: un passo alla volta. Dice se c'era qualcosa da chiudere. */
export function indietroBus(ctx) {
  const S = ctx.busStato;
  if (S.cerca) vaiA(ctx, {});
  else if (ctx.busStrumento === 'orari') { if (S.scegliFermata) vaiA(ctx, { scegliFermata: false }); else if (S.linea) vaiA(ctx, { linea: null }); else return false; }
  else if (S.passo !== 'dove') vaiA(ctx, { passo: 'dove', gps: null });
  else return false;
  return true;
}

/** Per la card del menù: l'ultimo viaggio con il prossimo bus. undefined = orari non disponibili, null = nessun viaggio ancora. */
export function riassuntoBus(ctx, quando = new Date()) {
  const o = orarioDel(ctx.bus, oggiIso(quando));
  return o ? ultimoViaggio(ctx, o, quando) : undefined;
}
