// Pagina "Farmacie": tre viste (Elenco, Calendario dei turni, Mappa). Si apre dal menù o dalla barra in basso.
import { h } from './dom.js';
import { statoFarmacia, testoOrari, testoChiusura, filtraFarmacie, raggruppa, turniAdesso, orarioTurno, quandoTurno, linkChiama, linkMappa, numeroLeggibile, adessoAprilia, validita, conOrariDiOggi,
  turniDelGiorno, ultimoGiorno, calendarioValido, oggiAprilia, spostaGiorni, settimanaDi, daIso, nomeGiorno, dataParole, MESI, SERVIZI, serviziDi, conServizio, messaggioSettimana, pulisciNome as pulisci } from './farmacie.js';
import { croceFarmacia, telefono, posizione, lente, imbuto, tondi, apriScheda, apriServizi, condividiTurno, condividiMessaggio } from './viste-farmacie-parti.js';
import { mappaFarmacie } from './viste-farmacie-mappa.js';
import { daiPdf, ESITI_PDF, fogliPronti, preparaPdf } from './pdf-turni.js';
import { INDIRIZZO_APP } from './config.js';

export { croceFarmacia, telefono, posizione, lente };

export const statoPaginaFarmacie = () => ({ vista: 'elenco', cerca: '', servizio: null, giorno: null, mese: false, posizione: null, chiesta: false, mappa: null, grande: false });
const maiuscola = (t) => t.replace(/^./, (c) => c.toUpperCase());

function scheda(ctx, f, stato, quando, dati, servizio) {
  // con gli orari di oggi diversi da quelli ordinari, la mezza giornata di chiusura non si scrive (si contraddirebbe)
  const chiusura = stato?.conferma ? null : testoChiusura(f);
  const chiama = linkChiama(f);
  return h('article', { class: `scheda-farmacia${stato && stato.tipo !== 'aperta' ? ' chiusa' : ''}`, onclick: (e) => { if (!e.target.closest('a, button')) apriScheda(ctx, f, dati); } },
    h('div', { class: 'farmacia-testo' },
      h('h3', {}, h('button', { type: 'button', class: 'farmacia-apri', onclick: () => apriScheda(ctx, f, dati) }, f.nome, h('span', { 'aria-hidden': 'true' }, ' ›'))),
      stato && h('p', { class: `farmacia-stato ${stato.tipo === 'aperta' ? 'si' : 'no'}` }, h('i', { 'aria-hidden': 'true' }), stato.testo),
      servizio && h('p', { class: 'farmacia-servizi' }, maiuscola(serviziDi(f, servizio).join(', '))),
      (f.indirizzo || f.localita) && h('p', { class: 'farmacia-indirizzo' }, f.indirizzo ?? f.localita),
      stato?.conferma && h('p', { class: 'farmacia-conferma' }, 'Fonti non concordi: chiama per conferma'),
      !servizio && h('p', { class: 'farmacia-orari' }, testoOrari(f, quando, dati)),
      !servizio && chiusura && h('p', { class: 'farmacia-chiusura' }, chiusura),
      !servizio && chiama && h('p', { class: 'farmacia-numero' }, numeroLeggibile(f.telefono))),
    tondi(f));
}

const PAGINA_TURNO = 'https://www.farmaciediturno.org/comune.asp?cod=59001';

