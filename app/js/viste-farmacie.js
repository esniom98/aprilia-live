// Schermata "Farmacie": elenco con orari, aperta/chiusa adesso, chiama e mappe. Si apre dal tasto Farmacie della Home.
import { h } from './dom.js';
import { statoFarmacia, testoOrari, testoChiusura, filtraFarmacie, raggruppa, soloTurno, turnoDiOggi, testoTurno, linkChiama, linkMappa, numeroLeggibile, adessoAprilia } from './farmacie.js';

const SVG = 'http://www.w3.org/2000/svg';
function disegno(viewBox, percorso, classe) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); if (classe) s.setAttribute('class', classe);
  const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', percorso); s.append(p);
  return s;
}
export const croceFarmacia = (classe = 'croce') => disegno('0 0 24 24', 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z', classe); // croce verde, simbolo delle farmacie
const telefono = () => disegno('0 0 24 24', 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.250.2 2.450.6 3.600a1 1 0 0 1-.25 1z');
const posizione = () => disegno('0 0 24 24', 'M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 9.500A2.500 2.500 0 1 1 12 6.500a2.500 2.500 0 0 1 0 5z');
const lente = () => disegno('0 0 24 24', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5');

function scheda(f, stato, quando) {
  const chiama = linkChiama(f);
  const mappa = linkMappa(f);
  const chiusura = testoChiusura(f);
  return h('article', { class: `scheda-farmacia${stato && stato.tipo !== 'aperta' ? ' chiusa' : ''}` },
    h('div', { class: 'farmacia-testo' },
      h('h3', {}, f.nome),
      stato && h('p', { class: `farmacia-stato ${stato.tipo === 'aperta' ? 'si' : 'no'}` }, h('i', { 'aria-hidden': 'true' }), stato.testo),
      (f.indirizzo || f.localita) && h('p', { class: 'farmacia-indirizzo' }, f.indirizzo ?? f.localita),
      h('p', { class: 'farmacia-orari' }, testoOrari(f, quando)),
      chiusura && h('p', { class: 'farmacia-chiusura' }, chiusura),
      chiama && h('p', { class: 'farmacia-numero' }, numeroLeggibile(f.telefono))),
    (chiama || mappa) && h('div', { class: 'farmacia-azioni' },
      chiama && h('a', { class: 'tondo chiama', href: chiama, 'aria-label': `Chiama ${f.nome}` }, telefono()),
      mappa && h('a', { class: 'tondo mappa', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${f.nome}` }, posizione())));
}

const PAGINA_TURNO = 'https://www.farmaciediturno.org/comune.asp?cod=59001';

// Striscia verde: la farmacia di turno di oggi, la prima della lista. Senza dati di oggi resta un tasto con il link al sito.
function strisciaTurno(ctx, dati, quando) {
  const turni = turnoDiOggi(ctx.turno, dati.farmacie, quando);
  const fonte = ctx.turno?.fonte ?? { nome: 'farmaciediturno.org', link: PAGINA_TURNO };
  if (!turni.length) {
    return h('button', { type: 'button', class: 'turno-link', onclick: () => ctx.apri({ link: PAGINA_TURNO }) },
      croceFarmacia(), h('span', {}, h('strong', {}, 'Di turno oggi'), ' · guarda chi è sul sito ›'));
  }
  return h('section', { class: 'turno-oggi', 'aria-label': 'Farmacia di turno oggi' },
    h('p', { class: 'turno-titolo' }, '✚ DI TURNO OGGI'),
    ...turni.map(({ nome, turno, f }) => {
      const chiama = f && linkChiama(f);
      const mappa = f && linkMappa(f);
      return h('div', { class: 'turno-riga' },
        h('div', { class: 'turno-testo' },
          h('strong', {}, f?.nome ?? nome),
          h('span', {}, [testoTurno(turno), f?.indirizzo].filter(Boolean).join(' · '))),
        (chiama || mappa) && h('div', { class: 'turno-azioni' },
          chiama && h('a', { class: 'tondo chiama', href: chiama, 'aria-label': `Chiama ${f.nome}` }, telefono()),
          mappa && h('a', { class: 'tondo mappa', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${f.nome}` }, posizione())));
    }),
    h('button', { type: 'button', class: 'turno-fonte', onclick: () => ctx.apri({ link: fonte.link }) }, `Fonte: ${fonte.nome} ›`));
}

