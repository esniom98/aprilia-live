// Versione per computer: Home, Notizie e la ricerca unica.
import { h, icona } from './dom.js';
import { scegliStorie, limitaScheda, ordineSchede, titoloLeggibile, tempoFa } from './logica.js';
import { immagine, segnaposto, meta, azioni, nomeCat } from './viste.js';
import { schedeMenu, cardElezioni } from './viste-menu.js';
import { PERCORSI } from './viste-barra.js';
import { elezioniVisibili } from './elezioni.js';
import { descrizioneMeteo, meteoValido, nomeGiorno, oraDi, dataLocale } from './meteo.js';
import { turniAdesso, quandoTurno, statoFarmacia, adessoAprilia, conOrariDiOggi } from './farmacie.js';
import { oggiIso, doveVa } from './rifiuti.js';
import { indirizzo } from './indirizzi.js';
import { gruppiDi } from './numeri.js';
import { elencoPerGiorno, rigaFunerale } from './necrologi.js';
import { orarioDel } from './bus.js';
import { cercaTutto, quanteRisposte, paroleDi } from './ricerca.js';
import { vai, fuori, tempo, pillola, riquadro, campo } from './pc-pezzi.js';

// ---------- notizie ----------

const foto = (s, classe) => immagine(s, classe, () => segnaposto(s.categoria, classe)) ?? segnaposto(s.categoria, classe);
const riga = (s, ctx) => h('div', { class: 'pc-meta' }, `${nomeCat(ctx, s.categoria)} · `, meta(s, ctx));
const apri = (s, attrs, ...figli) => fuori(s.link, attrs, ...figli);

/** La notizia grande, con il titolo sulla foto. */
const grande = (s, ctx) => h('article', { class: 'pc-grande' }, apri(s, { class: 'pc-copri', 'aria-label': `Leggi: ${titoloLeggibile(s)}` }), foto(s, 'pc-foto'),
  h('div', { class: 'pc-grande-testo' }, riga(s, ctx), h('h2', {}, titoloLeggibile(s))), azioni(s, ctx));
/** Notizia con la foto sopra. */
const scheda = (s, ctx) => h('article', { class: 'pc-notizia' }, apri(s, { class: 'pc-copri', 'aria-label': `Leggi: ${titoloLeggibile(s)}` }), foto(s, 'pc-foto'),
  h('div', { class: 'pc-notizia-testo' }, riga(s, ctx), h('h3', {}, titoloLeggibile(s))), azioni(s, ctx));
/** Notizia in una riga, con la foto piccola a destra. */
const inRiga = (s, ctx) => h('article', { class: 'pc-riga-notizia' }, apri(s, { class: 'pc-copri', 'aria-label': `Leggi: ${titoloLeggibile(s)}` }),
  h('div', {}, riga(s, ctx), h('h3', {}, titoloLeggibile(s))), foto(s, 'pc-foto'));

const viaCategoria = (c) => (c === 'top' ? indirizzo('home') : `${indirizzo('home')}/${c}`);
/** Le categorie: nella pagina Notizie ognuna ha il suo indirizzo, in quella iniziale cambiano solo le notizie in vista. */
const categorie = (ctx) => h('div', { class: 'pc-pillole', role: 'group', 'aria-label': 'Categorie' }, ...ordineSchede(ctx.dati.categorie, ctx.impostazioni.preferite, ctx.dati.storie)
  .map((c) => { const nome = c === 'top' ? 'Top' : nomeCat(ctx, c), scelta = c === ctx.categoria; return ctx.vista === 'home' ? vai('home', { class: 'pc-pillola', href: viaCategoria(c), 'aria-current': scelta ? 'page' : null }, nome) : pillola(nome, scelta, () => { ctx.categoria = c; ctx.ridisegna(); }, `cat-${c}`); }));

function storieDi(ctx, categoria = ctx.categoria) {
  return limitaScheda(scegliStorie(ctx.dati.storie, { categoria, nascondiAltriComuni: ctx.impostazioni.nascondiAltriComuni }), categoria, ctx.dati.limiti);
}
const niente = (ctx) => h('p', { class: 'vuoto' }, ctx.dati.storie.length ? 'Nessuna notizia per ora.' : 'Carico le notizie…');

