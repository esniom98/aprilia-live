// Le schermate dell'app. Ogni funzione costruisce e restituisce i pezzi da mettere in pagina.
import { h, icona, ICONE } from './dom.js';
import { tempoFa, urlSicuro, scegliStorie, limitaScheda } from './logica.js';
import { VERSIONE_APP } from './config.js';
import { riscaricaApp } from './aggiornamento.js';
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

const meta = (s, ctx) => {
  const piu = s.altreFonti?.length ?? 0;
  const apri = (e) => { e.stopPropagation(); e.preventDefault(); apriFoglio(s, ctx); };
  return h('div', { class: 'meta' }, `${s.fonte} · ${tempoFa(s.data)}`, piu > 0 && [' · ',
    h('span', { class: 'piu-fonti', role: 'button', tabindex: '0', 'aria-label': `Ne parlano anche ${piu} ${piu === 1 ? 'sito' : 'siti'}: mostra l'elenco`, onclick: apri, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') apri(e); } },
      `+${piu} ${piu === 1 ? 'fonte' : 'fonti'}`)]);
};

function immagine(url, classe, alErrore) {
  const sicuro = url && urlSicuro(url);
  if (!sicuro) return null;
  return h('img', { src: sicuro, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', class: classe, onerror: (e) => { e.target.remove(); alErrore?.(); } });
}

const nomeCat = (ctx, id) => ctx.dati.categorie.nomi[id] ?? id;

function stella(s, ctx) {
  const salvata = ctx.salvate.some((x) => x.id === s.id);
  return h('button', { type: 'button', class: 'stella', 'aria-pressed': String(salvata), 'aria-label': salvata ? `Togli dai salvati: ${s.titolo}` : `Salva: ${s.titolo}`,
    onclick: (e) => { const ora = ctx.alternaSalvata(s); e.currentTarget.setAttribute('aria-pressed', String(ora)); e.currentTarget.setAttribute('aria-label', ora ? `Togli dai salvati: ${s.titolo}` : `Salva: ${s.titolo}`); } }, icona(ICONE.stella));
}

function cartaGrande(s, ctx) {
  let bottone;
  const img = immagine(s.immagine, '', () => bottone.classList.add('senza-img'));
  bottone = h('button', { type: 'button', class: `grande${img ? '' : ' senza-img'}`, onclick: () => ctx.apri(s), 'aria-label': `Apri: ${s.titolo}` },
    img,
    h('div', { class: 'testo' },
      h('div', { class: 'etichetta-cat' }, nomeCat(ctx, s.categoria)),
      h('h2', {}, s.titolo),
      meta(s, ctx)
    )
  );
  return h('div', { class: 'carta grande-carta' }, bottone, stella(s, ctx));
}

function cartaLista(s, numero, ctx) {
  const img = immagine(s.immagine, 'miniatura');
  return h('div', { class: 'carta' },
    h('button', { type: 'button', class: 'scheda-notizia', onclick: () => ctx.apri(s) },
      numero != null && h('div', { class: 'numero', 'aria-hidden': 'true' }, numero),
      h('div', { class: 'corpo' },
        h('div', { class: 'etichetta-cat' }, nomeCat(ctx, s.categoria)),
        h('h3', {}, s.titolo),
        s.sottotitolo && h('p', { class: 'sotto' }, s.sottotitolo),
        meta(s, ctx)
      ),
      img
    ),
    stella(s, ctx)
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
  if (installata()) return h('section', { class: 'gruppo', id: 'installa' }, h('h3', {}, 'Installa l\'app'), h('p', { class: 'nota' }, '✓ L\'app è già installata su questo telefono.'));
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

export function vistaImpostazioni(ctx) {
  const imp = ctx.impostazioni;
  const segmento = (valore, testo) => h('button', { type: 'button', 'aria-pressed': String(imp.tema === valore), onclick: () => ctx.cambiaImpostazioni({ tema: valore }) }, testo);
  const interruttore = h('button', { type: 'button', role: 'switch', class: 'interruttore', 'aria-checked': String(imp.nascondiAltriComuni), 'aria-labelledby': 'et-altri',
    onclick: () => ctx.cambiaImpostazioni({ nascondiAltriComuni: !imp.nascondiAltriComuni }) });
  const pillole = ctx.dati.categorie.ordine.map((c) => {
    const attiva = imp.preferite.includes(c);
    return h('button', { type: 'button', class: 'pillola', 'aria-pressed': String(attiva),
      onclick: () => ctx.cambiaImpostazioni({ preferite: attiva ? imp.preferite.filter((x) => x !== c) : [...imp.preferite, c] }) }, ctx.dati.categorie.nomi[c] ?? c);
  });
  return [
    h('h1', { class: 'titolo-vista' }, 'Impostazioni'),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Aspetto'),
      h('div', { class: 'riga' }, h('span', {}, 'Tema'), h('div', { class: 'segmenti', role: 'group', 'aria-label': 'Tema' }, segmento('scuro', 'Scuro'), segmento('chiaro', 'Chiaro'), segmento('auto', 'Auto')))
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Le tue notizie'),
      h('p', { class: 'nota' }, 'Le categorie che scegli compaiono per prime nel menu in alto.'),
      h('div', { class: 'pillole' }, pillole),
      h('div', { class: 'riga' }, h('span', { id: 'et-altri' }, 'Nascondi notizie di altri comuni', h('small', {}, 'Mostra solo le notizie su Aprilia')), interruttore)
    ),
    gruppoInstalla(ctx),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Come funziona'),
      h('p', { class: 'nota' }, h('strong', {}, 'Top: '), 'le 10 notizie più importanti del momento. ', h('strong', {}, 'Altre schede: '), 'le 20 più recenti di quella categoria.'),
      h('p', { class: 'nota' }, h('strong', {}, "Ultim'ora: "), "la striscia in Home mostra le 6 notizie più recenti su Aprilia, dalla più nuova. Quando ne arrivano di nuove, le più vecchie escono."),
      h('p', { class: 'nota' }, h('strong', {}, 'Quanto restano: '), 'le notizie più vecchie di 7 giorni escono dalle schede e dalla ricerca. In archivio restano 30 giorni (serve a riconoscere le notizie già viste), poi vengono cancellate.')
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Account'),
      h('p', { class: 'nota' }, 'L\'accesso con Google (facoltativo) arriverà in un prossimo aggiornamento: servirà solo a ritrovare preferenze e notizie salvate su un altro telefono.')
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Versione e aggiornamento'),
      h('div', { class: 'riga' }, h('span', {}, 'Versione installata'), h('strong', {}, VERSIONE_APP)),
      ctx.dati.aggiornato && h('div', { class: 'riga' }, h('span', {}, 'Notizie aggiornate'), h('strong', {}, tempoFa(ctx.dati.aggiornato))),
      h('button', { type: 'button', class: 'pulsante piccolo secondario', onclick: (e) => riscaricaApp(e.currentTarget) }, "Riscarica l'app da capo"),
      h('p', { class: 'nota' }, 'Se qualcosa non va o l\'app sembra vecchia, tocca il pulsante: cancella le copie salvate e riscarica tutto. Preferenze e notizie salvate restano.')
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Informazioni'),
      h('p', { class: 'nota' }, 'Aprilia Live raccoglie i titoli, i sottotitoli e le immagini di anteprima dei siti di notizie locali e ti porta sempre all\'articolo originale. Gli articoli appartengono ai rispettivi giornali.')
    )
  ];
}
