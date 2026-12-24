// Versione per computer: Trasporti. A sinistra partenza, arrivo e passi; a destra la mappa con il percorso; sotto le partenze per Roma e le linee urbane.
// I calcoli sono quelli del telefono (viaggio.js, bus.js); lo stato è lo stesso di viste-bus.js (ctx.busStato).
import { h, icona } from './dom.js';
import { adessoAprilia } from './farmacie.js';
import { oggiIso, piuGiorni, dataEstesa } from './rifiuti.js';
import { orarioDel, urbaniDel, corseDel, ora, tra, nomeChiaro, cercaPosti, comuniDi, metaNota, METE, SITO_ASTRAL } from './bus.js';
import { cercaViaggi, modiPerArrivare } from './viaggio.js';
import { SIMBOLI, sigla, mezzi, quale, giornoCorto, durata, chiaveCorsa, chiaveLuogo, luogo, unaVolta, avvisi, trovaPosizione, passiDa, viaggiScelti, viaggioScelto } from './viste-bus.js';
import { mappaLarga } from './mappa.js';
import { fuori, segno, pillola, riquadro, finestra, maiuscola, nota } from './pc-pezzi.js';

const ALTRI = 4; // altri viaggi in vista; il resto dietro "Altri orari"
const cambia = (ctx, parziale) => { Object.assign(ctx.busStato, { corsa: null, pcTutti: false, ...parziale }); ctx.ridisegna(); };

/** Casella con i suggerimenti mentre si scrive. quale = 'da' | 'a'. */
function casella(ctx, o, quale_, scelto) {
  const da = quale_ === 'da', etichetta = da ? 'Parto da' : 'Vado a';
  const scegli = (id) => { cambia(ctx, { [quale_]: id, giorno: null }); if (!ctx.busStato.a) document.getElementById('pc-bus-a')?.focus(); };
  const elenco = h('div', { class: 'pc-tendina', hidden: true });
  const S = ctx.busStato;
  const mostra = () => {
    const q = testo.value.trim();
    const posti = q ? cercaPosti(o, q, 7) : METE.filter((m) => m.gruppo === 'principali' && metaNota(o, m)).slice(0, 7);
    elenco.replaceChildren(
      ...(da ? [h('button', { type: 'button', class: 'pc-voce', onclick: () => { if (S.posizione) return scegli('qui'); S.gps = null; trovaPosizione(ctx, () => scegli('qui')); testo.value = 'Cerco dove sei…'; elenco.hidden = true; } }, segno('qui'), h('b', {}, 'Dove sono ora'))] : []),
      ...posti.filter((p) => p.id !== (da ? S.a : S.da)).map((p) => h('button', { type: 'button', class: 'pc-voce', onclick: () => scegli(p.id) }, icona(SIMBOLI[p.simbolo ?? 'posto'] ?? SIMBOLI.posto), h('b', {}, p.nome))),
      ...(q && !posti.length ? [nota(`Non trovo "${q}" tra i posti dove si fermano bus e treni. Prova con una via vicina.`)] : []));
    elenco.hidden = false;
  };
  const testo = h('input', { type: 'text', id: `pc-bus-${quale_}`, 'aria-label': etichetta, placeholder: da ? 'Scrivi da dove parti' : 'Scrivi dove vuoi andare', autocomplete: 'off', value: scelto?.nome ?? '', onfocus: () => { testo.select(); if (!scelto) mostra(); }, oninput: mostra, onclick: () => { if (!elenco.hidden) return; testo.select(); mostra(); } });
  const box = h('div', { class: 'pc-casella',
    onfocusout: () => setTimeout(() => { if (box.contains(document.activeElement)) return; elenco.hidden = true; if (scelto && testo.value !== 'Cerco dove sei…') testo.value = scelto.nome; }, 150),
    onkeydown: (e) => {
      const tasti = [testo, ...elenco.querySelectorAll('.pc-voce')];
      if (e.key === 'Escape') { elenco.hidden = true; testo.focus(); }
      else if (e.key === 'Enter' && e.target === testo && !elenco.hidden) { e.preventDefault(); (testo.value.trim() ? tasti.slice(1).find((t) => !(da && t === tasti[1])) : null)?.click(); }
      else if (['ArrowDown', 'ArrowUp'].includes(e.key) && !elenco.hidden) { e.preventDefault(); tasti[(tasti.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + tasti.length) % tasti.length]?.focus(); }
    } },
  icona(da ? SIMBOLI.treno : SIMBOLI.posto), h('label', {}, h('small', {}, etichetta), testo),
  scelto && h('button', { type: 'button', class: 'pc-azzera', 'aria-label': `Cambia: ${etichetta.toLowerCase()}`, onclick: () => { cambia(ctx, { [quale_]: null }); document.getElementById(`pc-bus-${quale_}`)?.focus(); } }, segno('chiudi')), elenco);
  return box;
}