export function notizie(ctx) {
  const lista = h('div', { class: 'pc-notizie-lista' });
  const mostra = () => {
    const q = (ctx.pcCercaNotizie ?? '').trim();
    const storie = q ? scegliStorie(ctx.dati.storie, { ricerca: q, nascondiAltriComuni: ctx.impostazioni.nascondiAltriComuni }).slice(0, 30) : storieDi(ctx);
    if (!storie.length) return lista.replaceChildren(q ? h('p', { class: 'vuoto' }, `Nessuna notizia per "${q}".`) : niente(ctx));
    const [prima, ...altre] = storie;
    return lista.replaceChildren(...(q ? [] : [grande(prima, ctx)]), h('div', { class: 'pc-griglia-notizie' }, ...(q ? storie : altre).map((s) => scheda(s, ctx))));
  };
  mostra();
  const buone = scegliStorie(ctx.dati.storie, { nascondiAltriComuni: ctx.impostazioni.nascondiAltriComuni });
  const siti = (s) => new Set([s.fonte, ...(s.altreFonti ?? []).map((x) => x.fonte)]).size;
  const raccontate = buone.filter((s) => siti(s) > 1).sort((a, b) => siti(b) - siti(a) || new Date(b.data) - new Date(a.data)).slice(0, 5);
  const utili = buone.filter((s) => ['annunci', 'ambiente'].includes(s.categoria)).sort((a, b) => new Date(b.data) - new Date(a.data)).slice(0, 4);
  return {
    titolo: 'Notizie di Aprilia', sotto: 'Raccolte dai siti locali. Clicca una notizia per leggerla sul sito che l\'ha scritta.', id: 'notizie',
    destra: campo({ id: 'pc-cerca-notizie', invito: 'Cerca nelle notizie', valore: ctx.pcCercaNotizie, cambia: (t) => { ctx.pcCercaNotizie = t; mostra(); } }),
    corpo: [categorie(ctx), h('div', { class: 'pc-due notizie' }, lista,
      h('aside', { class: 'pc-colonna' },
        raccontate.length > 0 && riquadro('Le più raccontate', {}, h('ol', { class: 'pc-classifica' }, ...raccontate.map((s, i) => h('li', {}, h('b', { 'aria-hidden': 'true' }, String(i + 1)), h('div', {}, apri(s, {}, titoloLeggibile(s)), h('small', {}, `${siti(s)} siti ne parlano`)))))),
        utili.length > 0 && riquadro('Info utili e ambiente', {}, ...utili.map((s) => inRiga(s, ctx))),
        riquadro('Le tue notizie', { class: 'pc-imbottito' }, h('p', {}, 'Scegli le categorie da mettere per prime e ritrova le notizie che hai salvato. Restano solo su questo computer.'),
          h('div', { class: 'pc-tasti' }, vai('impostazioni', { class: 'pc-tasto' }, 'Personalizza'), vai('salvate', { class: 'pc-tasto' }, `Salvate${ctx.salvate.length ? ` (${ctx.salvate.length})` : ''}`)))))]
  };
}

// ---------- ricerca ----------

const PAGINE = {
  farmacie: ['Farmacie', (s) => (s.farmacie.nome === 'Farmacia di turno' ? `Di turno: ${s.farmacie.evidenza}` : 'Orari e farmacia di turno')],
  rifiuti: ['Rifiuti', (s) => (s.rifiuti.giorni.length ? s.rifiuti.giorni.map((g) => `${g.quando} ${g.nome.toLowerCase()}`).join(', ') : 'Giorni di raccolta della tua zona')],
  bus: ['Trasporti', () => 'Autobus urbani, Cotral e treni'],
  oggi: ['Meteo', (s) => (s.meteo.gradi ? `${s.meteo.gradi}, ${s.meteo.testo.toLowerCase()}` : 'Previsioni di Aprilia')],
  necrologi: ['Necrologi', (s) => s.necrologi.evidenza],
  numeri: ['Numeri utili', () => '112, guardia medica, Comune e guasti'],
  carburanti: ['Carburanti', (s) => (s.carburanti.sotto ? `${s.carburanti.sotto} ${s.carburanti.evidenza}` : 'Prezzi dei distributori di Aprilia')],
  home: ['Notizie', () => 'Tutte le notizie di Aprilia']
};
const SIMBOLO = { farmacie: 'farmacie', rifiuti: 'rifiuti', bus: 'bus', oggi: 'meteo', necrologi: 'necrologi', numeri: 'numeri', carburanti: 'carburanti', home: 'notizie' };
export const bollo = (vista) => h('span', { class: `pc-bollo ${SIMBOLO[vista]}`, 'aria-hidden': 'true' }, icona(PERCORSI[SIMBOLO[vista]]));