export function vistaFarmacie(ctx) {
  const dati = ctx.farmacie;
  const stato = ctx.statoFarmacie ??= { zona: 'tutte', aperte: false, cerca: '', mostraCerca: false };
  const indietro = h('button', { type: 'button', class: 'indietro-freccia', 'aria-label': 'Torna alle notizie', onclick: () => ctx.vaiAlleNotizie() }, '‹');
  if (!dati) {
    return [h('div', { class: 'farmacie-barra' }, h('div', { class: 'farmacie-testa' }, indietro, h('h1', {}, croceFarmacia(), 'Farmacie'))),
      h('p', { class: 'vuoto' }, ctx.farmacieErrore
        ? 'Non riesco a caricare l\'elenco delle farmacie. Controlla la connessione e riprova.'
        : 'Carico l\'elenco delle farmacie…'),
      ctx.farmacieErrore && h('button', { type: 'button', class: 'pulsante', onclick: () => ctx.caricaFarmacie() }, 'Riprova'),
      h('button', { type: 'button', class: 'turno-link', onclick: () => ctx.apri({ link: PAGINA_TURNO }) }, croceFarmacia(), h('span', {}, h('strong', {}, 'Di turno oggi'), ' · guarda chi è sul sito ›')),
      h('p', { class: 'nota' }, 'In caso di emergenza chiama il 112.')].filter(Boolean);
  }
  const quando = new Date();
  const rifai = () => ctx.ridisegna();
  // conteggi: tutte, aperte adesso
  const tutte = dati.farmacie.length;
  const nAperte = raggruppa(dati.farmacie, quando, dati.validoAnno).aperte.length;
  const gruppo = (etichetta, ...voci) => h('div', { class: 'segmento', role: 'group', 'aria-label': etichetta }, ...voci);
  const voce = (testo, conta, attivo, onclick, fuoco) => h('button', { type: 'button', 'data-fuoco': fuoco, 'aria-pressed': String(attivo), onclick },
    testo, conta !== undefined && h('small', {}, String(conta)));
  const campo = h('input', { type: 'search', id: 'cerca-farmacie', class: 'cerca-farmacie', placeholder: 'Cerca per nome o via', 'aria-label': 'Cerca una farmacia per nome o via', autocomplete: 'off', value: stato.cerca,
    oninput: (e) => { stato.cerca = e.target.value; mostra(); } });
  const lenteBtn = h('button', { type: 'button', class: 'lente', 'aria-label': 'Cerca una farmacia', 'aria-pressed': String(stato.mostraCerca), onclick: () => { stato.mostraCerca = !stato.mostraCerca; if (!stato.mostraCerca) stato.cerca = ''; rifai(); if (stato.mostraCerca) document.getElementById('cerca-farmacie')?.focus(); } }, lente());
  const barra = h('div', { class: 'farmacie-barra' },
    h('div', { class: 'farmacie-testa' }, indietro, h('h1', {}, croceFarmacia(), 'Farmacie'), lenteBtn),
    h('div', { class: 'farmacie-filtri' },
      gruppo('Quali farmacie', voce('Tutte', tutte, !stato.aperte, () => { stato.aperte = false; rifai(); }, 'farm-tutte'), voce('Aperte ora', nAperte, stato.aperte, () => { stato.aperte = true; rifai(); }, 'farm-aperte')),
      gruppo('Zona', voce('Città', undefined, stato.zona === 'citta', () => { stato.zona = stato.zona === 'citta' ? 'tutte' : 'citta'; rifai(); }, 'farm-citta'), voce('Frazioni', undefined, stato.zona === 'frazioni', () => { stato.zona = stato.zona === 'frazioni' ? 'tutte' : 'frazioni'; rifai(); }, 'farm-frazioni'))),
    stato.mostraCerca && campo);
  const lista = h('div', { class: 'farmacie-lista' });
  const inTurno = new Set(turnoDiOggi(ctx.turno, dati.farmacie, quando).map((t) => t.f?.id).filter(Boolean));
  const mostra = () => {
    const trovate = filtraFarmacie(dati.farmacie, stato).filter((f) => !inTurno.has(f.id)); // quella di turno sta già nella striscia verde
    const g = raggruppa(trovate, quando, dati.validoAnno);
    const ora = adessoAprilia(quando);
    const hhmm = `${Math.floor(ora.minuti / 60)}:${String(ora.minuti % 60).padStart(2, '0')}`;
    const sezione = (titolo, voci) => voci.length ? [h('h2', { class: 'farmacie-sezione' }, titolo), ...voci.map(({ f, stato: s }) => scheda(f, s, quando))] : [];
    const festivo = g.chiuse.some(({ stato: s }) => s.tipo === 'festivo');
    const parti = stato.aperte
      ? sezione(`Aperte adesso (${hhmm})`, g.aperte)
      : [...sezione(`Aperte adesso (${hhmm})`, g.aperte),
        ...sezione(festivo ? 'Oggi festivo' : `Chiuse adesso (${hhmm})`, g.chiuse),
        ...sezione(g.aperte.length || g.chiuse.length ? 'Orari da controllare' : 'Farmacie', g.incerte)];
    lista.replaceChildren(...(parti.length ? parti : [h('p', { class: 'vuoto' }, 'Nessuna farmacia trovata.')]));
  };
  mostra();
  const avvisoTurno = soloTurno(dati.farmacie, quando, dati.validoAnno);
  const avviso = avvisoTurno && h('div', { class: 'farmacie-avviso', role: 'status' }, h('span', { 'aria-hidden': 'true' }, '🌙'),
    h('span', {}, avvisoTurno === 'festivo' ? h('strong', {}, 'Oggi è festivo: aperta solo la farmacia di turno. ') : h('strong', {}, 'Chiuse tutte, tranne quella di turno, '), avvisoTurno === 'festivo' ? 'Di sera e di notte apre a chiamata.' : 'che di sera apre a chiamata.'));
  // altezza della barra fissa: serve a tenere sotto di lei i titoli "Aperte adesso" / "Chiuse adesso"
  requestAnimationFrame(() => { const b = document.querySelector('.farmacie-barra'); if (b) b.parentElement.style.setProperty('--barra-farmacie', `${b.offsetHeight}px`); });
  return [
    barra,
    avviso,
    strisciaTurno(ctx, dati, quando),
    lista,
    h('p', { class: 'nota' }, 'Orari ordinari (Federfarma Latina e Asl Latina): festivi, turni e ferie possono cambiare, se è urgente chiama prima. In emergenza chiama il 112.'),
    h('p', { class: 'nota' }, `Dati controllati il ${dati.controllato?.split('-').reverse().join('/') ?? ''}.`)
  ].filter(Boolean);
}
