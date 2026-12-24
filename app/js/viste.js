// Le schermate dell'app. Ogni funzione costruisce e restituisce i pezzi da mettere in pagina.
import { contaPossibile } from './conta.js';
import { h, icona, ICONE } from './dom.js';
import { tempoFa, urlSicuro, fotoDaProvare, scegliStorie, limitaScheda, oraAggiornamento } from './logica.js';
import { descrizioneMeteo, meteoValido, nomeGiorno, oraDi, dataLocale, livelloUv, livelloAria, direzioneVento, modelliUsati } from './meteo.js';
import { VERSIONE_APP } from './config.js';
import { riscaricaApp } from './aggiornamento.js';
import { storiaVersioni } from './novita.js';
import { STILI, trovaStile } from './stili.js';
import { righeInfo } from './viste-info.js';
import { sceltaBarra } from './viste-barra.js';
import { alternaScelta } from './barra.js';
import { installata, eIos, eAndroid, puoInstallareConUnTocco, installa, bannerChiuso } from './installa.js';

// Pannello dal basso con tutte le fonti che parlano della stessa notizia.
let foglio = null;
export function chiudiFoglio() {
  if (!foglio) return false;
  foglio.remove();
  foglio = null;
  return true;
}
function apriFoglio(s, ctx) {
  chiudiFoglio();
  const voci = [{ fonte: s.fonte, titolo: s.titolo, link: s.link, data: s.data }, ...(s.altreFonti ?? [])];
  const riga = (v) => h('button', { type: 'button', class: 'riga-fonte', onclick: () => ctx.apri({ link: v.link }) },
    h('span', { class: 'fonte-nome' }, v.fonte, v.data && h('span', { class: 'fonte-ora' }, ` · ${tempoFa(v.data)}`)),
    h('span', { class: 'fonte-titolo' }, v.titolo));
  foglio = h('div', { class: 'velo-foglio', onclick: (e) => { if (e.target === e.currentTarget) chiudiFoglio(); } },
    h('div', { class: 'foglio', role: 'dialog', 'aria-label': 'Fonti che ne parlano' },
      h('div', { class: 'foglio-testa' }, h('strong', {}, `Ne parlano ${voci.length} siti`), h('button', { type: 'button', class: 'foglio-chiudi', 'aria-label': 'Chiudi', onclick: () => chiudiFoglio() }, '✕')),
      h('div', { class: 'foglio-elenco' }, ...voci.map(riga))));
  document.getElementById('app').append(foglio);
}

