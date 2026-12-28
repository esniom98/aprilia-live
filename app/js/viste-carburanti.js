// Schermata "Carburanti": la classifica dal più economico e la mappa con i prezzi. La logica è in carburanti.js.
// La posizione si chiede solo toccando "Vicino a me" o ◎: resta sul telefono e non si salva.
import { h, icona } from './dom.js';
import { TIPI_CARBURANTE, CENTRO, LITRI_PIENO, tipoValido, nomeTipo, carburantiValidi, carburantiRecenti, euro, giornoMese, classifica, piuVicini, fascia, risparmio, testoKm, linkPortami } from './carburanti.js';
import { mappaViva } from './mappa.js';
import { oggiIso, dataEstesa } from './rifiuti.js';

export const POMPA = 'M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3.5 21h13M7.5 7h5v4h-5zM15 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3';
const OSSERVATORIO = 'https://carburanti.mise.gov.it/ospzSearch/home';

export const statoCarburanti = (posizione = null) => ({ modo: 'prezzi', ordine: 'prezzo', scelto: null, mappa: null, posizione });

export const unita = (tipo) => (tipo === 'metano' ? '€/kg' : '€');
const fuori = (href, attributi, ...figli) => h('a', { ...attributi, href, target: '_blank', rel: 'noopener' }, ...figli);
const segnaPosto = () => icona('M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z');
export const sottoIlPrezzo = (x) => (x.servito ? `servito ${euro(x.servito)}` : x.self ? 'self' : 'servito');
export const quando = (x) => `aggiornato il ${giornoMese(x.data)}`;

