// Schermata "Bus": La mia fermata (i prossimi bus dalla fermata scelta) e Linee e orari. Si apre dalla scheda Bus del menù.
// Gli orari sono quelli programmati di Astral (dati/bus.json), non in tempo reale: lo si dice sempre, con il link al sito di Astral.
// Le fermate salvate e la posizione restano solo sul telefono (la posizione non si salva: serve solo a trovare le fermate vicine).
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { tempoFa } from './logica.js';
import { oggiIso, giornoEMese } from './rifiuti.js';
import { busValidi, orarioDel, validiFino, fermata, prossimiBus, lineeDellaFermata, cercaFermate, fermateVicine, distanza, scegliFermata, giorniLinee, lineeDel, versiDella, quadroOrario, tra, ora, avvisiBus, SITO_ASTRAL } from './bus.js';

// Simbolo della sezione (un autobus visto davanti, a linee)
export const AUTOBUS = 'M6 3h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 11h16M4 6.5h16M7.5 14.5h.01M16.5 14.5h.01M7 18v2.5M17 18v2.5';
const PUNTINO = 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z';
const LINEE = 'M6 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 16.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 7.5v4a4 4 0 0 0 4 4h6';
const COLONNE = 3; // corse per pagina nel quadro orario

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
export function cercaVicine(ctx) {
  ctx.busScegli = true;
  ctx.busVicine = { stato: 'cerco' };
  ctx.ridisegna();
  if (!navigator.geolocation) { ctx.busVicine = { stato: 'errore', testo: 'Questo telefono non dà la posizione all\'app. Cerca la fermata per nome.' }; ctx.ridisegna(); return; }
  navigator.geolocation.getCurrentPosition(
    (p) => { ctx.busVicine = { stato: 'ok', posizione: { lat: p.coords.latitude, lon: p.coords.longitude } }; if (ctx.vista === 'bus') ctx.ridisegna(); },
    (e) => { ctx.busVicine = { stato: 'errore', testo: e.code === 1 ? 'Posizione non permessa. Puoi darla dalle impostazioni del telefono, oppure cerca la fermata per nome.' : 'Non riesco a trovare la posizione. Riprova o cerca la fermata per nome.' }; if (ctx.vista === 'bus') ctx.ridisegna(); },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

function sceltaFermata(ctx, o) {
  const salvate = ctx.impostazioni.fermateBus ?? [];
  const scegli = (id) => { ctx.busScegli = false; ctx.busVicine = null; ctx.busCerca = ''; ctx.cambiaImpostazioni({ fermateBus: scegliFermata(salvate, id) }); document.getElementById('contenuto').scrollTop = 0; };
  const voce = (f, sotto) => h('button', { type: 'button', class: 'bus-voce', 'data-fuoco': `fermata-${f.id}`, onclick: () => scegli(f.id) },
    h('span', { class: 'bus-voce-testi' }, h('strong', {}, f.nome), h('small', {}, [sotto, lineeDellaFermata(o, f.id).join(' · ')].filter(Boolean).join(' · '))),
    h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'));
  const lista = h('div', { class: 'bus-lista' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { ctx.busCerca = ''; campo.value = ''; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca la fermata', 'aria-label': 'Cerca una fermata per nome', autocomplete: 'off', value: ctx.busCerca ?? '', oninput: (e) => { ctx.busCerca = e.target.value; mostra(); } });
  const v = ctx.busVicine;
  const mostra = () => {
    x.hidden = !ctx.busCerca;
    const q = (ctx.busCerca ?? '').trim();
    const pezzi = [];
    if (q) {
      const r = cercaFermate(o, q);
      pezzi.push(r.length ? h('div', { class: 'bus-gruppo' }, ...r.map((f) => voce(f))) : h('p', { class: 'vuoto' }, `Nessuna fermata per "${q}". Prova con il nome della via, per esempio Matteotti o Toscanini.`));
    } else {
      if (v?.stato === 'cerco') pezzi.push(h('p', { class: 'nota bus-attesa' }, 'Cerco la tua posizione…'));
      if (v?.stato === 'errore') pezzi.push(h('p', { class: 'nota bus-attesa' }, v.testo));
      if (v?.stato === 'ok') {
        const vicine = fermateVicine(o, v.posizione);
        pezzi.push(h('h2', { class: 'rif-sezione' }, 'Vicino a te'), vicine.length ? h('div', { class: 'bus-gruppo' }, ...vicine.map((f) => voce(f, distanza(f.metri)))) : h('p', { class: 'nota' }, 'Nessuna fermata delle linee di Aprilia entro 3 km.'));
      }
      pezzi.push(h('h2', { class: 'rif-sezione' }, 'Le fermate più servite'), h('div', { class: 'bus-gruppo' }, ...fermateUsate(o).map((f) => voce(f))));
    }
    lista.replaceChildren(...pezzi);
  };
  mostra();
  return [
    h('h1', { class: 'titolo-vista' }, salvate.length ? 'Cambia fermata' : 'Qual è la tua fermata?'),
    h('p', { class: 'nota' }, 'La scegli una volta e resta solo sul tuo telefono. Puoi salvarne fino a tre.'),
    h('div', { class: 'nec-barra' }, h('div', { class: 'cerca-box' }, lente(), campo, x),
      h('button', { type: 'button', class: 'bus-pill', onclick: () => cercaVicine(ctx) }, icona(PUNTINO), 'Vicino a me')),
    lista,
    salvate.length > 0 && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { ctx.busScegli = false; ctx.busVicine = null; ctx.busCerca = ''; ctx.ridisegna(); } }, 'Annulla')
  ];
}

function laMiaFermata(ctx, o, quando) {
  const salvate = (ctx.impostazioni.fermateBus ?? []).filter((id) => fermata(o, id));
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
        h('button', { type: 'button', class: 'nota-link bus-cambia', onclick: () => { ctx.busScegli = true; ctx.ridisegna(); document.getElementById('contenuto').scrollTop = 0; } }, 'Cambia')),
      linee.length > 0 && h('p', { class: 'bus-sotto' }, `Passano ${linee.join(' · ')}`),
      h('div', { class: 'bus-pills' },
        ...salvate.map((id, i) => h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(i === 0), 'data-fuoco': `salvata-${id}`, onclick: () => vai(id) }, fermata(o, id).nome)),
        h('button', { type: 'button', class: 'bus-pill', onclick: () => cercaVicine(ctx) }, icona(PUNTINO), 'Vicino a me')))
  ];
  for (const a of avvisiBus(ctx.dati?.storie, quando)) {
    pezzi.push(h('button', { type: 'button', class: 'bus-avviso', onclick: () => ctx.apri({ link: a.link }) },
      h('span', { class: 'bus-avviso-i', 'aria-hidden': 'true' }, '⚠️'), h('span', {}, h('b', {}, a.titolo), h('small', {}, `Dalle notizie · ${tempoFa(a.data, quando.getTime())}`)), h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗')));
  }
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
    h('div', { class: 'bus-lista bus-riquadro' }, ...linee.map((l) => h('button', { type: 'button', class: `bus-pass bus-tasto-linea${l.corse ? '' : ' spenta'}`, 'aria-label': `Linea ${l.id}, ${l.nome}. ${l.descrizione}. ${l.corse} corse`, onclick: () => { ctx.busLinea = l.id; ctx.busGiorno = data; ctx.busVerso = null; ctx.busPagina = null; ctx.busTutte = false; ctx.ridisegna(); document.getElementById('contenuto').scrollTop = 0; } },
      sigla(l.id, l.colore),
      h('span', { class: 'bus-dir', 'aria-hidden': 'true' }, l.nome, l.descrizione && h('small', {}, l.descrizione)),
      h('span', { class: 'bus-ora bus-corse', 'aria-hidden': 'true' }, String(l.corse), h('small', {}, l.corse === 1 ? 'corsa' : 'corse'))))),
    senza.length > 0 && senza.length < linee.length && h('p', { class: 'nota' }, `In questo giorno non passano: ${senza.join(', ')}.`),
    nota(ctx),
    rigaLink(ctx, 'Mappa delle linee', 'Sito di Astral', ctx.bus?.fonte?.link ?? SITO_ASTRAL, LINEE)
  ];
}

