// Schermata "Numeri utili": il 112 in evidenza, poi i numeri di Aprilia per gruppo. Ricerca in cima.
// I tasti verdi aprono il telefono con il numero già scritto (la chiamata parte solo quando la fa l'utente, come nelle Farmacie).
// Tenendo premuto un numero si copia.
import { h, icona } from './dom.js';
import { lente, telefono as iconaTelefono, posizione as iconaPosizione } from './viste-farmacie.js';
import { turniAdesso, linkChiama as chiamaFarmacia, linkMappa as mappaFarmacia } from './farmacie.js';
import { gruppiDi, numeriValidi, statoVoce, linkChiama, linkMappa, corrisponde } from './numeri.js';
import { giornoEMese } from './rifiuti.js';

// Cornetta del telefono (a linee): simbolo della sezione nel menù e nel titolo della pagina
export const CORNETTA = 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z';

// Il 112 si vede sempre, anche se il file dei numeri non si carica
const EMERGENZA_FISSA = { nome: 'NUE · Numero unico di emergenza', numero: '112', telefono: '112', descrizione: 'Ambulanza, Vigili del fuoco, Carabinieri, Polizia', parole: 'emergenza nue 118 115 113 ambulanza soccorso vigili del fuoco carabinieri polizia incendio' };

export const testaNumeri = (ctx) => ctx.testaFarmacie([h('span', { class: 'farmacie-titolo' }, h('span', { class: 'titolo-simbolo num-titolo-icona', 'aria-hidden': 'true' }, icona(CORNETTA)), 'Numeri utili')]);

/** Copia negli appunti; true se è riuscita. */
export async function copia(testo) {
  try { await navigator.clipboard.writeText(testo); return true; } catch { /* si prova l'altro modo */ }
  try {
    const t = h('textarea', { 'aria-hidden': 'true', style: 'position:fixed;opacity:0;top:0' }, testo);
    document.body.append(t); t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  } catch { return false; }
}

/** Il numero scritto in grande: tenendolo premuto si copia. */
function numeroCopiabile(ctx, numero) {
  const el = h('p', { class: 'nu-numero' }, numero);
  let timer = null;
  const ferma = () => { clearTimeout(timer); timer = null; };
  el.addEventListener('pointerdown', () => {
    ferma();
    timer = setTimeout(async () => { timer = null; ctx.avviso(await copia(numero) ? `Numero copiato: ${numero}` : 'Non riesco a copiare il numero'); }, 550);
  });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(e, ferma);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
}