/** Chiede la posizione e poi fa "poi"; se non si può lo dice. */
export function doveSono(ctx, poi) {
  const S = ctx.carb;
  if (S.posizione) return poi();
  const no = () => ctx.avviso('Non riesco a usare la posizione');
  if (!navigator.geolocation) return no();
  navigator.geolocation.getCurrentPosition(
    (p) => { if (ctx.carb !== S || ctx.vista !== 'carburanti') return; S.posizione = { lat: p.coords.latitude, lon: p.coords.longitude }; poi(); },
    no, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

/** Le tre viste della pagina (linguette in alto): prezzi, vicino a me, mappa. */
export function usaCarburanti(ctx, id) {
  const S = ctx.carb;
  if (id === 'mappa') { S.modo = 'mappa'; ctx.ridisegna(); return; }
  if (id === 'prezzi') { Object.assign(S, { modo: 'prezzi', ordine: 'prezzo' }); ctx.ridisegna(); document.getElementById('contenuto').scrollTop = 0; return; }
  doveSono(ctx, () => {
    if (S.modo === 'mappa') S.mappa = { centro: { ...S.posizione }, zoom: 14 };
    else S.ordine = 'vicino';
    ctx.ridisegna();
    document.getElementById('contenuto').scrollTop = 0;
  });
}

const viste = (ctx) => {
  const S = ctx.carb, ora = S.modo === 'mappa' ? 'mappa' : S.ordine === 'vicino' ? 'vicino' : 'prezzi';
  return h('div', { class: 'segmenti larghi viste-pagina', role: 'group', 'aria-label': 'Che cosa vedere' },
    ...[['prezzi', 'Prezzi'], ['vicino', 'Vicino a me'], ['mappa', 'Mappa']].map(([id, nome]) => h('button', { type: 'button', 'data-fuoco': `carb-vista-${id}`, 'aria-pressed': String(id === ora), onclick: () => usaCarburanti(ctx, id) }, nome)));
};

const scelta = (ctx, tipo, cambia) => h('div', { class: 'segmenti larghi', role: 'group', 'aria-label': 'Carburante' },
  ...TIPI_CARBURANTE.map(([t, nome]) => h('button', { type: 'button', 'data-fuoco': `carb-${t}`, 'aria-pressed': String(t === tipo), onclick: () => { cambia?.(); ctx.cambiaImpostazioni({ carburante: t }); } }, nome)));

function riga(x, posto, tipo) {
  return h('article', { class: 'carb-riga' },
    posto && h('span', { class: 'carb-posto', 'aria-hidden': 'true' }, String(posto)),
    h('div', { class: 'carb-testi' }, h('h3', {}, x.nome), h('p', {}, x.indirizzo), h('p', {}, [x.km != null && testoKm(x.km), quando(x)].filter(Boolean).join(' · '))),
    h('div', { class: 'carb-prezzo' }, h('b', {}, `${euro(x.prezzo)} ${unita(tipo)}`), h('span', {}, sottoIlPrezzo(x))),
    fuori(linkPortami(x), { class: 'tondo mappa', 'aria-label': `Portami da ${x.nome}, ${x.indirizzo}` }, segnaPosto()));
}

const fonte = (d) => h('p', { class: 'nota carb-fonte' }, 'Prezzi in vigore alle 8 di ', dataEstesa(d.estrazione), ', comunicati dai distributori al ', fuori(d.fonte?.link ?? OSSERVATORIO, {}, 'Ministero delle Imprese'), ' (IODL 2.0). Alla pompa fa fede il prezzo esposto.');

function prezzi(ctx, tipo) {
  const S = ctx.carb, elenco = classifica(ctx.carburanti, tipo, S.posizione);
  const vicino = S.ordine === 'vicino' && S.posizione;
  const lista = vicino ? piuVicini(elenco) : elenco;
  const [primo, ...altri] = lista;
  const cima = !vicino && primo && h('section', { class: 'carb-primo', 'aria-label': 'Il più economico' },
    h('div', {}, h('small', {}, 'IL PIÙ ECONOMICO'), h('strong', {}, primo.nome), h('span', {}, primo.indirizzo), h('span', {}, [primo.km != null && testoKm(primo.km), quando(primo)].filter(Boolean).join(' · '))),
    h('div', { class: 'carb-primo-destra' }, h('b', {}, `${euro(primo.prezzo)} ${unita(tipo)}`), fuori(linkPortami(primo), { class: 'carb-portami' }, 'Portami lì')));
  return [h('div', { class: 'carb-pagina' },
    viste(ctx), scelta(ctx, tipo),
    !lista.length && h('p', { class: 'vuoto' }, `Nessun distributore di Aprilia ha il prezzo di ${nomeTipo(tipo)} aggiornato.`),
    vicino && h('h2', { class: 'farmacie-sezione' }, 'Dal più vicino (in linea d\'aria)'),
    cima,
    ...(vicino ? lista.map((x) => riga(x, null, tipo)) : altri.map((x, i) => riga(x, i + 2, tipo))),
    fonte(ctx.carburanti))];
}

/** I prezzi sopra la mappa: scritti dove c'è posto, pallini dove si affollano. Usati dal telefono e dal computer. */
export const segniPrezzi = ({ elenco, stato, scegli, sopra = 40 }) => (dove, { larghezza, altezza }) => {
  const tutti = elenco().filter((x) => x.lat != null), occupati = [], inCima = [], punti = [];
  const io = stato.posizione && dove(stato.posizione);
  if (io) occupati.push({ x: io.x, y: io.y + 20 });
  // il prezzo scritto va a chi è scelto e poi ai più economici
  for (const x of [...tutti].sort((a, b) => Number(b.id === stato.scelto) - Number(a.id === stato.scelto))) {
    const p = dove(x), scelto = x.id === stato.scelto, classe = fascia(x.prezzo, tutti);
    if (p.x < -40 || p.x > larghezza + 40 || p.y < -20 || p.y > altezza + 40) continue;
    const libero = p.y > sopra && !occupati.some((q) => Math.abs(q.x - p.x) < 62 && Math.abs(q.y - p.y) < 46);
    const attributi = { type: 'button', 'data-id': x.id, style: `left:${p.x}px;top:${p.y}px`, 'aria-label': `${x.nome}, ${x.indirizzo}: ${euro(x.prezzo)} euro`, onclick: () => scegli(x.id) };
    if (scelto || libero) {
      occupati.push(p);
      (scelto ? inCima : punti).push(h('button', { ...attributi, class: `carb-pin ${scelto ? 'scelto' : classe}` }, euro(x.prezzo), h('small', {}, x.nome)));
    } else punti.push(h('button', { ...attributi, class: `carb-punto ${classe}` }));
  }
  const segno = io && h('span', { class: 'mappa-io', role: 'img', 'aria-label': 'Tu sei qui', style: `left:${io.x}px;top:${io.y}px` });
  return [...punti, segno, ...inCima].filter(Boolean);
};

function mappa(ctx, tipo) {
  const S = ctx.carb;
  S.mappa ??= S.posizione ? { centro: { ...S.posizione }, zoom: 14 } : { centro: { ...CENTRO }, zoom: 13 };
  const foglio = h('div', { class: 'carb-foglio', 'aria-live': 'polite' });
  const elenco = () => classifica(ctx.carburanti, tipo, S.posizione ?? CENTRO);
  let viva = null;
  const scegli = (id) => { S.scelto = id; sotto(); viva.mostra(); };
  const sotto = () => {
    const tutti = elenco(), x = tutti.find((v) => v.id === S.scelto);
    if (x) {
      const meno = risparmio(x.prezzo, tutti, tipo);
      foglio.replaceChildren(
        h('div', { class: 'carb-scheda' }, h('div', {}, h('h3', {}, x.nome), h('p', {}, x.indirizzo), h('p', {}, [x.km != null && `a ${testoKm(x.km)}${S.posizione ? '' : ' dal centro'}`, quando(x)].filter(Boolean).join(' · '))),
          h('div', { class: 'carb-prezzo' }, h('b', {}, `${euro(x.prezzo)} ${unita(tipo)}`), h('span', {}, sottoIlPrezzo(x)))),
        meno >= 0.5 && h('p', { class: 'carb-risparmio' }, `Su ${LITRI_PIENO} litri risparmi ${meno.toFixed(2).replace('.', ',')} € rispetto al più caro di Aprilia`),
        h('div', { class: 'carb-tasti' }, fuori(linkPortami(x), { class: 'carb-portami' }, 'Portami lì'), h('button', { type: 'button', class: 'carb-altro', onclick: () => usaCarburanti(ctx, 'prezzi') }, 'Tutti i prezzi')));
      return;
    }
    const vicini = tutti.filter((v) => v.km != null && v.km <= 3).slice(0, 3);
    foglio.replaceChildren(h('h3', {}, vicini.length ? `I più economici entro 3 km${S.posizione ? '' : ' dal centro'}` : 'Tocca un prezzo sulla mappa'),
      h('div', { class: 'carb-tre' }, ...vicini.map((v) => h('button', { type: 'button', onclick: () => { Object.assign(S.mappa, { centro: { lat: v.lat, lon: v.lon }, zoom: Math.max(S.mappa.zoom, 14) }); scegli(v.id); } }, h('b', {}, euro(v.prezzo)), h('span', {}, `${v.nome} · ${testoKm(v.km)}`)))));
  };
  const segni = segniPrezzi({ elenco, stato: S, scegli, sopra: 110 });
  viva = mappaViva({ stato: S.mappa, segni, io: () => usaCarburanti(ctx, 'vicino') });
  sotto();
  return [h('div', { class: 'carb-mappa' },
    viste(ctx),
    h('div', { class: 'carb-area' }, ...viva.elementi,
      h('div', { class: 'carb-sopra' }, scelta(ctx, tipo, () => { S.scelto = null; }),
        h('p', { class: 'carb-legenda' }, ...['basso', 'medio', 'alto'].map((f) => h('span', {}, h('i', { class: f }), f))))),
    foglio)];
}

export function vistaCarburanti(ctx) {
  ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'carb-titolo-icona' }, icona(POMPA)), 'Carburanti')]);
  const tipo = tipoValido(ctx.impostazioni.carburante);
  if (!carburantiValidi(ctx.carburanti) || !carburantiRecenti(ctx.carburanti, oggiIso())) {
    const testo = ctx.carburanti === undefined ? 'Carico i prezzi…' : ctx.carburanti ? 'I prezzi non sono aggiornati da alcuni giorni, quindi non li mostro.' : 'I prezzi non sono disponibili in questo momento.';
    return [h('p', { class: 'vuoto' }, testo, h('br'), h('br'), fuori(OSSERVATORIO, { class: 'pulsante' }, 'Osservatorio del Ministero ↗'))];
  }
  return ctx.carb.modo === 'mappa' ? mappa(ctx, tipo) : prezzi(ctx, tipo);
}
