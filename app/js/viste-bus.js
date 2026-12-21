// Schermata "Bus", aperta dalla scheda del menù: "Dove vai" (si tocca la meta e si legge quale bus prendere),
// Linee e orari (ogni corsa disegnata come un percorso) e Fermata (i prossimi bus dalla fermata scelta).
// Gli orari sono quelli programmati di Astral (dati/bus.json), non in tempo reale: lo si dice sempre, con il link al sito di Astral.
// Le fermate salvate e la posizione restano solo sul telefono (la posizione non si salva: serve solo a trovare le fermate vicine).
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { tempoFa } from './logica.js';
import { oggiIso, giornoEMese } from './rifiuti.js';
import { busValidi, orarioDel, validiFino, fermata, prossimiBus, lineeDellaFermata, cercaFermate, fermateVicine, distanza, scegliFermata, giorniLinee, lineeDel, versiDella, quadroOrario, tra, ora, avvisiBus, GRUPPI_METE, metaDi, metePer, viaggi, altraPartenza, aPiedi, SITO_ASTRAL } from './bus.js';

// Simbolo della sezione (un autobus visto davanti, a linee)
export const AUTOBUS = 'M6 3h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 11h16M4 6.5h16M7.5 14.5h.01M16.5 14.5h.01M7 18v2.5M17 18v2.5';
const PUNTINO = 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z';
const LINEE = 'M6 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 16.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 7.5v4a4 4 0 0 0 4 4h6';
const CERCA = 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5';
const SIMBOLI = { // i disegni delle mete a tasti grandi
  salute: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  treno: 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M9 13.5h.01M15 13.5h.01M8 21l2-4M16 21l-2-4',
  centro: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  comune: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  cimitero: 'M12 3v18M7 8h10',
  casa: 'M3 11l9-7 9 7v9H3z',
  mare: 'M3 9c2 0 2 2 4.5 2S10 9 12 9s2 2 4.5 2S19 9 21 9M3 15c2 0 2 2 4.5 2S10 15 12 15s2 2 4.5 2 2.5-2 4.5-2'
};
const CHIP = 3; // orari di partenza mostrati insieme nella pagina di una linea
const inCima = () => { document.getElementById('contenuto').scrollTop = 0; };

export const testaBus = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo bus-titolo-icona', 'aria-hidden': 'true' }, icona(AUTOBUS)), 'Bus')]);

/** Riquadro colorato con la sigla della linea (colore della linea, scritta bianca). */
export const sigla = (id, colore, classe = '') => h('span', { class: `bus-linea ${classe}`.trim(), style: `--lc:${colore}`, 'aria-hidden': 'true' }, id);

