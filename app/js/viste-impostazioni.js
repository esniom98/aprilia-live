// Le Impostazioni: sul telefono un elenco a righe, e ogni riga apre la sua pagina (ctx.impPagina); sul computer le stesse pagine una sotto l'altra.
import { h, icona, ICONE } from './dom.js';
import { STILI, trovaStile } from './stili.js';
import { sceltaBarra } from './viste-barra.js';
import { SEZIONI_BARRA, scelteValide, alternaScelta } from './barra.js';
import { pannello } from './memoria.js';
import { apriCondividiApp } from './viste-condividi.js';
import { siPuoInstallare, installaOra } from './viste-installa.js';

const SEGNI = {
  condividi: ICONE.condividi,
  stile: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.6.5-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
  testo: 'M3 19L8.5 5 14 19M5 14.5h7M15.5 19l3-7.5 3 7.5M16.5 16.5h4',
  barra: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM3 15.5h18M8 18.2h.01M12 18.2h.01M16 18.2h.01',
  categorie: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.5 9.7l5.9-.8z',
  apertura: 'M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M4 12h11M11 8l4 4-4 4',
  installa: 'M7 2.5h10a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V4A1.5 1.5 0 0 1 7 2.5zM12 7v7M9 11.5l3 3 3-3',
  privacy: 'M12 3l7.5 3v5.5c0 4.7-3.2 8-7.5 9.5-4.3-1.5-7.5-4.8-7.5-9.5V6zM9 12l2.2 2.2L15.2 10',
  contatti: 'M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM3.5 7l8.5 6.5L20.5 7',
  fonti: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5.5M12 7.7h.01',
  pannello: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  scuro: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  chiaro: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  auto: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18M12 7h5M12 11h7M12 15h6'
};
const TESTI = [['normale', 'Normale'], ['grande', 'Grande'], ['molto-grande', 'Massimo']];
const TEMI = [['scuro', 'Scuro'], ['chiaro', 'Chiaro'], ['auto', 'Auto']];
const APERTURE = [['menu', 'Menù'], ['notizie', 'Notizie']];
const nomeDi = (scelte, valore) => (scelte.find(([v]) => v === valore) ?? scelte[0])[1];

// ---------- pezzi ----------

const titoletto = (testo) => h('h2', { class: 'imp-titolo' }, testo);
const riquadro = (...dentro) => h('section', { class: 'imp-riquadro' }, ...dentro);
const corpo = (...dentro) => riquadro(h('div', { class: 'imp-corpo' }, ...dentro));
const nota = (...testo) => h('p', { class: 'nota' }, ...testo);
const riga = (segno, titolo, sotto, onclick) => h('button', { type: 'button', class: 'imp-riga', 'data-fuoco': `riga-${segno}`, onclick }, icona(SEGNI[segno]), h('span', {}, titolo, sotto && h('small', {}, sotto)));

/** Scelta tra due o tre valori: quello acceso è premuto. */
const segmenti = (ctx, chiave, scelte, etichetta, conSegni) => h('div', { class: 'segmenti larghi', role: 'group', 'aria-label': etichetta }, scelte.map(([valore, nome]) =>
  h('button', { type: 'button', 'data-fuoco': `${chiave}-${valore}`, 'aria-pressed': String((ctx.impostazioni[chiave] ?? scelte[0][0]) === valore), onclick: () => ctx.cambiaImpostazioni({ [chiave]: valore }) }, conSegni && icona(SEGNI[valore]), nome)));

const interruttore = (ctx, chiave, titolo, spiegazione) => h('div', { class: 'riga' },
  h('span', { id: `int-${chiave}` }, titolo, h('small', {}, spiegazione)),
  h('button', { type: 'button', class: 'interruttore', 'data-fuoco': `int-${chiave}`, role: 'switch', 'aria-checked': String(!!ctx.impostazioni[chiave]), 'aria-labelledby': `int-${chiave}`, onclick: () => ctx.cambiaImpostazioni({ [chiave]: !ctx.impostazioni[chiave] }) }));

/** Un telefono in miniatura con i colori dello stile, nel tema che si vede adesso. */
function sceltaStile(ctx, stile) {
  const c = globalThis.document?.documentElement?.dataset?.tema === 'chiaro' ? stile.chiaro : stile.scuro;
  return h('button', { type: 'button', class: 'imp-stile', 'data-fuoco': `stile-${stile.id}`, 'aria-pressed': String(trovaStile(ctx.impostazioni.stile).id === stile.id), 'aria-label': `Stile ${stile.nome}: ${stile.descrizione}`, onclick: () => ctx.cambiaImpostazioni({ stile: stile.id }) },
    h('span', { class: 'imp-mini', 'aria-hidden': 'true', style: `--m-sfondo:${c.sfondo};--m-scheda:${c.scheda};--m-testo:${c.testo};--m-foto:${c.immagine};--m-accento:${c.accento}` }, h('i', { class: 'nome' }), h('i', { class: 'foto' }), h('i'), h('i', { class: 'tasti' })),
    stile.nome);
}

// ---------- pagine ----------