/** Le risposte come righe pronte: [{ gruppo, vista, titolo, sotto, va | link | fai, lato }]. */
function righe(ctx, domanda) {
  const quando = new Date(), oggi = oggiIso(quando), orario = orarioDel(ctx.bus, oggi);
  const r = cercaTutto({ farmacie: ctx.farmacie?.farmacie, numeri: ctx.numeri, cosaButto: ctx.cosaButto, orario, necrologi: ctx.necrologi, storie: ctx.dati.storie }, domanda, { oggi, nascondiAltriComuni: ctx.impostazioni.nascondiAltriComuni });
  const s = r.pagine.length ? schedeMenu(ctx, quando) : null, minuti = adessoAprilia(quando).minuti;
  return { quante: quanteRisposte(r), righe: [
    ...r.pagine.slice(0, 2).map((v) => ({ gruppo: 'Pagine', vista: v, titolo: PAGINE[v][0], sotto: PAGINE[v][1](s), va: v })),
    ...r.oggetti.map((o) => ({ gruppo: 'Dove si butta', vista: 'rifiuti', titolo: o.nome, sotto: doveVa(o, ctx.rifiuti, ctx.impostazioni.zonaRifiuti), va: 'rifiuti', prima: () => { ctx.pcOggetto = o.nome; } })),
    ...r.farmacie.map((f) => ({ gruppo: 'Farmacie', vista: 'farmacie', titolo: f.nome, sotto: [f.indirizzo, statoFarmacia(f, quando, conOrariDiOggi(ctx.farmacie, ctx.turno))?.testo].filter(Boolean).join(' · '), va: 'farmacie', prima: () => { ctx.pcFarmacie = { cerca: f.nome, quali: 'tutte' }; } })),
    ...r.numeri.map((v) => ({ gruppo: 'Numeri utili', vista: 'numeri', titolo: v.nome, sotto: v.descrizione ?? v.indirizzo, va: 'numeri', lato: v.numero })),
    ...r.posti.map((p) => ({ gruppo: 'Come arrivare', vista: 'bus', titolo: `Come arrivare: ${p.nome}`, sotto: 'Autobus, Cotral e treni', va: 'bus', prima: () => Object.assign(ctx.busStato, { a: p.id, corsa: null, giorno: null }) })),
    ...r.annunci.map((a) => ({ gruppo: 'Necrologi', vista: 'necrologi', titolo: a.nome, sotto: rigaFunerale(a, oggi, minuti), link: a.link })),
    ...r.notizie.map((n) => ({ gruppo: 'Notizie', vista: 'home', titolo: titoloLeggibile(n), sotto: `${n.fonte} · ${tempoFa(n.data)}`, link: n.link }))
  ] };
}
const voce = (r, dopo) => {
  const dentro = [bollo(r.vista), h('span', { class: 'pc-voce-testi' }, h('b', {}, r.titolo), r.sotto && h('small', {}, r.sotto)), r.lato && h('span', { class: 'pc-voce-lato' }, r.lato), r.link && h('span', { class: 'pc-voce-lato', 'aria-hidden': 'true' }, '↗')];
  return r.link ? fuori(r.link, { class: 'pc-voce', onclick: dopo }, ...dentro) : vai(r.va, { class: 'pc-voce', onclick: () => { r.prima?.(); dopo?.(); } }, ...dentro);
};

const PIU_CERCATI = [['Farmacia di turno', 'farmacie'], ['Rifiuti di oggi', 'rifiuti'], ['Treni per Roma', 'bus', (ctx) => Object.assign(ctx.busStato, { da: 'stazione', a: 'comune:roma', corsa: null, giorno: null })], ['Guardia medica', 'numeri']];

