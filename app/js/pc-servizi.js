// Versione per computer: Rifiuti, Meteo, Necrologi e Numeri utili. I dati e i calcoli sono gli stessi del telefono.
import { h, icona } from './dom.js';
import { turniAdesso, quandoTurno, linkChiama, linkMappa, numeroLeggibile, adessoAprilia, conOrariDiOggi } from './farmacie.js';
import { ZONE, TIPI, NOMI, ECO_SPORTELLO, PAGINA_UFFICIALE, rifiutiValidi, giorniZona, oggiIso, piuGiorni, prossimiGiorni, tipoDelGiorno, tipoUsuale, dateDelTipo, avvisoFeste, dataEstesa, nomeGiorno as giornoSettimana, numeroGiorno, giornoEMese, ultimoGiorno, luoghiBrevi, cercaOggetto, cosaButtoValido, doveVa } from './rifiuti.js';
import { tessera } from './viste-rifiuti.js';
import { descrizioneMeteo, meteoValido, nomeGiorno, oraDi, dataLocale, livelloUv, livelloAria, direzioneVento, modelliUsati, momentiDelleOre, riassuntoOre, ventoAParole, PIOGGIA_PROBABILE } from './meteo.js';
import { apriDettaglioGiorno, LINK_ALLERTE } from './viste.js';
import { necrologiValidi, elencoPerGiorno, tuttiRecenti, titoloGiorno, giornoDecesso, luogoDiviso, funeraleIniziato, rigaFunerale, rigaMorte, PAGINA_ANNUNCI, PAGINA_FANTINI, PAGINA_CAROSI, PAGINA_FUNER24, GIORNI_TENUTI } from './necrologi.js';
import { CANDELA, TITOLO_RECENTI } from './viste-necrologi.js';
import { gruppiDi, numeriValidi, statoVoce, corrisponde, semplice, linkChiama as chiama, linkMappa as mappaVoce } from './numeri.js';
import { TIPI_CARBURANTE, CENTRO, tipoValido, nomeTipo, carburantiValidi, carburantiRecenti, quandoLetti, euro, classifica, piuVicini, testoKm, linkPortami, fascia, risparmio, LITRI_PIENO } from './carburanti.js';
import { segniPrezzi, unita, sottoIlPrezzo, quando as aggiornato } from './viste-carburanti.js';
import { mappaViva } from './mappa.js';
import { fuori, segno, tempo, pillola, riquadro, numero, mappa, campo, maiuscola, nota, BORDI_MAPPA, vistePunti, tastiViste, versoIlPunto, tastoPdfMese } from './pc-pezzi.js';
import { mesiPronti, daiPdfRifiuti } from './pdf-rifiuti.js';

