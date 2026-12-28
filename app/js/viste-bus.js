// Schermata "Trasporti", aperta dalla scheda del menù. Due parti nella barra in basso:
//  - Viaggio: "Parto da" (dove si è) e "Vado a" sempre in alto; scelto l'arrivo c'è subito la risposta: a che ora uscire, una frase, la mini mappa,
//    la guida un passo alla volta. Con la risposta c'è anche "Inverti". Per i comuni fuori Aprilia si sceglie prima dove arrivare.
//  - Fermate: le fermate vicine sulla mappa e cosa passa in ognuna
// Bus urbani, Cotral e treni sono una rete sola (bus.js, viaggio.js). Gli orari sono quelli programmati: lo si dice sempre, con i link per i ritardi.
// La posizione del telefono si usa solo per trovare le fermate vicine e non si salva; l'ultimo viaggio resta solo sul telefono.
import { h, icona } from './dom.js';
import { lente } from './viste-farmacie.js';
import { tempoFa } from './logica.js';
import { adessoAprilia } from './farmacie.js';
import { oggiIso, piuGiorni } from './rifiuti.js';
import { orarioDel, fermata, tra, ora, distanza, avvisiBus, metri, cercaPosti, cercaFermate, nomeChiaro, metaDi, comuniDi, metaNota, GRUPPI_METE, METE, SITO_ASTRAL } from './bus.js';
import { cercaViaggi, viaggiDel, modiPerArrivare, giorniSenzaBus, fermataPiuVicina, fermateVicine, passaggiDa, stessoPosto, minutiAPiedi } from './viaggio.js';
import { miniMappa } from './mappa.js';

// Simbolo della sezione (un autobus visto davanti, a linee)
export const AUTOBUS = 'M6 3h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 11h16M4 6.5h16M7.5 14.5h.01M16.5 14.5h.01M7 18v2.5M17 18v2.5';
export const SIMBOLI = {
  salute: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  medico: 'M6 3v5a4 4 0 0 0 8 0V3M10 12v3a5 5 0 0 0 9 3M19 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  treno: 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M9 13.5h.01M15 13.5h.01M8 21l2-4M16 21l-2-4',
  centro: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  comune: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6',
  cimitero: 'M12 3v18M7 8h10',
  casa: 'M3 11l9-7 9 7v9H3z',
  mare: 'M3 9c2 0 2 2 4.5 2S10 9 12 9s2 2 4.5 2S19 9 21 9M3 15c2 0 2 2 4.5 2S10 15 12 15s2 2 4.5 2 2.5-2 4.5-2',
  qui: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  piedi: 'M13 3.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM12.5 8.5L10 14l3 2.5V21M10.5 13L8 20.5M12.5 8.5L8.5 10.5V13M12.5 8.5l2.5 3 2.5.8',
  posto: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  inverti: 'M8 4v15M4 15l4 4 4-4M16 20V5M12 9l4-4 4 4',
  citta: 'M4 21V9l6-3v15M10 21V4l10 4v13M2 21h20M14 11h2M14 15h2'
};
const PARTI_DEL_GIORNO = [['Mattina', 0, 720], ['Pomeriggio', 720, 1080], ['Sera', 1080, 1800]];
const VICINO = 15; // minuti: sotto questa distanza si consiglia di andare a piedi

/** Lo stato della pagina (si azzera uscendo dai Trasporti). passo: 'dove' (si sceglie l'arrivo) | 'da' (la partenza) | 'cerco' | 'risposta' | 'passi' | 'orari' | 'guida' (guida = { v, giorno, da, a, k }). */
export const statoBus = () => ({ passo: 'dove', a: null, da: null, cerca: '', tuttiPosti: false, posizione: null, gps: null, trovata: null, giorno: null, corsa: null, guida: null, comune: null, fermata: null, tuttoIlGiorno: false });

const inCima = () => { document.getElementById('contenuto').scrollTop = 0; };
const cambia = (ctx, parziale) => { Object.assign(ctx.busStato, parziale); ctx.ridisegna(); };
const vaiA = (ctx, parziale) => { cambia(ctx, { cerca: '', tuttiPosti: false, ...parziale }); inCima(); };

const giornoLungo = (g) => new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${g}T12:00:00Z`));
export const giornoCorto = (g) => new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${g}T12:00:00Z`));
export const quale = (g, oggi) => (g === oggi ? 'oggi' : g === piuGiorni(oggi, 1) ? 'domani' : giornoLungo(g));
export const durata = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const minuti = (m) => (m === 1 ? '1 minuto' : `${m} minuti`);