const orari = (v) => h('b', { class: 'pc-orari' }, `${ora(v.tratti[0].parte)} – ${ora(v.tratti.at(-1).arriva)}`);

/** Il viaggio scelto con i suoi passi. */
function viaggio(o, a, v, attesa) {
  return h('section', { class: 'pc-riquadro pc-viaggio', 'aria-label': 'Il tuo viaggio' }, h('div', { class: 'pc-viaggio-testa' }, mezzi(v), orari(v), h('span', {}, attesa || durata(v.arrivo - v.esci))),
    h('ol', { class: 'pc-passi' }, ...passiDa(o, a, v).map((p) => h('li', {}, h('span', { class: 'pc-passo-ora' }, ora(p.ora)), h('div', {}, h('b', {}, ...[p.titolo].flat()), p.nome && h('span', {}, p.nome), ...p.righe.filter(Boolean).map((x) => h('small', {}, x)))))));
}

function mappaDel(o, da, a, v) {
  const primo = v.tratti[0], ultimo = v.tratti.at(-1), io = da.id === 'qui' ? [{ ...da.punti[0], tipo: 'io' }] : [];
  return { punti: [...io, { ...primo.da, nome: `${nomeChiaro(o, primo.da.nome)}, ${ora(primo.parte)}` }, ...v.tratti.slice(1).map((t) => ({ ...t.da, nome: `Cambia, ${ora(t.parte)}` })), { ...ultimo.a, nome: `${nomeChiaro(o, ultimo.a.nome)}, ${ora(ultimo.arriva)}`, scelto: true }],
    linee: [...v.tratti.map((t) => ({ punti: t.tappe, colore: t.colore })), ...io.map((p) => ({ piedi: true, punti: [p, primo.da] }))] };
}
const mappaPosti = (ctx, o) => ({ punti: METE.filter((m) => m.gruppo === 'principali' && ![ctx.busStato.da, 'comune'].includes(m.id) && metaNota(o, m)).map((m) => ({ ...luogo(ctx, o, m.id).punti[0], nome: m.breve ?? m.nome, azione: () => cambia(ctx, { a: m.id }) })) });

/** Cosa mostrare a sinistra sotto le caselle, e la mappa a destra. */
function percorso(ctx, o, quando, da, a) {
  const S = ctx.busStato, oggi = oggiIso(quando);
  if (!da || !a) return { mappa: mappaPosti(ctx, o), sotto: [riquadro(da ? 'Dove vuoi andare?' : 'Da dove parti?', { class: 'pc-imbottito' }, h('div', { class: 'pc-pillole' }, ...[...METE.filter((m) => m.gruppo === 'principali' && metaNota(o, m)), ...comuniDi(o).slice(0, 6)].filter((m) => ![S.da, S.a].includes(m.id)).map((m) => pillola(m.breve ?? m.nome, false, () => cambia(ctx, da ? { a: m.id } : { da: m.id })))))] };
  if (a.arrivi || da.arrivi) {
    // un comune con più arrivi (Roma Termini, Laurentina...): si sceglie quale
    const inverti = da.arrivi && !a.arrivi, elenco = inverti ? [] : unaVolta(ctx, quando, `modi ${chiaveLuogo(da)}>${a.id}`, () => modiPerArrivare(ctx.bus, da.punti, a.punti, quando));
    if (inverti) return { mappa: mappaPosti(ctx, o), sotto: [riquadro(`Da dove parti, a ${da.nome}?`, {}, ...da.punti.map((f) => h('button', { type: 'button', class: 'pc-voce', onclick: () => cambia(ctx, { da: `fermata:${f.id}` }) }, icona(SIMBOLI.posto), h('b', {}, nomeChiaro(o, f.nome)))))] };
    return { mappa: elenco[0] ? mappaDel(o, da, a, elenco[0].viaggio) : mappaPosti(ctx, o), sotto: [riquadro(elenco.length > 1 ? `Dove, a ${a.nome}?` : 'Come arrivare', {}, ...(elenco.length ? elenco.map(({ arrivo, giorno, viaggio: v }) => h('button', { type: 'button', class: 'pc-voce alto', onclick: () => cambia(ctx, { a: `fermata:${arrivo.id}` }) }, h('span', { class: 'pc-voce-testi' }, h('b', {}, nomeChiaro(o, arrivo.nome)), h('small', {}, `${giorno !== oggi ? `${maiuscola(quale(giorno, oggi))}, ` : ''}parte alle ${ora(v.tratti[0].parte)}, arrivi alle ${ora(v.arrivo)}`)), mezzi(v))) : [h('p', { class: 'vuoto' }, 'Non trovo un viaggio nei prossimi giorni, nemmeno con un cambio.')]))] };
  }
  const { giorno, viaggi, piedi } = viaggiScelti(ctx, da, a, quando), v = viaggioScelto(ctx, viaggi);
  const aPiedi = piedi <= 60 && h('div', { class: 'pc-riga' }, segno('piedi'), h('b', { class: 'pc-testi' }, piedi ? `A piedi, circa ${durata(piedi)}` : 'Sei già lì vicino'));
  if (!v) return { mappa: { punti: [{ ...da.punti[0], nome: da.nome }, { ...a.punti[0], nome: a.nome }] }, sotto: [h('div', { class: 'pc-riquadro' }, h('p', { class: 'vuoto' }, piedi <= 15 ? 'È vicino: conviene andare a piedi.' : 'Non trovo un bus o un treno comodo per questo viaggio.'), aPiedi)] };
  const attesa = giorno === oggi ? tra(v.esci - adessoAprilia(quando).minuti) : '';
  const altri = viaggi.filter((x) => x !== v), inVista = S.pcTutti ? altri : altri.slice(0, ALTRI);
  return { mappa: mappaDel(o, da, a, v), sotto: [
    giorno !== oggi && !S.giorno && h('p', { class: 'pc-allarme' }, segno('avviso'), h('span', {}, h('b', {}, 'Per oggi non c\'è più niente. '), `Questi sono i viaggi di ${quale(giorno, oggi)}.`)),
    viaggio(o, a, v, attesa && `${attesa}, ${durata(v.arrivo - v.esci)}`),
    (altri.length > 0 || aPiedi) && h('section', { class: 'pc-riquadro', 'aria-label': 'Altri viaggi' }, ...inVista.map((x) => h('button', { type: 'button', class: 'pc-voce alto', onclick: () => { S.corsa = chiaveCorsa(x); S.giorno = giorno; ctx.ridisegna(); } }, mezzi(x), h('span', { class: 'pc-voce-testi' }, orari(x), h('small', {}, [x.tratti.length > 1 && 'Con un cambio', x.piedi2 > 0 && `poi ${x.piedi2} min a piedi`].filter(Boolean).join(', ') || durata(x.arrivo - x.esci))), h('span', { class: 'pc-avanti' }, 'Vedi ›'))),
      altri.length > inVista.length && h('button', { type: 'button', class: 'pc-voce tutte', onclick: () => { S.pcTutti = true; ctx.ridisegna(); } }, `Altri orari (${altri.length - inVista.length})`), aPiedi)].filter(Boolean) };
}