const adesso = (quando) => { const m = adessoAprilia(quando).minuti; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const dataEOra = (quando) => `${maiuscola(dataEstesa(oggiIso(quando)))}, ore ${adesso(quando)}`;
const voceUtile = (ctx, regola) => gruppiDi(ctx.numeri).flatMap((g) => g.voci).find((v) => regola.test(v.nome));
const cercaMappa = (posto) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${posto}, Aprilia LT`)}`;

// ---------- Rifiuti ----------

const dove = (ctx, o) => doveVa(o, ctx.rifiuti, ctx.impostazioni.zonaRifiuti);

function cosaButto(ctx) {
  if (!cosaButtoValido(ctx.cosaButto)) return null;
  const esito = h('div', { class: 'pc-esito', 'aria-live': 'polite' });
  const mostra = (t) => {
    ctx.pcOggetto = t;
    const trovati = cercaOggetto(ctx.cosaButto, t, 5);
    esito.replaceChildren(...(!t.trim() ? [] : trovati.length ? trovati.map((o) => h('div', { class: 'pc-oggetto' }, TIPI.includes(o.dove[0]) ? tessera(o.dove[0], 'mini') : h('span', { class: 'rif-tessera mini rif-N', 'aria-hidden': 'true' }, segno('mappa')), h('div', { class: 'pc-testi' }, h('b', {}, o.nome), h('small', {}, dove(ctx, o))))) : [nota('Non lo trovo. Prova con un\'altra parola, o chiama il numero verde 800 066 006.')]));
  };
  mostra(ctx.pcOggetto ?? '');
  const esempi = ['Cartoni delle pizze', 'Pile', 'Olio'];
  const c = campo({ id: 'pc-cosa-butto', invito: 'Scrivi un oggetto: pizza, pila, bicchiere…', valore: ctx.pcOggetto, cambia: mostra });
  return riquadro('Cosa butto?', { class: 'pc-imbottito' }, c, h('div', { class: 'pc-pillole' }, ...esempi.map((e) => pillola(e, false, () => { c.querySelector('input').value = e; mostra(e); }))), esito, nota('Dall\'', fuori(ctx.cosaButto.fonte.link, {}, 'Ecoglossario di Progetto Ambiente'), '.'));
}

function calendario(ctx, zona, oggi) {
  const lunedi = piuGiorni(oggi, -((new Date(`${oggi}T12:00:00Z`).getUTCDay() + 6) % 7)), giorni = Array.from({ length: 28 }, (_, i) => piuGiorni(lunedi, i));
  const casella = (data) => {
    const tipo = tipoDelGiorno(ctx.rifiuti, zona, data), feste = tipo && data >= oggi && tipoUsuale(ctx.rifiuti, zona, data) !== tipo && tipoUsuale(ctx.rifiuti, zona, data) != null;
    return h('li', { class: `pc-giorno ${tipo && tipo !== '-' ? `rif-${tipo}` : 'niente'}${data < oggi ? ' passato' : ''}${data === oggi ? ' oggi' : ''}`, 'aria-label': `${dataEstesa(data)}: ${tipo ? NOMI[tipo] : 'non si sa'}${feste ? ', cambiato per le feste' : ''}`, 'aria-current': data === oggi ? 'date' : null },
      h('b', {}, String(numeroGiorno(data))), h('span', {}, tipo ? (tipo === '-' ? 'Nessuna' : NOMI[tipo]) : ''), feste && h('small', { title: 'Giorno cambiato per le feste' }, 'FESTE'));
  };
  const pdf = ctx.rifiuti.zone[String(zona)].pdf, mesi = mesiPronti(ctx.rifiuti, zona, oggi);
  return riquadro(`Dal ${giornoEMese(giorni[0])} al ${giornoEMese(giorni[27])}`, { class: 'pc-calendario', aLato: pdf && fuori(pdf, { class: 'pc-mappa' }, segno('foglio'), 'Calendario ufficiale') },
    h('div', { class: 'pc-settimana', 'aria-hidden': 'true' }, ...['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map((x) => h('span', {}, x))), h('ul', { class: 'pc-giorni' }, ...giorni.map(casella)),
    mesi.length > 0 && h('div', { class: 'pc-rif-mesi' }, ...mesi.map((m) => tastoPdfMese(m, () => daiPdfRifiuti(m.giorno, { dati: ctx.rifiuti, zona })))));
}

export function rifiuti(ctx) {
  const zona = ctx.impostazioni.zonaRifiuti, oggi = oggiIso(), z = ZONE.find((x) => x.n === zona);
  const eco = voceUtile(ctx, /ecocentro/i), quando = new Date();
  const altri = [cosaButto(ctx),
    eco && riquadro(eco.nome, { class: 'pc-imbottito' }, h('p', {}, eco.indirizzo), eco.descrizione && h('p', { class: 'pc-sotto' }, eco.descrizione), statoVoce(eco, quando) && h('p', { class: `pc-stato ${statoVoce(eco, quando).tipo === 'aperto' ? 'si' : 'no'}` }, statoVoce(eco, quando).testo),
      h('div', { class: 'pc-tasti' }, chiama(eco.telefono) && numero(ctx, chiama(eco.telefono), eco.numero, eco.nome), mappaVoce(eco) && mappa(mappaVoce(eco), eco.nome))),
    riquadro('Eco sportello', { class: 'pc-imbottito' }, h('p', {}, ECO_SPORTELLO.indirizzo), h('p', { class: 'pc-sotto' }, ECO_SPORTELLO.orari), h('p', { class: 'pc-sotto' }, ECO_SPORTELLO.nota), h('div', { class: 'pc-tasti' }, mappa(cercaMappa(ECO_SPORTELLO.indirizzo), 'l\'Eco sportello')))].filter(Boolean);
  const base = { titolo: 'Raccolta differenziata', id: 'rifiuti', destra: h('div', { class: 'pc-pillole', role: 'group', 'aria-label': 'La tua zona' }, ...ZONE.map((x) => pillola(`Zona ${x.n}`, x.n === zona, () => ctx.cambiaImpostazioni({ zonaRifiuti: x.n }), `zona-${x.n}`))) };
  if (!z) return { ...base, sotto: 'Scegli la zona dove abiti: resta solo su questo computer', corpo: [riquadro('In quale zona abiti?', { aLato: fuori(PAGINA_UFFICIALE, { class: 'pc-mappa' }, segno('mappa'), 'Mappa delle zone') }, h('div', { class: 'pc-zone' }, ...ZONE.map((x) => h('button', { type: 'button', class: 'pc-zona', onclick: () => ctx.cambiaImpostazioni({ zonaRifiuti: x.n }) }, h('b', {}, `Zona ${x.n}`), h('span', {}, x.luoghi))))), h('div', { class: 'pc-tre' }, ...altri)] };
  const sotto = h('span', { title: z.luoghi }, `Zona ${zona}: ${luoghiBrevi(zona, 5)}`);
  const giorni = giorniZona(ctx.rifiuti, zona) ? prossimiGiorni(ctx.rifiuti, zona, oggi, 6) : [];
  if (!giorni.length) return { ...base, sotto, corpo: [h('div', { class: 'pc-riquadro pc-imbottito' }, h('p', {}, 'I giorni di raccolta non sono disponibili in questo momento.'), h('div', { class: 'pc-tasti' }, fuori(PAGINA_UFFICIALE, { class: 'pc-tasto' }, 'Calendario sul sito ufficiale ↗'))), h('div', { class: 'pc-tre' }, ...altri)] };
  const avviso = avvisoFeste(ctx.rifiuti, zona, oggi), fine = ultimoGiorno(ctx.rifiuti, zona);
  return { ...base, sotto, corpo: [
    h('div', { class: 'pc-due rifiuti' },
      h('aside', { class: 'pc-colonna' },
        h('section', { class: 'pc-riquadro pc-imbottito pc-oggi', 'aria-label': 'Oggi' }, h('small', {}, `Oggi, ${giornoSettimana(oggi)} ${numeroGiorno(oggi)}`), h('div', {}, tessera(giorni[0].tipo, 'tess-grande'), h('strong', {}, giorni[0].tipo === '-' ? 'Non c\'è raccolta' : NOMI[giorni[0].tipo]))),
        h('section', { class: 'pc-riquadro', 'aria-label': 'I prossimi giorni' }, ...giorni.slice(1).map((g) => h('div', { class: `pc-riga${g.tipo === '-' ? ' spenta' : ''}` }, tessera(g.tipo, 'mini'), h('b', { class: 'pc-testi' }, NOMI[g.tipo]), h('span', { class: 'pc-sotto' }, `${maiuscola(giornoSettimana(g.data))} ${numeroGiorno(g.data)}`))))),
      calendario(ctx, zona, oggi)),
    avviso && h('p', { class: 'pc-allarme' }, segno('avviso'), h('span', {}, h('b', {}, 'Feste: '), avviso)),
    h('div', { class: 'pc-tre' }, ...altri),
    nota('Calendario di ', fuori(PAGINA_UFFICIALE, {}, 'Progetto Ambiente'), `${fine ? `, valido fino al ${giornoEMese(fine)} ${fine.slice(0, 4)}` : ''}. Scioperi e avvisi dell'ultimo momento sono sul sito ufficiale. Numero verde 800 066 006.`)] };
}

// ---------- Meteo ----------

const riquadroMeteo = (nome, simbolo, valore, sotto) => h('div', { class: 'pc-dato' }, h('span', {}, segno(simbolo), nome), h('strong', {}, valore), sotto && h('small', {}, sotto));

/** Le prossime ore: una per una con il vento; con un file vecchio, le fasce di 2 ore che ci sono. Quelle già passate non si mostrano. */
export function oreDaMostrare(m, quando = new Date()) {
  const ora = `${oggiIso(quando)}T${String(Math.floor(adessoAprilia(quando).minuti / 60)).padStart(2, '0')}:00`;
  return (m.oraPerOra?.length ? m.oraPerOra : m.ore).filter((o) => o.ora >= ora).slice(0, 24);
}

const scrittaPioggia = (p) => (p < 10 ? 'Niente pioggia' : `Pioggia ${p}%`);
const classePioggia = (p, base) => `${base}${p >= PIOGGIA_PROBABILE ? ' piove' : ''}`;

/** Quattro momenti della giornata; sotto, le ore di quello scelto. La scelta resta anche quando la pagina si ridisegna. */
function prossimeOre(ctx, ore, oggi) {
  const momenti = momentiDelleOre(ore, oggi), frase = riassuntoOre(momenti.flatMap((x) => x.ore), oggi);
  const dettaglio = h('div', { class: 'pc-dettaglio-ore' });
  const scelto = momenti.find((x) => x.chiave === ctx.pcMomento) ?? momenti[0]; // il momento già passato lascia il posto al primo
  const mostra = (x) => dettaglio.replaceChildren(h('h3', {}, `${x.nome}, ora per ora`), h('ul', {}, ...x.ore.map((o) =>
    h('li', {}, h('b', {}, `Ore ${Number(o.ora.slice(11, 13))}`), tempo(o.codice, o.giorno), h('strong', {}, `${o.temp}°`), o.pioggia != null && h('span', { class: classePioggia(o.pioggia, '') }, scrittaPioggia(o.pioggia).toLowerCase())))));
  const tasti = momenti.map((x) => h('button', { type: 'button', class: 'pc-momento', 'aria-pressed': String(x === scelto), 'data-fuoco': `momento-${x.chiave}`,
    onclick: () => { ctx.pcMomento = x.chiave; tasti.forEach((t, i) => t.setAttribute('aria-pressed', String(momenti[i] === x))); mostra(x); } },
    h('span', { class: 'pc-momento-nome' }, h('b', {}, x.nome), h('small', {}, `${x.dalle}-${x.alle}`)),
    h('span', { class: 'pc-momento-gradi' }, tempo(x.codice, x.giorno), h('strong', {}, x.min === x.max ? `${x.max}°` : `${x.min}-${x.max}°`)),
    h('b', {}, descrizioneMeteo(x.codice, x.giorno).testo),
    x.pioggia != null && h('span', { class: classePioggia(x.pioggia, 'pc-momento-dato') }, segno('goccia'), scrittaPioggia(x.pioggia)),
    x.vento != null && h('span', { class: 'pc-momento-dato' }, segno('vento'), `Vento ${ventoAParole(x.vento)}`)));
  mostra(scelto);
  return riquadro('Le prossime ore', { class: 'pc-imbottito pc-ore' }, h('p', { class: 'pc-frase' }, h('b', {}, frase.pioggia), ` ${frase.gradi}`), h('div', { class: 'pc-momenti' }, ...tasti), dettaglio);
}

export function meteo(ctx) {
  const m = ctx.meteo, quando = new Date(), base = { titolo: 'Meteo ad Aprilia', sotto: dataEOra(quando), id: 'meteo' };
  const allerte = riquadro('Allerte meteo', { class: 'pc-imbottito' }, h('p', { class: 'pc-sotto' }, 'Non sono automatiche: con il maltempo controlla i siti della Protezione civile.'), h('div', { class: 'pc-tasti' }, ...LINK_ALLERTE.map(([, nome, link]) => fuori(link, { class: 'pc-tasto' }, `${nome} ↗`))));
  if (!meteoValido(m)) return { ...base, corpo: [h('div', { class: 'pc-riquadro pc-imbottito' }, h('p', {}, 'Il meteo non è disponibile in questo momento. Riprova tra poco.')), allerte] };
  const oggi = dataLocale(m), g = m.giorni.find((x) => x.data === oggi), a = m.adesso, uv = livelloUv(g?.uv), aria = livelloAria(m.aria?.aqi), vento = direzioneVento(a.direzione);
  const senzaZero = (t) => String(t).replace(/^0/, '');
  const pioggia = g?.pioggia == null ? null : g.pioggia >= 30 ? `Pioggia al ${g.pioggia}%` : 'Pioggia poco probabile';
  const ore = oreDaMostrare(m, quando);
  const min = Math.min(...m.giorni.map((x) => x.min)), max = Math.max(...m.giorni.map((x) => x.max)), scala = Math.max(1, max - min);
  const modelli = modelliUsati(m);
  return { ...base, corpo: [
    h('div', { class: 'pc-meteo-testa' },
      h('section', { class: 'pc-meteo adesso', 'aria-label': 'Adesso' }, h('div', { class: 'pc-meteo-ora' }, tempo(a.codice, a.giorno), h('strong', {}, `${a.temp}°`), h('div', {}, h('b', {}, descrizioneMeteo(a.codice, a.giorno).testo), a.percepita != null && h('span', {}, `Se ne sentono ${a.percepita}°`), g && h('span', {}, `Massima ${g.max}°, minima ${g.min}°`), pioggia && h('em', {}, pioggia)))),
      h('div', { class: 'pc-dati' }, g?.pioggia != null && riquadroMeteo('Pioggia', 'goccia', `${g.pioggia}%`, g.mm >= 1 ? `${Math.round(g.mm)} mm oggi` : 'per tutto il giorno'), a.vento != null && riquadroMeteo('Vento', 'vento', `${a.vento} km/h`, [vento && `da ${vento.nome}`, a.raffiche >= 20 && `raffiche a ${a.raffiche}`].filter(Boolean).join(', ')), a.umidita != null && riquadroMeteo('Umidità', 'goccia', `${a.umidita}%`),
        uv && riquadroMeteo('Raggi UV', 'sole', String(g.uv).replace('.', ','), `${uv.testo.toLowerCase()}, massimo di oggi`), aria && riquadroMeteo('Aria', 'foglia', aria.testo, `indice ${m.aria.aqi}`), g?.tramonto && riquadroMeteo('Tramonto', 'luna', senzaZero(g.tramonto), g.alba && `alba alle ${senzaZero(g.alba)}`))),
    ore.length > 0 && prossimeOre(ctx, ore, oggiIso(quando)),
    riquadro(`I prossimi ${m.giorni.length} giorni`, {}, ...m.giorni.map((x) => h('button', { type: 'button', class: 'pc-riga pc-giornata', title: 'Vedi i dettagli', onclick: () => apriDettaglioGiorno(x, oggi, ctx) },
      h('b', {}, nomeGiorno(x.data, oggi)), h('span', { class: 'pc-sotto' }, giornoEMese(x.data)), tempo(x.codice), h('span', { class: 'pc-testi' }, descrizioneMeteo(x.codice).testo), h('span', { class: 'pc-min' }, `${x.min}°`),
      h('span', { class: 'pc-barretta', 'aria-hidden': 'true' }, h('i', { style: `left:${((x.min - min) / scala) * 100}%;right:${((max - x.max) / scala) * 100}%` })), h('b', { class: 'pc-max' }, `${x.max}°`), h('span', { class: 'pc-goccia' }, segno('goccia'), x.pioggia != null ? `${x.pioggia}%` : '')))),
    allerte,
    nota('Previsioni di ', fuori('https://open-meteo.com/', {}, 'Open-Meteo.com'), ` (CC BY 4.0), aggiornate ogni ora${modelli.length ? `. Media dei modelli ${modelli.join(', ')}` : ''}.`)] };
}

// ---------- Necrologi ----------

export function necrologi(ctx) {
  const oggi = oggiIso(), minuti = adessoAprilia().minuti, tutti = tuttiRecenti(ctx.necrologi, oggi);
  const fonti = nota('Annunci delle agenzie funebri da ', fuori(PAGINA_ANNUNCI, {}, 'Aprilia News'), ', ', fuori(PAGINA_FANTINI, {}, 'Fantini Zanettini'), ' e ', fuori(PAGINA_CAROSI, {}, 'Carosi'), '; altri su ', fuori(PAGINA_FUNER24, {}, 'Funer24'), `. Qui restano ${GIORNI_TENUTI} giorni. Cliccando un nome si apre l'annuncio originale.`);
  const base = { titolo: 'Necrologi', sotto: 'Prossimi funerali e chi ci ha lasciato di recente', id: 'necrologi' };
  if (!tutti.length) return { ...base, corpo: [h('div', { class: 'pc-riquadro pc-imbottito' }, h('p', {}, necrologiValidi(ctx.necrologi) ? 'Nessun annuncio recente.' : 'Gli annunci non sono disponibili in questo momento.')), fonti] };
  const nome = (a) => fuori(a.link, { class: 'pc-nome' }, a.nome, Number.isInteger(a.eta) && a.eta > 0 && a.eta < 125 && h('small', {}, ` ${a.eta} anni`));
  const funerale = (a) => { const [chiesa, zona] = luogoDiviso(a.funerale.luogo); return h('article', { class: 'pc-riga' }, h('span', { class: 'pc-ora' }, a.funerale.ora ?? '', funeraleIniziato(a.funerale, oggi, minuti) && h('small', {}, 'iniziato')), h('div', { class: 'pc-testi' }, nome(a), chiesa && h('span', {}, chiesa), zona && h('small', {}, zona)), a.funerale.luogo && mappa(cercaMappa(a.funerale.luogo.replace(/[()]/g, ' ')), a.funerale.luogo)); };
  const semplicita = (a, sotto) => h('article', { class: 'pc-riga' }, h('span', { class: 'pc-candela', 'aria-hidden': 'true' }, icona(CANDELA)), h('div', { class: 'pc-testi' }, nome(a), h('small', {}, sotto)), h('span', { class: 'pc-freccia', 'aria-hidden': 'true' }, '↗'));
  const { recenti, funerali, daConfermare, svolti } = elencoPerGiorno(ctx.necrologi, oggi, minuti);
  const corpo = h('div', {});
  const mostra = () => {
    const q = semplice(ctx.pcCercaNec).trim();
    if (q) { const trovati = tutti.filter((a) => semplice(a.nome).includes(q)); return corpo.replaceChildren(riquadro(`Annunci con "${ctx.pcCercaNec.trim()}"`, {}, ...(trovati.length ? trovati.map((a) => semplicita(a, `${rigaMorte(a, oggi) ?? ''} · ${rigaFunerale(a, oggi, minuti)}`)) : [h('p', { class: 'vuoto' }, 'Nessun annuncio con questo nome.')]))); }
    return corpo.replaceChildren(h('div', { class: 'pc-due necrologi' },
      h('div', { class: 'pc-colonna' }, h('section', { class: 'pc-riquadro', 'aria-label': 'Prossimi funerali' }, ...(funerali.length ? funerali.flatMap((g) => [h('h2', { class: 'pc-fascia-giorno' }, titoloGiorno(g.data, oggi).join(', ')), ...g.annunci.map(funerale)]) : [h('p', { class: 'vuoto' }, 'Nessun funerale in programma.')])),
        svolti.length > 0 && riquadro('Funerali già svolti', {}, ...svolti.slice(0, ctx.necTutti ? 99 : 5).map((a) => semplicita(a, `Funerale svolto il ${giornoEMese(a.funerale.data)}`)), svolti.length > 5 && !ctx.necTutti && h('button', { type: 'button', class: 'pc-voce tutte', onclick: () => { ctx.necTutti = true; ctx.ridisegna(); } }, `Mostra altri ${svolti.length - 5}`))),
      h('aside', { class: 'pc-colonna' }, recenti.length > 0 && riquadro(TITOLO_RECENTI, {}, ...recenti.flatMap((g) => g.annunci.map((a) => semplicita(a, giornoDecesso(g.data, oggi).join(', '))))),
        daConfermare.length > 0 && riquadro('Funerale da confermare', {}, ...daConfermare.slice(0, 8).map((a) => semplicita(a, rigaMorte(a, oggi) ?? ''))))));
  };
  mostra();
  return { ...base, destra: campo({ id: 'pc-cerca-necrologi', invito: 'Cerca un nome', valore: ctx.pcCercaNec, cambia: (t) => { ctx.pcCercaNec = t; mostra(); } }), corpo: [corpo, fonti] };
}

// ---------- Numeri utili ----------

export function numeri(ctx) {
  const quando = new Date(), valido = numeriValidi(ctx.numeri), corpo = h('div', { class: 'pc-gruppi' });
  const turno = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando), f = turno.ora[0]?.f;
  const farmacia = f && { nome: 'Farmacia di turno', descrizione: f.nome, indirizzo: f.indirizzo, numero: linkChiama(f) && numeroLeggibile(f.telefono), telefono: linkChiama(f) && f.telefono, parole: 'farmacia notte turno', mappa: linkMappa(f), h24: quandoTurno(turno, turno.ora[0]) };
  const riga = (v) => {
    const stato = statoVoce(v, quando), dove = v.mappa ?? mappaVoce(v), alt = v.alternativo;
    return h('article', { class: 'pc-riga' }, h('div', { class: 'pc-testi' }, h('b', {}, v.nome), h('small', {}, [v.descrizione, v.indirizzo].filter(Boolean).join(', ')), alt && h('small', {}, `${alt.testo}: ${alt.numero}`), stato && h('span', { class: `pc-stato ${stato.tipo === 'aperto' ? 'si' : 'no'}` }, stato.testo)), dove && mappa(dove, v.nome, ''), chiama(v.telefono) && numero(ctx, chiama(v.telefono), v.numero, v.nome, 'pc-numero'));
  };
  const mostra = () => {
    const q = ctx.numCerca ?? '', gruppi = gruppiDi(ctx.numeri).map((g) => [g.nome, [...(g.id === 'salute' && farmacia ? [farmacia] : []), ...g.voci].filter((v) => corrisponde(v, q))]).filter(([, v]) => v.length);
    corpo.replaceChildren(...(gruppi.length ? gruppi.map(([nome, voci]) => riquadro(nome, {}, ...voci.map(riga))) : [h('p', { class: 'vuoto' }, q ? `Nessun numero per "${q.trim()}". Prova con medico, gas o comune.` : 'Gli altri numeri non sono disponibili in questo momento.')]));
  };
  mostra();
  return { titolo: 'Numeri utili', sotto: 'Controllati a mano, uno per uno. Clicca un numero per copiarlo.', id: 'numeri',
    destra: campo({ id: 'pc-cerca-numeri', invito: 'Cerca: medico, rifiuti, gas…', valore: ctx.numCerca, cambia: (t) => { ctx.numCerca = t; mostra(); } }),
    corpo: [h('section', { class: 'pc-112', 'aria-label': 'Emergenze' }, h('span', { class: 'pc-bollo numeri' }, segno('telefono')), h('strong', {}, '112'), h('div', { class: 'pc-testi' }, h('b', {}, 'Emergenze'), h('span', {}, 'Ambulanza, Vigili del fuoco, Carabinieri, Polizia')), h('span', { class: 'pc-sotto' }, 'Chiama dal telefono, è gratis')),
      corpo, valido && nota(`Ultimo controllo: ${giornoEMese(ctx.numeri.controllato)} ${ctx.numeri.controllato.slice(0, 4)}, sui siti ufficiali.`)] };
}

// ---------- Carburanti ----------

export function carburanti(ctx) {
  const dati = ctx.carburanti, base = { titolo: 'Carburanti', sotto: 'Il prezzo più basso tra i distributori di Aprilia', id: 'carburanti' };
  if (!carburantiValidi(dati) || !carburantiRecenti(dati, oggiIso())) return { ...base, corpo: [h('div', { class: 'pc-riquadro pc-imbottito' }, h('p', {}, dati ? 'I prezzi non sono aggiornati da alcuni giorni, quindi non li mostro.' : 'I prezzi non sono disponibili in questo momento.'), h('div', { class: 'pc-tasti' }, fuori('https://carburanti.mise.gov.it/ospzSearch/home', { class: 'pc-tasto' }, 'Osservatorio del Ministero ↗')))] };
  const S = (ctx.pcCarb ??= { scelto: null, posizione: null, mappa: { centro: { ...CENTRO }, zoom: 13, vedi: 'tutta' } });
  const tipo = tipoValido(ctx.impostazioni.carburante), elenco = () => classifica(dati, tipo, S.posizione);
  const corpo = h('div', { class: 'pc-due carburanti' }), lista = h('section', { class: 'pc-riquadro', 'aria-label': `Prezzi ${nomeTipo(tipo)}` });
  let viva = null;
  const accendi = (id, si) => document.querySelectorAll(`.carburanti [data-id="${id}"]`).forEach((x) => x.classList.toggle('acceso', si));
  const giorniFa = (x) => Math.round((Date.parse(oggiIso()) - Date.parse(x.data)) / 864e5);
  const fresco = (x) => (giorniFa(x) > 7 ? h('span', { class: 'pc-vecchio' }, `prezzo di ${giorniFa(x)} giorni fa`) : aggiornato(x));
  const cima = h('div', { class: 'pc-carb-cima' });
  const righe = () => {
    const tutti = elenco(), voci = S.posizione ? piuVicini(tutti) : tutti, primo = tutti[0];
    const meno = primo ? risparmio(primo.prezzo, tutti, tipo) : 0;
    cima.replaceChildren(...(primo ? [h('section', { class: 'pc-turno pc-carb-primo', 'aria-label': 'Il più economico' }, h('div', {}, h('small', {}, `${nomeTipo(tipo)}: il più economico`), h('strong', {}, `${euro(primo.prezzo)} ${unita(tipo)}`), h('span', {}, `${primo.nome}, ${primo.indirizzo}`), meno >= 0.5 && h('b', {}, `Su ${LITRI_PIENO} litri risparmi ${meno.toFixed(2).replace('.', ',')} € sul più caro`), giorniFa(primo) > 7 && h('span', {}, `Prezzo di ${giorniFa(primo)} giorni fa`)), h('div', { class: 'pc-tasti' }, mappa(linkPortami(primo), primo.nome, 'Portami lì')))] : []));
    lista.replaceChildren(h('h2', { class: 'pc-titolo' }, S.posizione ? 'Dal più vicino' : 'Dal più economico', h('span', { class: 'pc-lato' }, `${voci.length} distributori`)), h('div', { class: 'pc-scorre', 'data-scorre': `carburanti-${tipo}` }, ...(voci.length ? voci.map((x) => h('div', { class: `pc-riga carb${x.id === S.scelto ? ' scelto' : ''}`, 'data-id': x.id, onmouseenter: () => accendi(x.id, true), onmouseleave: () => accendi(x.id, false) },
      h('i', { class: `pc-fascia-prezzo ${fascia(x.prezzo, tutti)}`, 'aria-hidden': 'true' }),
      h('button', { type: 'button', class: 'pc-testi', 'aria-label': `Mostra ${x.nome} sulla mappa`, onclick: () => scegli(x.id) }, h('b', {}, x.nome), h('small', {}, x.indirizzo), h('small', {}, x.km != null && `${testoKm(x.km)} · `, fresco(x))),
      h('span', { class: 'pc-orario' }, h('b', {}, `${euro(x.prezzo)} ${unita(tipo)}`), h('small', {}, sottoIlPrezzo(x))),
      mappa(linkPortami(x), x.nome, ''))) : [h('p', { class: 'vuoto' }, `Nessun distributore di Aprilia ha il prezzo di ${nomeTipo(tipo)} aggiornato.`)])));
  };
  const cartellino = h('div', { class: 'pc-cartellino', 'aria-live': 'polite', hidden: true });
  function mostraCartellino() {
    const tutti = elenco(), x = tutti.find((v) => v.id === S.scelto), meno = x ? risparmio(x.prezzo, tutti, tipo) : 0;
    cartellino.hidden = !x;
    cartellino.replaceChildren(...(x ? [h('button', { type: 'button', class: 'pc-azzera', 'aria-label': 'Chiudi', onclick: () => scegli(null) }, segno('chiudi')),
      h('strong', {}, `${x.nome} · ${euro(x.prezzo)} ${unita(tipo)}`), h('small', {}, x.indirizzo), h('small', {}, `${sottoIlPrezzo(x)} · `, fresco(x)), meno >= 0.5 && h('b', {}, `Su ${LITRI_PIENO} litri risparmi ${meno.toFixed(2).replace('.', ',')} € sul più caro`),
      h('div', { class: 'pc-tasti' }, mappa(linkPortami(x), x.nome, 'Portami lì'))] : []));
  }
  function scegli(id) {
    const su = lista.querySelector('.pc-scorre')?.scrollTop ?? 0;
    S.scelto = id;
    versoIlPunto(S.mappa, elenco().find((x) => x.id === id));
    righe(); mostraCartellino(); viva.mostra();
    const scorre = lista.querySelector('.pc-scorre'); if (scorre) scorre.scrollTop = su;
    lista.querySelector('.scelto')?.scrollIntoView({ block: 'nearest' });
  }
  const vicino = () => {
    const no = () => ctx.avviso('Non riesco a usare la posizione');
    if (!navigator.geolocation) return no();
    navigator.geolocation.getCurrentPosition((p) => { S.posizione = { lat: p.coords.latitude, lon: p.coords.longitude }; S.mappa = { centro: { ...S.posizione }, zoom: 14, vedi: null }; ctx.ridisegna(); }, no, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };
  viva = mappaViva({ stato: S.mappa, segni: segniPrezzi({ elenco, stato: S, scegli }), io: vicino, bordi: BORDI_MAPPA, viste: vistePunti(elenco) });
  righe();
  mostraCartellino();
  corpo.append(h('div', { class: 'pc-colonna pc-carb-elenco' }, cima, lista), h('aside', { class: 'carb-mappa pc-carb' }, h('div', { class: 'carb-area' }, ...viva.elementi,
    h('div', { class: 'carb-sopra' }, h('p', { class: 'carb-legenda' }, ...['basso', 'medio', 'alto'].map((f) => h('span', {}, h('i', { class: f }), f)))), tastiViste(S.mappa, viva), cartellino)));
  return { ...base,
    destra: h('div', { class: 'pc-pillole', role: 'group', 'aria-label': 'Carburante' }, ...TIPI_CARBURANTE.map(([t, nome]) => pillola(nome, t === tipo, () => { S.scelto = null; ctx.cambiaImpostazioni({ carburante: t }); }, `carb-${t}`))),
    corpo: [corpo, nota(quandoLetti(dati), ', comunicati dai distributori al ', fuori(dati.fonte?.link, {}, 'Ministero delle Imprese'), ' (IODL 2.0). Alla pompa fa fede il prezzo esposto. La posizione resta sul tuo computer.')] };
}
