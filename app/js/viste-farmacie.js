// Schermata "Farmacie": elenco con orari, aperta/chiusa adesso, chiama e mappe. Si apre dal tasto Farmacie della Home.
import { h } from './dom.js';
import { statoFarmacia, testoOrari, testoChiusura, filtraFarmacie, raggruppa, turniAdesso, orarioTurno, quandoTurno, linkChiama, linkMappa, numeroLeggibile, adessoAprilia, validita, conOrariDiOggi } from './farmacie.js';

const SVG = 'http://www.w3.org/2000/svg';
function disegno(viewBox, percorso, classe) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); if (classe) s.setAttribute('class', classe);
  const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', percorso); s.append(p);
  return s;
}
// Croce verde con il bastone e il serpente di Asclepio: il simbolo delle farmacie.
export function croceFarmacia(classe = 'croce') {
  const s = disegno('0 0 24 24', 'M9 1.5h6V9h7.5v6H15v7.5H9V15H1.5V9H9z', classe);
  const el = (nome, attr) => { const e = document.createElementNS(SVG, nome); for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v); return e; };
  const bianco = { stroke: '#fff', fill: 'none', 'stroke-linecap': 'round' };
  s.append(el('path', { ...bianco, d: 'M12 4.2v15.6', 'stroke-width': '1.5' }),
    el('path', { ...bianco, d: 'M12 7c3.4 0 3.4 3.1 0 3.1s-3.4 3.1 0 3.1 3.4 3.1 0 3.1', 'stroke-width': '1.4' }),
    el('circle', { cx: '12', cy: '4.6', r: '1.1', fill: '#fff' }));
  return s;
}
export const telefono = () => disegno('0 0 24 24', 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.250.2 2.450.6 3.600a1 1 0 0 1-.25 1z');
export const posizione = () => disegno('0 0 24 24', 'M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 9.500A2.500 2.500 0 1 1 12 6.500a2.500 2.500 0 0 1 0 5z');
export const lente = () => disegno('0 0 24 24', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5');

function scheda(f, stato, quando, dati) {
  const chiama = linkChiama(f);
  const mappa = linkMappa(f);
  // con gli orari di oggi diversi da quelli ordinari, la mezza giornata di chiusura non si scrive (si contraddirebbe)
  const chiusura = stato?.conferma ? null : testoChiusura(f);
  return h('article', { class: `scheda-farmacia${stato && stato.tipo !== 'aperta' ? ' chiusa' : ''}` },
    h('div', { class: 'farmacia-testo' },
      h('h3', {}, f.nome),
      stato && h('p', { class: `farmacia-stato ${stato.tipo === 'aperta' ? 'si' : 'no'}` }, h('i', { 'aria-hidden': 'true' }), stato.testo),
      (f.indirizzo || f.localita) && h('p', { class: 'farmacia-indirizzo' }, f.indirizzo ?? f.localita),
      stato?.conferma && h('p', { class: 'farmacia-conferma' }, 'Fonti non concordi: chiama per conferma'),
      h('p', { class: 'farmacia-orari' }, testoOrari(f, quando, dati)),
      chiusura && h('p', { class: 'farmacia-chiusura' }, chiusura),
      chiama && h('p', { class: 'farmacia-numero' }, numeroLeggibile(f.telefono))),
    (chiama || mappa) && h('div', { class: 'farmacia-azioni' },
      chiama && h('a', { class: 'tondo chiama', href: chiama, 'aria-label': `Chiama ${f.nome}` }, telefono()),
      mappa && h('a', { class: 'tondo mappa', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${f.nome}` }, posizione())));
}

const PAGINA_TURNO = 'https://www.farmaciediturno.org/comune.asp?cod=59001';

// Riquadro verde FISSO: la farmacia di turno resta sempre in vista sotto la ricerca.
// Dentro: "Di turno adesso", nome, via, fino a che ora è aperta, tasti Chiama e Mappa con la scritta; sotto una riga con chi dà il cambio (stamattina dalle 8:30 oppure domani).
// Senza dati validi: un tasto con il link al sito.
const pulisci = (nome) => nome.replace(/^Farmacia /i, '').replace(/\s*\(.*\)$/, '');
function strisciaTurno(ctx, adesso, visibili) {
  const dopo = (etichetta, lista) => lista.map(({ nome, f, turno }) => {
    const orario = /fino a domani/i.test(turno) ? '' : orarioTurno(turno);
    return h('div', { class: 'turno-dopo' }, h('span', { class: 'turno-etichetta' }, etichetta), h('span', { class: 'turno-dopo-testo' }, h('strong', {}, pulisci(f?.nome ?? nome)), orario && ` · ${orario}`));
  });
  return h('section', { class: 'turno-oggi', 'aria-label': 'Farmacia di turno' },
    ...visibili.map((voce, i) => {
      const { nome, f } = voce;
      const chiama = f && linkChiama(f);
      const mappa = f && linkMappa(f);
      const quando = quandoTurno(adesso, voce);
      return h('div', { class: `turno-riga${voce.chiamata ? ' a-chiamata' : ''}` },
        h('div', { class: 'turno-testo' },
          h('span', { class: 'turno-titolo' }, h('i', { 'aria-hidden': 'true' }), i === 0 ? 'DI TURNO ADESSO' : 'DI TURNO'),
          h('strong', {}, f?.nome ?? nome),
          f?.indirizzo && h('span', { class: 'turno-indirizzo' }, f.indirizzo),
          quando && h('span', { class: 'turno-quando' }, quando)),
        (chiama || mappa) && h('div', { class: 'turno-azioni' },
          chiama && h('a', { class: 'turno-tasto', href: chiama, 'aria-label': `Chiama ${f.nome}` }, h('span', { class: 'tondo chiama' }, telefono()), h('span', {}, 'Chiama')),
          mappa && h('a', { class: 'turno-tasto', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${f.nome}` }, h('span', { class: 'tondo mappa' }, posizione()), h('span', {}, 'Mappa'))));
    }),
    ...(adesso.anche.length || adesso.domani.length ? [h('div', { class: 'turno-dopo-box' }, ...dopo(adesso.etichettaAnche, adesso.anche), ...dopo(adesso.etichettaDomani, adesso.domani))] : []));
}