export const meta = (s, ctx) => {
  const piu = s.altreFonti?.length ?? 0;
  const apri = (e) => { e.stopPropagation(); e.preventDefault(); apriFoglio(s, ctx); };
  return h('div', { class: 'meta' }, `${s.fonte} · ${tempoFa(s.data)}`, piu > 0 && [' · ',
    h('span', { class: 'piu-fonti', role: 'button', tabindex: '0', 'aria-label': `Ne parlano anche ${piu} ${piu === 1 ? 'sito' : 'siti'}: mostra l'elenco`, onclick: apri, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') apri(e); } },
      `+${piu} ${piu === 1 ? 'fonte' : 'fonti'}`)]);
};

// Icone semplici per il segnaposto delle notizie senza foto (una per categoria)
const ICONE_CATEGORIA = {
  cronaca: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  politica: 'M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6',
  sport: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  ambiente: 'M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19c3-5 6-8 10-10',
  eventi: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  viabilita: 'M8 3L5 21M16 3l3 18M12 5v3m0 4v3m0 4v1',
  scuola: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
  cultura: 'M9 18V6l10-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zm10-2a3 3 0 11-6 0 3 3 0 016 0z',
  economia: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  salute: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
  annunci: 'M3 11v2l11 5V6zM14 6l6-2v16l-6-2M6 14v5',
  altro: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5'
};
// Notizia senza foto: un riquadro colorato con l'icona della categoria, al posto del buco
export function segnaposto(categoria, classe = '') {
  return h('div', { class: `segnaposto ${classe}`.trim(), 'data-cat': categoria, 'aria-hidden': 'true' }, icona(ICONE_CATEGORIA[categoria] ?? ICONE_CATEGORIA.altro));
}

// Foto della notizia: se non si carica (sito che la blocca, indirizzo rotto, rete) prova le foto degli altri
// articoli dello stesso gruppo (altreFoto, una dopo l'altra) e solo alla fine mette il segnaposto.
export function immagine(s, classe, sostituisci) {
  const lista = fotoDaProvare(s).map(urlSicuro).filter(Boolean);
  if (!lista.length) return null;
  let i = 0;
  return h('img', { src: lista[0], alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'strict-origin-when-cross-origin', class: classe,
    onerror: (e) => { if (++i < lista.length) e.target.src = lista[i]; else e.target.replaceWith(sostituisci()); } });
}

export const nomeCat = (ctx, id) => ctx.dati.categorie.nomi[id] ?? id;
// Etichetta della categoria. Nello stile "Colori" prende il colore della sua categoria (--cat-<categoria>, da stili.js).
const etichettaCat = (s, ctx) => h('div', { class: 'etichetta-cat', style: `--cat: var(--cat-${String(s.categoria).replace(/[^a-z]/g, '')})` }, nomeCat(ctx, s.categoria));

function stella(s, ctx) {
  const salvata = ctx.salvate.some((x) => x.id === s.id);
  return h('button', { type: 'button', class: 'stella', 'aria-pressed': String(salvata), 'aria-label': salvata ? `Togli dai salvati: ${s.titolo}` : `Salva: ${s.titolo}`,
    onclick: (e) => { const ora = ctx.alternaSalvata(s); e.currentTarget.setAttribute('aria-pressed', String(ora)); e.currentTarget.setAttribute('aria-label', ora ? `Togli dai salvati: ${s.titolo}` : `Salva: ${s.titolo}`); } }, icona(ICONE.stella));
}

// Tasti in basso a destra di ogni card: Condividi e stella per salvare (area da toccare 44x44, 56x56 con "Tasti più grandi")
function condividiBtn(s, ctx) {
  return h('button', { type: 'button', class: 'condividi', 'aria-label': `Condividi: ${s.titolo}`, onclick: () => ctx.condividi(s) }, icona(ICONE.condividi));
}
export const azioni = (s, ctx) => h('div', { class: 'azioni' }, condividiBtn(s, ctx), stella(s, ctx));

function cartaGrande(s, ctx) {
  const img = immagine(s, '', () => segnaposto(s.categoria, 'seg-grande'));
  const bottone = h('button', { type: 'button', class: 'grande', onclick: () => ctx.apri(s), 'aria-label': `Apri: ${s.titolo}` },
    img ?? segnaposto(s.categoria, 'seg-grande'),
    h('div', { class: 'testo' },
      etichettaCat(s, ctx),
      h('h2', {}, s.titolo),
      meta(s, ctx)
    )
  );
  return h('div', { class: 'carta grande-carta' }, bottone, azioni(s, ctx));
}

function cartaLista(s, numero, ctx) {
  const img = immagine(s, 'miniatura', () => segnaposto(s.categoria, 'miniatura')) ?? segnaposto(s.categoria, 'miniatura');
  return h('div', { class: 'carta' },
    h('button', { type: 'button', class: 'scheda-notizia', onclick: () => ctx.apri(s) },
      numero != null && h('div', { class: 'numero', 'aria-hidden': 'true' }, numero),
      h('div', { class: 'corpo' },
        etichettaCat(s, ctx),
        h('h3', {}, s.titolo),
        s.sottotitolo && h('p', { class: 'sotto' }, s.sottotitolo),
        meta(s, ctx)
      ),
      img
    ),
    azioni(s, ctx)
  );
}

export function elenco(storie, ctx, { conNumeri = true, conGrande = true } = {}) {
  if (!storie.length) return [h('p', { class: 'vuoto' }, 'Nessuna notizia per ora.')];
  const [prima, ...resto] = storie;
  if (!conGrande) return storie.map((s) => cartaLista(s, null, ctx));
  return [cartaGrande(prima, ctx), ...resto.map((s, i) => cartaLista(s, conNumeri ? i + 2 : null, ctx))];
}

function bannerInstalla(ctx) {
  if (installata() || bannerChiuso() || ctx.categoria !== 'top') return null;
  return h('div', { class: 'banner', role: 'region', 'aria-label': 'Installa l\'app' },
    h('div', { class: 'banner-testo' }, h('strong', {}, 'Metti Aprilia Live nella Home'), h('span', {}, 'Si apre come una vera app, con la sua icona.')),
    h('div', { class: 'banner-azioni' },
      h('button', { type: 'button', class: 'pulsante piccolo', onclick: () => ctx.vaiAInstallazione() }, 'Come si fa'),
      h('button', { type: 'button', class: 'pulsante piccolo secondario', 'aria-label': 'Chiudi il suggerimento', onclick: () => ctx.chiudiBannerInstalla() }, 'Chiudi'))
  );
}

export function vistaHome(ctx) {
  const scelte = scegliStorie(ctx.dati.storie, { categoria: ctx.categoria, nascondiAltriComuni: ctx.impostazioni.nascondiAltriComuni });
  const storie = limitaScheda(scelte, ctx.categoria, ctx.dati.limiti);
  return [bannerInstalla(ctx), ...elenco(storie, ctx)].filter(Boolean);
}

function gruppoInstalla(ctx) {
  if (installata()) return null; // già installata: la sezione non serve e non si mostra
  const grassetto = (testo) => testo.split('**').map((pezzo, i) => (i % 2 ? h('strong', {}, pezzo) : pezzo));
  const passi = (...righe) => h('ol', { class: 'passi' }, righe.map((r) => h('li', {}, grassetto(r))));
  let corpo;
  if (puoInstallareConUnTocco()) {
    corpo = [h('p', { class: 'nota' }, 'Un tocco e l\'app compare tra le tue app, con la sua icona.'), h('button', { type: 'button', class: 'pulsante', onclick: async () => { await installa(); ctx.ridisegna(); } }, 'Installa l\'app')];
  } else if (eIos()) {
    corpo = [
      passi('Apri questa pagina con **Safari** (se sei in un altro browser, copia il link e aprilo in Safari).', 'Tocca il tasto **Condividi**: il quadrato con la freccia verso l\'alto, in fondo allo schermo.', 'Scorri e tocca **Aggiungi alla schermata Home**.', 'Tocca **Aggiungi** in alto a destra. Trovi l\'icona tra le tue app.'),
    ];
  } else if (eAndroid()) {
    corpo = [passi('Apri questa pagina con **Chrome**.', 'Tocca i **tre puntini** in alto a destra.', 'Tocca **Installa app** (oppure **Aggiungi a schermata Home**).', 'Conferma con **Installa**.'), h('p', { class: 'nota' }, 'Presto arriverà anche il file dell\'app per Android, scaricabile da qui.')];
  } else {
    corpo = [h('p', { class: 'nota' }, 'Dal computer: nella barra dell\'indirizzo di Chrome o Edge cerca l\'icona "Installa". Il modo più comodo è aprire questa pagina dal telefono.')];
  }
  return h('section', { class: 'gruppo', id: 'installa' }, h('h3', {}, 'Installa l\'app'), ...corpo);
}

export function vistaCerca(ctx) {
  const risultati = h('div', { class: 'contenuto-interno', style: 'display:flex;flex-direction:column;gap:10px' });
  const mostra = () => {
    const q = ctx.ricerca.trim();
    if (!q) { risultati.replaceChildren(h('p', { class: 'vuoto' }, 'Scrivi una parola: cerco nelle notizie degli ultimi 7 giorni.')); return; }
    const trovate = scegliStorie(ctx.dati.storie, { ricerca: q, nascondiAltriComuni: ctx.impostazioni.nascondiAltriComuni });
    risultati.replaceChildren(...(trovate.length ? trovate.map((s) => cartaLista(s, null, ctx)) : [h('p', { class: 'vuoto' }, `Nessun risultato per “${q}”.`)]));
  };
  const campo = h('input', { type: 'search', id: 'ricerca', 'aria-label': 'Cerca nelle notizie', placeholder: 'Cerca nelle notizie', value: ctx.ricerca, autocomplete: 'off', enterkeyhint: 'search',
    oninput: (e) => { ctx.ricerca = e.target.value; mostra(); } });
  mostra();
  return [h('div', { class: 'campo' }, campo), risultati];
}

export function vistaSalvate(ctx) {
  return [
    h('h1', { class: 'titolo-vista' }, 'Salvate'),
    ...(ctx.salvate.length
      ? ctx.salvate.map((s) => cartaLista(s, null, { ...ctx, alternaSalvata: (x) => { const ora = ctx.alternaSalvata(x); if (!ora) ctx.ridisegna(); return ora; } }))
      : [h('p', { class: 'vuoto' }, 'Nessuna notizia salvata. Tocca il segnalibro accanto a una notizia per ritrovarla qui.')])
  ];
}

// Impostazioni semplici: in alto le scelte che si usano davvero (stile, tema, categorie preferite),
// sotto le voci secondarie chiuse, che si aprono con un tocco.
export function vistaImpostazioni(ctx) {
  const imp = ctx.impostazioni;
  const stileAttuale = trovaStile(imp.stile).id;
  const segmento = (valore, testo) => h('button', { type: 'button', 'data-fuoco': `tema-${valore}`, 'aria-pressed': String(imp.tema === valore), onclick: () => ctx.cambiaImpostazioni({ tema: valore }) }, testo);
  // anteprima con i colori dello stile nel tema che si vede adesso (scuro o chiaro)
  const chiaro = document.documentElement.dataset.tema === 'chiaro';
  const sceltaStile = (st) => {
    const c = chiaro ? st.chiaro : st.scuro;
    return h('button', { type: 'button', class: 'stile-btn', 'data-fuoco': `stile-${st.id}`, 'aria-pressed': String(st.id === stileAttuale), 'aria-label': `Stile ${st.nome}: ${st.descrizione}`, onclick: () => ctx.cambiaImpostazioni({ stile: st.id }) },
      h('span', { class: 'anteprima-stile', 'aria-hidden': 'true', style: `--a-sfondo:${c.sfondo};--a-scheda:${c.scheda};--a-accento:${c.accento}` }, h('span'), h('span'), h('span')),
      st.nome);
  };
  const pillole = ctx.dati.categorie.ordine.map((c) => {
    const attiva = imp.preferite.includes(c);
    return h('button', { type: 'button', class: 'pillola', 'data-fuoco': `pref-${c}`, 'aria-pressed': String(attiva),
      onclick: () => ctx.cambiaImpostazioni({ preferite: attiva ? imp.preferite.filter((x) => x !== c) : [...imp.preferite, c] }) }, ctx.dati.categorie.nomi[c] ?? c);
  });
  // Testo e tasti: per chi vede poco o ha le dita meno precise. Si vede subito il risultato.
  const sceltaTesto = (valore, testo) => h('button', { type: 'button', 'data-fuoco': `testo-${valore}`, 'aria-pressed': String((imp.testo ?? 'normale') === valore), onclick: () => ctx.cambiaImpostazioni({ testo: valore }) }, testo);
  const interruttore = (chiave, titolo, spiegazione) => {
    const id = `int-${chiave}`;
    return h('div', { class: 'riga' },
      h('span', { id }, titolo, h('small', {}, spiegazione)),
      h('button', { type: 'button', class: 'interruttore', 'data-fuoco': id, role: 'switch', 'aria-checked': String(!!imp[chiave]), 'aria-labelledby': id, onclick: () => ctx.cambiaImpostazioni({ [chiave]: !imp[chiave] }) }));
  };
  const voce = (titolo, valore, ...dentro) => h('details', { class: 'voce-altro' }, h('summary', {}, h('span', {}, titolo), valore && h('span', { class: 'valore' }, valore)), h('div', { class: 'dentro' }, ...dentro));
  const storia = storiaVersioni();
  const voceNovita = voce('Novità dell\'app', null, storia.spazio);
  voceNovita.addEventListener('toggle', () => { if (voceNovita.open) storia.apri(); });
  return [
    h('h1', { class: 'titolo-vista' }, 'Impostazioni'),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Stile'),
      h('div', { class: 'stili', role: 'group', 'aria-label': 'Stile dell\'app' }, STILI.map(sceltaStile)),
      h('div', { class: 'riga' }, h('span', {}, 'Tema'), h('div', { class: 'segmenti', role: 'group', 'aria-label': 'Tema' }, segmento('scuro', 'Scuro'), segmento('chiaro', 'Chiaro'), segmento('auto', 'Auto')))
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Testo e tasti'),
      h('div', { class: 'blocco' }, h('span', { id: 'etichetta-testo' }, 'Dimensione del testo'),
        h('div', { class: 'segmenti larghi', role: 'group', 'aria-labelledby': 'etichetta-testo' }, sceltaTesto('normale', 'Normale'), sceltaTesto('grande', 'Grande'), sceltaTesto('molto-grande', 'Molto grande'))),
      interruttore('contrastoAlto', 'Contrasto alto', 'Colori più netti, testo più facile da leggere'),
      interruttore('tastiGrandi', 'Tasti più grandi', 'Più facili da toccare')
    ),
    !ctx.largo && h('section', { class: 'gruppo' }, // su computer il menù è in alto
      h('h3', {}, 'Barra in basso'),
      h('p', { class: 'nota' }, 'Nel menù, scegli le tre sezioni che vuoi sempre a un tocco. Le altre le trovi in "Altro". Dentro ogni scheda, la barra ha i tasti di quella scheda.'),
      h('div', { class: 'pillole' }, sceltaBarra(ctx, alternaScelta))
    ),
    !ctx.largo && h('section', { class: 'gruppo' },
      h('h3', {}, "All'apertura"),
      h('div', { class: 'blocco' }, h('span', { id: 'etichetta-apri' }, 'L\'app si apre su'),
        h('div', { class: 'segmenti larghi', role: 'group', 'aria-labelledby': 'etichetta-apri' },
          ...[['menu', 'Menù'], ['notizie', 'Notizie']].map(([v, t]) => h('button', { type: 'button', 'data-fuoco': `apri-${v}`, 'aria-pressed': String((imp.apriSu ?? 'menu') === v), onclick: () => ctx.cambiaImpostazioni({ apriSu: v }) }, t))))
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Categorie preferite'),
      h('p', { class: 'nota' }, 'Quelle che tocchi compaiono per prime nel menu in alto.'),
      h('div', { class: 'pillole' }, pillole)
    ),
    contaPossibile() && h('section', { class: 'gruppo' }, h('h3', {}, 'Privacy'),
      interruttore('conteggio', 'Statistiche anonime', 'Contiamo solo i totali, mai le persone. Puoi spegnerle quando vuoi')),
    gruppoInstalla(ctx),
    h('div', { class: 'voci' },
      voce('Come funziona', null,
        h('p', { class: 'nota' }, h('strong', {}, 'Top: '), 'le 10 notizie più importanti del momento. ', h('strong', {}, 'Altre schede: '), 'le 20 più recenti di quella categoria.'),
        h('p', { class: 'nota' }, h('strong', {}, "Ultim'ora: "), "la striscia in Home mostra le 6 notizie più recenti su Aprilia, dalla più nuova. Quando ne arrivano di nuove, le più vecchie escono."),
        h('p', { class: 'nota' }, h('strong', {}, 'Quanto restano: '), 'le notizie più vecchie di 7 giorni escono dalle schede e dalla ricerca. In archivio restano 30 giorni (serve a riconoscere le notizie già viste), poi vengono cancellate.'),
        h('p', { class: 'nota' }, 'L\'app mostra solo notizie sulla città di Aprilia: quelle di altri comuni non entrano.')
      ),
      voce('Versione e aggiornamento', `${VERSIONE_APP}`,
        ctx.dati.aggiornato && h('div', { class: 'riga' }, h('span', {}, 'Notizie aggiornate'), h('strong', {}, tempoFa(ctx.dati.aggiornato))),
        h('button', { type: 'button', class: 'pulsante piccolo secondario', onclick: (e) => riscaricaApp(e.currentTarget) }, "Riscarica l'app da capo"),
        h('p', { class: 'nota' }, 'Se qualcosa non va o l\'app sembra vecchia, tocca il pulsante: cancella le copie salvate e riscarica tutto. Preferenze e notizie salvate restano.')
      ),
      voceNovita,
      voce('Informazioni', null,
        h('p', { class: 'nota' }, 'Aprilia Live raccoglie i titoli, i sottotitoli e le immagini di anteprima dei siti di notizie locali e ti porta sempre all\'articolo originale. Gli articoli appartengono ai rispettivi giornali.')
      ),
      ...righeInfo(ctx)
    )
  ].filter(Boolean);
}

