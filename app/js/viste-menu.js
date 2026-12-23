// Menù iniziale: una scheda per sezione (Notizie, Meteo, Farmacie, Rifiuti), ognuna con le informazioni del giorno dentro.
// Meglio niente che un dato sbagliato: un dettaglio compare solo se ha dati veri e recenti; senza dati la scheda resta, con una frase semplice.
import { h, icona } from './dom.js';
import { descrizioneMeteo, meteoValido, frasePerLettore } from './meteo.js';
import { turniAdesso, orarioTurno, adessoAprilia } from './farmacie.js';
import { croceFarmacia } from './viste-farmacie.js';
import { rifiutiValidi, oggiIso, piuGiorni, tipoDelGiorno, NOMI, dataEstesa } from './rifiuti.js';
import { BIDONE, tessera } from './viste-rifiuti.js';
import { tempoFa } from './logica.js';
import { CANDELA } from './viste-necrologi.js';
import { CORNETTA } from './viste-numeri.js';
import { URNA } from './viste-elezioni.js';
import { elezioniVisibili, frasiCard } from './elezioni.js';
import { AUTOBUS, riassuntoBus, sigla } from './viste-bus.js';
import { tra, ora } from './bus.js';
import { necrologiValidi, riassuntoNecrologi } from './necrologi.js';

const ICONE_MENU = {
  notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  rifiuti: BIDONE,
  necrologi: CANDELA,
  numeri: CORNETTA,
  bus: AUTOBUS
};

// Il simbolo di ogni sezione: colore proprio (--c-<id> in stile.css). Farmacie ha la croce con il bastone, Meteo il tempo di adesso.
function simbolo(id, meteoSimbolo) {
  const s = h('span', { class: `menu-simbolo${id === 'meteo' ? ' emoji' : ''}`, style: `--colore: var(--c-${id})`, 'aria-hidden': 'true' });
  if (id === 'meteo') s.append(meteoSimbolo ?? '🌡️');
  else s.append(id === 'farmacie' ? croceFarmacia() : icona(ICONE_MENU[id]));
  return s;
}

