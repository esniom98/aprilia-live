// Menù iniziale: il meteo sul cielo, la foto grande delle notizie e le card a colori pieni con un simbolo grande nell'angolo.
// Il simbolo ha sempre uno spazio tutto suo (stile.css): non può mai finire sopra le scritte, su nessuno schermo.
// Meglio niente che un dato sbagliato: un dettaglio compare solo se ha dati veri e recenti; senza dati la scheda resta, con una frase semplice.
import { h, icona, collegamento } from './dom.js';
import { indirizzo } from './indirizzi.js';
import { descrizioneMeteo, meteoValido, frasePerLettore } from './meteo.js';
import { turniAdesso, orarioTurno, adessoAprilia } from './farmacie.js';
import { croceFarmacia } from './viste-farmacie.js';
import { rifiutiValidi, oggiIso, piuGiorni, tipoDelGiorno, NOMI, dataEstesa } from './rifiuti.js';
import { BIDONE, tessera } from './viste-rifiuti.js';
import { tempoFa, urlSicuro, fotoDaProvare } from './logica.js';
import { CANDELA } from './viste-necrologi.js';
import { CORNETTA } from './viste-numeri.js';
import { URNA } from './viste-elezioni.js';
import { elezioniVisibili, frasiCard } from './elezioni.js';
import { AUTOBUS, riassuntoBus, sigla } from './viste-bus.js';
import { tra, ora } from './bus.js';
import { necrologiValidi, riassuntoNecrologi } from './necrologi.js';
import { carburantiRecenti, classifica, tipoValido, nomeTipo, euro } from './carburanti.js';
import { POMPA } from './viste-carburanti.js';
import { bannerInstalla } from './viste-installa.js';

const ICONE_MENU = {
  notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  rifiuti: BIDONE,
  necrologi: CANDELA,
  numeri: CORNETTA,
  carburanti: POMPA,
  bus: AUTOBUS
};