/** La ricerca grande della Home: le risposte compaiono sotto mentre si scrive. Frecce, Invio ed Esc funzionano. */
function ricercaGrande(ctx) {
  const tendina = h('div', { class: 'pc-tendina', hidden: true });
  const chiudi = () => { tendina.hidden = true; };
  const tutte = () => { chiudi(); if (ctx.ricerca.trim()) ctx.vai('cerca'); else box.querySelector('input').focus(); };
  const cambia = (t) => {
    ctx.ricerca = t;
    if (!paroleDi(t).length) return chiudi();
    const { righe: trovate } = righe(ctx, t);
    // poche per tipo, così in vista c'è un po' di tutto
    const conta = {}, poche = trovate.filter((r) => (conta[r.gruppo] = (conta[r.gruppo] ?? 0) + 1) <= (r.gruppo === 'Notizie' ? 3 : 2)).slice(0, 8);
    tendina.replaceChildren(...(poche.length ? [...poche.map((r) => voce(r, chiudi)), trovate.length > poche.length && h('button', { type: 'button', class: 'pc-voce tutte', onclick: tutte }, `Tutte le risposte (${trovate.length})`)].filter(Boolean)
      : [h('p', { class: 'pc-nota' }, `Non trovo niente per "${t.trim()}". Prova con una parola diversa.`)]));
    tendina.hidden = false;
  };
  const box = h('div', { class: 'pc-cerca', role: 'search', onfocusout: (e) => { if (!box.contains(e.relatedTarget)) setTimeout(() => { if (!box.contains(document.activeElement)) chiudi(); }, 150); },
    onkeydown: (e) => {
      if (e.key === 'Escape') { chiudi(); box.querySelector('input').focus(); }
      if (!['ArrowDown', 'ArrowUp'].includes(e.key) || tendina.hidden) return;
      e.preventDefault();
      const tasti = [box.querySelector('input'), ...tendina.querySelectorAll('.pc-voce')];
      tasti[(tasti.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + tasti.length) % tasti.length]?.focus();
    } },
  campo({ id: 'pc-cerca', invito: 'Una farmacia aperta, un autobus, una notizia…', valore: ctx.ricerca, cambia, invio: tutte }), h('button', { type: 'button', class: 'pc-bottone', onclick: tutte }, 'Cerca'), tendina);
  return box;
}

/** Pagina "Cerca": tutte le risposte, divise per tipo. */
export function cerca(ctx) {
  const box = h('div', { class: 'pc-risposte', 'aria-live': 'polite' });
  const mostra = () => {
    const q = ctx.ricerca.trim();
    if (!paroleDi(q).length) return box.replaceChildren(h('p', { class: 'vuoto' }, 'Scrivi cosa ti serve: una farmacia, un oggetto da buttare, un posto da raggiungere, una notizia degli ultimi 7 giorni.'));
    const gruppi = new Map();
    for (const r of righe(ctx, q).righe) gruppi.set(r.gruppo, [...(gruppi.get(r.gruppo) ?? []), r]);
    return box.replaceChildren(...(gruppi.size ? [...gruppi].map(([nome, voci]) => riquadro(nome, {}, ...voci.map((r) => voce(r)))) : [h('p', { class: 'vuoto' }, `Non trovo niente per "${q}". Prova con una parola diversa.`)]));
  };
  mostra();
  return { titolo: 'Cerca in Aprilia Live', sotto: 'Servizi, orari, numeri e notizie in un colpo solo', id: 'notizie', destra: campo({ id: 'pc-cerca-tutto', invito: 'Cosa ti serve?', valore: ctx.ricerca, cambia: (t) => { ctx.ricerca = t; mostra(); } }), corpo: [box] };
}

// ---------- Home ----------

function fasciaMeteo(ctx) {
  const m = ctx.meteo;
  if (!meteoValido(m)) return vai('oggi', { class: 'pc-meteo vuota' }, 'Il meteo non è disponibile in questo momento.');
  const oggi = dataLocale(m), g = m.giorni.find((x) => x.data === oggi), { testo } = descrizioneMeteo(m.adesso.codice, m.adesso.giorno);
  return h('section', { class: 'pc-meteo', 'aria-label': 'Meteo' },
    h('div', { class: 'pc-meteo-ora' }, tempo(m.adesso.codice, m.adesso.giorno), h('strong', {}, `${m.adesso.temp}°`),
      h('div', {}, h('b', {}, testo), g && h('span', {}, `Massima ${g.max}°, minima ${g.min}°`), h('span', {}, [g?.pioggia != null && `Pioggia ${g.pioggia}%`, m.adesso.vento != null && `vento ${m.adesso.vento} km/h`].filter(Boolean).join(', ')))),
    h('ul', { class: 'pc-meteo-ore' }, ...m.ore.slice(0, 6).map((o) => h('li', {}, h('span', {}, oraDi(o.ora)), tempo(o.codice, o.giorno), h('b', {}, `${o.temp}°`)))),
    h('div', { class: 'pc-meteo-giorni' }, ...m.giorni.filter((x) => x.data > oggi).slice(0, 3).map((x) => h('p', {}, h('b', {}, nomeGiorno(x.data, oggi)), tempo(x.codice), h('span', {}, `${x.min}° / `, h('b', {}, `${x.max}°`)))), vai('oggi', { class: 'pc-avanti' }, 'Tutto il meteo ›')));
}

