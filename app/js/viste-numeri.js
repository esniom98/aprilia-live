// Schermata "Numeri utili": ricerca, 112, i tasti "Cosa ti serve?" e tutti i numeri per gruppo. Toccando una riga o un tasto si apre il foglio con tutto.
// I tasti verdi aprono il telefono con il numero già scritto (la chiamata parte solo quando la fa l'utente, come nelle Farmacie).
import { h, icona } from './dom.js';
import { lente, telefono as iconaTelefono, posizione as iconaPosizione } from './viste-farmacie.js';
import { turniAdesso, numeroLeggibile, linkChiama as chiamaFarmacia, linkMappa as mappaFarmacia } from './farmacie.js';
import { gruppiDi, numeriValidi, statoVoce, linkChiama, linkMappa, corrisponde, bisogniDi, settimanaDi } from './numeri.js';
import { giornoEMese } from './rifiuti.js';
import { apriFoglio } from './anteprima.js';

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

// Simboli dei tasti "Cosa ti serve?" (i nomi sono in BISOGNI, numeri.js)
const SIMBOLI = {
  medico: 'M12 5v14M5 12h14', farmacia: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', visite: 'M5 5h14v15H5zM8 3v4M16 3v4M5 10h14M9 15l2 2 4-4', guasti: 'M13 2L5 13h6l-1 9 8-12h-6z',
  lampione: 'M9 21h6M10 18h4M8 14a6 6 0 1 1 8 0c-1 1-2 2-2 4h-4c0-2-1-3-2-4z', carta: 'M3 5h18v14H3zM7 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0M6 16c.6-2 5.4-2 6 0M15 10h3M15 14h3',
  rifiuti: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13', scuola: 'M3 9l9-5 9 5-9 5zM7 12v5c3 2 7 2 10 0v-5'
};
const FRECCIA = 'M9 6l6 6-6 6';