const rigaLink = (ctx, testo, sotto, link, simbolo = AUTOBUS) => h('button', { type: 'button', class: 'rif-link bus-link', onclick: () => ctx.apri({ link }) },
  h('span', { class: 'rif-link-icona', 'aria-hidden': 'true' }, icona(simbolo)),
  h('span', { class: 'rif-link-testi' }, h('strong', {}, testo), sotto && h('small', {}, sotto)),
  h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗'));
const linkTempoReale = (ctx) => rigaLink(ctx, 'Dove sono i bus adesso', 'Sito di Astral, con i ritardi', ctx.bus?.tempoReale ?? SITO_ASTRAL);

const nota = (ctx) => {
  const fine = validiFino(ctx.bus);
  return h('p', { class: 'nota' }, 'Orari programmati da Astral (Unità di Rete 10)', fine ? `, validi fino al ${giornoEMese(fine)}` : '', '. ', h('b', {}, 'Non sono in tempo reale:'), ' il bus può essere in ritardo.');
};

// ---------- La mia fermata ----------

/** Le fermate dove passano più corse: proposte quando non se n'è scelta nessuna. */
function fermateUsate(o, quante = 6) {
  const n = new Map();
  for (const c of o.corse) { const p = o.percorsi[c[2]]; for (let k = 0; k < p.length - 2; k += 2) n.set(p[k], (n.get(p[k]) ?? 0) + 1); }
  return [...n].sort((x, y) => y[1] - x[1]).slice(0, quante).map(([i]) => ({ id: o.fermate[i][0], nome: o.fermate[i][1] }));
}

/** Cerca le fermate vicine con la posizione del telefono (una volta: la posizione non si salva). */
function cercaVicine(ctx) {
  ctx.busScegli = true;
  ctx.busVicine = { stato: 'cerco' };
  ctx.ridisegna();
  if (!navigator.geolocation) { ctx.busVicine = { stato: 'errore', testo: 'Questo telefono non dà la posizione all\'app. Cerca la fermata per nome.' }; ctx.ridisegna(); return; }
  navigator.geolocation.getCurrentPosition(
    (p) => { ctx.busVicine = { stato: 'ok', posizione: { lat: p.coords.latitude, lon: p.coords.longitude } }; if (ctx.vista === 'bus') ctx.ridisegna(); },
    (e) => { ctx.busVicine = { stato: 'errore', testo: e.code === 1 ? 'Posizione non permessa. Puoi darla dalle impostazioni del telefono, oppure cerca la fermata per nome.' : 'Non riesco a trovare la posizione. Riprova o cerca la fermata per nome.' }; if (ctx.vista === 'bus') ctx.ridisegna(); },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

/** Campo di ricerca di una fermata con l'elenco sotto. `prima` = cosa mostrare finché non si scrive; `accanto` = tasto vicino al campo. */
function ricercaFermata(ctx, o, { voce, prima, accanto }) {
  const lista = h('div', { class: 'bus-lista' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { ctx.busCerca = ''; campo.value = ''; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca la fermata', 'aria-label': 'Cerca una fermata per nome', autocomplete: 'off', value: ctx.busCerca ?? '', oninput: (e) => { ctx.busCerca = e.target.value; mostra(); } });
  const mostra = () => {
    x.hidden = !ctx.busCerca;
    const q = (ctx.busCerca ?? '').trim();
    if (!q) return lista.replaceChildren(...prima());
    const r = cercaFermate(o, q);
    lista.replaceChildren(r.length ? h('div', { class: 'bus-gruppo' }, ...r.map((f) => voce(f))) : h('p', { class: 'vuoto' }, `Nessuna fermata per "${q}". Prova con il nome della via, per esempio Matteotti o Toscanini.`));
  };
  mostra();
  return [h('div', { class: 'nec-barra' }, h('div', { class: 'cerca-box' }, lente(), campo, x), accanto), lista];
}

const voceFermata = (o, scegli) => (f, sotto) => h('button', { type: 'button', class: 'bus-voce', 'data-fuoco': `fermata-${f.id}`, onclick: () => scegli(f.id) },
  h('span', { class: 'bus-voce-testi' }, h('strong', {}, f.nome), h('small', {}, [sotto, lineeDellaFermata(o, f.id).join(' · ')].filter(Boolean).join(' · '))),
  h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'));

const chiudiScelta = (ctx) => { ctx.busScegli = false; ctx.busVicine = null; ctx.busCerca = ''; };

function sceltaFermata(ctx, o) {
  const salvate = ctx.impostazioni.fermateBus ?? [];
  const voce = voceFermata(o, (id) => { chiudiScelta(ctx); ctx.cambiaImpostazioni({ fermateBus: scegliFermata(salvate, id) }); inCima(); });
  const prima = () => {
    const v = ctx.busVicine;
    const pezzi = [];
    if (v?.stato === 'cerco') pezzi.push(h('p', { class: 'nota bus-attesa' }, 'Cerco la tua posizione…'));
    if (v?.stato === 'errore') pezzi.push(h('p', { class: 'nota bus-attesa' }, v.testo));
    if (v?.stato === 'ok') {
      const vicine = fermateVicine(o, v.posizione);
      pezzi.push(h('h2', { class: 'rif-sezione' }, 'Vicino a te'), vicine.length ? h('div', { class: 'bus-gruppo' }, ...vicine.map((f) => voce(f, distanza(f.metri)))) : h('p', { class: 'nota' }, 'Nessuna fermata delle linee di Aprilia entro 3 km.'));
    }
    pezzi.push(h('h2', { class: 'rif-sezione' }, 'Le fermate più servite'), h('div', { class: 'bus-gruppo' }, ...fermateUsate(o).map((f) => voce(f))));
    return pezzi;
  };
  return [
    h('h1', { class: 'titolo-vista' }, salvate.length ? 'Cambia fermata' : 'Da quale fermata parti?'),
    h('p', { class: 'nota' }, 'La scegli una volta e resta solo sul tuo telefono. Puoi salvarne fino a tre.'),
    ...ricercaFermata(ctx, o, { voce, prima, accanto: h('button', { type: 'button', class: 'bus-pill', onclick: () => cercaVicine(ctx) }, icona(PUNTINO), 'Vicino a me') }),
    salvate.length > 0 && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { chiudiScelta(ctx); ctx.ridisegna(); } }, 'Annulla')
  ];
}

const salvateNote = (ctx, o) => (ctx.impostazioni.fermateBus ?? []).filter((id) => fermata(o, id));
const apriScelta = (ctx) => { ctx.busScegli = true; ctx.ridisegna(); inCima(); };

const avvisi = (ctx, quando) => avvisiBus(ctx.dati?.storie, quando).map((a) => h('button', { type: 'button', class: 'bus-avviso', onclick: () => ctx.apri({ link: a.link }) },
  h('span', { class: 'bus-avviso-i', 'aria-hidden': 'true' }, '⚠️'), h('span', {}, h('b', {}, a.titolo), h('small', {}, `Dalle notizie · ${tempoFa(a.data, quando.getTime())}`)), h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗')));

// ---------- Dove vuoi andare ----------

/** "tra 7 min" se manca poco, altrimenti "alle 08:58" o "domani alle 06:40". */
function quandoParte(v) {
  if (v.domani) return `domani alle ${ora(v.parte % 1440)}`;
  return v.attesa < 60 ? tra(v.attesa) : `alle ${ora(v.parte)}`;
}

const partenzaDa = (ctx, f) => h('div', { class: 'bus-da' }, h('span', { class: 'bus-da-i', 'aria-hidden': 'true' }, icona(PUNTINO)),
  h('span', { class: 'bus-da-testi' }, 'Parti da', h('b', {}, f.nome)),
  h('button', { type: 'button', class: 'nota-link bus-cambia', 'aria-label': `Cambia la fermata di partenza, ora ${f.nome}`, onclick: () => apriScelta(ctx) }, 'Cambia'));

const vaiMeta = (ctx, id) => { ctx.busMeta = id; ctx.busCercaMeta = false; ctx.busCerca = ''; ctx.ridisegna(); inCima(); };

function grigliaMete(ctx, o, f, quando) {
  const stato = (m) => {
    const v = viaggi(ctx.bus, f.id, m.fermate, quando, 1)[0];
    const piedi = !v && aPiedi(o, f.id, m.fermate);
    return { classe: v || piedi ? '' : ' spenta', testo: v ? quandoParte(v) : piedi ? `${piedi.minuti} min a piedi` : 'nessun bus diretto' };
  };
  const tessera = (m) => {
    const s = stato(m);
    return h('button', { type: 'button', class: `bus-meta${s.classe}`, 'data-fuoco': `meta-${m.id}`, onclick: () => vaiMeta(ctx, m.id) },
      h('span', { class: 'bus-meta-i', 'aria-hidden': 'true' }, icona(SIMBOLI[m.simbolo])), h('b', {}, m.nome), h('small', {}, s.testo));
  };
  const riga = (m) => {
    const s = stato(m);
    return h('button', { type: 'button', class: `bus-voce bus-voce-meta${s.classe}`, 'data-fuoco': `meta-${m.id}`, onclick: () => vaiMeta(ctx, m.id) },
      h('strong', {}, m.nome), h('small', {}, s.testo), h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'));
  };
  const mete = metePer(o, f.id);
  return [
    partenzaDa(ctx, f),
    ...avvisi(ctx, quando),
    h('h1', { class: 'titolo-vista bus-domanda' }, 'Dove vuoi andare?'),
    h('button', { type: 'button', class: 'bus-altra', onclick: () => { ctx.busCercaMeta = true; ctx.busCerca = ''; ctx.ridisegna(); inCima(); } }, icona(CERCA), 'Cerca tra tutte le fermate'),
    ...GRUPPI_METE.flatMap((g, k) => {
      const sue = mete.filter((m) => m.gruppo === g.id);
      if (!sue.length) return [];
      return [h('h2', { class: 'rif-sezione' }, g.nome), k === 0 ? h('div', { class: 'bus-griglia' }, ...sue.map(tessera)) : h('div', { class: 'bus-gruppo' }, ...sue.map(riga))];
    }),
    nota(ctx)
  ];
}

function cercaMeta(ctx, o, f) {
  const voce = voceFermata(o, (id) => vaiMeta(ctx, `fermata:${id}`));
  const tutte = o.fermate.map(([id, nome]) => ({ id, nome })).filter((x) => x.id !== f.id).sort((x, y) => x.nome.localeCompare(y.nome, 'it'));
  const prima = () => [h('h2', { class: 'rif-sezione' }, `Tutte le fermate (${tutte.length})`), h('div', { class: 'bus-gruppo' }, ...tutte.map((x) => voce(x)))];
  return [
    h('button', { type: 'button', class: 'nota-link bus-indietro', onclick: () => { ctx.busCercaMeta = false; ctx.busCerca = ''; ctx.ridisegna(); } }, '‹ Indietro'),
    h('h1', { class: 'titolo-vista' }, 'Dove vuoi scendere?'),
    ...ricercaFermata(ctx, o, { voce, prima })
  ];
}

/** La scheda grande con la risposta: quando parte, che linea, dove si sale e dove si scende. */
function cartaViaggio(v) {
  const passo = (orario, testo, nome, classe = '') => h('div', { class: `bus-passo ${classe}`.trim() }, h('span', { class: 'bus-passo-ora' }, ora(orario % 1440)), h('span', { class: 'bus-passo-filo', 'aria-hidden': 'true' }), h('span', { class: 'bus-passo-testi' }, testo, h('b', {}, nome)));
  return h('section', { class: 'bus-risposta' },
    h('p', { class: 'bus-quando' }, h('small', {}, 'Il bus parte'), v.attesa <= 180 && !v.domani ? tra(v.attesa) : quandoParte(v)),
    h('p', { class: 'bus-prendi' }, 'Prendi ', sigla(v.linea, v.colore, 'bus-linea-grande'), h('span', { class: 'bus-sotto' }, `verso ${v.verso}`)),
    passo(v.parte, 'Sali a', v.da.nome, 'su'), passo(v.arriva, 'Scendi a', v.a.nome));
}

/** Apre il percorso della corsa proposta, con le fermate di salita e discesa in evidenza. */
function vediPercorso(ctx, v) {
  ctx.busStrumento = 'linee';
  Object.assign(ctx, { busLinea: v.linea, busVerso: v.verso, busGiorno: v.data, busCorsa: null, busPartenza: v.partenza, busTutte: false, busViaggio: { da: v.da.id, a: v.a.id } });
  ctx.ridisegna();
  inCima();
}

function risposta(ctx, o, f, meta, quando) {
  let lista = viaggi(ctx.bus, f.id, meta.fermate, quando, 3);
  const piedi = aPiedi(o, f.id, meta.fermate);
  const altra = lista.length ? null : altraPartenza(ctx.bus, o, f.id, meta.fermate, quando);
  if (altra) lista = altra.viaggi.slice(0, 3);
  const [primo, ...dopo] = lista;
  const pezzi = [
    h('button', { type: 'button', class: 'nota-link bus-indietro', onclick: () => vaiMeta(ctx, null) }, '‹ Cambia meta'),
    partenzaDa(ctx, f),
    ...avvisi(ctx, quando),
    h('h1', { class: 'titolo-vista bus-domanda' }, `Per ${meta.nome}`)
  ];
  if (piedi && (!primo || piedi.minuti < primo.arriva - (primo.parte - primo.attesa))) pezzi.push(h('p', { class: 'bus-consiglio' }, `È vicina: a piedi ci metti circa ${piedi.minuti} min.`));
  if (altra) pezzi.push(h('p', { class: 'bus-consiglio' }, `Da ${f.nome} non c'è un bus diretto. Vai a piedi alla fermata ${altra.fermata.nome} (${distanza(altra.metri)}).`));
  if (primo) {
    pezzi.push(cartaViaggio(primo));
    if (dopo.length) pezzi.push(h('p', { class: 'bus-dopo' }, 'Se lo perdi: ', ...dopo.flatMap((v, k) => [k ? ', poi ' : '', v.domani ? 'domani alle ' : 'alle ', h('b', {}, ora(v.parte % 1440)), v.linea !== primo.linea ? ` (${v.linea})` : ''])));
    pezzi.push(h('button', { type: 'button', class: 'pulsante secondario', onclick: () => vediPercorso(ctx, primo) }, 'Vedi tutto il percorso'));
  } else if (!piedi) {
    pezzi.push(h('p', { class: 'vuoto bus-vuoto' }, 'Nelle prossime ore non ci sono bus diretti da qui. Puoi cambiare fermata di partenza, guardare le Linee o il sito di Astral.'));
  }
  pezzi.push(nota(ctx), linkTempoReale(ctx));
  return pezzi;
}

function doveVai(ctx, o, quando) {
  const salvate = salvateNote(ctx, o);
  if (ctx.busScegli || !salvate.length) return sceltaFermata(ctx, o);
  const f = fermata(o, salvate[0]);
  const meta = metaDi(o, ctx.busMeta);
  if (meta) return risposta(ctx, o, f, meta, quando);
  return ctx.busCercaMeta ? cercaMeta(ctx, o, f) : grigliaMete(ctx, o, f, quando);
}

// ---------- La mia fermata ----------

function laMiaFermata(ctx, o, quando) {
  const salvate = salvateNote(ctx, o);
  if (ctx.busScegli || !salvate.length) return sceltaFermata(ctx, o);
  const f = fermata(o, salvate[0]);
  const linee = lineeDellaFermata(o, f.id);
  const quanti = ctx.busTanti ? 20 : 6;
  const bus = prossimiBus(ctx.bus, f.id, quando, quanti);
  const oggi = oggiIso(quando);
  const servizio = (o.giorni[oggi] ?? []).map((s) => o.servizi?.[s]).filter(Boolean).join(' · ');
  const vai = (id) => ctx.cambiaImpostazioni({ fermateBus: scegliFermata(salvate, id) });
  const pezzi = [
    h('section', { class: 'bus-fermata', 'aria-label': `La tua fermata: ${f.nome}` },
      h('div', { class: 'bus-fermata-riga' }, h('h2', { class: 'bus-fermata-nome' }, f.nome),
        h('button', { type: 'button', class: 'nota-link bus-cambia', onclick: () => apriScelta(ctx) }, 'Cambia')),
      linee.length > 0 && h('p', { class: 'bus-sotto' }, `Passano ${linee.join(' · ')}`),
      h('div', { class: 'bus-pills' },
        ...salvate.map((id, i) => h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(i === 0), 'data-fuoco': `salvata-${id}`, onclick: () => vai(id) }, fermata(o, id).nome)),
        h('button', { type: 'button', class: 'bus-pill', onclick: () => cercaVicine(ctx) }, icona(PUNTINO), 'Vicino a me')))
  ];
  pezzi.push(...avvisi(ctx, quando));
  pezzi.push(h('h2', { class: 'rif-sezione' }, servizio ? `Prossimi bus · oggi, ${servizio.toLowerCase()}` : 'Prossimi bus'));
  if (!bus.length) pezzi.push(h('p', { class: 'vuoto bus-vuoto' }, o.giorni[oggi]?.length ? 'Oggi da questa fermata non passano più bus.' : 'Oggi non ci sono bus (giorno di festa).'));
  else {
    let giorno = false;
    const righe = [];
    for (const b of bus) {
      if (b.domani && !giorno) { giorno = true; righe.push(h('p', { class: 'bus-domani' }, 'Domani')); }
      righe.push(h('div', { class: 'bus-pass', role: 'group', 'aria-label': `${b.linea} verso ${b.verso}, alle ${b.ora}${b.attesa < 180 ? `, ${tra(b.attesa)}` : ''}` },
        sigla(b.linea, b.colore),
        h('span', { class: 'bus-dir', 'aria-hidden': 'true' }, b.verso, h('small', {}, `arriva alle ${b.arrivo}`)),
        h('span', { class: 'bus-ora', 'aria-hidden': 'true' }, b.ora, !b.domani && tra(b.attesa) && h('small', {}, tra(b.attesa)))));
    }
    pezzi.push(h('div', { class: 'bus-lista bus-riquadro' }, ...righe));
    if (!ctx.busTanti && bus.length === quanti) pezzi.push(h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { ctx.busTanti = true; ctx.ridisegna(); } }, 'Mostra altri bus'));
  }
  pezzi.push(nota(ctx), linkTempoReale(ctx));
  return pezzi;
}

// ---------- Linee e orari ----------

function elencoLinee(ctx, quando) {
  const giorni = giorniLinee(ctx.bus, quando);
  const data = giorni.some((g) => g.data === ctx.busGiorno) ? ctx.busGiorno : giorni[0]?.data;
  const g = giorni.find((x) => x.data === data);
  const linee = lineeDel(ctx.bus, data);
  const senza = linee.filter((l) => !l.corse).map((l) => l.id);
  return [
    h('div', { class: 'bus-pills', role: 'group', 'aria-label': 'Giorno' }, ...giorni.map((x) => h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(x.data === data), 'data-fuoco': `giorno-${x.etichetta}`, onclick: () => { ctx.busGiorno = x.data; ctx.ridisegna(); } },
      x.etichetta === 'Oggi' ? 'Oggi' : `${x.etichetta} ${Number(x.data.slice(8))}`))),
    g && h('p', { class: 'bus-sotto bus-giorno' }, g.servizio ? `Orario: ${g.servizio.toLowerCase()}` : 'Niente bus in questo giorno'),
    h('div', { class: 'bus-lista bus-riquadro' }, ...linee.map((l) => h('button', { type: 'button', class: `bus-pass bus-tasto-linea${l.corse ? '' : ' spenta'}`, 'aria-label': `Linea ${l.id}, ${l.nome}. ${l.descrizione}. ${l.corse} corse`, onclick: () => { ctx.busLinea = l.id; ctx.busGiorno = data; ctx.busVerso = null; ctx.busCorsa = null; ctx.busPartenza = null; ctx.busViaggio = null; ctx.busTutte = false; ctx.ridisegna(); inCima(); } },
      sigla(l.id, l.colore),
      h('span', { class: 'bus-dir', 'aria-hidden': 'true' }, l.nome, l.descrizione && h('small', {}, l.descrizione)),
      h('span', { class: 'bus-ora bus-corse', 'aria-hidden': 'true' }, String(l.corse), h('small', {}, l.corse === 1 ? 'corsa' : 'corse'))))),
    senza.length > 0 && senza.length < linee.length && h('p', { class: 'nota' }, `In questo giorno non passano: ${senza.join(', ')}.`),
    nota(ctx),
    rigaLink(ctx, 'Mappa delle linee', 'Sito di Astral', ctx.bus?.fonte?.link ?? SITO_ASTRAL, LINEE)
  ];
}

/** Una linea disegnata come un percorso: si sceglie la corsa dall'orario di partenza e le fermate scendono una sotto l'altra. */
function dettaglioLinea(ctx, quando) {
  const data = ctx.busGiorno ?? oggiIso(quando);
  const o = orarioDel(ctx.bus, data);
  const l = o?.linee.find((x) => x.id === ctx.busLinea);
  if (!l) { ctx.busLinea = null; return elencoLinee(ctx, quando); }
  const versi = versiDella(ctx.bus, data, l.id);
  const verso = versi.some((v) => v.verso === ctx.busVerso) ? ctx.busVerso : versi[0]?.verso;
  const viaggio = ctx.busViaggio; // se si arriva da "Dove vai": fermata di salita e di discesa
  const mia = viaggio?.da ?? salvateNote(ctx, orarioDel(ctx.bus, oggiIso(quando)))[0];
  const q = quadroOrario(ctx.bus, data, l.id, verso, { tutte: !!ctx.busTutte, quando, includi: [mia, viaggio?.a].filter(Boolean) });
  const giorno = giorniLinee(ctx.bus, quando).find((g) => g.data === data);
  const nomeGiorno = giorno ? (giorno.etichetta === 'Oggi' ? 'Oggi' : `${giorno.etichetta} ${Number(data.slice(8))}`) : giornoEMese(data);
  const testa = h('section', { class: 'bus-fermata bus-testa-linea', style: `--lc:${l.colore}` },
    h('div', { class: 'bus-fermata-riga' }, sigla(l.id, l.colore, 'bus-linea-grande'), h('h2', { class: 'bus-fermata-nome' }, verso ? `Verso ${verso}` : l.nome)),
    h('p', { class: 'bus-sotto' }, `${nomeGiorno}: `, h('b', {}, giorno?.servizio?.toLowerCase() ?? 'orario')));
  const pezzi = [
    h('button', { type: 'button', class: 'nota-link bus-indietro', onclick: () => { if (viaggio) ctx.busStrumento = 'dove'; ctx.busLinea = null; ctx.busViaggio = null; ctx.ridisegna(); inCima(); } }, viaggio ? '‹ Torna alla risposta' : '‹ Tutte le linee'),
    testa
  ];
  const cambiaVerso = versi.length > 1 && h('button', { type: 'button', class: 'bus-pill', 'data-fuoco': 'verso', onclick: () => { ctx.busVerso = versi[(versi.findIndex((v) => v.verso === verso) + 1) % versi.length].verso; ctx.busCorsa = null; ctx.busPartenza = null; ctx.busViaggio = null; ctx.ridisegna(); } }, '⇄ Cambia direzione');
  if (!q || !q.corse.length) {
    pezzi.push(h('p', { class: 'vuoto bus-vuoto' }, `${nomeGiorno} la linea ${l.id} non passa${versi.length > 1 ? ' in questo verso' : ''}.`));
    if (cambiaVerso) pezzi.push(h('div', { class: 'bus-pills' }, cambiaVerso));
  } else {
    const n = q.corse.length;
    const daRisposta = q.corse.findIndex((c) => c.partenza === ctx.busPartenza);
    const scelta = Math.min(n - 1, Math.max(0, ctx.busCorsa ?? (daRisposta >= 0 ? daRisposta : q.prossima)));
    const primo = Math.min(Math.max(0, n - CHIP), Math.max(0, scelta - 1));
    const scegli = (k) => { ctx.busCorsa = k; ctx.ridisegna(); };
    const freccia = (k, segno, nome) => h('button', { type: 'button', class: 'bus-freccia', disabled: k < 0 || k >= n, 'aria-label': nome, 'data-fuoco': `freccia-${segno}`, onclick: () => scegli(k) }, segno);
    testa.append(
      h('p', { class: 'bus-sotto' }, `Parte dal capolinea alle (corsa ${scelta + 1} di ${n}):`),
      h('div', { class: 'bus-orari', role: 'group', 'aria-label': 'Orario di partenza' }, freccia(scelta - 1, '‹', 'Corsa prima'),
        ...q.corse.slice(primo, primo + CHIP).map((c, k) => h('button', { type: 'button', class: 'bus-chip', 'aria-pressed': String(primo + k === scelta), 'data-fuoco': `corsa-${primo + k}`, onclick: () => scegli(primo + k) }, ora(c.partenza % 1440))),
        freccia(scelta + 1, '›', 'Corsa dopo')));
    if (cambiaVerso) testa.append(h('div', { class: 'bus-pills' }, cambiaVerso));
    const orari = q.corse[scelta].orari;
    const righe = q.fermate.map((f, k) => ({ ...f, min: orari[k] })).filter((r) => r.min != null);
    pezzi.push(h('ol', { class: 'bus-strada', style: `--lc:${l.colore}` }, ...righe.map((r) => {
      const segno = r.id === mia ? (viaggio ? 'Sali qui' : 'La tua fermata') : r.id === viaggio?.a ? 'Scendi qui' : null;
      return h('li', {}, h('button', { type: 'button', class: `bus-tappa${segno ? ' mia' : ''}`, 'data-fuoco': `tappa-${r.id}`, 'aria-label': `${r.nome}, alle ${ora(r.min % 1440)}. ${segno ?? 'Tocca per farla diventare la tua fermata'}`, onclick: () => { if (r.id === mia) return; ctx.busViaggio = null; ctx.busCorsa = scelta; ctx.cambiaImpostazioni({ fermateBus: scegliFermata(ctx.impostazioni.fermateBus, r.id) }); ctx.avviso(`Ora parti da ${r.nome}`); } },
        h('span', { class: 'bus-filo', 'aria-hidden': 'true' }), h('span', { class: 'bus-tappa-nome' }, r.nome, segno && h('small', {}, segno)), h('span', { class: 'bus-tappa-ora' }, ora(r.min % 1440))));
    })));
    pezzi.push(h('div', { class: 'bus-pills' },
      h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(!!ctx.busTutte), onclick: () => { ctx.busTutte = !ctx.busTutte; ctx.busCorsa = scelta; ctx.ridisegna(); } }, ctx.busTutte ? 'Solo le fermate principali' : 'Tutte le fermate')),
    h('p', { class: 'nota' }, ctx.busTutte ? 'Tutte le fermate.' : 'Fermate principali.', ' Tocca una fermata per farla diventare la tua.'));
  }
  pezzi.push(nota(ctx), linkTempoReale(ctx));
  return pezzi;
}