// "Aprilia oggi": meteo di adesso, delle prossime ore e dei prossimi giorni. Si apre toccando la striscia del meteo in Home.
// Icona di alba (sole che sale: freccia in su) e tramonto (sole che scende: freccia in giù): mezzo sole sull'orizzonte e una freccia.
function iconaSole(sale) {
  const s = icona('M2.5 19h19M6.5 19a5.5 5.5 0 0 1 11 0');
  s.setAttribute('class', `icona-sole ${sale ? 'alba' : 'tramonto'}`);
  const f = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  f.setAttribute('d', sale ? 'M12 11V3.5M8.8 6.5L12 3.3l3.2 3.2' : 'M12 3.5V11M8.8 8l3.2 3.2L15.2 8');
  s.append(f);
  return s;
}

// Le allerte della Protezione civile NON sono ancora automatiche: c'è un riquadro che manda ai canali ufficiali.
export const LINK_ALLERTE = [
  ['Regione Lazio', 'Protezione civile Regione Lazio', 'https://protezionecivile.regione.lazio.it/'],
  ['Italia', 'Allerte meteo nazionali', 'https://rischi.protezionecivile.gov.it/it/approfondimento/rischio-meteo-idro-lallertamento']
];

const senzaZero = (hhmm) => String(hhmm).replace(/^0/, '');