const tastoLinkTurno = (ctx) => h('button', { type: 'button', class: 'turno-link', onclick: () => ctx.apri({ link: PAGINA_TURNO }) },
  croceFarmacia(), h('span', {}, h('strong', {}, 'Di turno oggi'), ' · guarda chi è sul sito ›'));

export function vistaFarmacie(ctx) {
  const dati = ctx.farmacie;
  const stato = ctx.statoFarmacie ??= { cerca: '' };
  const titolo = h('span', { class: 'farmacie-titolo' }, croceFarmacia(), 'Farmacie');
  if (!dati) {
    ctx.testaFarmacie([titolo]);
    return [h('p', { class: 'vuoto' }, ctx.farmacieErrore
        ? 'Non riesco a caricare l\'elenco delle farmacie. Controlla la connessione e riprova.'
        : 'Carico l\'elenco delle farmacie…'),
      ctx.farmacieErrore && h('button', { type: 'button', class: 'pulsante', onclick: () => ctx.caricaFarmacie() }, 'Riprova'),
      tastoLinkTurno(ctx),
      h('p', { class: 'nota' }, 'In caso di emergenza chiama il 112.')].filter(Boolean);
  }
  const quando = new Date();
  const adesso = turniAdesso(ctx.turno, dati.farmacie, quando);
  const conOggi = conOrariDiOggi(dati, ctx.turno);
  const turni = adesso.ora;
  const rifai = () => ctx.ridisegna();
  ctx.testaFarmacie([titolo]);
  const slotTurno = h('div', { class: 'turno-slot' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { stato.cerca = ''; rifai(); } }, '✕');
  const campo = h('input', { type: 'search', id: 'cerca-farmacie', class: 'cerca-farmacie', placeholder: 'Cerca farmacia o via', 'aria-label': 'Cerca una farmacia per nome o via', autocomplete: 'off', value: stato.cerca,
    oninput: (e) => { stato.cerca = e.target.value; mostra(); } });
  const aggiornaX = () => { x.hidden = !stato.cerca; }; // la ✕ c'è solo quando c'è qualcosa da azzerare
  const barra = h('div', { class: 'farmacie-barra' },
    h('div', { class: 'farmacie-ricerca' },
      h('div', { class: 'cerca-box' }, lente(), campo, x),
      h('a', { class: 'vicino-a-me', href: 'https://www.google.com/maps/search/farmacia+vicino+a+me', target: '_blank', rel: 'noopener', 'aria-label': 'Farmacie vicino a me, su Google Maps', title: 'Vicino a me' }, posizione(), h('span', {}, 'Vicino a me'))),
    slotTurno);
  const lista = h('div', { class: 'farmacie-lista' });
  const mostra = () => {
    aggiornaX();
    // la striscia verde resta se la ricerca non la esclude; la farmacia di turno non si ripete nella lista
    const visibili = turni.filter((t) => !stato.cerca || filtraFarmacie([t.f ?? { nome: t.nome }], { cerca: stato.cerca }).length);
    slotTurno.replaceChildren(...(visibili.length ? [strisciaTurno(ctx, adesso, visibili)] : []));
    const inTurno = new Set(visibili.map((t) => t.f?.id).filter(Boolean));
    const trovate = filtraFarmacie(dati.farmacie, { cerca: stato.cerca }).filter((f) => !inTurno.has(f.id));
    const g = raggruppa(trovate, quando, conOggi);
    const ora = adessoAprilia(quando);
    const hhmm = `${Math.floor(ora.minuti / 60)}:${String(ora.minuti % 60).padStart(2, '0')}`;
    const sezione = (titolo, voci) => voci.length ? [h('h2', { class: 'farmacie-sezione' }, titolo), ...voci.map(({ f, stato: s }) => scheda(f, s, quando, conOggi))] : [];
    const festivo = g.chiuse.some(({ stato: s }) => s.tipo === 'festivo');
    const soliti = validita(ora, dati) === 'soliti'; // anno nuovo, calendario nuovo non ancora uscito
    const parti = [...(soliti && trovate.length ? [h('p', { class: 'nota' }, `Orari del ${dati.validoAnno}: il calendario ${ora.y} non è ancora nell'app. Prima di andare, chiama.`)] : []),
      ...sezione(soliti ? `Di solito aperte a quest'ora (${hhmm})` : `Aperte adesso (${hhmm})`, g.aperte),
      ...sezione(festivo ? 'Oggi festivo' : soliti ? `Di solito chiuse a quest'ora (${hhmm})` : `Chiuse adesso (${hhmm})`, g.chiuse),
      ...sezione(g.aperte.length || g.chiuse.length ? 'Orari da controllare' : 'Farmacie', g.incerte)];
    lista.replaceChildren(...(parti.length ? parti : [h('p', { class: 'vuoto' }, 'Nessuna farmacia trovata.')]));
    // altezza della barra fissa (cambia se la striscia di turno compare o sparisce): tiene sotto di lei i titoli "Aperte adesso" / "Chiuse adesso"
    requestAnimationFrame(() => { const b = document.querySelector('.farmacie-barra'); if (b) b.parentElement.style.setProperty('--barra-farmacie', `${b.offsetHeight}px`); });
  };
  mostra();
  return [
    barra,
    !turni.length && tastoLinkTurno(ctx),
    lista,
    h('p', { class: 'nota' }, 'Orari e turni possono cambiare: se è urgente chiama prima.'),
    h('p', { class: 'nota' }, 'In emergenza 112.', turni.length > 0 && [h('br'), 'Turno: ', h('button', { type: 'button', class: 'nota-link', onclick: () => ctx.apri({ link: (ctx.turno?.fonte?.link) ?? PAGINA_TURNO }) }, `${ctx.turno?.fonte?.nome ?? 'farmaciediturno.org'}`), '.'])
  ].filter(Boolean);
}