// Riquadro verde: la farmacia di turno, in cima all'elenco.
// Dentro: "Di turno adesso", nome, via, fino a che ora è aperta, tasti Chiama e Mappa; sotto chi dà il cambio e "Condividi".
function strisciaTurno(ctx, adesso, visibili, dati) {
  const dopo = (etichetta, lista) => lista.map(({ nome, f, turno }) => {
    const orario = /fino a domani/i.test(turno) ? '' : orarioTurno(turno);
    return h('div', { class: 'turno-dopo' }, h('span', { class: 'turno-etichetta' }, etichetta), h('span', { class: 'turno-dopo-testo' }, h('strong', {}, pulisci(f?.nome ?? nome)), orario && ` · ${orario}`));
  });
  const note = visibili.map((v) => v.f).filter(Boolean);
  return h('section', { class: 'turno-oggi', 'aria-label': 'Farmacia di turno' },
    ...visibili.map((voce, i) => {
      const { nome, f } = voce;
      const chiama = f && linkChiama(f);
      const mappa = f && linkMappa(f);
      const quando = quandoTurno(adesso, voce);
      return h('div', { class: `turno-riga${voce.chiamata ? ' a-chiamata' : ''}` },
        h('div', { class: 'turno-testo', onclick: f && (() => apriScheda(ctx, f, dati)) },
          h('span', { class: 'turno-titolo' }, h('i', { 'aria-hidden': 'true' }), i === 0 ? 'DI TURNO ADESSO' : 'DI TURNO'),
          h('strong', {}, f?.nome ?? nome),
          f?.indirizzo && h('span', { class: 'turno-indirizzo' }, f.indirizzo),
          quando && h('span', { class: 'turno-quando' }, quando)),
        (chiama || mappa) && h('div', { class: 'turno-azioni' },
          chiama && h('a', { class: 'turno-tasto', href: chiama, 'aria-label': `Chiama ${f.nome}` }, h('span', { class: 'tondo chiama' }, telefono()), h('span', {}, 'Chiama')),
          mappa && h('a', { class: 'turno-tasto', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${f.nome}` }, h('span', { class: 'tondo mappa' }, posizione()), h('span', {}, 'Mappa'))));
    }),
    ...(adesso.anche.length || adesso.domani.length ? [h('div', { class: 'turno-dopo-box' }, ...dopo(adesso.etichettaAnche, adesso.anche), ...dopo(adesso.etichettaDomani, adesso.domani))] : []),
    note.length > 0 && h('button', { type: 'button', class: 'turno-condividi', onclick: () => condividiTurno(ctx, note) }, 'Condividi il turno di oggi (WhatsApp e altro)'));
}

const tastoLinkTurno = (ctx) => h('button', { type: 'button', class: 'turno-link', onclick: () => ctx.apri({ link: PAGINA_TURNO }) },
  croceFarmacia(), h('span', {}, h('strong', {}, 'Di turno oggi'), ' · guarda chi è sul sito ›'));

/** "Turni in PDF": un tasto per ogni foglio (settimana, mese, mese prossimo). Sul telefono si scarica, su iPhone si apre il menù con Stampa. */
function turniPdf(ctx, dati) {
  if (!calendarioValido(ctx.calendario)) return null;
  preparaPdf();
  const tasto = ({ tipo, giorno, id, quando }) => {
    const b = h('button', { type: 'button', class: 'pdf-tasto', 'data-fuoco': `pdf-${id}`, 'aria-label': `Turni in PDF, ${quando}`, onclick: async () => {
      if (b.getAttribute('aria-busy')) return;
      b.setAttribute('aria-busy', 'true');
      const [, lungo] = ESITI_PDF[await daiPdf(tipo, giorno, { calendario: ctx.calendario, turno: ctx.turno, elenco: dati.farmacie }).catch(() => 'errore')];
      if (lungo) ctx.avvisa(lungo);
      b.removeAttribute('aria-busy');
    } }, h('small', {}, tipo === 'mese' ? 'Mese' : 'Settimana'), h('strong', {}, tipo === 'mese' ? quando.replace(/ \d+$/, '') : quando));
    return b;
  };
  return h('section', { class: 'pdf-turni', 'aria-label': 'Turni in PDF' },
    h('div', { class: 'pdf-testa' }, h('img', { src: 'icone/pdf.svg', alt: '', width: 25, height: 30 }), h('span', {}, h('strong', {}, 'Turni in PDF'), h('small', {}, 'Da stampare o mandare'))),
    h('div', { class: 'pdf-tasti' }, ...fogliPronti(ctx.calendario, oggiAprilia()).map(tasto)));
}

const linguette = (ctx, stato) => h('div', { class: 'segmenti larghi farm-linguette', role: 'group', 'aria-label': 'Che cosa vedere' },
  ...[['elenco', 'Elenco'], ['calendario', 'Calendario'], ['mappa', 'Mappa']].map(([id, nome]) => h('button', { type: 'button', 'data-fuoco': `farm-${id}`, 'aria-pressed': String(stato.vista === id),
    onclick: () => { stato.vista = id; ctx.ridisegna(); document.getElementById('contenuto').scrollTop = 0; } }, nome)));

function elencoFarmacie(ctx, stato, dati) {
  const quando = new Date();
  const adesso = turniAdesso(ctx.turno, dati.farmacie, quando);
  const conOggi = conOrariDiOggi(dati, ctx.turno);
  const turni = adesso.ora;
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { stato.cerca = ''; ctx.ridisegna(); } }, '✕');
  const campo = h('input', { type: 'search', id: 'cerca-farmacie', class: 'cerca-farmacie', placeholder: 'Cerca farmacia o via', 'aria-label': 'Cerca una farmacia per nome o via', autocomplete: 'off', value: stato.cerca,
    oninput: (e) => { stato.cerca = e.target.value; mostra(); } });
  const servizio = SERVIZI.find((s) => s.id === stato.servizio);
  const filtro = h('button', { type: 'button', class: `filtro-tasto${servizio ? ' attivo' : ''}`, 'aria-label': servizio ? `Servizio scelto: ${servizio.nome}. Cambia` : 'Cerca per servizio', onclick: () => apriServizi(ctx, stato, conOggi) },
    imbuto(), h('span', {}, servizio?.nome ?? 'Servizi'));
  const togli = servizio && h('button', { type: 'button', class: 'filtro-togli', 'aria-label': `Togli il filtro ${servizio.nome}`, onclick: () => { stato.servizio = null; ctx.ridisegna(); } }, '✕');
  const barra = h('div', { class: 'farmacie-barra' }, linguette(ctx, stato),
    h('div', { class: 'farmacie-ricerca' }, h('div', { class: 'cerca-box' }, lente(), campo, x), filtro, togli));
  const lista = h('div', { class: 'farmacie-lista' });
  const mostra = () => {
    x.hidden = !stato.cerca; // la ✕ c'è solo quando c'è qualcosa da azzerare
    // con un servizio scelto il riquadro di turno lascia posto ai risultati
    const visibili = servizio ? [] : turni.filter((t) => !stato.cerca || filtraFarmacie([t.f ?? { nome: t.nome }], { cerca: stato.cerca }).length);
    const inTurno = new Set(visibili.map((t) => t.f?.id).filter(Boolean));
    let trovate = conServizio(filtraFarmacie(dati.farmacie, { cerca: stato.cerca }), stato.servizio).filter((f) => !inTurno.has(f.id));
    const mia = trovate.find((f) => f.id === ctx.impostazioni.miaFarmacia);
    trovate = trovate.filter((f) => f !== mia);
    const g = raggruppa(trovate, quando, conOggi);
    const ora = adessoAprilia(quando);
    const hhmm = `${Math.floor(ora.minuti / 60)}:${String(ora.minuti % 60).padStart(2, '0')}`;
    const riga = (f, s) => scheda(ctx, f, s, quando, conOggi, stato.servizio);
    const sezione = (titolo, voci) => voci.length ? [h('h2', { class: 'farmacie-sezione' }, titolo), ...voci.map(({ f, stato: s }) => riga(f, s))] : [];
    const festivo = g.chiuse.some(({ stato: s }) => s.tipo === 'festivo');
    const soliti = validita(ora, dati) === 'soliti'; // anno nuovo, calendario nuovo non ancora uscito
    const parti = [...(soliti && trovate.length ? [h('p', { class: 'nota' }, `Orari del ${dati.validoAnno}: il calendario ${ora.y} non è ancora nell'app. Prima di andare, chiama.`)] : []),
      ...(mia ? [h('h2', { class: 'farmacie-sezione' }, '★ La mia farmacia'), riga(mia, statoFarmacia(mia, quando, conOggi))] : []),
      ...sezione(soliti ? `Di solito aperte a quest'ora (${hhmm})` : `Aperte adesso (${hhmm})`, g.aperte),
      ...sezione(festivo ? 'Oggi festivo' : soliti ? `Di solito chiuse a quest'ora (${hhmm})` : `Chiuse adesso (${hhmm})`, g.chiuse),
      ...sezione(g.aperte.length || g.chiuse.length ? 'Orari da controllare' : 'Farmacie', g.incerte)];
    lista.replaceChildren(...[visibili.length ? strisciaTurno(ctx, adesso, visibili, conOggi) : null, !stato.cerca && !servizio && turniPdf(ctx, dati), ...(parti.length ? parti : visibili.length ? [] : [h('p', { class: 'vuoto' }, 'Nessuna farmacia trovata.')])].filter(Boolean));
    // altezza della barra fissa: tiene sotto di lei i titoli "Aperte adesso" / "Chiuse adesso"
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

function calendario(ctx, stato, dati) {
  const barra = h('div', { class: 'farmacie-barra' }, linguette(ctx, stato));
  if (!calendarioValido(ctx.calendario)) {
    return [barra, h('p', { class: 'vuoto' }, ctx.calendario === undefined ? 'Carico il calendario…' : 'Il calendario non è disponibile in questo momento.'), tastoLinkTurno(ctx)];
  }
  const oggi = oggiAprilia(), giorno = stato.giorno ?? oggi;
  const di = (iso) => turniDelGiorno(ctx.calendario, ctx.turno, iso, dati.farmacie);
  const vai = (iso, altro) => { Object.assign(stato, { giorno: iso }, altro); ctx.ridisegna(); };
  const { y, m } = daIso(giorno);
  const cella = (iso, conNome) => {
    const c = di(iso).length > 0;
    return h('button', { type: 'button', class: `cal-giorno${iso === oggi ? ' oggi' : ''}${iso < oggi ? ' passato' : ''}`, disabled: !c, 'data-fuoco': `cal-${iso}`, 'aria-pressed': String(iso === giorno), 'aria-label': dataParole(iso), onclick: () => vai(iso) },
      conNome && h('small', {}, nomeGiorno(iso)[0].toUpperCase()), h('strong', {}, String(daIso(iso).d)), h('i', { 'aria-hidden': 'true' }));
  };
  const primo = `${giorno.slice(0, 8)}01`;
  const nelMese = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const meseVicino = (verso) => {
    const d = new Date(Date.UTC(y, m - 1 + verso, 1)).toISOString().slice(0, 7);
    return Object.keys(ctx.calendario.giorni).filter((k) => k.startsWith(d)).sort()[0] ?? null;
  };
  const freccia = (verso, testo, voce) => { const iso = meseVicino(verso); return h('button', { type: 'button', class: 'cal-freccia', 'aria-label': voce, disabled: !iso, onclick: () => vai(iso) }, testo); };
  const lunedi = spostaGiorni(giorno, 1 - settimanaDi(giorno));
  const griglia = stato.mese
    ? h('div', { class: 'cal-griglia' }, ...['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((l) => h('span', { class: 'cal-lettera', 'aria-hidden': 'true' }, l)),
      ...Array.from({ length: settimanaDi(primo) - 1 }, () => h('span')), ...Array.from({ length: nelMese }, (_, i) => cella(spostaGiorni(primo, i))))
    : h('div', { class: 'cal-griglia' }, ...Array.from({ length: 7 }, (_, i) => cella(spostaGiorni(lunedi, i), true)));
  const testa = h('div', { class: 'cal-testa' },
    stato.mese && freccia(-1, '‹', 'Mese prima'), h('h2', {}, maiuscola(`${MESI[m - 1]} ${y}`)), stato.mese && freccia(1, '›', 'Mese dopo'),
    h('button', { type: 'button', class: 'cal-mese', 'aria-expanded': String(stato.mese), onclick: () => { stato.mese = !stato.mese; ctx.ridisegna(); } }, stato.mese ? 'Chiudi ⌃' : 'Tutto il mese ⌄'));
  const scelte = di(giorno);
  const evidenza = scelte.map((f) => h('section', { class: 'turno-oggi cal-evidenza', 'aria-label': `Di turno ${dataParole(giorno)}` },
    h('small', {}, giorno === oggi ? `OGGI, ${dataParole(giorno).toUpperCase()}` : dataParole(giorno).toUpperCase()),
    h('button', { type: 'button', class: 'farmacia-apri', onclick: () => apriScheda(ctx, f, conOrariDiOggi(dati, ctx.turno)) }, f.nome),
    f.indirizzo && h('span', {}, f.indirizzo),
    h('span', {}, h('strong', {}, giorno < oggi ? 'Era di turno' : 'Di turno')),
    h('span', {}, 'Di notte e nella pausa a chiamata: telefona prima.'),
    h('div', { class: 'scheda-tasti' },
      linkChiama(f) && h('a', { class: 'scheda-tasto chiama', href: linkChiama(f) }, 'Chiama'),
      linkMappa(f) && h('a', { class: 'scheda-tasto mappa', href: linkMappa(f), target: '_blank', rel: 'noopener' }, 'Portami lì'),
      h('button', { type: 'button', class: 'scheda-tasto', onclick: () => condividiTurno(ctx, [f], giorno) }, 'Condividi'))));
  const seguenti = Object.keys(ctx.calendario.giorni).filter((d) => d > giorno).sort().slice(0, 5).filter((d) => di(d).length);
  const ultimo = ultimoGiorno(ctx.calendario);
  return [barra, testa, griglia,
    ...(evidenza.length ? evidenza : [h('p', { class: 'vuoto' }, `Per ${dataParole(giorno)} non abbiamo ancora il turno.`), tastoLinkTurno(ctx)]),
    turniPdf(ctx, dati),
    ...(seguenti.length ? [h('h2', { class: 'farmacie-sezione cal-dopo' }, 'I giorni dopo'), ...seguenti.map((d) => h('button', { type: 'button', class: 'cal-riga', onclick: () => vai(d) },
      h('span', { class: 'cal-data' }, h('small', {}, nomeGiorno(d).slice(0, 3)), h('strong', {}, String(daIso(d).d))),
      h('span', { class: 'cal-nome' }, h('strong', {}, di(d).map((f) => pulisci(f.nome)).join(' e ')), h('small', {}, di(d).map((f) => f.indirizzo).filter(Boolean).join(' e '))),
      h('b', { 'aria-hidden': 'true' }, '›')))] : []),
    ultimo >= oggi && h('button', { type: 'button', class: 'turno-link cal-condividi', onclick: () => condividiMessaggio(ctx, messaggioSettimana(ctx.calendario, ctx.turno, oggi, dati.farmacie, INDIRIZZO_APP)) }, 'Condividi i turni della settimana'),
    ultimo < spostaGiorni(oggi, 7) && h('p', { class: 'nota' }, `Dopo il ${daIso(ultimo).d} ${MESI[daIso(ultimo).m - 1]} non abbiamo ancora i turni: aspettiamo il calendario nuovo.`),
    h('p', { class: 'nota' }, 'Turni da Asl Latina e farmaciediturno.org: possono cambiare. In emergenza 112.')
  ].filter(Boolean);
}

export function vistaFarmacie(ctx) {
  const dati = ctx.farmacie;
  const stato = ctx.statoFarmacie ??= statoPaginaFarmacie();
  ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, croceFarmacia(), 'Farmacie')]);
  if (!dati) {
    return [h('p', { class: 'vuoto' }, ctx.farmacieErrore
        ? 'Non riesco a caricare l\'elenco delle farmacie. Controlla la connessione e riprova.'
        : 'Carico l\'elenco delle farmacie…'),
      ctx.farmacieErrore && h('button', { type: 'button', class: 'pulsante', onclick: () => ctx.caricaFarmacie() }, 'Riprova'),
      tastoLinkTurno(ctx),
      h('p', { class: 'nota' }, 'In caso di emergenza chiama il 112.')].filter(Boolean);
  }
  if (stato.vista === 'mappa') return mappaFarmacie(ctx, stato, conOrariDiOggi(dati, ctx.turno), linguette(ctx, stato));
  return stato.vista === 'calendario' ? calendario(ctx, stato, dati) : elencoFarmacie(ctx, stato, dati);
}
