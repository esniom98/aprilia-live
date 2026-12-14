// Le schermate dell'app. Ogni funzione costruisce e restituisce i pezzi da mettere in pagina.
import { h, icona, ICONE } from './dom.js';
import { tempoFa, urlSicuro, scegliStorie } from './logica.js';
import { VERSIONE_APP } from './config.js';

const meta = (s) => {
  const piu = s.altreFonti?.length ?? 0;
  return h('div', { class: 'meta' }, `${s.fonte} · ${tempoFa(s.data)}`, piu > 0 && [' · ', h('span', { class: 'piu-fonti' }, `+${piu} ${piu === 1 ? 'sito' : 'siti'}`)]);
};

function immagine(url, classe, alErrore) {
  const sicuro = url && urlSicuro(url);
  if (!sicuro) return null;
  return h('img', { src: sicuro, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', class: classe, onerror: (e) => { e.target.remove(); alErrore?.(); } });
}

const nomeCat = (ctx, id) => ctx.dati.categorie.nomi[id] ?? id;

function cartaGrande(s, ctx) {
  let bottone;
  const img = immagine(s.immagine, '', () => bottone.classList.add('senza-img'));
  bottone = h('button', { type: 'button', class: `grande${img ? '' : ' senza-img'}`, onclick: () => ctx.apri(s), 'aria-label': `Apri: ${s.titolo}` },
    img,
    h('div', { class: 'testo' },
      h('div', { class: 'etichetta-cat' }, nomeCat(ctx, s.categoria)),
      h('h2', {}, s.titolo),
      meta(s)
    )
  );
  return bottone;
}

function cartaLista(s, numero, ctx) {
  const img = immagine(s.immagine, 'miniatura');
  const salvata = ctx.salvate.some((x) => x.id === s.id);
  return h('div', { class: 'ancora' },
    h('button', { type: 'button', class: 'scheda-notizia', onclick: () => ctx.apri(s) },
      numero != null && h('div', { class: 'numero', 'aria-hidden': 'true' }, numero),
      h('div', { class: 'corpo' },
        h('div', { class: 'etichetta-cat' }, nomeCat(ctx, s.categoria)),
        h('h3', {}, s.titolo),
        s.sottotitolo && h('p', { class: 'sotto' }, s.sottotitolo),
        meta(s)
      ),
      img
    ),
    h('button', { type: 'button', class: 'salva', 'aria-pressed': String(salvata), 'aria-label': salvata ? `Togli dai salvati: ${s.titolo}` : `Salva: ${s.titolo}`,
      onclick: (e) => { const ora = ctx.alternaSalvata(s); e.currentTarget.setAttribute('aria-pressed', String(ora)); } }, icona(ICONE.segnalibro))
  );
}

export function elenco(storie, ctx, { conNumeri = true, conGrande = true } = {}) {
  if (!storie.length) return [h('p', { class: 'vuoto' }, 'Nessuna notizia per ora.')];
  const [prima, ...resto] = storie;
  if (!conGrande) return storie.map((s) => cartaLista(s, null, ctx));
  return [cartaGrande(prima, ctx), ...resto.map((s, i) => cartaLista(s, conNumeri ? i + 2 : null, ctx))];
}

export function vistaHome(ctx) {
  const storie = scegliStorie(ctx.dati.storie, { categoria: ctx.categoria, nascondiAltriComuni: ctx.impostazioni.nascondiAltriComuni });
  return elenco(storie, ctx);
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
      h('h3', {}, 'Le tue categorie'),
      h('p', { class: 'nota' }, 'Quelle che scegli compaiono per prime.'),
      h('div', { class: 'pillole' }, pillole),
      h('div', { class: 'riga' }, h('span', { id: 'et-altri' }, 'Nascondi notizie di altri comuni', h('small', {}, 'Mostra solo le notizie su Aprilia')), interruttore)
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Account'),
      h('p', { class: 'nota' }, 'L\'accesso con Google (facoltativo) arriverà in un prossimo aggiornamento: servirà solo a ritrovare preferenze e notizie salvate su un altro telefono.')
    ),
    h('section', { class: 'gruppo' },
      h('h3', {}, 'Informazioni'),
      h('p', { class: 'nota' }, 'Aprilia Live raccoglie i titoli, i sottotitoli e le immagini di anteprima dei siti di notizie locali e ti porta sempre all\'articolo originale. Gli articoli appartengono ai rispettivi giornali.'),
      h('p', { class: 'nota' }, `Versione ${VERSIONE_APP}`, ctx.dati.aggiornato && ` · notizie aggiornate ${tempoFa(ctx.dati.aggiornato)}`)
    )
  ];
}