/** Le cinque risposte: il dato che serve è già scritto, il collegamento porta alla pagina. */
function risposte(ctx, s, quando) {
  const oggi = oggiIso(quando);
  const carta = (vista, nome, forte, sotto, invito) => vai(vista, { class: 'pc-risposta' }, h('span', { class: 'pc-risposta-testa' }, bollo(vista), nome), h('strong', {}, ...[forte].flat()), sotto && h('span', { class: 'pc-sotto' }, sotto), h('span', { class: 'pc-avanti' }, `${invito}\u00a0›`));
  const t = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando), f = t.ora[0];
  const zona = ctx.impostazioni.zonaRifiuti, [r1, r2] = s.rifiuti.giorni;
  const funerali = ctx.necrologi ? elencoPerGiorno(ctx.necrologi, oggi, adessoAprilia(quando).minuti).funerali.find((g) => g.data === oggi)?.annunci : null;
  const guardia = gruppiDi(ctx.numeri).flatMap((g) => g.voci).find((v) => /guardia medica/i.test(v.nome));
  return h('div', { class: 'pc-risposte-home' },
    carta('farmacie', 'Farmacia di turno', f ? [f.f?.nome ?? f.nome, f.f?.indirizzo ? `, ${f.f.indirizzo}` : ''] : 'Orari e turni', f ? quandoTurno(t, f) : 'Le farmacie di Aprilia', f ? 'Numero e mappa' : 'Vedi le farmacie'),
    carta('rifiuti', zona ? `Rifiuti, zona ${zona}` : 'Rifiuti', r1 ? r1.nome : 'Cosa si butta oggi?', r2 ? `Domani ${r2.nome.toLowerCase()}` : zona ? 'Giorni di raccolta' : 'Scegli la tua zona una volta sola', zona ? 'Tutto il calendario' : 'Scegli la zona'),
    carta('bus', 'Trasporti', s.bus.evidenza, s.bus.sotto, 'Trova il percorso'),
    carta('necrologi', 'Necrologi', s.necrologi.evidenza, funerali?.length ? `Alle ${funerali.map((a) => a.funerale.ora).filter(Boolean).slice(0, 3).join(', ')}` : null, 'Vedi gli annunci'),
    carta('numeri', 'Numeri utili', guardia ? `Guardia medica ${guardia.numero}` : '112 e altri numeri', 'Emergenze 112', 'Tutti i numeri'),
    carta('carburanti', 'Carburanti', s.carburanti.evidenza, s.carburanti.sotto, 'Tutti i prezzi'));
}

export function home(ctx) {
  const quando = new Date(), s = schedeMenu(ctx, quando), storie = storieDi(ctx), [prima, ...altre] = storie;
  return {
    id: 'home',
    testa: h('div', { class: 'pc-eroe' }, h('h1', {}, 'Cosa ti serve oggi ad Aprilia?'), ricercaGrande(ctx),
      h('div', { class: 'pc-cercati' }, h('b', {}, 'Più cercati:'), ...PIU_CERCATI.map(([testo, vista, prima1]) => vai(vista, { class: 'pc-pillola', onclick: () => prima1?.(ctx) }, testo)))),
    corpo: [fasciaMeteo(ctx), risposte(ctx, s, quando), elezioniVisibili(ctx.elezioni) && cardElezioni(ctx),
      h('div', { class: 'pc-testata-notizie' }, h('h2', {}, 'Notizie'), categorie(ctx), vai('home', { class: 'pc-avanti', href: viaCategoria(ctx.categoria) }, 'Tutte ›')),
      prima ? h('div', { class: 'pc-prima-pagina' }, grande(prima, ctx), h('div', { class: 'pc-riquadro' }, ...altre.slice(0, 5).map((x) => inRiga(x, ctx)))) : niente(ctx),
      altre.length > 5 && h('div', { class: 'pc-quattro' }, ...altre.slice(5, 9).map((x) => scheda(x, ctx)))]
  };
}
