// Versione per computer: Farmacie, tutto in una pagina. A sinistra il turno e il mese in piccolo, al centro l'elenco con i filtri,
// a destra la mappa: tutto in una schermata, scorre solo l'elenco. Dal mese in piccolo si apre il calendario grande; i turni del mese e della settimana si scaricano in PDF (pdf-turni.js); dal nome di una farmacia la sua scheda.
// I dati e i calcoli sono gli stessi del telefono (farmacie.js).
import { h } from './dom.js';
import { turniAdesso, quandoTurno, orarioTurno, filtraFarmacie, raggruppa, testoOrari, testoChiusura, statoFarmacia, linkChiama, linkMappa, numeroLeggibile, adessoAprilia, validita, conOrariDiOggi,
  turniDelGiorno, prossimoTurno, ultimoGiorno, giornoFarmacia, calendarioValido, oggiAprilia, spostaGiorni, settimanaDi, daIso, nomeGiorno, dataParole, MESI, SERVIZI, serviziDi, conServizio,
  distanzaKm, testoDistanza, messaggioTurno, messaggioSettimana, pulisciNome } from './farmacie.js';
import { salvaPdf, settimanaBreve, nomeMese } from './pdf-turni.js';
import { dataEstesa, oggiIso } from './rifiuti.js';
import { gruppiDi, linkChiama as chiama } from './numeri.js';
import { mappaViva, allarga } from './mappa.js';
import { INDIRIZZO_APP } from './config.js';
import { fuori, segno, pillola, riquadro, numero, mappa, campo, finestra, maiuscola, nota, BORDI_MAPPA, vistePunti, tastiViste, versoIlPunto } from './pc-pezzi.js';