/** "Lunedì 21 dicembre 2026" (data di oggi in Italia). */
export function dataDiOggi(quando) {
  const oggi = oggiIso(quando), t = `${dataEstesa(oggi)} ${oggi.slice(0, 4)}`;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Foto di sfondo della notizia: se non si carica prova le altre dello stesso gruppo; senza foto resta il fondo colorato.
function foto(lista = []) {
  if (!lista.length) return null;
  let i = 0;
  return h('img', { src: lista[0], alt: '', decoding: 'async', referrerpolicy: 'strict-origin-when-cross-origin', draggable: 'false',
    onerror: (e) => { if (++i < lista.length) e.target.src = lista[i]; else e.target.remove(); } });
}

// Le foto si scaricano solo quando servono: quella che si vede e la prossima (una foto di giornale può pesare centinaia di KB).
// Le ultime notizie a scorrimento: cambiano da sole ogni 6 secondi spostandosi verso sinistra; i pallini permettono di sceglierle.
const SECONDI_NOTIZIA = 6;
let notiziaCorrente = 0;
let timerNotizie = null;
function carosello(ctx, voci) {
  const n = voci.length;
  const riduci = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slide = (x, copia) => h('button', { type: 'button', class: 'menu-notizia', tabindex: '-1', 'aria-hidden': copia ? 'true' : null, onclick: () => ctx.apri({ link: x.link }) },
    h('span', { class: 'testi' }, x.meta && h('span', { class: 'meta' }, x.meta), h('span', { class: 'titolo' }, x.titolo)));
  const track = h('div', { class: 'menu-track' }, ...voci.map((x) => slide(x, false)), slide(voci[0], true)); // la copia della prima chiude il giro senza salti
  const caricate = new Set();
  const carica = (i) => {
    const k = (i + n + 1) % (n + 1); // le posizioni sono n + 1: l'ultima è la copia della prima
    if (caricate.has(k)) return;
    caricate.add(k);
    const img = foto(voci[k % n].foto);
    if (img) track.children[k].prepend(img);
  };
  const pallini = voci.map((_, i) => h('button', { type: 'button', class: 'menu-pallino', 'aria-label': `Notizia ${i + 1} di ${n}`, onclick: () => { mostra(i); riparti(); } }));
  const mostra = (i, anima = true) => {
    track.style.transition = anima && !riduci ? '' : 'none';
    track.style.transform = `translateX(${-100 * i}%)`;
    notiziaCorrente = i % n;
    carica(i);
    if (i < n) carica(i + 1);
    pallini.forEach((p, k) => { p.classList.toggle('attivo', k === notiziaCorrente); if (k === notiziaCorrente) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
    [...track.children].forEach((el, k) => { el.tabIndex = k === notiziaCorrente ? 0 : -1; });
  };
  track.addEventListener('transitionend', () => { if (track.style.transform === `translateX(${-100 * n}%)`) { mostra(0, false); } });
  const riparti = () => {
    clearInterval(timerNotizie);
    if (riduci) return;
    timerNotizie = setInterval(() => {
      if (!track.isConnected) { clearInterval(timerNotizie); return; } // il menù non c'è più
      if (document.hidden) return;
      mostra(notiziaCorrente + 1);
    }, SECONDI_NOTIZIA * 1000);
  };
  // scorrimento con il dito: a sinistra = notizia dopo, a destra = notizia prima (il giro è continuo nei due sensi)
  const vaiA = (i) => {
    if (i < 0) { mostra(n, false); void track.offsetWidth; mostra(n - 1); } // da prima a ultima: si parte dalla copia e si scorre indietro
    else mostra(i);
  };
  const finestra = h('div', { class: 'menu-finestra' }, track);
  let inizio = null, trascinato = false;
  finestra.addEventListener('pointerdown', (e) => { inizio = { x: e.clientX, y: e.clientY, i: notiziaCorrente, largo: finestra.clientWidth || 1 }; trascinato = false; if (notiziaCorrente > 0) carica(notiziaCorrente - 1); });
  finestra.addEventListener('pointermove', (e) => {
    if (!inizio) return;
    const dx = e.clientX - inizio.x;
    if (!trascinato && (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - inizio.y))) return; // un gesto verticale lascia scorrere la pagina
    if (!trascinato) { trascinato = true; clearInterval(timerNotizie); try { finestra.setPointerCapture(e.pointerId); } catch { /* ok */ } }
    track.style.transition = 'none';
    track.style.transform = `translateX(calc(${-100 * inizio.i}% + ${dx}px))`;
  });
  const fine = (e) => {
    if (!inizio) return;
    const dx = e.clientX - inizio.x, { i, largo } = inizio;
    inizio = null;
    if (!trascinato) return;
    void track.offsetWidth;
    if (dx < -largo * 0.2) vaiA(i + 1); else if (dx > largo * 0.2) vaiA(i - 1); else vaiA(i);
    riparti();
  };
  finestra.addEventListener('pointerup', fine);
  finestra.addEventListener('pointercancel', fine);
  finestra.addEventListener('click', (e) => { if (trascinato) { e.stopPropagation(); e.preventDefault(); trascinato = false; } }, true); // dopo un trascinamento non si apre l'articolo
  mostra(notiziaCorrente < n ? notiziaCorrente : 0, false);
  riparti();
  return h('div', { class: 'menu-notizie', role: 'group', 'aria-roledescription': 'carosello', 'aria-label': 'Ultime notizie' },
    finestra, h('div', { class: 'menu-pallini' }, ...pallini));
}

/** Cosa c'è scritto nelle schede (voce = frase per il lettore di schermo). */
export function schedeMenu(ctx, quando = new Date()) {
  const oggi = oggiIso(quando);
  // Notizie: le ultime sei (quelle della striscia Ultim'ora) a scorrimento, con sei pallini per sceglierle
  const storie = (ctx.dati.storie ?? []).filter((s) => s.localita !== 'altro');
  const nomiCategorie = ctx.dati.categorie?.nomi ?? {};
  const u = ctx.dati.ultimora;
  const daUltimaOra = (u?.elenco?.length ? u.elenco : u?.titolo ? [u] : []).filter((x) => x.titolo && x.link);
  const storiaDi = (x) => (x.storiaId ? storie.find((st) => st.id === x.storiaId) : null) ?? storie.find((st) => st.link === x.link) ?? x;
  const ultime = (daUltimaOra.length ? daUltimaOra : storie.filter((x) => x.titolo && x.link)).slice(0, 6).map((x) => ({
    foto: fotoDaProvare(storiaDi(x)).map(urlSicuro).filter(Boolean),
    titolo: x.titolo.replace(/^Aprilia\s*[-–]\s*/i, ''), link: x.link,
    meta: [nomiCategorie[x.categoria ?? storie.find((st) => st.id === x.storiaId)?.categoria], x.data && tempoFa(x.data, quando.getTime())].filter(Boolean).join(' · ')
  }));
  const notizie = {
    voci: ultime,
    voce: ultime.length ? `Notizie: ultime ${ultime.length}, la prima: ${ultime[0].titolo}.` : 'Le notizie di Aprilia'
  };

  // Meteo: gradi e tempo di adesso, massima e minima, pioggia, vento (sta in alto, sul cielo)
  const meteo = { gradi: null, testo: 'Previsioni di Aprilia', dettagli: '', simbolo: '🌡️', voce: 'Meteo: previsioni di Aprilia' };
  const m = ctx.meteo;
  if (meteoValido(m, quando.getTime())) {
    const d = descrizioneMeteo(m.adesso.codice, m.adesso.giorno);
    const g = m.giorni?.find((x) => x.data === oggi);
    meteo.gradi = `${m.adesso.temp}°`;
    meteo.testo = d.testo;
    meteo.simbolo = d.simbolo;
    meteo.dettagli = [g && `↑${g.max}° ↓${g.min}°`, g && typeof g.pioggia === 'number' && `Pioggia ${g.pioggia}%`, typeof m.adesso.vento === 'number' && `Vento ${m.adesso.vento} km/h`].filter(Boolean).join(' · ');
    meteo.voce = frasePerLettore(m);
  }

  // Farmacie: la farmacia di turno e quando (indirizzo e telefono stanno nella pagina Farmacie)
  const farmacie = { nome: 'Farmacie', evidenza: 'Orari e farmacia di turno', sotto: '', voce: 'Farmacie: orari e farmacia di turno' };
  const t = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando);
  const f0 = t.ora[0];
  if (f0) {
    const nomi = t.ora.map((x) => x.f?.nome ?? x.nome);
    const orario = t.ora.length === 1 ? orarioTurno(f0.turno) : '';
    farmacie.nome = 'Farmacia di turno';
    farmacie.evidenza = nomi.join(' · ');
    farmacie.sotto = t.titolo ? t.titolo.charAt(0).toUpperCase() + t.titolo.slice(1).toLowerCase() : orario;
    farmacie.voce = `Farmacia di turno: ${nomi.join(', ')}`;
  }

  // Rifiuti: oggi e domani nella zona scelta; senza zona un invito a sceglierla
  const zona = ctx.impostazioni.zonaRifiuti;
  const rifiuti = { nome: zona ? `Rifiuti · Zona ${zona}` : 'Rifiuti', giorni: [] };
  const voci = [];
  if (zona && rifiutiValidi(ctx.rifiuti)) {
    for (const [quandoTesto, data] of [['Oggi', oggi], ['Domani', piuGiorni(oggi, 1)]]) {
      const tp = tipoDelGiorno(ctx.rifiuti, zona, data);
      if (tp == null) continue;
      const nome = tp === '-' ? 'Nessuna raccolta' : NOMI[tp];
      rifiuti.giorni.push({ tipo: tp, quando: quandoTesto, nome });
      voci.push(`${quandoTesto.toLowerCase()} ${nome.toLowerCase()}`);
    }
  }
  rifiuti.evidenza = zona ? 'Giorni di raccolta' : 'Scegli la tua zona';
  rifiuti.voce = voci.length ? `Rifiuti, zona ${zona}: ${voci.join(', ')}` : zona ? 'Rifiuti: giorni di raccolta' : 'Rifiuti: scegli la tua zona';

  // Trasporti: il prossimo mezzo dell'ultimo viaggio cercato (orari programmati); la prima volta l'invito "Dove vuoi andare?"
  const ub = riassuntoBus(ctx, quando);
  const bus = { nome: 'Trasporti', evidenza: 'Dove vuoi andare?', sotto: 'Bus, Cotral e treni' };
  if (ub?.prossimo && !ub.r.traGiorni) {
    const t = ub.prossimo.tratti[0], attesa = tra(t.parte - adessoAprilia(quando).minuti);
    bus.evidenza = [sigla(t.linea, t.colore), h('b', {}, ora(t.parte))];
    bus.sotto = [`Per ${ub.a.nome}`, attesa].filter(Boolean).join(' · ');
    bus.voce = `Trasporti per ${ub.a.nome}: ${t.linea} da ${t.da.nome} alle ${ora(t.parte)}${attesa ? `, ${attesa}` : ''}`;
  } else if (ub) {
    bus.evidenza = 'Per oggi non c\'è più niente';
    bus.voce = `Trasporti per ${ub.a.nome}: per oggi non c'è più niente`;
  } else {
    if (ub === undefined) bus.evidenza = 'Viaggi e orari';
    bus.voce = ub === null ? 'Trasporti: dove vuoi andare?' : 'Trasporti: viaggi e orari';
  }

  // Necrologi: solo quanti funerali ci sono (niente nomi nel menù); senza dati, un invito semplice
  const r = necrologiValidi(ctx.necrologi) ? riassuntoNecrologi(ctx.necrologi, oggi, adessoAprilia(quando).minuti) : null;
  const frase = !r || !r.totale ? 'Annunci e funerali' : r.oggi > 0 ? (r.oggi === 1 ? '1 funerale oggi' : `${r.oggi} funerali oggi`) : r.prossime > 0 ? (r.prossime === 1 ? '1 funerale nei prossimi giorni' : `${r.prossime} funerali nei prossimi giorni`) : 'Annunci degli ultimi giorni';
  const necrologi = { nome: 'Necrologi', evidenza: frase, voce: `Necrologi: ${frase}` };

  // Numeri utili: sempre uguali, niente dati da aspettare
  const numeri = { nome: 'Numeri utili', evidenza: '112 e altri', voce: 'Numeri utili: 112, guardia medica e altri' };

  // Carburanti: il prezzo più basso di oggi per il carburante scelto; senza dati recenti solo l'invito
  const tipo = tipoValido(ctx.impostazioni.carburante);
  const min = carburantiRecenti(ctx.carburanti, oggi) ? classifica(ctx.carburanti, tipo)[0] : null;
  const carburanti = { nome: 'Carburanti', evidenza: min ? `da ${euro(min.prezzo)} €` : 'Prezzi', sotto: min ? nomeTipo(tipo) : '',
    voce: min ? `Carburanti: ${nomeTipo(tipo)} da ${euro(min.prezzo)} euro, ${min.nome}, ${min.indirizzo}` : 'Carburanti: i prezzi di Aprilia' };

  return { notizie, meteo, farmacie, rifiuti, bus, necrologi, numeri, carburanti };
}

// Card speciale delle elezioni, in cima finché la sezione è accesa: la scheda entra nell'urna e le frasi si alternano.
// Con "meno animazioni" sta ferma (stile.css). Niente foto: nessun candidato in evidenza.
export function cardElezioni(ctx) {
  const frasi = frasiCard(ctx.elezioni);
  return h('button', { type: 'button', class: 'spec', 'data-vista': 'elezioni', 'aria-label': `Elezioni 2027. ${frasi[0]}. ${frasi[2]}`, onclick: () => ctx.vai('elezioni') },
    h('span', { class: 'spec-ic', 'aria-hidden': 'true' }, h('span', { class: 'spec-fessura' }, h('span', { class: 'spec-voto' }, '✓')), icona('M4 12h16v9H4zM8 16.5h8')),
    h('span', { class: 'spec-t', 'aria-hidden': 'true' }, h('strong', {}, 'Elezioni 2027'), h('span', { class: 'spec-gira' }, ...frasi.map((f) => h('i', {}, f)))),
    h('span', { class: 'spec-v', 'aria-hidden': 'true' }, '›'));
}

// Il simbolo grande di una card: sta in uno spazio tutto suo, sotto o accanto alle scritte.
const segno = (id) => h('span', { class: 'menu-segno', 'aria-hidden': 'true' }, id === 'farmacie' ? croceFarmacia() : icona(ICONE_MENU[id]));

export function vistaMenu(ctx) {
  const [giorno, ...data] = dataDiOggi(new Date()).split(' ');
  ctx.testaFarmacie([h('span', { class: 'menu-data' }, h('span', {}, `${giorno} `), h('span', {}, data.join(' ')))]);
  const s = schedeMenu(ctx);
  const tasto = (vista, classe, voce, ...figli) => collegamento(indirizzo(vista), { class: classe, 'data-vista': vista, 'aria-label': voce }, () => ctx.vai(vista), ...figli);
  const card = (id, forma, voce, ...testi) => tasto(id, `menu-card ${forma}`, voce,
    h('span', { class: 'menu-testi', 'aria-hidden': 'true' }, ...testi), segno(id));
  const nome = (v) => h('span', { class: 'menu-nome' }, v);
  const evidenza = (v) => h('strong', {}, ...[v].flat());
  const sotto = (v) => v && h('span', { class: 'menu-sotto' }, v);
  const semplice = (id, forma, x) => card(id, forma, `${x.nome}. ${x.voce}`, nome(x.nome), evidenza(x.evidenza), sotto(x.sotto));

  // Meteo in una fascia sola: simbolo, gradi e, subito accanto, tempo e dettagli (niente vuoti)
  const cielo = tasto('oggi', 'menu-cielo', `Meteo. ${s.meteo.voce}`,
    h('span', { class: 'menu-sole', 'aria-hidden': 'true' }, s.meteo.simbolo),
    s.meteo.gradi && h('span', { class: 'menu-gradi', 'aria-hidden': 'true' }, s.meteo.gradi),
    h('span', { class: 'menu-testi', 'aria-hidden': 'true' }, h('strong', {}, s.meteo.testo), sotto(s.meteo.dettagli)));

  // Notizie: la foto grande apre la notizia; la barra sotto, larga quanto la foto, apre la sezione
  const tutteNotizie = tasto('home', 'menu-tutte', 'Tutte le notizie: apri la sezione',
    h('span', {}, 'Tutte le notizie'), h('span', { 'aria-hidden': 'true' }, '›'));
  const notizie = h('div', { class: `menu-foto${s.notizie.voci.length ? '' : ' vuota'}` },
    s.notizie.voci.length ? carosello(ctx, s.notizie.voci) : tasto('home', 'menu-notizia', s.notizie.voce, h('span', { class: 'testi' }, h('span', { class: 'titolo' }, 'Le notizie di Aprilia'))),
    tutteNotizie);

  const rifiuti = card('rifiuti', 'larga', `Rifiuti. ${s.rifiuti.voce}`, nome(s.rifiuti.nome),
    s.rifiuti.giorni.length
      ? h('span', { class: 'menu-giorni' }, ...s.rifiuti.giorni.map((g) => h('span', { class: 'menu-giorno' }, tessera(g.tipo), h('span', {}, h('span', { class: 'menu-sotto' }, g.quando), h('strong', {}, g.nome)))))
      : evidenza(s.rifiuti.evidenza));

  const elezioni = elezioniVisibili(ctx.elezioni);
  return [h('div', { class: 'menu-schede' }, bannerInstalla(ctx), cielo, elezioni && cardElezioni(ctx), notizie,
    h('div', { class: 'menu-coppia alta' }, semplice('farmacie', 'alta', s.farmacie), semplice('bus', 'alta', s.bus)),
    rifiuti,
    h('div', { class: 'menu-coppia tre' }, semplice('necrologi', 'larga', s.necrologi), semplice('numeri', 'larga', s.numeri), semplice('carburanti', 'larga', s.carburanti)))];
}