/** "Lunedì 21 dicembre" (data di oggi in Italia). */
function dataDiOggi(quando) {
  const t = dataEstesa(oggiIso(quando));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Le ultime notizie a scorrimento: cambiano da sole ogni 6 secondi spostandosi verso sinistra; i pallini permettono di sceglierle.
const SECONDI_NOTIZIA = 6;
let notiziaCorrente = 0;
let timerNotizie = null;
function carosello(ctx, voci) {
  const n = voci.length;
  const riduci = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slide = (x, copia) => h('button', { type: 'button', class: 'menu-notizia', tabindex: '-1', 'aria-hidden': copia ? 'true' : null, onclick: () => ctx.apri({ link: x.link }) },
    x.meta && h('span', { class: 'meta' }, x.meta), h('span', { class: 'titolo' }, x.titolo));
  const track = h('div', { class: 'menu-track' }, ...voci.map((x) => slide(x, false)), slide(voci[0], true)); // la copia della prima chiude il giro senza salti
  const pallini = voci.map((_, i) => h('button', { type: 'button', class: 'menu-pallino', 'aria-label': `Notizia ${i + 1} di ${n}`, onclick: () => { mostra(i); riparti(); } }));
  const mostra = (i, anima = true) => {
    track.style.transition = anima && !riduci ? '' : 'none';
    track.style.transform = `translateX(${-100 * i}%)`;
    notiziaCorrente = i % n;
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
  finestra.addEventListener('pointerdown', (e) => { inizio = { x: e.clientX, y: e.clientY, i: notiziaCorrente, largo: finestra.clientWidth || 1 }; trascinato = false; });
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

/** Le sette schede: { id, nome, vista, simbolo, righe: [nodi], voce (per il lettore di schermo), azioni: [nodi] }. */
export function schedeMenu(ctx, quando = new Date()) {
  const riga = (testo, classe = '') => h('span', { class: classe }, testo);

  const oggi = oggiIso(quando);
  // Notizie: le ultime sei (quelle della striscia Ultim'ora) a scorrimento, con sei pallini per sceglierle
  const storie = (ctx.dati.storie ?? []).filter((s) => s.localita !== 'altro');
  const nomiCategorie = ctx.dati.categorie?.nomi ?? {};
  const u = ctx.dati.ultimora;
  const daUltimaOra = (u?.elenco?.length ? u.elenco : u?.titolo ? [u] : []).filter((x) => x.titolo && x.link);
  const ultime = (daUltimaOra.length ? daUltimaOra : storie.filter((x) => x.titolo && x.link)).slice(0, 6).map((x) => ({
    titolo: x.titolo.replace(/^Aprilia\s*[-–]\s*/i, ''), link: x.link,
    meta: [nomiCategorie[x.categoria ?? storie.find((st) => st.id === x.storiaId)?.categoria], x.data && tempoFa(x.data, quando.getTime())].filter(Boolean).join(' · ')
  }));
  const notizie = { id: 'notizie', nome: 'Notizie', vista: 'home', righe: [], azioni: [] };
  if (ultime.length) notizie.corpo = carosello(ctx, ultime);
  else notizie.righe.push(h('strong', {}, 'Le notizie di Aprilia'));
  notizie.voce = ultime.length ? `Notizie: ultime ${ultime.length}, la prima: ${ultime[0].titolo}.` : 'Le notizie di Aprilia';

  // Meteo: gradi e tempo di adesso, massima e minima, pioggia, vento, tramonto
  const meteo = { id: 'meteo', nome: 'Meteo', vista: 'oggi', righe: [], azioni: [] };
  const m = ctx.meteo;
  if (meteoValido(m, quando.getTime())) {
    const d = descrizioneMeteo(m.adesso.codice, m.adesso.giorno);
    const g = m.giorni?.find((x) => x.data === oggi);
    meteo.simbolo = d.simbolo;
    // massima e minima nella stessa riga dei gradi (una riga in meno: il menù entra nello schermo)
    meteo.righe.push(h('strong', {}, `${m.adesso.temp}° · ${d.testo}`, g && h('small', { class: 'menu-minmax' }, ` ↑${g.max}° ↓${g.min}°`)));
    const dettagli = [];
    if (g && typeof g.pioggia === 'number') dettagli.push(['Pioggia', `${g.pioggia}%`]);
    if (typeof m.adesso.vento === 'number') dettagli.push(['Vento', `${m.adesso.vento} km/h`]);
    if (g?.tramonto) dettagli.push(['Tramonto', g.tramonto]);
    if (dettagli.length) meteo.righe.push(h('span', { class: 'menu-dettagli' }, ...dettagli.map(([e, v]) => h('span', {}, `${e} `, h('b', {}, v)))));
    meteo.voce = frasePerLettore(m);
  } else {
    meteo.righe.push(h('strong', {}, 'Previsioni di Aprilia'));
    meteo.voce = 'Meteo: previsioni di Aprilia';
  }

  // Farmacie: la farmacia di turno, l'orario (nessun tasto Chiama nel menù: sta nella pagina Farmacie)
  const farmacie = { id: 'farmacie', nome: 'Farmacie', vista: 'farmacie', righe: [], azioni: [] };
  const t = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando);
  const f0 = t.ora[0];
  if (f0) {
    farmacie.righe.push(riga(t.titolo ? `Di turno ${t.titolo.toLowerCase()}` : 'Di turno', 'et')); // "Di turno oggi e stanotte": si capisce subito cos'è la farmacia scritta sotto
    farmacie.righe.push(h('strong', {}, t.ora.map((x) => x.f?.nome ?? x.nome).join(' · ')));
    // indirizzo e orario in una riga sola (la scheda resta bassa)
    const orario = orarioTurno(f0.turno);
    const dettagli = [t.ora.length === 1 ? f0.f?.indirizzo : null, orario && t.ora.length === 1 ? orario.charAt(0).toUpperCase() + orario.slice(1) : null].filter(Boolean);
    if (dettagli.length) farmacie.righe.push(riga(dettagli.join(' · '), 'clamp1'));
    farmacie.voce = `Farmacia di turno: ${t.ora.map((x) => x.f?.nome ?? x.nome).join(', ')}`;
  } else {
    farmacie.righe.push(h('strong', {}, 'Orari e farmacia di turno'));
    farmacie.voce = 'Farmacie: orari e farmacia di turno';
  }

  // Rifiuti: oggi e domani nella zona scelta; senza zona un invito a sceglierla
  const zona = ctx.impostazioni.zonaRifiuti;
  const rifiuti = { id: 'rifiuti', nome: zona ? `Rifiuti · Zona ${zona}` : 'Rifiuti', vista: 'rifiuti', righe: [], azioni: [] };
  const voci = [];
  if (zona && rifiutiValidi(ctx.rifiuti)) {
    for (const [quandoTesto, data] of [['Oggi', oggi], ['Domani', piuGiorni(oggi, 1)]]) {
      const tp = tipoDelGiorno(ctx.rifiuti, zona, data);
      if (tp == null) continue;
      const nome = tp === '-' ? 'Nessuna raccolta' : NOMI[tp];
      rifiuti.righe.push(h('span', { class: `menu-rif${tp === '-' ? ' niente' : ''}` }, tessera(tp), h('span', { class: 'quando' }, quandoTesto), h('strong', {}, nome)));
      voci.push(`${quandoTesto.toLowerCase()} ${tp === '-' ? 'nessuna raccolta' : NOMI[tp].toLowerCase()}`);
    }
  }
  if (!rifiuti.righe.length) rifiuti.righe.push(h('strong', {}, zona ? 'Giorni di raccolta' : 'Scegli la tua zona'));
  rifiuti.voce = voci.length ? `Rifiuti, zona ${zona}: ${voci.join(', ')}` : zona ? 'Rifiuti: giorni di raccolta' : 'Rifiuti: scegli la tua zona';

  // Bus: il prossimo bus dell'ultimo viaggio cercato (orari programmati); la prima volta l'invito "Dove vuoi andare?"
  const ub = riassuntoBus(ctx, quando);
  const bus = { id: 'bus', nome: ub ? `Bus · ${ub.a.nome}` : 'Bus', vista: 'bus', righe: [], azioni: [] };
  if (ub?.prossimo && !ub.r.traGiorni) {
    const t = ub.prossimo.tratti[0], attesa = tra(t.parte - adessoAprilia(quando).minuti);
    bus.righe.push(h('span', { class: 'menu-bus' }, sigla(t.linea, t.colore), h('strong', { class: 'clamp1' }, `Da ${t.da.nome}`), h('span', { class: 'menu-bus-ora' }, h('b', {}, ora(t.parte)), attesa && h('small', {}, attesa))));
    bus.voce = `Bus per ${ub.a.nome}: ${t.linea} da ${t.da.nome} alle ${ora(t.parte)}${attesa ? `, ${attesa}` : ''}`;
  } else if (ub) {
    bus.righe.push(h('strong', {}, 'Per oggi non ci sono più bus'));
    bus.voce = `Bus per ${ub.a.nome}: per oggi non ci sono più bus`;
  } else {
    bus.righe.push(h('strong', {}, ub === null ? 'Dove vuoi andare?' : 'Viaggi e orari dei bus'));
    bus.voce = ub === null ? 'Bus: dove vuoi andare?' : 'Bus: viaggi e orari';
  }

  // Necrologi: solo quanti funerali ci sono (niente nomi nel menù); senza dati, un invito semplice
  const necrologi = { id: 'necrologi', nome: 'Necrologi', vista: 'necrologi', righe: [], azioni: [] };
  const r = necrologiValidi(ctx.necrologi) ? riassuntoNecrologi(ctx.necrologi, oggi, adessoAprilia(quando).minuti) : null;
  if (r && r.totale > 0) {
    const frase = r.oggi > 0 ? (r.oggi === 1 ? '1 funerale oggi' : `${r.oggi} funerali oggi`) : r.prossime > 0 ? (r.prossime === 1 ? '1 funerale nei prossimi giorni' : `${r.prossime} funerali nei prossimi giorni`) : 'Annunci degli ultimi giorni';
    necrologi.righe.push(h('strong', {}, frase));
    necrologi.voce = `Necrologi: ${frase}`;
  } else {
    necrologi.righe.push(h('strong', {}, 'Annunci e funerali'));
    necrologi.voce = 'Necrologi: annunci e funerali';
  }

  // Numeri utili: sempre uguali (il 112 e la guardia medica), niente dati da aspettare
  const numeri = { id: 'numeri', nome: 'Numeri utili', vista: 'numeri', righe: [h('strong', {}, '112 · Guardia medica')], azioni: [], voce: 'Numeri utili: 112 e guardia medica' };

  return [notizie, meteo, farmacie, rifiuti, bus, necrologi, numeri];
}

// Card speciale delle elezioni, in cima finché la sezione è accesa: la scheda entra nell'urna e le frasi si alternano.
// Con "meno animazioni" sta ferma (stile.css). Niente foto: nessun candidato in evidenza.
function cardElezioni(ctx) {
  const frasi = frasiCard(ctx.elezioni);
  return h('button', { type: 'button', class: 'spec', 'data-vista': 'elezioni', 'aria-label': `Elezioni 2027. ${frasi[0]}. ${frasi[2]}`, onclick: () => ctx.vai('elezioni') },
    h('span', { class: 'spec-ic', 'aria-hidden': 'true' }, h('span', { class: 'spec-fessura' }, h('span', { class: 'spec-voto' }, '✓')), icona('M4 12h16v9H4zM8 16.5h8')),
    h('span', { class: 'spec-t', 'aria-hidden': 'true' }, h('strong', {}, 'Elezioni 2027'), h('span', { class: 'spec-gira' }, ...frasi.map((f) => h('i', {}, f)))),
    h('span', { class: 'spec-v', 'aria-hidden': 'true' }, '›'));
}

export function vistaMenu(ctx) {
  ctx.testaFarmacie([h('span', { class: 'menu-data' }, dataDiOggi(new Date()))]);
  const testa = (s) => h('span', { class: 'menu-testa', 'aria-hidden': 'true' }, simbolo(s.id, s.simbolo), h('b', {}, s.nome), h('span', { class: 'rif-vai' }, '›'));
  const scheda = (s) => h('div', { class: 'menu-scheda', style: `--colore: var(--c-${s.id})` },
    s.corpo
      // scheda con contenuto da toccare (notizie a scorrimento): il tasto è solo la testata, le notizie e i pallini hanno i loro tasti
      ? [h('button', { type: 'button', class: 'menu-scheda-main', 'data-vista': s.vista, 'aria-label': `${s.nome}: apri la sezione`, onclick: () => ctx.vai(s.vista) }, testa(s)), s.corpo]
      : h('button', { type: 'button', class: 'menu-scheda-main', 'data-vista': s.vista, 'aria-label': `${s.nome}. ${s.voce}`, onclick: () => ctx.vai(s.vista) },
        testa(s), h('span', { class: `menu-corpo menu-corpo-${s.id}`, 'aria-hidden': 'true' }, ...s.righe)),
    s.azioni.length > 0 && h('div', { class: 'menu-azioni' }, ...s.azioni));
  const tutte = schedeMenu(ctx).map(scheda);
  // Necrologi e Numeri utili stanno affiancati nell'ultima riga: il menù entra intero nello schermo del telefono
  const elezioni = elezioniVisibili(ctx.elezioni);
  return [h('div', { class: `menu-schede${elezioni ? ' con-spec' : ''}` }, elezioni && cardElezioni(ctx), ...tutte.slice(0, -2), h('div', { class: 'menu-coppia' }, ...tutte.slice(-2)))];
}