function versoRoma(ctx, o, quando) {
  const da = luogo(ctx, o, 'stazione'), a = luogo(ctx, o, 'comune:roma');
  if (!da || !a) return null;
  const r = unaVolta(ctx, quando, 'stazione>roma', () => cercaViaggi(ctx.bus, da.punti, a.punti, quando)), oggi = oggiIso(quando);
  const diretti = r.viaggi.filter((v) => v.tratti.length === 1).slice(0, 9);
  return riquadro('Dalla stazione verso Roma', { aLato: r.giorno !== oggi && h('small', {}, maiuscola(quale(r.giorno, oggi))) }, ...(diretti.length ? diretti.map((v) => { const t = v.tratti[0]; return h('div', { class: 'pc-riga' }, sigla(t.linea, t.colore), h('b', { class: 'pc-partenza' }, ora(t.parte)), h('span', { class: 'pc-testi' }, nomeChiaro(o, t.a.nome)), h('span', { class: 'pc-sotto' }, `arriva ${ora(t.arriva)}`)); }) : [h('p', { class: 'vuoto' }, 'Nessuna partenza trovata.')]));
}

/** Gli orari di una linea urbana: per ogni direzione, tutte le partenze del giorno. */
function apriLinea(ctx, linea, quando) {
  const oggi = oggiIso(quando), corpo = h('div', {});
  const giorni = Array.from({ length: 7 }, (_, k) => piuGiorni(oggi, k)).filter((g) => { const o = urbaniDel(ctx.bus, g); return o && corseDel(o, g).some((c) => c.linea === linea.id); });
  const mostra = (g) => {
    const o = urbaniDel(ctx.bus, g), versi = new Map(), minuti = g === oggi ? adessoAprilia(quando).minuti : -1;
    for (const c of corseDel(o, g).filter((x) => x.linea === linea.id)) { const k = `Da ${nomeChiaro(o, o.fermate[c.percorso[0]][1])} per ${nomeChiaro(o, c.verso)}`; versi.set(k, [...(versi.get(k) ?? []), c.partenza]); }
    corpo.replaceChildren(h('div', { class: 'pc-pillole' }, ...giorni.map((x) => pillola(x === oggi ? 'Oggi' : x === piuGiorni(oggi, 1) ? 'Domani' : giornoCorto(x), x === g, () => mostra(x)))),
      ...[...versi].map(([verso, partenze]) => h('section', { class: 'pc-verso' }, h('h3', {}, verso), h('div', { class: 'pc-partenze' }, ...[...new Set(partenze)].sort((x, y) => x - y).map((m) => h('span', { class: m < minuti ? 'andato' : null }, ora(m)))))));
  };
  if (giorni.length) mostra(giorni[0]); else corpo.append(h('p', {}, 'Nei prossimi giorni questa linea non passa.'));
  finestra(`${linea.id} · ${linea.nome}`, linea.descrizione && h('p', { class: 'pc-sotto' }, linea.descrizione), !giorni.includes(oggi) && giorni.length > 0 && h('p', { class: 'pc-allarme' }, segno('avviso'), `Oggi non passa: si riparte ${dataEstesa(giorni[0])}.`), corpo, nota('Partenze dal capolinea, orari previsti da Astral.'));
}