function dettaglioLinea(ctx, quando) {
  const data = ctx.busGiorno ?? oggiIso(quando);
  const o = orarioDel(ctx.bus, data);
  const l = o?.linee.find((x) => x.id === ctx.busLinea);
  if (!l) { ctx.busLinea = null; return elencoLinee(ctx, quando); }
  const versi = versiDella(ctx.bus, data, l.id);
  const verso = versi.some((v) => v.verso === ctx.busVerso) ? ctx.busVerso : versi[0]?.verso;
  const q = quadroOrario(ctx.bus, data, l.id, verso, { tutte: !!ctx.busTutte, quando });
  const giorno = giorniLinee(ctx.bus, quando).find((g) => g.data === data);
  const nomeGiorno = giorno ? (giorno.etichetta === 'Oggi' ? 'Oggi' : `${giorno.etichetta} ${Number(data.slice(8))}`) : giornoEMese(data);
  const pezzi = [
    h('button', { type: 'button', class: 'nota-link bus-indietro', onclick: () => { ctx.busLinea = null; ctx.ridisegna(); } }, '‹ Tutte le linee'),
    h('section', { class: 'bus-fermata bus-testa-linea', style: `--lc:${l.colore}` },
      h('div', { class: 'bus-fermata-riga' }, sigla(l.id, l.colore, 'bus-linea-grande'), h('h2', { class: 'bus-fermata-nome' }, l.nome)),
      h('p', { class: 'bus-sotto' }, `${nomeGiorno}: `, h('b', {}, giorno?.servizio?.toLowerCase() ?? 'orario'), q ? ` · ${q.corse.length} ${q.corse.length === 1 ? 'corsa' : 'corse'}${versi.length > 1 ? ' in questo verso' : ''}` : ''))
  ];
  if (versi.length > 1) pezzi.push(h('div', { class: 'bus-pills', role: 'group', 'aria-label': 'Verso' }, ...versi.map((v) => h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(v.verso === verso), 'data-fuoco': `verso-${v.verso}`, onclick: () => { ctx.busVerso = v.verso; ctx.busPagina = null; ctx.ridisegna(); } }, `Verso ${v.verso}`))));
  if (!q || !q.corse.length) {
    pezzi.push(h('p', { class: 'vuoto bus-vuoto' }, `${nomeGiorno} la linea ${l.id} non passa${versi.length > 1 ? ' in questo verso' : ''}.`));
  } else {
    const ultimaPagina = Math.max(0, q.corse.length - COLONNE);
    const inizio = Math.min(ultimaPagina, Math.max(0, ctx.busPagina ?? q.prossima));
    const colonne = q.corse.slice(inizio, inizio + COLONNE);
    const prossima = q.prossima;
    const sposta = (n) => { ctx.busPagina = Math.min(ultimaPagina, Math.max(0, inizio + n)); ctx.ridisegna(); };
    const intest = colonne.map((_, k) => (inizio + k === prossima && data === oggiIso(quando) ? 'Prossima' : `${inizio + k + 1}ª corsa`));
    pezzi.push(h('div', { class: 'bus-riquadro bus-quadro', style: `--lc:${l.colore}` },
      h('div', { class: 'bus-pagine' },
        h('button', { type: 'button', class: 'bus-freccia', disabled: inizio === 0 ? '' : null, 'aria-label': 'Corse prima', onclick: () => sposta(-COLONNE) }, '‹'),
        h('span', { class: 'bus-sotto' }, `Corse ${inizio + 1}–${inizio + colonne.length} di ${q.corse.length}`),
        h('button', { type: 'button', class: 'bus-freccia', disabled: inizio >= ultimaPagina ? '' : null, 'aria-label': 'Corse dopo', onclick: () => sposta(COLONNE) }, '›')),
      h('table', { class: 'bus-tabella' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Fermata'), ...intest.map((t, k) => h('th', { scope: 'col', class: inizio + k === prossima && data === oggiIso(quando) ? 'prossima' : null }, t)))),
        h('tbody', {}, ...q.fermate.map((f, r) => h('tr', {},
          h('th', { scope: 'row', class: 'bus-tappa' }, h('button', { type: 'button', class: 'bus-tappa-btn', 'aria-label': `${f.nome}: scegli come tua fermata`, onclick: () => { ctx.busStrumento = 'fermata'; ctx.busLinea = null; ctx.cambiaImpostazioni({ fermateBus: scegliFermata(ctx.impostazioni.fermateBus, f.id) }); document.getElementById('contenuto').scrollTop = 0; } }, f.nome)),
          ...colonne.map((c, k) => h('td', { class: inizio + k === prossima && data === oggiIso(quando) ? 'prossima' : '' }, c.orari[r] == null ? '–' : ora(c.orari[r])))))))));
    pezzi.push(h('div', { class: 'bus-pills' },
      h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(!!ctx.busTutte), onclick: () => { ctx.busTutte = !ctx.busTutte; ctx.ridisegna(); } }, ctx.busTutte ? 'Solo le fermate principali' : 'Tutte le fermate')),
    h('p', { class: 'nota' }, ctx.busTutte ? 'Tutte le fermate.' : 'Fermate principali.', ' Tocca una fermata per farla diventare la tua. "–" vuol dire che quella corsa non passa da lì.'));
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
  return [h('div', { class: 'bus-pagina' }, ...laMiaFermata(ctx, o, quando))];
}

/** Riassunto per la card del menù: { fermata, prossimo } o null (senza fermata o senza orari). */
export function riassuntoBus(ctx, quando = new Date()) {
  const o = orarioDel(ctx.bus, oggiIso(quando));
  if (!o) return null;
  const id = (ctx.impostazioni.fermateBus ?? []).find((x) => fermata(o, x));
  if (!id) return { fermata: null, prossimo: null };
  return { fermata: fermata(o, id), prossimo: prossimiBus(ctx.bus, id, quando, 1)[0] ?? null };
}