/** Riquadro colorato con la sigla della linea (colore della linea, scritta bianca). */
export const sigla = (id, colore, classe = '') => h('span', { class: `bus-linea ${classe}`.trim(), style: `--lc:${colore}` }, id);
const testaBus = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo bus-titolo-icona', 'aria-hidden': 'true' }, icona(AUTOBUS)), 'Trasporti')]);
const titolo = (testo) => h('h1', { class: 'titolo-vista bus-titolo' }, testo);
const sezione = (testo) => h('h2', { class: 'rif-sezione' }, testo);
const indietro = (testo, azione) => h('button', { type: 'button', class: 'nota-link bus-indietro', onclick: azione }, `‹ ${testo}`);
const secondario = (testo, azione, fuoco) => h('button', { type: 'button', class: 'pulsante secondario', 'data-fuoco': fuoco, onclick: azione }, testo);
const riga = ({ simbolo, nome, sotto, azione, fuoco, forte }) => h('button', { type: 'button', class: `bus-riga${forte ? ' forte' : ''}`, 'data-fuoco': fuoco, onclick: azione },
  simbolo && h('span', { class: 'bus-tondo', 'aria-hidden': 'true' }, icona(simbolo)),
  h('span', { class: 'bus-testi' }, h('b', {}, nome), sotto && h('small', {}, sotto)),
  h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'));

// Dove si vedono i ritardi: i siti di chi gestisce ogni rete
const RITARDI = { urbani: ['Ritardi dei bus urbani', 'Sito di Astral'], cotral: ['Ritardi dei bus Cotral', 'Sito di Cotral'], treni: ['Ritardi dei treni', 'ViaggiaTreno, di Trenitalia'] };
const linkRitardi = (ctx, rete) => h('button', { type: 'button', class: 'rif-link bus-link', onclick: () => ctx.apri({ link: ctx.bus?.reti?.[rete]?.tempoReale ?? SITO_ASTRAL }) },
  h('span', { class: 'rif-link-icona', 'aria-hidden': 'true' }, icona(rete === 'treni' ? SIMBOLI.treno : AUTOBUS)), h('span', { class: 'rif-link-testi' }, h('strong', {}, RITARDI[rete][0]), h('small', {}, RITARDI[rete][1])), h('span', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗'));
const chiusura = (ctx, reti) => [h('p', { class: 'nota' }, 'Sono gli orari previsti: ci può essere un po\' di ritardo. Fonti: Astral, Cotral e Trenitalia.'), ...['urbani', 'cotral', 'treni'].filter((r) => reti.includes(r)).map((r) => linkRitardi(ctx, r))];

// Cercare un viaggio costa: lo stesso risultato vale per un minuto, finché non arrivano orari nuovi
let conti = { bus: null, minuto: 0, fatti: new Map() };
export function unaVolta(ctx, quando, chiave, calcola) {
  const minuto = Math.floor(quando.getTime() / 60_000);
  if (conti.bus !== ctx.bus || conti.minuto !== minuto) conti = { bus: ctx.bus, minuto, fatti: new Map() };
  if (!conti.fatti.has(chiave)) conti.fatti.set(chiave, calcola());
  return conti.fatti.get(chiave);
}

/** Avvisi in alto: giorni di festa senza bus, scioperi e deviazioni presi dalle notizie. */
export function avvisi(ctx, quando) {
  const fermi = giorniSenzaBus(ctx.bus, quando);
  const pezzi = avvisiBus(ctx.dati?.storie, quando).map((a) => h('button', { type: 'button', class: 'bus-notizia', onclick: () => ctx.apri({ link: a.link }) },
    h('span', {}, h('b', {}, a.titolo), h('small', {}, `Dalle notizie · ${tempoFa(a.data, quando.getTime())}`)), h('i', { class: 'rif-link-freccia', 'aria-hidden': 'true' }, '↗')));
  if (fermi.length) {
    const oggi = fermi[0] === oggiIso(quando);
    // "venerdì 25 e sabato 26 dicembre": il mese si scrive una volta sola se è lo stesso
    const nomi = fermi.map((g, k) => (k === 0 && oggi ? 'oggi' : fermi[k + 1]?.slice(0, 7) === g.slice(0, 7) ? giornoLungo(g).split(' ').slice(0, 2).join(' ') : giornoLungo(g)));
    const elenco = nomi.length > 1 ? `${nomi.slice(0, -1).join(', ')} e ${nomi.at(-1)}` : nomi[0];
    pezzi.unshift(h('p', { class: 'bus-avviso' }, h('b', {}, 'Bus urbani fermi: '), `${elenco}.`));
  }
  return pezzi;
}

// ---------- posti ----------

/** Un posto da cui partire o in cui arrivare: { id, nome, punti }. "qui" = la posizione del telefono. null se non si conosce. */
export function luogo(ctx, o, id) {
  if (id === 'qui') return ctx.busStato.posizione && { id, nome: 'Dove sono ora', punti: [ctx.busStato.posizione] };
  const m = metaDi(o, id);
  return m && { id, nome: m.nome, arrivi: m.arrivi, punti: m.punto ? [{ lat: m.punto[0], lon: m.punto[1], raggio: m.raggio }] : m.fermate.map((f) => fermata(o, f)).filter(Boolean) };
}
export const chiaveLuogo = (l) => `${l.id}:${l.punti.map((p) => `${p.lat},${p.lon}`).join(';')}`;

/** Il campo dove si scrive un posto e, sotto, i posti da toccare: i più cercati ad Aprilia e fuori e, a richiesta, tutti gli altri. { campo, lista } */
function sceltaPosto(ctx, o, { etichetta, invito, senza, scegli }) {
  const S = ctx.busStato;
  const lista = h('div', { class: 'bus-lista' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { S.cerca = ''; testo.value = ''; mostra(); testo.focus(); } }, '✕');
  const testo = h('input', { type: 'search', placeholder: 'Scrivi, o tocca qui sotto', autocomplete: 'off', value: S.cerca, oninput: (e) => { S.cerca = e.target.value; mostra(); } });
  const ci = METE.filter((m) => m.id !== senza && metaNota(o, m));
  const grandi = ci.filter((m) => m.gruppo === 'principali');
  const comuni = comuniDi(o).filter((c) => c.id !== senza);
  const vicini = comuni.slice(0, Math.max(2, 8 - grandi.length)); // otto tasti in tutto
  const voci = (posti) => h('div', { class: 'bus-gruppo' }, ...posti.map((p) => riga({ nome: p.nome, fuoco: `posto-${p.id}`, azione: () => scegli(p.id) })));
  const tessera = (p) => h('button', { type: 'button', class: 'bus-tessera', 'data-fuoco': `posto-${p.id}`, onclick: () => scegli(p.id) }, icona(SIMBOLI[p.simbolo ?? 'citta']), h('b', {}, p.breve ?? p.nome));
  const mostra = () => {
    x.hidden = !S.cerca;
    const q = S.cerca.trim();
    if (q) {
      const trovati = cercaPosti(o, q).filter((p) => p.id !== senza);
      return lista.replaceChildren(trovati.length ? voci(trovati) : h('p', { class: 'vuoto' }, `Non trovo "${q}" tra i posti dove si fermano bus e treni. Prova con una via vicina.`));
    }
    const gruppi = GRUPPI_METE.map((g) => [g.nome, ci.filter((m) => m.gruppo === g.id && !grandi.includes(m))]);
    lista.replaceChildren(h('p', { class: 'bus-verso' }, invito), h('div', { class: 'bus-griglia' }, ...[...grandi, ...vicini].map(tessera)),
      ...(S.tuttiPosti
        ? [...gruppi, ['Altri paesi e città', comuni.slice(vicini.length).sort((x1, y1) => x1.nome.localeCompare(y1.nome))]].flatMap(([nome, posti]) => (posti.length ? [sezione(nome), voci(posti)] : []))
        : [secondario('Altri posti', () => { S.tuttiPosti = true; mostra(); })]));
  };
  mostra();
  return { campo: h('label', { class: 'bus-campo attivo' }, h('span', {}, h('small', {}, etichetta), testo), x), lista };
}

// ---------- posizione ----------

/** Chiede la posizione una volta e poi fa quello che serve; se non si può, S.gps spiega perché. */
export function trovaPosizione(ctx, poi) {
  const S = ctx.busStato;
  S.trovata = poi;
  if (S.gps === 'cerco') return; // la si sta già cercando: cambia solo cosa fare dopo
  S.gps = 'cerco';
  // senza posizione si sceglie a mano da dove si parte
  const errore = (testo) => { if (ctx.busStato !== S || S.gps !== 'cerco') return; S.gps = testo; if (S.passo === 'cerco' || (S.passo === 'dove' && !S.a && !S.da && !S.cerca)) S.passo = 'da'; if (ctx.vista === 'bus') ctx.ridisegna(); };
  if (!navigator.geolocation) { setTimeout(() => errore('Questo telefono non dà la posizione all\'app: scegli tu da dove parti.')); return; }
  navigator.geolocation.getCurrentPosition(
    (p) => { if (ctx.busStato !== S || S.gps !== 'cerco') return; Object.assign(S, { gps: null, posizione: { lat: p.coords.latitude, lon: p.coords.longitude } }); S.trovata(); },
    (e) => errore(e.code === 1 ? 'L\'app non può usare la posizione: scegli tu da dove parti.' : 'Non riesco a trovare la posizione: scegli tu da dove parti, o riprova.'),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

/** Parte da dove si è: con la posizione già nota risponde subito, altrimenti la chiede. */
function parteDaQui(ctx) {
  const S = ctx.busStato;
  if (S.posizione) return mostraRisposta(ctx, 'qui', S.a);
  trovaPosizione(ctx, () => mostraRisposta(ctx, 'qui', S.a));
  if (S.gps === 'cerco') vaiA(ctx, { passo: 'cerco' }); else ctx.ridisegna();
}

// ---------- Viaggio ----------

function ultimoViaggio(ctx, o, quando) {
  const u = ctx.impostazioni.ultimoViaggioBus;
  const da = u && luogo(ctx, o, u.da), a = u && luogo(ctx, o, u.a);
  if (!da || !a) return null;
  const r = unaVolta(ctx, quando, `${chiaveLuogo(da)}>${chiaveLuogo(a)}`, () => cercaViaggi(ctx.bus, da.punti, a.punti, quando));
  return { ...u, da, a, prossimo: r.viaggi[0] ?? null, r };
}

/** La mappa in cima: dove si è e le fermate vicine; senza posizione, i posti principali. Una fermata vicina toccata è la partenza; un posto toccato riempie la casella accesa. */
function mappaInizio(ctx, o, quando, parti, scegli) {
  const S = ctx.busStato, vicine = S.posizione ? fermateVicine(o, oggiIso(quando), S.posizione, 8) : [];
  if (vicine.length && vicine[0].metri < 3000) {
    const io = { ...S.posizione, tipo: 'io' }, segno = (f, nome) => ({ lat: f.lat, lon: f.lon, nome, azione: () => parti(`fermata:${f.id}`) });
    const piccola = [io, ...vicine.slice(0, 3).map((f) => segno(f, f.metri < 40 ? 'Fermata, qui' : `Fermata, ${minutiAPiedi(f.metri)} min`))];
    return miniMappa({ punti: piccola, altezza: 190, voce: 'Apri la mappa grande con le fermate vicine', grande: { punti: [io, ...vicine.map((f) => segno(f, nomeChiaro(o, f.nome)))] } });
  }
  const segni = METE.filter((m) => m.gruppo === 'principali' && ![S.da, S.a].includes(m.id) && metaNota(o, m)).map((m) => { const { lat, lon } = luogo(ctx, o, m.id).punti[0]; return { id: m.id, lat, lon, nome: m.breve ?? m.nome, azione: () => scegli(m.id) }; });
  return miniMappa({ punti: segni.filter((x) => ['stazione', 'centro', 'cimitero'].includes(x.id)), altezza: 190, voce: 'Apri la mappa grande', grande: { punti: segni } });
}

/** La prima pagina, e quella di "Cambia": partenza e arrivo in alto, quello da scegliere è acceso e sotto ci sono i posti da toccare. */
function scelta(ctx, o, quando, quale) {
  const S = ctx.busStato, da = S.da && luogo(ctx, o, S.da), a = S.a && luogo(ctx, o, S.a);
  const arrivo = quale === 'a', u = arrivo && !S.da ? ultimoViaggio(ctx, o, quando) : null;
  // chi guarda la prima pagina vuole vedersi sulla mappa: la posizione si chiede subito, una volta
  if (!S.posizione && S.gps === null) trovaPosizione(ctx, () => { if (ctx.vista === 'bus' && ctx.busStato === S && document.activeElement?.tagName !== 'INPUT') ctx.ridisegna(); });
  const parti = (id) => { if (a) mostraRisposta(ctx, id, S.a); else vaiA(ctx, { da: id, passo: 'dove' }); };
  // se la partenza è già scelta resta quella; altrimenti si parte da dove si è
  const vado = (id) => { S.a = id; if (S.da && S.da !== 'qui') mostraRisposta(ctx, S.da, id); else parteDaQui(ctx); };
  const { campo, lista } = sceltaPosto(ctx, o, arrivo
    ? { etichetta: 'Vado a', invito: 'Tocca dove vuoi andare:', senza: S.da, scegli: vado }
    : { etichetta: 'Parto da', invito: 'Tocca da dove parti:', senza: S.a, scegli: parti });
  const qui = S.posizione ? 'Dove sono ora' : S.gps === 'cerco' ? 'Cerco dove sei…' : null;
  return [
    da && a && indietro('Torna al viaggio', () => vaiA(ctx, { passo: 'risposta', gps: null })),
    titolo('Come ci arrivo?'),
    S.gps && S.gps !== 'cerco' && !da && h('p', { class: 'bus-avviso', role: 'alert' }, S.gps),
    mappaInizio(ctx, o, quando, parti, arrivo ? vado : parti),
    h('div', { class: 'bus-campi scelta' }, arrivo ? campoFisso(ctx, 'Parto da', da?.nome ?? qui, 'da') : campo, arrivo ? campo : campoFisso(ctx, 'Vado a', a?.nome, 'dove')),
    !arrivo && riga({ simbolo: SIMBOLI.qui, forte: true, fuoco: 'qui', nome: S.posizione ? 'Da dove sono ora' : 'Usa la mia posizione', sotto: S.posizione ? null : 'Se il telefono lo chiede, tocca "Consenti"', azione: () => { if (!a) return vaiA(ctx, { da: null, passo: 'dove', gps: null }); S.posizione = null; S.gps = null; parteDaQui(ctx); } }),
    lista,
    u && riga({ simbolo: AUTOBUS, fuoco: 'ultimo', nome: 'Rifai l\'ultimo viaggio', sotto: `Da ${u.da.nome} a ${u.a.nome}`, azione: () => mostraRisposta(ctx, u.da.id, u.a.id) }),
    ...avvisi(ctx, quando)
  ];
}

const cerco = (ctx) => [titolo('Cerco dove sei…'), h('p', { class: 'nota' }, 'Se il telefono lo chiede, tocca "Consenti": serve solo a trovare la fermata più vicina.'), secondario('Scelgo io da dove parto', () => vaiA(ctx, { passo: 'da', gps: null }), 'scelgo')];

/** Va alla risposta e ricorda il viaggio (al posto della posizione si ricorda la fermata, mai la posizione). */
function mostraRisposta(ctx, idDa, idA) {
  const S = ctx.busStato, quando = new Date();
  Object.assign(S, { da: idDa, a: idA, passo: 'risposta', cerca: '', tuttiPosti: false, gps: null, giorno: null, corsa: null, comune: idA.startsWith('comune:') ? idA : S.comune });
  const o = orarioDel(ctx.bus, oggiIso(quando)), da = luogo(ctx, o, idDa), a = luogo(ctx, o, idA);
  let ricorda = null;
  if (da && a && !a.arrivi) {
    const primo = idDa === 'qui' || idA === 'qui' ? unaVolta(ctx, quando, `${chiaveLuogo(da)}>${chiaveLuogo(a)}`, () => cercaViaggi(ctx.bus, da.punti, a.punti, quando)).viaggi[0] : null;
    const fissa = (id, f) => (id !== 'qui' ? id : f && `fermata:${f.id}`);
    ricorda = { da: fissa(idDa, primo?.tratti[0].da), a: fissa(idA, primo?.tratti.at(-1).a) };
  }
  if (ricorda?.da && ricorda.a) ctx.cambiaImpostazioni({ ultimoViaggioBus: ricorda }); else ctx.ridisegna();
  inCima();
}

const campoFisso = (ctx, etichetta, nome, passo) => {
  const scegli = passo === 'da' ? 'Scegli da dove parti' : 'Scegli dove andare';
  return h('button', { type: 'button', class: 'bus-campo', 'data-fuoco': `cambia-${passo}`, 'aria-label': nome ? `${etichetta}: ${nome}. Cambia` : scegli, onclick: () => vaiA(ctx, { passo }) },
  h('span', {}, h('small', {}, etichetta), h('b', {}, nome ?? scegli)), nome && h('em', {}, 'Cambia'));
};

/** Partenza e arrivo, sempre in alto: "Cambia" su ognuno e "Inverti" per il viaggio di ritorno. */
function tragitto(ctx, da, a) {
  return h('div', { class: 'bus-tragitto' }, h('div', { class: 'bus-campi' }, campoFisso(ctx, 'Parto da', da.nome, 'da'), campoFisso(ctx, 'Vado a', a.nome, 'dove')),
    h('button', { type: 'button', class: 'bus-inverti', 'data-fuoco': 'inverti', 'aria-label': 'Inverti partenza e arrivo', onclick: () => mostraRisposta(ctx, a.id, da.id) }, icona(SIMBOLI.inverti), 'Inverti'));
}

const portami = (f, treno, classe = '') => h('a', { class: `pulsante bus-portami ${classe}`.trim(), href: `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lon}&travelmode=walking`, target: '_blank', rel: 'noopener', 'aria-label': `Portami a ${f.nome}, su Google Maps` }, icona(SIMBOLI.piedi), treno ? 'Portami alla stazione' : 'Portami alla fermata');

const mezzo = (t) => (t.rete === 'treni' && t.linea === 'Treno' ? 'treno' : 'bus');
/** Da che parte della strada si aspetta (il bus si ferma sempre alla destra della sua marcia). */
const latoStrada = (f, rete) => (rete === 'treni' ? '' : f.capolinea ? 'Il bus parte da qui.' : f.lato ? `Aspetta dal lato della strada dove le auto vanno verso ${f.lato}.` : '');

/** Dove si prende il secondo mezzo: la stessa fermata, quella di fronte o un'altra vicina. */
function doveCambia(o, arrivo, t) {
  const m = metri(arrivo, t.da);
  if (arrivo.palo != null && arrivo.palo === t.da.palo) return mezzo(t) === 'treno' ? 'Resta in questa stazione.' : 'Resta a questa fermata.';
  if (mezzo(t) === 'treno') return `Vai ai binari della stazione${m >= 15 ? `, a circa ${distanza(m)}` : ''}.`;
  if (arrivo.id.startsWith('treno-')) return `Esci dalla stazione e vai alla fermata del bus: ${nomeChiaro(o, t.da.nome)}${m >= 15 ? `, a circa ${distanza(m)}` : ''}.`;
  const verso = arrivo.id === t.da.id ? (arrivo.palo == null ? 'Aspetta qui, o alla fermata di fronte' : 'Vai all\'altra fermata con lo stesso nome') : `Vai a: ${nomeChiaro(o, t.da.nome)}`;
  return `${verso}${arrivo.palo == null ? '' : m >= 15 ? `, a circa ${distanza(m)}` : ', qui vicino'}.`;
}

const ORDINALI = ['prima', 'seconda', 'terza', 'quarta', 'quinta', 'sesta', 'settima', 'ottava', 'nona', 'decima'];
/** Come accorgersi che è ora di scendere: qual è la fermata prima. */
const primaDiScendere = (o, t) => t.prima && `La fermata prima è ${nomeChiaro(o, t.prima)}: quando la passi, ${mezzo(t) === 'treno' ? 'preparati a scendere' : 'premi il pulsante per scendere'}.`;

/**
 * Le cose da fare, in ordine: [{ ora, titolo, nome (di fermata o posto, in evidenza), righe, consigli (solo nella guida), punto (sulla mappa), aPiedi }].
 * Valgono sia per l'elenco sia per la guida un passo alla volta.
 */
export function passiDa(o, a, v) {
  const passi = [];
  v.tratti.forEach((t, k) => {
    const prima = v.tratti[k - 1], treno = mezzo(t) === 'treno', posto = treno ? 'stazione' : 'fermata';
    if (!prima) passi.push({ ora: v.esci, titolo: v.piedi1 ? `Esci e cammina ${minuti(v.piedi1)}` : `Vai alla ${posto}`, nome: nomeChiaro(o, t.da.nome), righe: [], punto: t.da, aPiedi: true });
    else passi.push({ ora: prima.arriva, titolo: `Cambia: hai ${minuti(t.parte - prima.arriva)}`, righe: [doveCambia(o, prima.a, t)], punto: t.da });
    passi.push({ ora: t.parte, titolo: t.rete === 'treni' ? `Sali sul ${treno ? 'treno' : 'bus che sostituisce il treno'}` : ['Sali sul bus ', sigla(t.linea, t.colore)], nome: `Va verso ${nomeChiaro(o, t.verso)}`,
      righe: [latoStrada(t.da, t.rete)], consigli: treno ? ['Guarda il binario sul tabellone della stazione.'] : ['Quando il bus arriva, alza la mano per farlo fermare.', `Nel dubbio, di' all'autista dove devi scendere: ${nomeChiaro(o, t.a.nome)}.`], punto: t.da });
    passi.push({ ora: t.arriva, titolo: 'Scendi', nome: nomeChiaro(o, t.a.nome), righe: [`È la ${ORDINALI[t.fermate - 1] ?? `${t.fermate}ª`} fermata, dopo ${durata(t.arriva - t.parte)}.`], consigli: [primaDiScendere(o, t)], punto: t.a });
  });
  passi.push({ ora: v.arrivo, titolo: v.piedi2 ? `Cammina ${minuti(v.piedi2)} e sei arrivato` : 'Sei arrivato', nome: a.id === 'qui' ? 'Al punto di partenza' : a.nome, righe: [], punto: v.tratti.at(-1).a, fine: true });
  return passi;
}

const presso = (nome) => (/^Stazione /.test(nome) ? 'alla ' : /^(Via|Viale|Piazza|Largo|Corso) /.test(nome) ? 'in ' : /^A/.test(nome) ? 'ad ' : 'a ');
/** Il viaggio in una frase: cosa prendere, a che ora, dove si sale e dove si scende. */
const inBreve = (o, v) => h('p', { class: 'bus-breve' }, ...v.tratti.flatMap((t, k) => {
  const sale = nomeChiaro(o, t.da.nome), scende = nomeChiaro(o, t.a.nome);
  return [k ? ' Poi prendi il ' : 'Prendi il ', ...(t.rete === 'treni' ? [mezzo(t) === 'treno' ? 'treno' : 'bus che sostituisce il treno'] : ['bus ', sigla(t.linea, t.colore)]), ' delle ', h('b', {}, ora(t.parte)), ...(k && sale === nomeChiaro(o, v.tratti[k - 1].a.nome) ? [] : [` ${presso(sale)}`, h('b', {}, sale)]), `. Scendi ${presso(scende)}`, h('b', {}, scende), '.'];
}), v.piedi2 ? ` Poi cammini ${minuti(v.piedi2)}.` : null);

/** Tutti i passi in fila, ognuno con la sua ora. */
const elencoPassi = (passi) => h('ol', { class: 'bus-strada' }, ...passi.map((p) => h('li', { class: `bus-passo${p.fine ? ' fine' : ''}` }, h('span', { class: 'bus-ora' }, ora(p.ora)),
  h('div', { class: 'bus-corpo' }, h('b', {}, ...[p.titolo].flat()), p.nome && h('strong', {}, p.nome), ...p.righe.filter(Boolean).map((x) => h('span', {}, x))))));

/** Un passo alla volta, a tutta pagina: si va avanti quando il passo è fatto. Il viaggio resta quello scelto anche se intanto il bus è partito. */
function guida(ctx, o, quando) {
  const S = ctx.busStato, { v, giorno, da, a } = S.guida, passi = passiDa(o, a, v), k = Math.min(S.guida.k, passi.length - 1), p = passi[k];
  const attesa = giorno === oggiIso(quando) ? tra(p.ora - adessoAprilia(quando).minuti) : '';
  const vai = (n) => vaiA(ctx, { guida: { ...S.guida, k: n } });
  const chiudi = () => vaiA(ctx, { passo: 'risposta', guida: null });
  const io = k === 0 && da.id === 'qui' ? [{ ...da.punti[0], tipo: 'io' }] : [];
  const segno = { ...p.punto, nome: p.titolo === 'Scendi' ? 'Scendi qui' : p.fine ? 'Sei sceso qui' : 'Aspetta qui', scelto: true };
  return [indietro('Tutto il viaggio', chiudi),
    h('p', { class: 'bus-conta', role: 'status' }, `Passo ${k + 1} di ${passi.length}`, h('span', { 'aria-hidden': 'true' }, ...passi.map((_, n) => h('i', { class: n <= k ? 'si' : '' })))),
    h('section', { class: 'bus-risposta bus-guida' }, h('span', { class: 'bus-guida-ora' }, ora(p.ora), attesa && h('em', {}, attesa)), h('h1', {}, ...[p.titolo].flat()), p.nome && h('strong', {}, p.nome), ...[...p.righe, ...(p.consigli ?? [])].filter(Boolean).map((x) => h('p', {}, x))),
    !p.fine && miniMappa({ punti: [...io, segno], linee: io.map((x) => ({ piedi: true, punti: [x, p.punto] })), altezza: 200 }),
    p.aPiedi && portami(p.punto, mezzo(v.tratti[0]) === 'treno', 'secondario'),
    h('div', { class: 'bus-avanti' }, k > 0 && secondario('Indietro', () => vai(k - 1), 'prima'), h('button', { type: 'button', class: 'pulsante', 'data-fuoco': 'avanti', onclick: p.fine ? chiudi : () => vai(k + 1) }, p.fine ? 'Fine' : 'Fatto, avanti'))];
}

/** La mini mappa: dove si è e dove si aspetta. Aperta grande mostra tutto il viaggio. */
function mappaViaggio(o, da, a, v) {
  const t = v.tratti[0], sali = { ...t.da, nome: 'Aspetta qui', scelto: true };
  const io = da.id === 'qui' ? [{ ...da.punti[0], tipo: 'io' }] : [];
  const ultima = v.tratti.at(-1).a, casa = a.id === 'qui' ? [{ ...a.punti[0], tipo: 'io' }] : [];
  const piedi = [...io.map((p) => ({ piedi: true, punti: [p, t.da] })), ...casa.map((p) => ({ piedi: true, punti: [ultima, p] }))];
  return miniMappa({
    punti: [...io, sali], vedi: [...io, sali], linee: piedi.slice(0, io.length), voce: 'Apri la mappa grande con tutto il viaggio',
    grande: { punti: [...io, ...casa, { ...sali, nome: `Sali: ${nomeChiaro(o, t.da.nome)}` }, ...v.tratti.slice(1).map((x) => ({ ...x.da, nome: `Cambia: ${nomeChiaro(o, x.da.nome)}` })), { ...ultima, nome: `Scendi: ${nomeChiaro(o, ultima.nome)}` }], linee: [...v.tratti.map((x) => ({ punti: x.tappe, colore: x.colore })), ...piedi] }
  });
}

export const chiaveCorsa = (v) => `${v.tratti[0].linea}-${v.tratti[0].parte}-${v.tratti.length}`;
export const mezzi = (v) => h('span', { class: 'bus-mezzi' }, ...v.tratti.flatMap((t, k) => [k > 0 && h('i', {}, 'poi'), sigla(t.linea, t.colore)]));

/** Per un comune con più arrivi (Roma Termini, Laurentina...): un riquadro per ognuno. */
function modi(ctx, o, da, a, quando) {
  const oggi = oggiIso(quando);
  const elenco = unaVolta(ctx, quando, `modi ${chiaveLuogo(da)}>${a.id}`, () => modiPerArrivare(ctx.bus, da.punti, a.punti, quando));
  return [tragitto(ctx, da, a),
    elenco.length ? titolo(elenco.length > 1 ? `Dove, a ${a.nome}?` : 'Come arrivare') : h('p', { class: 'vuoto' }, 'Non trovo un viaggio nei prossimi giorni, nemmeno con un cambio.'),
    ...elenco.map(({ arrivo, giorno, viaggio: v }) => h('button', { type: 'button', class: 'bus-modo', 'data-fuoco': `modo-${arrivo.id}`, onclick: () => mostraRisposta(ctx, da.id, `fermata:${arrivo.id}`) },
      h('b', {}, nomeChiaro(o, arrivo.nome)), h('span', { class: 'bus-modo-ore' }, h('strong', {}, ora(v.tratti[0].parte)), h('span', {}, giorno !== oggi && `${quale(giorno, oggi)}, `, 'arrivi alle ', h('b', {}, ora(v.arrivo)))), h('span', { class: 'bus-modo-come' }, mezzi(v), h('small', {}, v.tratti.length > 1 ? 'un cambio' : 'senza cambi')))),
    ...avvisi(ctx, quando), ...chiusura(ctx, [...new Set(elenco.flatMap((m) => m.viaggio.tratti.map((t) => t.rete)))])];
}

/** I viaggi da mostrare: del giorno scelto in "Altri orari", altrimenti i prossimi. */
export function viaggiScelti(ctx, da, a, quando) {
  const S = ctx.busStato, oggi = oggiIso(quando), chiave = `${chiaveLuogo(da)}>${chiaveLuogo(a)}`;
  const prossimi = unaVolta(ctx, quando, chiave, () => cercaViaggi(ctx.bus, da.punti, a.punti, quando));
  if (!S.giorno || S.giorno === prossimi.giorno) return prossimi;
  const viaggi = unaVolta(ctx, quando, `${chiave} ${S.giorno}`, () => viaggiDel(ctx.bus, S.giorno, da.punti, a.punti, S.giorno === oggi ? adessoAprilia(quando).minuti : 0).filter((v) => v.arrivo - v.esci < prossimi.piedi));
  return { giorno: S.giorno, viaggi, piedi: prossimi.piedi };
}

/** Il viaggio di cui si parla: quello scelto in "Altri orari", altrimenti il primo. */
export const viaggioScelto = (ctx, viaggi) => viaggi.find((x) => chiaveCorsa(x) === ctx.busStato.corsa) ?? viaggi[0];

/** Tutti i passi del viaggio in una pagina. */
function tuttiPassi(ctx, o, quando) {
  const S = ctx.busStato, da = luogo(ctx, o, S.da), a = luogo(ctx, o, S.a), v = viaggioScelto(ctx, viaggiScelti(ctx, da, a, quando).viaggi);
  if (!v) return risposta(ctx, o, quando);
  return [indietro('Torna al viaggio', () => vaiA(ctx, { passo: 'risposta' })), titolo('Tutti i passi'), h('section', { class: 'bus-risposta' }, elencoPassi(passiDa(o, a, v))), portami(v.tratti[0].da, mezzo(v.tratti[0]) === 'treno', 'secondario')];
}

function risposta(ctx, o, quando) {
  const S = ctx.busStato, oggi = oggiIso(quando), da = luogo(ctx, o, S.da), a = luogo(ctx, o, S.a);
  if (a.arrivi) return modi(ctx, o, da, a, quando);
  const { giorno, viaggi, piedi } = viaggiScelti(ctx, da, a, quando);
  // da Roma Termini si torna alla scelta degli arrivi a Roma
  const comune = S.comune && metaDi(o, S.comune)?.fermate.includes(S.a.replace('fermata:', '')) ? metaDi(o, S.comune) : null;
  const pezzi = [comune?.arrivi && indietro(`Altri arrivi a ${comune.nome}`, () => mostraRisposta(ctx, S.da, S.comune)), tragitto(ctx, da, a)];
  if (piedi <= VICINO) pezzi.push(h('p', { class: 'bus-consiglio' }, piedi ? `È vicino: a piedi ci metti circa ${minuti(piedi)}.` : 'Sei già arrivato: è qui vicino.'));
  if (!viaggi.length) {
    if (piedi > VICINO) {
      const lontana = S.da === 'qui' ? fermataPiuVicina(o, da.punti) : 0;
      pezzi.push(h('p', { class: 'vuoto' }, lontana > 1500 ? `Qui vicino non ci sono fermate: la più vicina è a ${distanza(lontana)}. Scegli un altro punto di partenza.` : `Non trovo un bus o un treno comodo nei prossimi giorni.${piedi <= 45 ? ` A piedi ci vogliono circa ${minuti(piedi)}.` : ''}`));
    }
    return pezzi;
  }
  const v = viaggioScelto(ctx, viaggi), t = v.tratti[0];
  const attesa = giorno === oggi ? tra(v.esci - adessoAprilia(quando).minuti) : '';
  const esci = v.piedi1 > 0 ? 'esci alle' : `${mezzo(t) === 'treno' ? 'il treno parte' : 'il bus passa'} alle`;
  const inizio = giorno === oggi ? esci : `${quale(giorno, oggi)} ${esci}`;
  if (giorno !== oggi && !S.giorno) pezzi.push(h('p', { class: 'bus-avviso' }, h('b', {}, 'Per oggi non c\'è più niente. '), `Questo è il primo viaggio di ${quale(giorno, oggi)}.`));
  pezzi.push(
    h('section', { class: 'bus-risposta bus-grande' }, h('small', {}, inizio.charAt(0).toUpperCase() + inizio.slice(1)), h('span', {}, ora(v.esci)), h('em', {}, attesa, attesa && h('br'), h('small', {}, `Arrivi alle ${ora(v.arrivo)}`))),
    h('section', { class: 'bus-risposta' }, inBreve(o, v)),
    mappaViaggio(o, da, a, v),
    h('button', { type: 'button', class: 'pulsante bus-portami', 'data-fuoco': 'guida', onclick: () => vaiA(ctx, { passo: 'guida', guida: { v, giorno, da, a, k: 0 } }) }, 'Inizia: guidami passo passo'),
    h('div', { class: 'bus-griglia' }, secondario('Tutti i passi', () => vaiA(ctx, { passo: 'passi' }), 'passi'), secondario('Altri orari', () => vaiA(ctx, { passo: 'orari', giorno }), 'orari')));
  if (giorno === oggi) {
    const ritorno = unaVolta(ctx, quando, `ritorno ${chiaveLuogo(da)}>${chiaveLuogo(a)} ${v.arrivo}`, () => viaggiDel(ctx.bus, giorno, a.punti, da.punti, v.arrivo).at(-1));
    pezzi.push(h('p', { class: ritorno ? 'bus-verso' : 'bus-avviso' }, ritorno ? `Per tornare oggi, l'ultimo parte alle ${ora(ritorno.tratti[0].parte)}.` : 'Attenzione: dopo questo viaggio oggi non c\'è più niente per tornare.'));
  }
  return [...pezzi, ...avvisi(ctx, quando), ...chiusura(ctx, v.tratti.map((x) => x.rete))];
}

/** I prossimi sette giorni da scegliere. */
const scegliGiorno = (ctx, scelto, oggi) => h('div', { class: 'bus-pills', role: 'group', 'aria-label': 'Giorno' }, ...Array.from({ length: 7 }, (_, k) => piuGiorni(oggi, k)).filter((g) => orarioDel(ctx.bus, g)).map((g, k) => h('button', { type: 'button', class: 'bus-pill', 'aria-pressed': String(g === scelto), 'data-fuoco': `giorno-${g}`, onclick: () => cambia(ctx, { giorno: g }) }, k === 0 ? 'Oggi' : k === 1 ? 'Domani' : giornoCorto(g))));

function altriOrari(ctx, o, quando) {
  const S = ctx.busStato, oggi = oggiIso(quando), da = luogo(ctx, o, S.da), a = luogo(ctx, o, S.a);
  const { giorno, viaggi } = viaggiScelti(ctx, da, a, quando);
  return [indietro('Torna al viaggio', () => vaiA(ctx, { passo: 'risposta' })), h('p', { class: 'bus-verso' }, 'Da ', h('b', {}, da.nome), ' a ', h('b', {}, a.nome)), titolo('Quando vuoi partire?'),
    scegliGiorno(ctx, giorno, oggi),
    viaggi.length ? h('div', { class: 'bus-gruppo' }, ...viaggi.map((v) => h('button', { type: 'button', class: 'bus-riga bus-corsa', 'data-fuoco': `corsa-${chiaveCorsa(v)}`, onclick: () => vaiA(ctx, { passo: 'risposta', corsa: chiaveCorsa(v) }) },
      h('strong', {}, ora(v.tratti[0].parte)), h('span', { class: 'bus-testi' }, mezzi(v), h('small', {}, `Arrivi alle ${ora(v.arrivo)}${v.tratti.length > 1 ? ', un cambio' : ''}`)), h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'))))
      : h('p', { class: 'vuoto' }, 'In questo giorno non c\'è nessun viaggio.')];
}

// ---------- Fermate ----------

function fermate(ctx, o, quando) {
  const S = ctx.busStato, oggi = oggiIso(quando);
  if (!S.posizione && S.gps === null) trovaPosizione(ctx, () => { if (ctx.vista === 'bus') ctx.ridisegna(); });
  const scegli = (id) => vaiA(ctx, { fermata: id, tuttoIlGiorno: false, giorno: null });
  if (S.fermata) return unaFermata(ctx, o, quando);
  const vicine = S.posizione ? fermateVicine(o, oggi, S.posizione, 6) : [];
  const lista = h('div', { class: 'bus-lista' });
  const sotto = [];
  if (S.posizione && !(vicine[0]?.metri < 3000)) sotto.push(h('p', { class: 'bus-avviso' }, 'Qui vicino non ci sono fermate di Aprilia. Cercane una per nome.'));
  else if (vicine.length) {
    const io = { ...S.posizione, tipo: 'io' }, punti = [io, ...vicine.map((f, k) => ({ ...f, nome: String(k + 1), azione: () => scegli(f.id) }))];
    sotto.push(miniMappa({ punti, vedi: punti.slice(0, 4), altezza: 230, voce: 'Apri la mappa grande con le fermate', grande: { punti: [io, ...vicine.map((f) => ({ ...f, nome: nomeChiaro(o, f.nome), azione: () => scegli(f.id) }))] } }),
      ...vicine.map((f, k) => h('button', { type: 'button', class: 'bus-riga', 'data-fuoco': `fermata-${f.id}`, onclick: () => scegli(f.id) }, h('span', { class: 'bus-numero', 'aria-hidden': 'true' }, String(k + 1)),
        h('span', { class: 'bus-testi' }, h('b', {}, nomeChiaro(o, f.nome)), h('small', {}, f.metri < 40 ? 'Sei qui' : `${minuti(minutiAPiedi(f.metri))} a piedi`), h('span', { class: 'bus-mezzi' }, ...f.linee.map((l) => sigla(l.id, l.colore)))), h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'))));
  } else sotto.push(S.gps === 'cerco' ? h('p', { class: 'nota' }, 'Cerco dove sei…') : h('p', { class: 'bus-avviso', role: 'alert' }, S.gps), S.gps !== 'cerco' && secondario('Riprova con la posizione', () => cambia(ctx, { gps: null })));
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { S.cerca = ''; campo.value = ''; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca una fermata', 'aria-label': 'Cerca una fermata', autocomplete: 'off', value: S.cerca, oninput: (e) => { S.cerca = e.target.value; mostra(); } });
  const mostra = () => {
    x.hidden = !S.cerca;
    const q = S.cerca.trim();
    if (!q) return lista.replaceChildren(...sotto.filter(Boolean));
    const trovate = cercaFermate(o, q).filter((f) => f.qui);
    lista.replaceChildren(trovate.length ? h('div', { class: 'bus-gruppo' }, ...trovate.map((p) => riga({ nome: p.nome, azione: () => scegli(p.id) }))) : h('p', { class: 'vuoto' }, `Non trovo nessuna fermata di Aprilia con "${q}".`));
  };
  mostra();
  return [titolo('Fermate vicino a te'), h('div', { class: 'cerca-box' }, lente(), campo, x), ...avvisi(ctx, quando), lista];
}

function unaFermata(ctx, oggiOrario, quando) {
  const S = ctx.busStato, oggi = oggiIso(quando), giorno = S.tuttoIlGiorno && S.giorno ? S.giorno : oggi;
  const o = orarioDel(ctx.bus, giorno) ?? oggiOrario, f = fermata(o, S.fermata) ?? fermata(oggiOrario, S.fermata);
  const torna = indietro('Tutte le fermate', () => vaiA(ctx, { fermata: null, tuttoIlGiorno: false, giorno: null }));
  if (!f) return [torna, h('p', { class: 'vuoto' }, 'Questa fermata non c\'è più negli orari.')];
  const voci = fermata(o, S.fermata) ? passaggiDa(o, giorno, stessoPosto(o, f.i)) : [];
  const adesso = giorno === oggi ? adessoAprilia(quando).minuti : -1;
  const testa = (v) => [sigla(v.linea, v.colore), h('span', { class: 'bus-testi' }, h('b', {}, `Per ${nomeChiaro(o, v.verso)}`), v.lato && h('small', {}, `Dal lato verso ${v.lato}`))];
  const lontana = S.posizione ? metri(S.posizione, f) : null;
  const pezzi = [torna, titolo(nomeChiaro(o, f.nome)), lontana != null && lontana < 5000 && h('p', { class: 'bus-verso' }, lontana < 40 ? 'Sei qui' : `A ${minuti(minutiAPiedi(lontana))} a piedi`)];
  if (S.tuttoIlGiorno) {
    pezzi.push(scegliGiorno(ctx, giorno, oggi), ...(voci.length ? voci.map((v) => h('section', { class: 'bus-tabella' }, h('div', { class: 'bus-passaggio' }, ...testa(v)),
      ...PARTI_DEL_GIORNO.map(([nome, da, a]) => [nome, v.orari.filter((m) => m >= da && m < a)]).filter(([, m]) => m.length).map(([nome, m]) => h('div', { class: 'bus-fascia' }, h('b', {}, nome), h('div', {}, ...m.map((x) => h('span', { class: `bus-t${x < adesso ? ' andato' : ''}` }, ora(x)))))))) : [h('p', { class: 'vuoto' }, 'In questo giorno qui non passa niente.')]),
      secondario('Mostra solo i prossimi', () => vaiA(ctx, { tuttoIlGiorno: false, giorno: null })));
  } else {
    const prossimi = voci.map((v) => ({ ...v, orari: v.orari.filter((m) => m >= adesso) })).filter((v) => v.orari.length).sort((x, y) => x.orari[0] - y.orari[0]);
    pezzi.push(prossimi.length ? h('section', { class: 'bus-tabella' }, ...prossimi.map((v) => h('div', { class: 'bus-passaggio' }, ...testa(v), h('span', { class: 'bus-quando' }, h('strong', {}, ora(v.orari[0])), h('small', {}, v.orari[0] - adesso < 60 ? tra(v.orari[0] - adesso) : v.orari[1] != null ? `poi ${ora(v.orari[1])}` : 'poi basta'))))) : h('p', { class: 'vuoto' }, 'Per oggi qui non passa più niente.'),
      secondario('Tutti gli orari', () => vaiA(ctx, { tuttoIlGiorno: true, giorno: oggi }), 'tutti'), portami(f, f.id.startsWith('treno-')));
  }
  return [...pezzi, ...chiusura(ctx, [...new Set(voci.map((v) => v.rete))])];
}

// ---------- pagina ----------

export function vistaBus(ctx) {
  testaBus(ctx);
  const quando = new Date();
  const o = orarioDel(ctx.bus, oggiIso(quando));
  if (!o) {
    return [
      h('p', { class: 'vuoto' }, ctx.bus === undefined ? 'Carico gli orari…' : 'Gli orari non sono disponibili in questo momento. Li trovi sui siti di chi gestisce bus e treni.'),
      ...Object.keys(RITARDI).map((r) => linkRitardi(ctx, r))
    ];
  }
  const S = ctx.busStato;
  if (!['dove', 'da', 'cerco'].includes(S.passo) && !luogo(ctx, o, S.a)) S.passo = 'dove'; // un orario nuovo può non avere più quel posto
  if (['risposta', 'orari', 'passi'].includes(S.passo) && !luogo(ctx, o, S.da)) S.passo = 'da';
  const corpo = ctx.busStrumento === 'fermate' ? fermate(ctx, o, quando)
    : S.passo === 'cerco' ? cerco(ctx) : S.passo === 'da' ? scelta(ctx, o, quando, 'da') : S.passo === 'passi' ? tuttiPassi(ctx, o, quando) : S.passo === 'guida' && S.guida ? guida(ctx, o, quando) : S.passo === 'orari' ? altriOrari(ctx, o, quando) : S.passo === 'risposta' ? risposta(ctx, o, quando) : scelta(ctx, o, quando, 'a');
  const viste = h('div', { class: 'segmenti larghi viste-pagina', role: 'group', 'aria-label': 'Che cosa vedere' },
    ...[['viaggio', 'Viaggio'], ['fermate', 'Fermate']].map(([id, nome]) => h('button', { type: 'button', 'data-fuoco': `bus-vista-${id}`, 'aria-pressed': String(ctx.busStrumento === id), onclick: () => ctx.mostraBus(id) }, nome)));
  return [h('div', { class: 'bus-pagina' }, viste, ...corpo.filter(Boolean))];
}

/** Indietro del telefono: un passo alla volta. Dice se c'era qualcosa da chiudere. */
export function indietroBus(ctx) {
  const S = ctx.busStato;
  if (S.cerca) vaiA(ctx, {});
  else if (ctx.busStrumento === 'fermate') { if (S.tuttoIlGiorno) vaiA(ctx, { tuttoIlGiorno: false, giorno: null }); else if (S.fermata) vaiA(ctx, { fermata: null }); else return false; }
  else if (S.passo === 'guida' && S.guida?.k) vaiA(ctx, { guida: { ...S.guida, k: S.guida.k - 1 } });
  else if (['orari', 'passi', 'guida'].includes(S.passo) || (S.da && S.a && ['dove', 'da'].includes(S.passo))) vaiA(ctx, { passo: 'risposta' });
  else if (S.passo !== 'dove' || S.da) vaiA(ctx, { passo: 'dove', a: null, da: null, comune: null, gps: null });
  else return false;
  return true;
}

/** Per la card del menù: l'ultimo viaggio con il prossimo mezzo. undefined = orari non disponibili, null = nessun viaggio ancora. */
export function riassuntoBus(ctx, quando = new Date()) {
  const o = orarioDel(ctx.bus, oggiIso(quando));
  return o ? ultimoViaggio(ctx, o, quando) : undefined;
}