const RITARDI = [['urbani', 'Bus urbani'], ['cotral', 'Cotral'], ['treni', 'Treni']];

export function trasporti(ctx) {
  const quando = new Date(), oggi = oggiIso(quando), o = orarioDel(ctx.bus, oggi), S = ctx.busStato;
  const base = { titolo: 'Come ci arrivo?', sotto: 'Autobus urbani, Cotral e treni insieme', id: 'bus' };
  const ritardi = nota('Orari previsti da Astral, Cotral e Trenitalia: ritardi e scioperi possono cambiarli. Ritardi in tempo reale: ', ...RITARDI.flatMap(([r, nome], k) => [k > 0 && ', ', fuori(ctx.bus?.reti?.[r]?.tempoReale ?? SITO_ASTRAL, {}, `${nome} ↗`)]), '.');
  if (!o) return { ...base, corpo: [h('div', { class: 'pc-riquadro pc-imbottito' }, h('p', {}, ctx.bus === undefined ? 'Carico gli orari…' : 'Gli orari non sono disponibili in questo momento.')), ritardi] };
  if (S.da === null && !S.pcIniziato) { const u = ctx.impostazioni.ultimoViaggioBus; S.da = u && luogo(ctx, o, u.da) ? u.da : 'stazione'; }
  S.pcIniziato = true;
  const da = S.da && luogo(ctx, o, S.da), a = S.a && luogo(ctx, o, S.a), p = percorso(ctx, o, quando, da, a);
  const linee = (urbaniDel(ctx.bus, oggi) ?? ctx.bus.reti?.urbani?.orari?.[0])?.linee ?? [];
  const giorni = Array.from({ length: 7 }, (_, k) => piuGiorni(oggi, k)).filter((g) => orarioDel(ctx.bus, g));
  return { ...base, corpo: [
    h('div', { class: 'pc-due trasporti' },
      h('div', { class: 'pc-colonna' },
        h('section', { class: 'pc-riquadro pc-imbottito pc-caselle', 'aria-label': 'Partenza e arrivo' }, casella(ctx, o, 'da', da), casella(ctx, o, 'a', a),
          S.gps && S.gps !== 'cerco' && nota(S.gps),
          h('div', { class: 'pc-pillole' }, pillola('Parto adesso', !S.giorno, () => cambia(ctx, { giorno: null, pcGiorni: false }), 'adesso'), S.giorno || S.pcGiorni ? giorni.map((g, k) => pillola(k === 0 ? 'Oggi' : k === 1 ? 'Domani' : giornoCorto(g), S.giorno === g, () => cambia(ctx, { giorno: g }), `giorno-${g}`)) : pillola('Scegli il giorno', false, () => cambia(ctx, { pcGiorni: true }), 'scegli'), da && a && pillola('Inverti', false, () => cambia(ctx, { da: S.a, a: S.da }), 'inverti'))),
        ...p.sotto),
      mappaLarga({ ...p.mappa, classe: 'pc-percorso', voce: 'Apri la mappa grande con il percorso' })),
    ...avvisi(ctx, quando).map((x) => (x.matches('.bus-avviso') ? h('p', { class: 'pc-allarme' }, segno('avviso'), h('span', {}, ...x.childNodes)) : x)),
    h('div', { class: 'pc-meta-meta' }, versoRoma(ctx, o, quando),
      linee.length > 0 && riquadro('Le linee urbane', {}, ...linee.map((l) => h('button', { type: 'button', class: 'pc-riga pc-linea', onclick: () => apriLinea(ctx, l, new Date()) }, sigla(l.id, l.colore), h('span', { class: 'pc-testi' }, h('b', {}, l.nome), l.descrizione && h('small', {}, l.descrizione)), h('span', { class: 'pc-avanti' }, 'Orari ›'))))),
    ritardi] };
}
