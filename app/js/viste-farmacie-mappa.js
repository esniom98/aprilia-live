// Farmacie > Mappa: le farmacie numerate sulla mappa e, sotto, l'elenco dalla più vicina (si allarga toccando la maniglia).
// La posizione resta sul telefono: serve solo a mettere in ordine l'elenco.
import { h } from './dom.js';
import { mappaViva } from './mappa.js';
import { statoFarmacia, distanzaKm, testoDistanza, piuVicine, turniAdesso, pulisciNome } from './farmacie.js';
import { apriScheda, tondi } from './viste-farmacie-parti.js';

export const CENTRO = { lat: 41.5945, lon: 12.6505 };

function doveSono(ctx, stato) {
  stato.chiesta = true;
  const no = () => ctx.avvisa('Posizione non disponibile: le distanze partono dal centro di Aprilia.');
  if (!navigator.geolocation) return no();
  navigator.geolocation.getCurrentPosition(
    (p) => { if (ctx.statoFarmacie !== stato || ctx.vista !== 'farmacie') return; stato.posizione = { lat: p.coords.latitude, lon: p.coords.longitude }; stato.mappa = { centro: { ...stato.posizione }, zoom: 15 }; ctx.ridisegna(); },
    no, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

export function mappaFarmacie(ctx, stato, dati, linguette) {
  const quando = new Date();
  if (!stato.chiesta) doveSono(ctx, stato);
  stato.mappa ??= { centro: { ...CENTRO }, zoom: 14 };
  const da = stato.posizione ?? CENTRO;
  const turno = new Set(turniAdesso(ctx.turno, dati.farmacie, quando).ora.map((t) => t.f?.id));
  const elenco = piuVicine(dati.farmacie, da);
  const numero = new Map(elenco.filter((f) => typeof f.lat === 'number').map((f, i) => [f.id, i + 1]));

  const segni = (dove, { larghezza, altezza }) => {
    const spilli = elenco.filter((f) => numero.has(f.id)).map((f) => ({ f, p: dove(f) })).filter(({ p }) => p.x > -20 && p.x < larghezza + 20 && p.y > -20 && p.y < altezza + 20)
      .reverse().map(({ f, p }) => h('button', { type: 'button', class: `farm-spillo${turno.has(f.id) ? ' turno' : ''}`, style: `left:${p.x}px;top:${p.y}px`, 'aria-label': `${numero.get(f.id)}: ${f.nome}`, onclick: () => apriScheda(ctx, f, dati) }, String(numero.get(f.id))));
    const io = stato.posizione && dove(stato.posizione);
    return [...spilli, io && h('span', { class: 'mappa-io', role: 'img', 'aria-label': 'Tu sei qui', style: `left:${io.x}px;top:${io.y}px` })].filter(Boolean);
  };
  const viva = mappaViva({ stato: stato.mappa, segni, io: () => doveSono(ctx, stato) });

  const riga = (f) => {
    const s = statoFarmacia(f, quando, dati), km = distanzaKm(da, f);
    return h('div', { class: 'vic-riga' },
      h('span', { class: `vic-numero${turno.has(f.id) ? ' turno' : ''}`, 'aria-hidden': 'true' }, String(numero.get(f.id) ?? '–')),
      h('button', { type: 'button', class: 'vic-testo', onclick: () => apriScheda(ctx, f, dati) },
        h('strong', {}, `${pulisciNome(f.nome)}${turno.has(f.id) ? ' · di turno' : ''}`),
        h('span', {}, h('b', {}, testoDistanza(km, f.posizioneIndicativa) || 'Posizione da trovare'), s && ` · ${s.testo}`)),
      tondi(f));
  };
  const maniglia = h('button', { type: 'button', class: 'vic-maniglia', 'aria-expanded': String(Boolean(stato.grande)), 'aria-label': stato.grande ? 'Rimpicciolisci l\'elenco' : 'Ingrandisci l\'elenco',
    onclick: () => { stato.grande = !stato.grande; ctx.ridisegna(); } }, h('span', { class: 'altro-maniglia', 'aria-hidden': 'true' }),
    h('span', {}, h('strong', {}, stato.posizione ? 'Le più vicine a te' : 'Le più vicine al centro'), h('small', {}, stato.grande ? 'Mappa più grande ⌄' : 'Elenco più grande ⌃')));
  // si allarga anche trascinando la maniglia
  let y0 = null;
  maniglia.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; e.stopPropagation(); }, { passive: true });
  maniglia.addEventListener('touchend', (e) => { const dy = y0 == null ? 0 : e.changedTouches[0].clientY - y0; y0 = null; if (Math.abs(dy) > 30 && (dy < 0) !== Boolean(stato.grande)) { e.preventDefault(); stato.grande = dy < 0; ctx.ridisegna(); } });

  return [h('div', { class: 'farm-mappa' }, linguette,
    h('div', { class: 'carb-area' }, ...viva.elementi),
    h('div', { class: `vic-foglio${stato.grande ? ' grande' : ''}` }, maniglia, h('div', { class: 'vic-lista' }, ...elenco.map(riga))))];
}