// Finestra dal basso con i dettagli di un giorno (si apre toccando la riga in "Prossimi giorni").
const dataLunga = (data) => new Date(`${data}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export function apriDettaglioGiorno(g, oggi, ctx) {
  chiudiFoglio();
  const nome = nomeGiorno(g.data, oggi);
  const { testo, simbolo } = descrizioneMeteo(g.codice);
  const uv = livelloUv(g.uv);
  const righe = [
    g.pioggia != null && ['Pioggia', g.pioggia >= 30 ? `${g.pioggia}%${g.mm >= 1 ? ` · ${Math.round(g.mm)} mm` : ''}` : 'poco probabile'],
    g.ventoMax != null && ['Vento massimo', `${g.ventoMax} km/h`],
    uv && ['Raggi UV (massimo)', `${String(g.uv).replace('.', ',')} · ${uv.testo}`],
    g.alba && g.tramonto && ['Alba e tramonto', `${senzaZero(g.alba)} · ${senzaZero(g.tramonto)}`]
  ].filter(Boolean);
  const fasce = (g.ore ?? []);
  foglio = h('div', { class: 'velo-foglio', onclick: (e) => { if (e.target === e.currentTarget) chiudiFoglio(); } },
    h('div', { class: 'foglio', role: 'dialog', 'aria-label': `Dettagli di ${nome.toLowerCase()} ${dataLunga(g.data)}` },
      h('div', { class: 'foglio-testa' }, h('strong', {}, `${nome} ${dataLunga(g.data)}`), h('button', { type: 'button', class: 'foglio-chiudi', 'aria-label': 'Chiudi', onclick: () => chiudiFoglio() }, '✕')),
      h('div', { class: 'foglio-elenco' },
        h('div', { class: 'giorno-sintesi', 'aria-label': `${testo}, massima ${g.max}, minima ${g.min}` },
          h('span', { class: 'oggi-simbolo', 'aria-hidden': 'true' }, simbolo),
          h('strong', { class: 'giorno-testo', 'aria-hidden': 'true' }, testo),
          h('span', { class: 'oggi-oggi', 'aria-hidden': 'true' },
            h('span', { class: 'oggi-max' }, h('span', { class: 'freccia-max' }, '↑'), `${g.max}°`),
            h('span', { class: 'oggi-min' }, h('span', { class: 'freccia-min' }, '↓'), `${g.min}°`))),
        fasce.length > 0 && h('ul', { class: 'oggi-ore giorno-ore' }, ...fasce.map((o) => h('li', { role: 'group', 'aria-label': `Alle ${oraDi(`T${o.ora}`)}: ${o.temp} gradi, ${descrizioneMeteo(o.codice, o.giorno).testo.toLowerCase()}${o.pioggia >= 30 ? `, pioggia ${o.pioggia} per cento` : ''}` },
          h('span', { class: 'nota', 'aria-hidden': 'true' }, o.ora),
          h('span', { class: 'oggi-ico', 'aria-hidden': 'true' }, descrizioneMeteo(o.codice, o.giorno).simbolo),
          h('strong', { 'aria-hidden': 'true' }, `${o.temp}°`),
          o.pioggia >= 30 && h('span', { class: 'oggi-pioggia', 'aria-hidden': 'true' }, `💧${o.pioggia}%`)))),
        righe.length > 0 && h('dl', { class: 'giorno-dettagli' }, ...righe.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])))));
  document.getElementById('app').append(foglio);
}

export function vistaOggi(ctx) {
  const m = ctx.meteo;
  const valido = meteoValido(m);
  const { testo, simbolo } = valido ? descrizioneMeteo(m.adesso.codice, m.adesso.giorno) : { testo: '', simbolo: '🌡️' };
  // in alto, accanto ad "Aprilia LIVE" (come nella pagina Farmacie): il titolo con il simbolo del tempo di adesso
  ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo', 'aria-hidden': 'true' }, simbolo), 'Meteo')]);
  const allerte = h('section', { class: 'scheda-oggi allerte-oggi' },
    h('p', { class: 'nota' }, 'Non automatiche: con maltempo controlla qui.'),
    h('div', { class: 'allerte-tasti' }, ...LINK_ALLERTE.map(([nome, nomeLungo, link]) => h('button', { type: 'button', class: 'pulsante piccolo secondario', 'aria-label': nomeLungo, onclick: () => ctx.apri({ link }) }, nome))));
  if (!valido) {
    return [h('p', { class: 'vuoto' }, 'Il meteo non è disponibile in questo momento. Riprova tra poco.'), allerte];
  }
  const oggi = dataLocale(m);
  const dettagli = [m.adesso.percepita != null && `Percepita ${m.adesso.percepita}°`, m.adesso.vento != null && `Vento ${m.adesso.vento} km/h`, m.adesso.umidita != null && `Umidità ${m.adesso.umidita}%`].filter(Boolean).join(' · ');
  const giornoOggi = m.giorni.find((g) => g.data === oggi);
  const prossimi = m.giorni.filter((g) => g.data !== oggi);
  const scalaMin = Math.min(...prossimi.map((g) => g.min));
  const scala = Math.max(Math.max(...prossimi.map((g) => g.max)) - scalaMin, 1);
  // riquadri "Vento, UV, Aria": ognuno compare solo se il dato c'è (l'aria può mancare)
  const uv = livelloUv(giornoOggi?.uv);
  const aria = livelloAria(m.aria?.aqi);
  const dirVento = direzioneVento(m.adesso.direzione);
  const modelli = modelliUsati(m);
  // la freccia indica dove va il vento (opposto a "da dove arriva")
  const frecciaVento = () => { const f = icona('M12 20V4M6 10l6-6 6 6'); f.setAttribute('class', 'freccia-vento'); f.style.transform = `rotate(${(m.adesso.direzione + 180) % 360}deg)`; return f; };
  const riquadri = [
    m.adesso.vento != null && { nome: 'Vento', valore: `${m.adesso.vento}`, unita: 'km/h', sotto: dirVento ? `da ${dirVento.nome.replace('-', '\u2011')}` : 'calmo', segno: dirVento && frecciaVento(), extra: m.adesso.raffiche >= 20 ? `raffiche ${m.adesso.raffiche} km/h` : null,
      voce: `Vento ${m.adesso.vento} chilometri orari${dirVento ? `, da ${dirVento.nome}` : ''}${m.adesso.raffiche >= 20 ? `, raffiche fino a ${m.adesso.raffiche}` : ''}`, livello: m.adesso.vento >= 40 ? 2 : m.adesso.vento >= 25 ? 1 : 0 },
    uv && { nome: 'Raggi UV', valore: String(giornoOggi.uv).replace('.', ','), sotto: uv.testo, extra: 'massimo di oggi', voce: `Raggi UV, massimo di oggi ${giornoOggi.uv}: ${uv.testo.toLowerCase()}`, livello: uv.livello },
    aria && { nome: 'Qualità dell\'aria', valore: String(m.aria.aqi), sotto: aria.testo, extra: 'indice europeo', voce: `Qualità dell'aria ${aria.testo.toLowerCase()}, indice europeo ${m.aria.aqi}`, livello: aria.livello }
  ].filter(Boolean);
  // barra fissa: "adesso" resta in alto mentre scorre il resto
  const barra = h('div', { class: 'farmacie-barra' },
    h('section', { class: 'oggi-adesso', 'aria-label': `Adesso ad Aprilia: ${m.adesso.temp} gradi, ${testo.toLowerCase()}` },
      h('span', { class: 'oggi-simbolo', 'aria-hidden': 'true' }, simbolo),
      h('strong', { class: 'oggi-gradi' }, `${m.adesso.temp}°`),
      h('div', { class: 'oggi-descrizione' }, h('strong', {}, testo)),
      // massima e minima di oggi: frecce colorate (su = massima, giù = minima), stessa misura, in colonna a destra
      giornoOggi && h('div', { class: 'oggi-oggi', 'aria-label': `Oggi massima ${giornoOggi.max}, minima ${giornoOggi.min}` },
        h('span', { class: 'oggi-max', 'aria-hidden': 'true' }, h('span', { class: 'freccia-max' }, '↑'), `${giornoOggi.max}°`),
        h('span', { class: 'oggi-min', 'aria-hidden': 'true' }, h('span', { class: 'freccia-min' }, '↓'), `${giornoOggi.min}°`)),
      dettagli && h('span', { class: 'oggi-dettagli nota' }, dettagli)));
  // l'altezza della barra serve a tenere sotto di lei i titoli delle sezioni
  requestAnimationFrame(() => { const x = document.querySelector('.farmacie-barra'); if (x) x.parentElement.style.setProperty('--barra-farmacie', `${x.offsetHeight}px`); });
  return [
    barra,
    m.ore.length > 0 && h('h2', { class: 'farmacie-sezione sezione-sole' }, h('span', {}, 'Prossime ore'), giornoOggi?.alba && giornoOggi?.tramonto && h('span', { class: 'sole-orari', 'aria-label': `Alba alle ${senzaZero(giornoOggi.alba)}, tramonto alle ${senzaZero(giornoOggi.tramonto)}` },
      h('span', { class: 'sole-voce', 'aria-hidden': 'true' }, iconaSole(true), `Alba ${senzaZero(giornoOggi.alba)}`),
      h('span', { class: 'sole-voce', 'aria-hidden': 'true' }, iconaSole(false), `Tramonto ${senzaZero(giornoOggi.tramonto)}`))),
    m.ore.length > 0 && h('ul', { class: 'oggi-ore scheda-oggi' }, ...m.ore.map((o) => h('li', { role: 'group', 'aria-label': `Alle ${oraDi(o.ora)}: ${o.temp} gradi, ${descrizioneMeteo(o.codice, o.giorno).testo.toLowerCase()}${o.pioggia >= 30 ? `, pioggia ${o.pioggia} per cento` : ''}` },
      h('span', { class: 'nota', 'aria-hidden': 'true' }, oraDi(o.ora)),
      h('span', { class: 'oggi-ico', 'aria-hidden': 'true' }, descrizioneMeteo(o.codice, o.giorno).simbolo),
      h('strong', { 'aria-hidden': 'true' }, `${o.temp}°`),
      o.pioggia >= 30 && h('span', { class: 'oggi-pioggia', 'aria-hidden': 'true' }, `💧${o.pioggia}%`)))),
    prossimi.length > 0 && h('h2', { class: 'farmacie-sezione sezione-sole' }, h('span', {}, 'Prossimi giorni'), h('span', { class: 'sole-orari aggiornato' }, `Aggiornato alle ${oraAggiornamento(m.aggiornato)}`)),
    prossimi.length > 0 && h('ul', { class: 'oggi-giorni scheda-oggi' }, ...prossimi.map((g) => h('li', { role: 'button', tabindex: '0', class: 'giorno-riga', onclick: () => apriDettaglioGiorno(g, oggi, ctx), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apriDettaglioGiorno(g, oggi, ctx); } }, 'aria-label': `${nomeGiorno(g.data, oggi)}: ${descrizioneMeteo(g.codice).testo.toLowerCase()}${g.pioggia >= 30 ? `, pioggia ${g.pioggia} per cento${g.mm >= 1 ? `, circa ${Math.round(g.mm)} millimetri` : ''}` : ''}${g.ventoMax >= 30 ? `, vento fino a ${g.ventoMax} chilometri orari` : ''}, massima ${g.max}, minima ${g.min}. Tocca per i dettagli` },
      h('span', { class: 'oggi-nome', 'aria-hidden': 'true' }, nomeGiorno(g.data, oggi)),
      h('span', { class: 'oggi-ico', 'aria-hidden': 'true' }, descrizioneMeteo(g.codice).simbolo),
      h('span', { class: 'oggi-pioggia', 'aria-hidden': 'true' }, g.pioggia >= 30 && [`💧${g.pioggia}%`, g.mm >= 1 && h('small', {}, `${Math.round(g.mm)} mm`)]),
      // minima, barra da minima a massima (stessa scala per tutti i giorni) e massima: colonne di misura fissa, così i numeri stanno in fila
      h('span', { class: 'oggi-min-col', 'aria-hidden': 'true' }, `${g.min}°`),
      h('span', { class: 'oggi-barra', 'aria-hidden': 'true' }, h('span', { class: 'oggi-barra-riempi', style: `left:${((g.min - scalaMin) / scala) * 100}%;width:${Math.max(((g.max - g.min) / scala) * 100, 8)}%` })),
      h('strong', { class: 'oggi-max-col', 'aria-hidden': 'true' }, `${g.max}°`),
      h('span', { class: 'oggi-vai', 'aria-hidden': 'true' }, '›')))),
    riquadri.length > 0 && h('h2', { class: 'farmacie-sezione' }, 'Vento, raggi UV e qualità dell\'aria'),
    riquadri.length > 0 && h('ul', { class: 'oggi-riquadri' }, ...riquadri.map((q) => h('li', { class: `riquadro livello-${q.livello}`, role: 'group', 'aria-label': q.voce },
      h('span', { class: 'nota', 'aria-hidden': 'true' }, q.nome),
      h('strong', { 'aria-hidden': 'true' }, q.valore, q.unita && h('small', {}, ` ${q.unita}`)),
      h('span', { class: 'riquadro-sotto', 'aria-hidden': 'true' }, q.segno || h('i', { class: 'pallino' }), q.sotto),
      q.extra && h('span', { class: 'riquadro-extra', 'aria-hidden': 'true' }, q.extra)))),
    h('h2', { class: 'farmacie-sezione' }, 'Allerte meteo'),
    allerte,
    h('div', { class: 'nota fonti-meteo' },
      h('p', {}, h('strong', {}, 'Fonti: '), h('a', { href: 'https://open-meteo.com/', onclick: (e) => { e.preventDefault(); ctx.apri({ link: 'https://open-meteo.com/' }); } }, 'Open-Meteo.com'), ' (CC BY 4.0)'),
      modelli.length > 0 && h('p', {}, `Previsioni: media dei modelli ${modelli.join(', ')}.`),
      aria && h('p', {}, 'Qualità dell\'aria: CAMS (Copernicus).'))
  ].filter(Boolean);
}