// ---------- pagina ----------

export function vistaBus(ctx) {
  testaBus(ctx);
  const quando = new Date();
  const oggi = oggiIso(quando);
  if (!busValidi(ctx.bus) || !orarioDel(ctx.bus, oggi)) {
    return [
      h('p', { class: 'vuoto' }, ctx.bus === undefined ? 'Carico gli orari dei bus…' : 'Gli orari dei bus non sono disponibili in questo momento. Li trovi sul sito di Astral, che gestisce i bus di Aprilia.'),
      rigaLink(ctx, 'Orari e mappa delle linee', 'Sito di Astral', SITO_ASTRAL)
    ];
  }
  const o = orarioDel(ctx.bus, oggi);
  if (ctx.busStrumento === 'linee') return [h('div', { class: 'bus-pagina' }, ...(ctx.busLinea ? dettaglioLinea(ctx, quando) : elencoLinee(ctx, quando)))];
  return [h('div', { class: 'bus-pagina' }, ...(ctx.busStrumento === 'fermata' ? laMiaFermata(ctx, o, quando) : doveVai(ctx, o, quando)))];
}

/** Riassunto per la card del menù: { fermata, prossimo } o null (senza fermata o senza orari). */
export function riassuntoBus(ctx, quando = new Date()) {
  const o = orarioDel(ctx.bus, oggiIso(quando));
  if (!o) return null;
  const id = (ctx.impostazioni.fermateBus ?? []).find((x) => fermata(o, x));
  if (!id) return { fermata: null, prossimo: null };
  return { fermata: fermata(o, id), prossimo: prossimiBus(ctx.bus, id, quando, 1)[0] ?? null };
}