const PAGINA_TURNO = 'https://www.farmaciediturno.org/comune.asp?cod=59001';
const CENTRO = { lat: 41.5945, lon: 12.6505 };
const whatsapp = ({ text }, testo = 'WhatsApp') => fuori(`https://wa.me/?text=${encodeURIComponent(text)}`, { class: 'pc-tasto' }, testo);
const tasti = (ctx, f) => [linkChiama(f) && numero(ctx, linkChiama(f), numeroLeggibile(f.telefono), f.nome), linkMappa(f) && mappa(linkMappa(f), f.nome)].filter(Boolean);
const adesso = (quando) => { const m = adessoAprilia(quando).minuti; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

// ---------- scheda di una farmacia ----------

function scheda(ctx, f, dati) {
  const quando = new Date(), oggi = oggiAprilia(quando), stato = statoFarmacia(f, quando, dati);
  const contesto = { dati, calendario: ctx.calendario, turno: ctx.turno, elenco: dati.farmacie, quando };
  const prossimo = prossimoTurno(ctx.calendario, ctx.turno, f, oggi, dati.farmacie);
  const servizi = [...new Set(SERVIZI.flatMap((s) => serviziDi(f, s.id)))];
  const d = finestra(f.nome,
    h('p', { class: 'pc-sotto' }, f.indirizzo ?? f.localita),
    stato && h('p', { class: `pc-stato ${stato.tipo === 'aperta' ? 'si' : 'no'}` }, stato.testo),
    stato?.conferma && h('p', { class: 'pc-sotto' }, 'Fonti non concordi: chiama per conferma'),
    h('div', { class: 'pc-tasti' }, ...tasti(ctx, f), whatsapp({ text: [`💊 ${f.nome}`, f.indirizzo ?? f.localita, linkChiama(f) && `📞 ${numeroLeggibile(f.telefono)}`, linkMappa(f), '', `${INDIRIZZO_APP}farmacie`].filter((r) => r != null && r !== false).join('\n') })),
    prossimo && h('button', { type: 'button', class: 'pc-farm-prossimo', onclick: () => { d.close(); calendarioGrande(ctx, dati, prossimo); } }, h('small', {}, 'Prossimo turno'), h('strong', {}, prossimo === oggi ? 'Oggi, anche la notte' : `${maiuscola(dataParole(prossimo))}, anche la notte`)),
    h('h3', {}, 'Questa settimana'),
    h('ul', { class: 'pc-farm-sett' }, ...Array.from({ length: 7 }, (_, i) => { const iso = spostaGiorni(oggi, i), g = giornoFarmacia(f, iso, contesto); return h('li', { class: g.stato === 'turno' ? 'turno' : '' }, h('b', {}, `${nomeGiorno(iso).slice(0, 3)} ${daIso(iso).d}`), h('span', {}, g.orari)); })),
    servizi.length > 0 && h('h3', {}, 'Servizi'),
    servizi.length > 0 && h('div', { class: 'pc-pillole' }, ...servizi.map((s) => h('span', { class: 'pc-farm-servizio' }, maiuscola(s)))),
    servizi.length > 0 && nota('Da farmaciediturno.org: chiama per prenotare.'));
}

// ---------- calendario del mese grande ----------

/** Un pulsante per scaricare un PDF: il foglio con scritto PDF, cosa c'è dentro e di quando. */
function tastoPdf(ctx, dati, tipo, giorno) {
  const scritta = tipo === 'mese' ? 'Turni del mese' : 'Turni della settimana';
  const quando = tipo === 'mese' ? maiuscola(nomeMese(giorno)) : settimanaBreve(giorno);
  const sotto = h('small', {}, quando);
  // l'esito si scrive anche nel pulsante: con il calendario grande aperto l'avviso in basso resta dietro
  const esito = (breve, lungo) => { sotto.textContent = breve; ctx.avviso(lungo); setTimeout(() => { sotto.textContent = quando; }, 3500); };
  const tasto = h('button', { type: 'button', class: 'pc-pdf', title: `Scarica il PDF: ${quando}`, 'aria-label': `${scritta}, ${quando}: scarica il PDF`, 'data-fuoco': `pdf-${tipo}`, onclick: async () => {
    if (tasto.getAttribute('aria-busy')) return;
    tasto.setAttribute('aria-busy', 'true');
    try { await salvaPdf(tipo, giorno, { calendario: ctx.calendario, turno: ctx.turno, elenco: dati.farmacie }); esito('Scaricato', 'PDF scaricato: lo trovi tra i download'); } catch { esito('Non riuscito: riprova', 'Non riesco a preparare il PDF. Controlla la connessione e riprova.'); }
    tasto.removeAttribute('aria-busy');
  } }, h('img', { src: 'icone/pdf.svg', alt: '', width: 30, height: 36 }), h('span', {}, h('b', {}, scritta), sotto), segno('scarica'));
  return tasto;
}

function calendarioGrande(ctx, dati, giorno) {
  const oggi = oggiAprilia(), di = (iso) => turniDelGiorno(ctx.calendario, ctx.turno, iso, dati.farmacie);
  const dentro = h('div', { class: 'pc-farm-cal' });
  const disegna = () => {
    const { y, m } = daIso(giorno), primo = `${giorno.slice(0, 8)}01`;
    const vicino = (verso) => { const mese = new Date(Date.UTC(y, m - 1 + verso, 1)).toISOString().slice(0, 7); return Object.keys(ctx.calendario.giorni).filter((k) => k.startsWith(mese)).sort()[0]; };
    const freccia = (verso, testo, voce) => h('button', { type: 'button', class: 'pc-tasto', 'aria-label': voce, disabled: !vicino(verso), onclick: () => { giorno = vicino(verso); disegna(); } }, testo);
    const scelte = di(giorno), ultimo = ultimoGiorno(ctx.calendario);
    dentro.replaceChildren(
      h('div', {},
        h('div', { class: 'pc-farm-mese-testa' }, freccia(-1, '‹', 'Mese prima'), h('h3', {}, maiuscola(`${MESI[m - 1]} ${y}`)), freccia(1, '›', 'Mese dopo')),
        h('div', { class: 'pc-farm-mese' }, ...['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map((x) => h('span', {}, x)), ...Array.from({ length: settimanaDi(primo) - 1 }, () => h('i')),
          ...Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => { const iso = spostaGiorni(primo, i), l = di(iso); return h('button', { type: 'button', class: iso === oggi ? 'oggi' : '', disabled: !l.length, 'aria-pressed': String(iso === giorno), 'aria-label': `${dataParole(iso)}: ${l.map((f) => f.nome).join(' e ') || 'turno non ancora noto'}`, onclick: () => { giorno = iso; disegna(); } }, h('b', {}, String(i + 1)), h('small', {}, l.map((f) => pulisciNome(f.nome).replace(/ \(.*\)/, '')).join(' e '))); }))),
      h('div', { class: 'pc-colonna' },
        ...scelte.map((f) => h('section', { class: 'pc-turno' }, h('small', {}, maiuscola(dataParole(giorno))), h('strong', {}, pulisciNome(f.nome)), h('span', {}, f.indirizzo), h('b', {}, 'Di turno dalle 8:30 al mattino dopo'), h('div', { class: 'pc-tasti' }, ...tasti(ctx, f), whatsapp(messaggioTurno([f], giorno, INDIRIZZO_APP))))),
        !scelte.length && h('p', { class: 'pc-sotto' }, 'Per questo giorno non abbiamo ancora il turno.'),
        tastoPdf(ctx, dati, 'settimana', giorno), tastoPdf(ctx, dati, 'mese', giorno),
        ultimo >= oggi && whatsapp(messaggioSettimana(ctx.calendario, ctx.turno, oggi, dati.farmacie, INDIRIZZO_APP), 'Manda la settimana su WhatsApp'),
        ultimo < spostaGiorni(oggi, 7) && nota(`Dopo il ${daIso(ultimo).d} ${MESI[daIso(ultimo).m - 1]} non abbiamo ancora i turni: aspettiamo il calendario nuovo.`)));
    dentro.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  };
  finestra('Calendario dei turni', dentro).classList.add('larga');
  disegna();
}

/** Il mese in piccolo: un clic su un giorno apre quello grande. */
function meseInPiccolo(ctx, dati) {
  if (!calendarioValido(ctx.calendario)) return null;
  const oggi = oggiAprilia(), { y, m } = daIso(oggi), primo = `${oggi.slice(0, 8)}01`;
  return riquadro('Turni', { class: 'pc-imbottito', aLato: h('button', { type: 'button', class: 'pc-farm-link', 'data-fuoco': 'mese-grande', onclick: () => calendarioGrande(ctx, dati, oggi) }, `${maiuscola(MESI[m - 1])} ›`) },
    h('div', { class: 'pc-farm-mini' }, ...['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((x) => h('span', { 'aria-hidden': 'true' }, x)), ...Array.from({ length: settimanaDi(primo) - 1 }, () => h('i')),
      ...Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => { const iso = spostaGiorni(primo, i), l = turniDelGiorno(ctx.calendario, ctx.turno, iso, dati.farmacie); return h('button', { type: 'button', class: iso === oggi ? 'oggi' : '', disabled: !l.length, title: l.map((f) => f.nome).join(' e '), 'aria-label': `${dataParole(iso)}: ${l.map((f) => f.nome).join(' e ')}`, onclick: () => calendarioGrande(ctx, dati, iso) }, String(i + 1)); })));
}

// ---------- pagina ----------

export function farmacie(ctx) {
  const quando = new Date(), dati = ctx.farmacie, S = (ctx.pcFarmacie ??= { cerca: '', quali: 'aperte', mappa: { centro: { ...CENTRO }, zoom: 13, vedi: 'tutta' }, posizione: null, scelta: null });
  const base = { titolo: 'Farmacie', sotto: `${maiuscola(dataEstesa(oggiIso(quando)))}, ore ${adesso(quando)}`, id: 'farmacie' };
  if (!dati) return { ...base, corpo: [h('div', { class: 'pc-riquadro pc-imbottito' }, h('p', {}, ctx.farmacieErrore ? 'Non riesco a caricare l\'elenco delle farmacie. Controlla la connessione e riprova.' : 'Carico l\'elenco delle farmacie…'), h('div', { class: 'pc-tasti' }, ctx.farmacieErrore && h('button', { type: 'button', class: 'pc-tasto', onclick: () => ctx.caricaFarmacie() }, 'Riprova'), fuori(PAGINA_TURNO, { class: 'pc-tasto' }, 'Farmacia di turno sul sito ↗')))] };
  const t = turniAdesso(ctx.turno, dati.farmacie, quando), guardia = gruppiDi(ctx.numeri).flatMap((g) => g.voci).find((v) => /guardia medica/i.test(v.nome));
  const turno = (voce, i) => { const { nome, f } = voce; return h('section', { class: 'pc-turno', 'aria-label': 'Farmacia di turno' }, h('small', {}, i ? 'Di turno' : 'Di turno adesso'), h('strong', {}, f?.nome ?? nome), f?.indirizzo && h('span', {}, f.indirizzo), h('b', {}, quandoTurno(t, voce)), f && h('div', { class: 'pc-tasti' }, ...tasti(ctx, f), whatsapp(messaggioTurno([f], oggiAprilia(quando), INDIRIZZO_APP)))); };
  const dopo = (etichetta, elenco) => elenco.length > 0 && riquadro(maiuscola(etichetta.toLowerCase()), {}, ...elenco.map(({ nome, f, turno: orario }) => h('div', { class: 'pc-riga' }, h('div', { class: 'pc-testi' }, h('b', {}, f?.nome ?? nome), f?.indirizzo && h('small', {}, f.indirizzo)), h('span', { class: 'pc-orario' }, /fino a domani/i.test(orario) ? 'anche la notte' : orarioTurno(orario)))));

  const conOggi = conOrariDiOggi(dati, ctx.turno);
  const g = raggruppa(dati.farmacie, quando, conOggi), soliti = validita(adessoAprilia(quando), dati) === 'soliti';
  const aperte = g.aperte.map((x) => x.f.id), stato = new Map([...g.aperte, ...g.chiuse, ...g.incerte].map((x) => [x.f.id, x.stato]));
  const tutte = [...g.aperte, ...g.chiuse, ...g.incerte].map((x) => x.f);
  const diTurno = new Set(t.ora.map((x) => x.f?.id));
  const scegliibili = () => {
    // cercando un nome si guarda in tutto l'elenco, non solo tra quelle aperte
    let l = S.cerca.trim() ? filtraFarmacie(tutte, { cerca: S.cerca }) : S.quali === 'aperte' ? tutte.filter((f) => aperte.includes(f.id)) : S.quali === 'tutte' ? tutte : conServizio(tutte, S.quali);
    if (S.posizione) l = [...l].sort((a, b) => (distanzaKm(S.posizione, a) ?? Infinity) - (distanzaKm(S.posizione, b) ?? Infinity));
    return l;
  };
  let scelte = scegliibili();
  const lista = h('div', { class: 'pc-riquadro', 'data-scorre': `farmacie-${S.quali}` });
  const riga = (f, i) => {
    const s = stato.get(f.id), servizio = SERVIZI.some((x) => x.id === S.quali) && !S.cerca.trim();
    const km = S.posizione && testoDistanza(distanzaKm(S.posizione, f), f.posizioneIndicativa);
    return h('article', { class: `pc-riga pc-farm-riga${f.id === S.scelta ? ' scelto' : ''}`, 'data-id': f.id, onmouseenter: () => accendi(f.id, true), onmouseleave: () => accendi(f.id, false), onclick: (e) => { if (!e.target.closest('a, button')) scegliFarmacia(f.id); } },
      h('span', { class: `pc-farm-numero${diTurno.has(f.id) ? ' turno' : ''}${s?.tipo === 'aperta' ? '' : ' chiusa'}`, 'aria-hidden': 'true' }, f.lat != null ? String(i + 1) : '–'),
      h('div', { class: 'pc-testi' },
        h('button', { type: 'button', class: 'pc-farm-nome', 'data-fuoco': `farm-${f.id}`, onclick: () => (f.lat != null ? scegliFarmacia(f.id) : scheda(ctx, f, conOggi)) }, f.nome, diTurno.has(f.id) && ' · di turno'),
        h('small', {}, [f.indirizzo ?? f.localita, km].filter(Boolean).join(' · ')),
        s && h('span', { class: `pc-stato ${s.tipo === 'aperta' ? 'si' : 'no'}` }, s.tipo === 'aperta' && segno('spunta'), s.testo),
        servizio && h('small', {}, maiuscola(serviziDi(f, S.quali).join(', ')))),
      h('div', { class: 'pc-tasti' }, linkChiama(f) && numero(ctx, linkChiama(f), numeroLeggibile(f.telefono), f.nome), linkMappa(f) && mappa(linkMappa(f), f.nome, '')));
  };
  // la mappa: le stesse farmacie dell'elenco, con gli stessi numeri. In centro sono vicine: si allargano, e una linea porta al punto vero
  const segni = (dove) => {
    const conPosto = scelte.map((f, i) => ({ f, i })).filter(({ f }) => f.lat != null), veri = conPosto.map(({ f }) => dove(f)), posti = allarga(veri, 36);
    return [...conPosto.flatMap(({ f, i }, n) => {
      const p = posti[n], v = veri[n], lungo = Math.hypot(p.x - v.x, p.y - v.y);
      return [lungo > 12 && h('span', { class: 'pc-farm-filo', 'aria-hidden': 'true', style: `left:${v.x}px;top:${v.y}px;width:${lungo}px;transform:rotate(${Math.atan2(p.y - v.y, p.x - v.x)}rad)` }),
        h('button', { type: 'button', 'data-id': f.id, class: `pc-farm-spillo${diTurno.has(f.id) ? ' turno' : ''}${stato.get(f.id)?.tipo === 'aperta' ? '' : ' chiusa'}${f.id === S.scelta ? ' scelto' : ''}`, style: `left:${p.x}px;top:${p.y}px`, title: f.nome, 'aria-label': `${i + 1}: ${f.nome}`, onmouseenter: () => accendi(f.id, true), onmouseleave: () => accendi(f.id, false), onclick: () => scegliFarmacia(f.id) }, String(i + 1))];
    }), S.posizione && h('span', { class: 'mappa-io', role: 'img', 'aria-label': 'Tu sei qui', style: `left:${dove(S.posizione).x}px;top:${dove(S.posizione).y}px` })].filter(Boolean);
  };
  const accendi = (id, si) => document.querySelectorAll(`.pc-farm [data-id="${id}"]`).forEach((x) => x.classList.toggle('acceso', si));
  const cartellino = h('div', { class: 'pc-cartellino', 'aria-live': 'polite' });
  const mostraCartellino = () => {
    const f = scelte.find((x) => x.id === S.scelta), s = f && stato.get(f.id);
    cartellino.hidden = !f;
    cartellino.replaceChildren(...(f ? [h('button', { type: 'button', class: 'pc-azzera', 'aria-label': 'Chiudi', onclick: () => scegliFarmacia(null) }, segno('chiudi')),
      h('strong', {}, f.nome), h('small', {}, f.indirizzo ?? f.localita), s && h('span', { class: `pc-stato ${s.tipo === 'aperta' ? 'si' : 'no'}` }, s.testo), h('small', {}, testoOrari(f, quando, conOggi)),
      h('div', { class: 'pc-tasti' }, linkChiama(f) && numero(ctx, linkChiama(f), numeroLeggibile(f.telefono), f.nome), linkMappa(f) && mappa(linkMappa(f), f.nome, 'Portami lì'), h('button', { type: 'button', class: 'pc-tasto', onclick: () => scheda(ctx, f, conOggi) }, 'Orari e servizi'))] : []));
  };
  function scegliFarmacia(id) {
    S.scelta = id; versoIlPunto(S.mappa, scelte.find((f) => f.id === id));
    mostra(); viva.mostra();
    lista.querySelector('.scelto')?.scrollIntoView({ block: 'nearest' });
  }
  const vicino = () => {
    const no = () => ctx.avviso('Non riesco a usare la posizione');
    if (!navigator.geolocation) return no();
    navigator.geolocation.getCurrentPosition((p) => { S.posizione = { lat: p.coords.latitude, lon: p.coords.longitude }; S.mappa = { centro: { ...S.posizione }, zoom: 14, vedi: null }; ctx.ridisegna(); }, no, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };
  const viva = mappaViva({ stato: S.mappa, segni, io: vicino, bordi: BORDI_MAPPA, viste: vistePunti(() => (scelte.some((f) => f.lat != null) ? scelte : tutte)) });
  const mostra = () => {
    scelte = scegliibili();
    const vuoto = S.cerca.trim() ? 'Nessuna farmacia trovata.' : g.chiuse.some((x) => x.stato?.tipo === 'festivo') ? 'Oggi è festa: è aperta solo la farmacia di turno.' : t.ora.length ? 'In questo momento è aperta solo la farmacia di turno.' : 'In questo momento non risultano farmacie aperte.';
    lista.replaceChildren(...(scelte.length ? scelte.map(riga) : [h('p', { class: 'vuoto' }, vuoto)]));
    mostraCartellino();
  };
  mostra();
  const scegli = (quali) => () => { S.quali = quali; S.cerca = ''; S.scelta = null; ctx.ridisegna(); };
  const filtro = (testo, quali) => pillola(testo, S.quali === quali && !S.cerca.trim(), scegli(quali), `filtro-${quali}`);
  return { ...base,
    destra: h('div', { class: 'pc-farm-alto' }, calendarioValido(ctx.calendario) && tastoPdf(ctx, dati, 'settimana', oggiAprilia(quando)), calendarioValido(ctx.calendario) && tastoPdf(ctx, dati, 'mese', oggiAprilia(quando)),
      campo({ id: 'pc-cerca-farmacie', invito: 'Cerca farmacia o via', valore: S.cerca, cambia: (x) => { S.cerca = x; mostra(); viva.mostra(); } })),
    corpo: [h('div', { class: 'pc-farm' },
      h('aside', { class: 'pc-colonna' },
        ...(t.ora.length ? t.ora.map(turno) : [h('section', { class: 'pc-turno' }, h('small', {}, 'Di turno oggi'), h('strong', {}, 'Guarda chi è di turno'), h('div', { class: 'pc-tasti' }, fuori(PAGINA_TURNO, { class: 'pc-mappa' }, 'Apri il sito ↗')))]),
        meseInPiccolo(ctx, dati),
        dopo(t.etichettaAnche || 'Anche', t.anche), dopo(t.etichettaDomani, t.domani),
        guardia && h('section', { class: 'pc-riquadro pc-riga' }, segno('telefono'), h('div', { class: 'pc-testi' }, h('b', {}, 'Serve un medico?'), h('small', {}, 'Guardia medica')), numero(ctx, chiama(guardia.telefono), guardia.numero, guardia.nome, 'pc-numero'))),
      h('div', { class: 'pc-colonna pc-farm-elenco' },
        h('div', { class: 'pc-pillole', role: 'group', 'aria-label': 'Quali farmacie' }, filtro(`${soliti ? 'Di solito aperte ora' : 'Aperte adesso'} (${aperte.length})`, 'aperte'), filtro(`Tutte e ${tutte.length}`, 'tutte'), ...SERVIZI.map((s) => filtro(`${s.simbolo} ${s.nome}`, s.id))),
        soliti && nota(`Orari del ${dati.validoAnno}: il calendario nuovo non è ancora uscito. Prima di andare, chiama.`),
        lista),
      h('aside', { class: 'carb-mappa pc-carb pc-farm-mappa' }, h('div', { class: 'carb-area' }, ...viva.elementi, tastiViste(S.mappa, viva), cartellino))),
      nota('Turni da ', fuori(ctx.turno?.fonte?.link ?? PAGINA_TURNO, {}, ctx.turno?.fonte?.nome ?? 'farmaciediturno.org'), ', orari da Federfarma Latina. Le posizioni sulla mappa possono essere approssimative. Prima di partire conviene una telefonata. In emergenza 112.')] };
}