const tondoChiama = (nome, tel) => h('a', { class: 'tondo chiama', href: tel, 'aria-label': `Chiama ${nome}` }, iconaTelefono());
const tondoMappa = (nome, mappa) => h('a', { class: 'tondo mappa', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${nome}` }, iconaPosizione());
const mappaDi = (v) => v.mappa ?? linkMappa(v);
const fuori = (href, ...figli) => h('a', { href, target: '_blank', rel: 'noopener' }, ...figli);

/** La farmacia di turno adesso (dati/turno.json) come le altre voci: Mappa e Chiama solo se i dati della farmacia sono sicuri. */
function voceFarmacia(ctx, quando) {
  const t = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando);
  if (!t.ora.length) return null;
  const nomi = t.ora.map((x) => x.f?.nome ?? x.nome).join(' · '), una = t.ora.length === 1 ? t.ora[0].f : null, tel = una && chiamaFarmacia(una);
  return { id: 'farmacia', nome: 'Farmacia di turno', posto: nomi, indirizzo: una?.indirizzo, mappa: una && mappaFarmacia(una), numero: tel ? numeroLeggibile(una.telefono) : null, telefono: tel ? una.telefono : null,
    h24: `Di turno ${t.titolo.toLowerCase()}`, parole: 'farmacia farmacie turno notte medicine' };
}

const rigaStato = (s) => s && h('span', { class: `nu-stato ${s.tipo}` }, s.testo);

/** Tutto su un numero, nel foglio che sale dal basso. */
function dettagli(ctx, v, quando) {
  const tel = linkChiama(v.telefono), mappa = mappaDi(v), alt = v.alternativo && linkChiama(v.alternativo.telefono);
  return h('section', { class: 'nu-scheda' },
    h('h2', {}, v.nome),
    v.posto && h('p', { class: 'nu-posto' }, v.posto),
    rigaStato(statoVoce(v, quando)),
    v.descrizione && h('p', {}, v.descrizione),
    tel && h('a', { class: 'nu-chiama', href: tel }, iconaTelefono(), `Chiama ${v.numero}`),
    alt && h('p', {}, `${v.alternativo.testo}: `, h('a', { class: 'nu-alt', href: alt }, v.alternativo.numero)),
    v.indirizzo && h('p', {}, v.indirizzo),
    v.orari && h('dl', { class: 'nu-orari' }, settimanaDi(v).map(([giorni, ore]) => h('div', {}, h('dt', {}, giorni), h('dd', {}, ore)))),
    h('div', { class: 'nu-azioni' },
      mappa && fuori(mappa, 'Mappa'),
      v.prenota && fuori(v.prenota, 'Prenota online'),
      v.email && h('a', { href: `mailto:${v.email}` }, 'Scrivi'),
      tel && h('button', { type: 'button', onclick: async () => ctx.avviso(await copia(v.numero) ? `Numero copiato: ${v.numero}` : 'Non riesco a copiare il numero') }, 'Copia numero')),
    v.controllato && h('p', { class: 'nu-fonte' }, `Controllato il ${giornoEMese(v.controllato)}. `, /^https:/.test(v.fonte ?? '') && fuori(v.fonte, 'Da dove viene')));
}
const apri = (ctx, nome, voci) => apriFoglio(nome, ...voci.map((v) => dettagli(ctx, v, new Date())));

function riga(ctx, v, quando) {
  const stato = statoVoce(v, quando), tel = linkChiama(v.telefono), mappa = mappaDi(v);
  return h('div', { class: 'nu-riga' },
    h('button', { type: 'button', class: 'nu-testo', onclick: () => apri(ctx, v.nome, [v]) },
      h('span', {}, h('b', {}, v.nome), h('span', { class: 'nu-sotto' }, h('em', {}, v.posto ?? v.numero ?? v.indirizzo), rigaStato(stato))),
      icona(FRECCIA)),
    tel ? tondoChiama(v.nome, tel) : mappa && tondoMappa(v.nome, mappa));
}

export function vistaNumeri(ctx) {
  testaNumeri(ctx);
  const quando = new Date();
  const valido = numeriValidi(ctx.numeri);
  const emergenza = valido ? ctx.numeri.emergenza : EMERGENZA_FISSA;
  const farmacia = voceFarmacia(ctx, quando);
  const gruppi = gruppiDi(ctx.numeri).map((g) => (g.id === 'salute' && farmacia ? { ...g, voci: [farmacia, ...g.voci] } : g));
  const bisogni = bisogniDi(gruppi.flatMap((g) => g.voci));
  ctx.numCerca ??= '';

  const lista = h('div', { class: 'nu-lista' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { ctx.numCerca = ''; campo.value = ''; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', placeholder: 'Cerca: lampione, medico, acqua…', 'aria-label': 'Cerca un numero utile', autocomplete: 'off', value: ctx.numCerca,
    oninput: (e) => { ctx.numCerca = e.target.value; mostra(); } });
  const barra = h('div', { class: 'nec-barra' }, h('div', { class: 'cerca-box' }, lente(), campo, x));

  const mostra = () => {
    x.hidden = !ctx.numCerca;
    const q = ctx.numCerca, cerca = q.trim() !== '';
    const pezzi = [];
    if (corrisponde(emergenza, q)) {
      pezzi.push(h('a', { class: 'nu-sos', href: `tel:${emergenza.telefono}`, 'aria-label': `Chiama il ${emergenza.numero}, ${emergenza.nome}: ${emergenza.descrizione}` },
        h('b', {}, emergenza.numero), h('span', {}, h('strong', {}, 'Emergenze'), emergenza.descrizione), iconaTelefono()));
    }
    if (!cerca && bisogni.length) {
      pezzi.push(h('h2', { class: 'nu-titolo' }, 'Cosa ti serve?'),
        h('div', { class: 'nu-bisogni' }, bisogni.map((b) => h('button', { type: 'button', 'data-bisogno': b.id, onclick: () => apri(ctx, b.nome, b.voci) }, h('i', { 'aria-hidden': 'true' }, icona(SIMBOLI[b.id])), b.nome))),
        h('h2', { class: 'nu-titolo' }, 'Tutti i numeri'));
    }
    for (const g of gruppi) {
      const voci = g.voci.filter((v) => corrisponde(v, q));
      if (voci.length) pezzi.push(h('h3', { class: 'rif-sezione' }, g.nome), h('div', { class: 'nu-gruppo' }, voci.map((v) => riga(ctx, v, quando))));
    }
    if (!pezzi.length) pezzi.push(h('p', { class: 'vuoto' }, `Nessun numero per "${q.trim()}". Prova con una parola diversa, per esempio medico, gas o comune.`));
    if (!valido) pezzi.push(h('p', { class: 'vuoto' }, 'Gli altri numeri non sono disponibili in questo momento.'));
    lista.replaceChildren(...pezzi);
  };
  mostra();
  const nota = h('p', { class: 'nota' }, 'Con il tasto verde si apre il telefono con il numero già scritto: la chiamata parte solo quando la fai tu. ', h('b', {}, 'Tocca una riga per orari, indirizzo e altro.'));
  return [barra, lista, nota];
}
