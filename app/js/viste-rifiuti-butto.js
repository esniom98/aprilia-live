// Rifiuti > Cosa butto?: si scrive un oggetto e si vede in quale contenitore va; sotto, l'Ecocentro per tutto il resto.
import { h, icona } from './dom.js';
import { NOMI, TIPI, cercaOggetto, cosaButtoValido, doveVa, oggettiDelTipo } from './rifiuti.js';
import { gruppiDi, statoVoce, linkChiama, linkMappa } from './numeri.js';
import { lente } from './viste-farmacie.js';
import { tessera, GLIFI } from './viste-rifiuti.js';

const SPESSO = ['Pile', 'Olio', 'Farmaci', 'Lampadine', 'Scontrini', 'Polistirolo'];

function riga(ctx, o) {
  const tipo = o.dove[0];
  return h('li', { class: 'butto-riga' },
    TIPI.includes(tipo) ? tessera(tipo) : h('span', { class: 'rif-tessera rif-N', 'aria-hidden': 'true' }, icona(GLIFI.SR)),
    h('span', { class: 'butto-testi' }, h('strong', {}, o.nome), h('small', {}, doveVa(o, ctx.rifiuti, ctx.impostazioni.zonaRifiuti))));
}

function ecocentro(ctx) {
  const eco = gruppiDi(ctx.numeri).flatMap((g) => g.voci).find((v) => /ecocentro/i.test(v.nome));
  if (!eco) return null;
  const stato = statoVoce(eco, new Date()), chiama = linkChiama(eco.telefono), mappa = linkMappa(eco);
  return h('section', { class: 'scheda-oggi butto-eco', 'aria-label': eco.nome },
    h('strong', {}, `${eco.nome} · ${eco.indirizzo}`),
    eco.descrizione && h('span', { class: 'nota' }, eco.descrizione),
    stato && h('span', { class: `butto-stato ${stato.tipo === 'aperto' ? 'si' : 'no'}` }, stato.testo),
    h('div', { class: 'scheda-tasti' },
      chiama && h('a', { class: 'scheda-tasto chiama', href: chiama }, 'Chiama'),
      mappa && h('a', { class: 'scheda-tasto mappa', href: mappa, target: '_blank', rel: 'noopener' }, 'Portami lì')));
}

export function cosaButto(ctx) {
  const dati = ctx.cosaButto;
  if (!cosaButtoValido(dati)) {
    return [h('p', { class: 'vuoto' }, dati === null ? 'Non riesco a caricare l\'elenco degli oggetti. Controlla la connessione e riprova.' : 'Carico l\'elenco degli oggetti…'),
      dati === null && h('button', { type: 'button', class: 'pulsante', onclick: () => ctx.caricaCosaButto() }, 'Riprova'), ecocentro(ctx)].filter(Boolean);
  }
  const esito = h('div', { class: 'butto-esito', 'aria-live': 'polite' });
  const x = h('button', { type: 'button', class: 'cerca-azzera', 'aria-label': 'Azzera la ricerca', onclick: () => { campo.value = ''; ctx.rifCerca = ''; ctx.rifTipo = null; mostra(); campo.focus(); } }, '✕');
  const campo = h('input', { type: 'search', class: 'cerca-farmacie', id: 'cosa-butto', placeholder: 'Scrivi un oggetto: pizza, pile…', 'aria-label': 'Che cosa devi buttare?', autocomplete: 'off', value: ctx.rifCerca ?? '',
    oninput: () => { ctx.rifCerca = campo.value; ctx.rifTipo = null; mostra(); } });
  const lista = (voci) => h('ul', { class: 'scheda-oggi butto-lista' }, ...voci.map((o) => riga(ctx, o)));
  const mostra = () => {
    const testo = (ctx.rifCerca ?? '').trim(), tipo = ctx.rifTipo;
    x.hidden = !testo;
    let parti;
    if (testo) {
      const trovati = cercaOggetto(dati, testo, 12);
      parti = [trovati.length ? lista(trovati) : h('p', { class: 'vuoto' }, 'Non lo trovo. Prova con un\'altra parola, o chiama il numero verde 800 066 006.')];
    } else if (tipo) {
      parti = [h('h2', { class: 'rif-sezione' }, `Cosa va in ${NOMI[tipo].toLowerCase()}`), lista(oggettiDelTipo(dati, tipo))];
    } else {
      parti = [h('h2', { class: 'rif-sezione' }, 'Si cercano spesso'),
        h('div', { class: 'butto-spesso' }, ...SPESSO.map((s) => h('button', { type: 'button', class: 'butto-chip', onclick: () => { campo.value = s; ctx.rifCerca = s; mostra(); } }, s)))];
    }
    esito.replaceChildren(...parti);
  };
  mostra();
  return [h('div', { class: 'cerca-box butto-cerca' }, lente(), campo, x), esito,
    h('h2', { class: 'rif-sezione' }, 'Ingombranti e rifiuti speciali'), ecocentro(ctx),
    h('p', { class: 'nota' }, 'Dall\'Ecoglossario di Progetto Ambiente.')].filter(Boolean);
}