const PAGINE = {
  stile: { titolo: 'Stile e tema', pezzi: (ctx) => [
    titoletto('Stile'), corpo(h('div', { class: 'imp-stili', role: 'group', 'aria-label': 'Stile dell\'app' }, STILI.map((s) => sceltaStile(ctx, s)))),
    titoletto('Tema'), corpo(segmenti(ctx, 'tema', TEMI, 'Tema', true), nota('Auto segue il tema del dispositivo.'))] },
  testo: { titolo: 'Testo e tasti', pezzi: (ctx) => [corpo(
    h('div', { class: 'imp-prova' }, h('strong', {}, 'Così si leggono i titoli delle notizie'), h('span', {}, 'E così le scritte più piccole')),
    h('div', { class: 'blocco' }, h('span', {}, 'Dimensione del testo'), segmenti(ctx, 'testo', TESTI, 'Dimensione del testo')),
    interruttore(ctx, 'tastiGrandi', 'Tasti più grandi', 'Più facili da toccare'),
    interruttore(ctx, 'contrastoAlto', 'Contrasto alto', 'Colori più netti'))] },
  barra: { titolo: 'Barra in basso', pezzi: (ctx) => [corpo(nota('Scegli le tre sezioni che usi di più. Le altre restano in "Sezioni".'), h('div', { class: 'pillole' }, sceltaBarra(ctx, alternaScelta)))] },
  categorie: { titolo: 'Categorie preferite', pezzi: (ctx) => {
    const { ordine, nomi } = ctx.dati.categorie, scelte = ctx.impostazioni.preferite;
    return [corpo(nota('Quelle che scegli compaiono per prime nelle Notizie.'), h('div', { class: 'pillole' }, ordine.map((c) => h('button', { type: 'button', class: 'pillola', 'data-fuoco': `pref-${c}`, 'aria-pressed': String(scelte.includes(c)),
      onclick: () => ctx.cambiaImpostazioni({ preferite: scelte.includes(c) ? scelte.filter((x) => x !== c) : [...scelte, c] }) }, nomi[c] ?? c))))];
  } },
  apertura: { titolo: 'All\'apertura', pezzi: (ctx) => [corpo(h('div', { class: 'blocco' }, h('span', {}, 'L\'app si apre su'), segmenti(ctx, 'apriSu', APERTURE, 'L\'app si apre su')))] },
  info: { titolo: 'Informazioni', pezzi: (ctx) => [corpo(
    nota('Aprilia Live raccoglie i titoli, i sottotitoli e le immagini di anteprima dei siti di notizie locali e ti porta sempre all\'articolo originale. Gli articoli appartengono ai rispettivi giornali.'),
    nota('L\'app mostra solo notizie sulla città di Aprilia: quelle di altri comuni non entrano.')),
  titoletto('Come funzionano le notizie'), corpo(
    nota(h('strong', {}, 'Top: '), 'le 10 notizie più importanti del momento. ', h('strong', {}, 'Altre schede: '), 'le 20 più recenti di quella categoria.'),
    nota(h('strong', {}, 'Ultim\'ora: '), 'la striscia mostra le 6 notizie più recenti su Aprilia, dalla più nuova.'),
    nota(h('strong', {}, 'Quanto restano: '), 'le notizie più vecchie di 7 giorni escono dalle schede e dalla ricerca. In archivio restano 30 giorni, poi vengono cancellate.')),
  riquadro(riga('fonti', 'Fonti', 'Da dove arrivano notizie e informazioni', () => ctx.vai('fonti')))] }
};

const rigaInstalla = (ctx) => siPuoInstallare() && riga('installa', 'Installa l\'app', 'Gratis, con la sua icona', () => installaOra(ctx));
const righeSito = (ctx) => [riga('privacy', 'Privacy', null, () => ctx.vai('privacy')), riga('contatti', 'Contatti', null, () => ctx.vai('contatti'))];

const rigaPannello = () => riga('pannello', 'Pannello', 'Numeri, notizie e cose da fare', () => window.open('https://admin.aprilialive.it/', '_blank', 'noopener'));

function elenco(ctx) {
  const imp = ctx.impostazioni, nomi = ctx.dati.categorie.nomi;
  const apre = (pagina, sotto) => riga(pagina, PAGINE[pagina].titolo, sotto, () => ctx.apriImpostazione(pagina));
  return [h('h1', { class: 'titolo-vista' }, 'Impostazioni'),
    titoletto('Aspetto'), riquadro(
      apre('stile', `${trovaStile(imp.stile).nome}, tema ${nomeDi(TEMI, imp.tema).toLowerCase()}`),
      apre('testo', [`Testo ${nomeDi(TESTI, imp.testo).toLowerCase()}`, imp.tastiGrandi && 'tasti grandi', imp.contrastoAlto && 'contrasto alto'].filter(Boolean).join(', '))),
    titoletto('Personalizza'), riquadro(
      apre('barra', scelteValide(imp.barra).map((id) => SEZIONI_BARRA.find((s) => s.id === id).nome).join(', ')),
      apre('categorie', imp.preferite.filter((c) => nomi[c]).map((c) => nomi[c]).join(', ') || 'Nessuna scelta'),
      apre('apertura', nomeDi(APERTURE, imp.apriSu))),
    titoletto('Aprilia Live'), riquadro(rigaInstalla(ctx), riga('condividi', 'Condividi l\'app', 'Con un messaggio o con il codice', () => apriCondividiApp(ctx)), ...righeSito(ctx), apre('info')),
    ...(pannello.leggi() ? [titoletto('Solo su questo telefono'), riquadro(rigaPannello())] : [])];
}

export function vistaImpostazioni(ctx) {
  if (ctx.largo) { // sul computer c'è spazio: tutto aperto, senza barra in basso e scelta dell'apertura, che servono solo all'app; il primo titoletto cadrebbe sulla fascia blu
    return [h('h1', { class: 'titolo-vista' }, 'Impostazioni'), ...PAGINE.stile.pezzi(ctx).slice(1), ...['testo', 'categorie', 'info'].flatMap((p) => [titoletto(PAGINE[p].titolo), ...PAGINE[p].pezzi(ctx)]), riquadro(...righeSito(ctx))];
  }
  const pagina = PAGINE[ctx.impPagina];
  return pagina ? [h('h1', { class: 'titolo-vista' }, pagina.titolo), ...pagina.pezzi(ctx)] : elenco(ctx);
}