const tondoChiama = (nome, tel) => h('a', { class: 'tondo chiama', href: tel, 'aria-label': `Chiama ${nome}` }, iconaTelefono());
const tondoMappa = (nome, mappa) => h('a', { class: 'tondo mappa', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${nome}` }, iconaPosizione());

function riga(ctx, v, quando) {
  const stato = statoVoce(v, quando);
  const tel = linkChiama(v.telefono), mappa = linkMappa(v.indirizzo);
  const sotto = [v.descrizione, v.indirizzo].filter(Boolean).join(' · ');
  const alt = v.alternativo && linkChiama(v.alternativo.telefono);
  return h('article', { class: 'nu-riga', 'aria-label': `${v.nome}${v.numero ? `, ${v.numero}` : ''}${stato ? `, ${stato.testo}` : ''}` },
    h('div', { class: 'nu-testo' },
      h('h3', {}, v.nome),
      v.numero && numeroCopiabile(ctx, v.numero),
      stato && h('p', { class: `nu-stato ${stato.tipo}` }, h('i', { 'aria-hidden': 'true' }), stato.testo),
      sotto && h('p', { class: 'nu-desc' }, sotto),
      alt && h('p', { class: 'nu-desc' }, `${v.alternativo.testo}: `, h('a', { class: 'nu-alt', href: alt }, v.alternativo.numero))),
    mappa && tondoMappa(v.nome, mappa),
    tel && tondoChiama(v.nome, tel));
}

/** Farmacia di turno adesso, presa da dati/turno.json: con Mappa e Chiama solo se i dati della farmacia sono sicuri. */
function rigaFarmacia(ctx, quando) {
  const t = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando);
  if (!t.ora.length) return null;
  const nomi = t.ora.map((x) => x.f?.nome ?? x.nome).join(' · ');
  const una = t.ora.length === 1 ? t.ora[0].f : null;
  const tel = una && chiamaFarmacia(una), mappa = una && mappaFarmacia(una);
  const stato = `Di turno ${t.titolo.toLowerCase()}`;
  const voce = { nome: 'Farmacia di turno', descrizione: nomi, indirizzo: una?.indirizzo, parole: 'farmacia farmacie turno notte' };
  return { voce, nodo: h('article', { class: 'nu-riga', 'aria-label': `Farmacia di turno: ${nomi}. ${stato}` },
    h('div', { class: 'nu-testo' },
      h('h3', {}, 'Farmacia di turno'),
      h('p', { class: 'nu-farm' }, nomi),
      h('p', { class: 'nu-stato aperto' }, h('i', { 'aria-hidden': 'true' }), stato.charAt(0).toUpperCase() + stato.slice(1)),
      una?.indirizzo && h('p', { class: 'nu-desc' }, una.indirizzo)),
    mappa && tondoMappa(nomi, mappa),
    tel && tondoChiama(nomi, tel)) };
}

export function vistaNumeri(ctx) {
  testaNumeri(ctx);
  const quando = new Date();
  const valido = numeriValidi(ctx.numeri);
  const emergenza = valido ? ctx.numeri.emergenza : EMERGENZA_FISSA;
  const gruppi = gruppiDi(ctx.numeri);
  const farmacia = rigaFarmacia(ctx, quando);
  ctx.numCerca ??= '';

  const lista = h('div', { class: 'nu-lista' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { ctx.numCerca = ''; campo.value = ''; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca un numero: medico, rifiuti, gas…', 'aria-label': 'Cerca un numero utile', autocomplete: 'off', value: ctx.numCerca,
    oninput: (e) => { ctx.numCerca = e.target.value; mostra(); } });
  const barra = h('div', { class: 'nec-barra' }, h('div', { class: 'cerca-box' }, lente(), campo, x));

  const mostra = () => {
    x.hidden = !ctx.numCerca;
    const q = ctx.numCerca;
    const pezzi = [];
    if (corrisponde(emergenza, q)) {
      pezzi.push(h('a', { class: 'nu-sos', href: `tel:${emergenza.telefono}`, 'aria-label': `Chiama il ${emergenza.numero}, ${emergenza.nome}` },
        h('span', { class: 'nu-sos-n' }, iconaTelefono(), emergenza.numero),
        h('span', { class: 'nu-sos-t' }, emergenza.nome),
        h('span', { class: 'nu-sos-d' }, emergenza.descrizione)));
    }
    for (const g of gruppi) {
      const nodi = [];
      if (g.id === 'salute' && farmacia && corrisponde(farmacia.voce, q)) nodi.push(farmacia.nodo);
      for (const v of g.voci) if (corrisponde(v, q)) nodi.push(riga(ctx, v, quando));
      if (nodi.length) pezzi.push(h('h2', { class: 'rif-sezione' }, g.nome), ...nodi);
    }
    if (!pezzi.length) pezzi.push(h('p', { class: 'vuoto' }, `Nessun numero per "${q.trim()}". Prova con una parola diversa, per esempio medico, gas o comune.`));
    if (!valido) pezzi.push(h('p', { class: 'vuoto' }, 'Gli altri numeri non sono disponibili in questo momento.'));
    lista.replaceChildren(...pezzi);
  };
  mostra();
  const nota = h('p', { class: 'nota' }, 'Tocca il tasto verde: si apre il telefono con il numero già scritto, la chiamata parte solo quando la fai tu. ', h('b', {}, 'Tieni premuto un numero per copiarlo.'),
    valido && ` Numeri controllati il ${giornoEMese(ctx.numeri.controllato)} sui siti ufficiali del Comune, dei gestori e della Regione.`);
  return [barra, lista, nota];
}
