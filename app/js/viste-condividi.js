// "Condividi l'app": il pannello con il codice da inquadrare. Si apre dal tasto in alto a destra nel menù, da Sezioni e dalle Impostazioni.
import { h } from './dom.js';
import { INDIRIZZO_APP } from './config.js';
import { condividiTesto } from './condividi.js';
import { indirizzo } from './indirizzi.js';
import { mostraFoglio } from './viste.js';

const LINK = `${INDIRIZZO_APP}app`; // immagine e titolo che si vedono in chat sono in app/index.html
export const INVITO = { title: 'Aprilia Live', text: `Prova Aprilia Live, l'app gratis per chi vive ad Aprilia 👇\n${LINK}` };

/** Le pagine con il loro indirizzo e la loro immagine in chat (sito/anteprime.mjs). */
export const PAGINE_DA_CONDIVIDERE = ['home', 'oggi', 'farmacie', 'rifiuti', 'bus', 'carburanti', 'numeri', 'necrologi'];
/** Il link della pagina aperta (nelle Notizie, della categoria) e la stessa riga corta per l'app delle notizie condivise. */
export function messaggioPagina(vista, categoria) {
  const via = indirizzo(vista, true).slice(1) + (vista === 'home' && categoria && categoria !== 'top' ? `/${categoria}` : '');
  return { title: 'Aprilia Live', text: `${INDIRIZZO_APP}${via}\n📲 App gratis: ${LINK.replace('https://', '')}` };
}
export const condividiPagina = (ctx) => manda(ctx, messaggioPagina(ctx.vista, ctx.categoria));

async function manda(ctx, messaggio) {
  const esito = await condividiTesto(messaggio);
  if (esito === 'copiata') ctx.avviso('Messaggio copiato: incollalo dove vuoi');
  else if (esito === 'errore') ctx.avviso('Non riesco a condividere');
}
async function copia(ctx, tasto) {
  try { await navigator.clipboard.writeText(LINK); tasto.textContent = 'Link copiato'; } catch { ctx.avviso('Non riesco a copiare il link'); }
}

export function apriCondividiApp(ctx) {
  mostraFoglio('Condividi Aprilia Live', h('div', { class: 'cond-corpo' },
    h('p', {}, 'Chi hai vicino può inquadrare questo codice con la fotocamera.'),
    h('img', { class: 'cond-qr', src: 'icone/qr.svg', width: 200, height: 200, alt: 'Codice da inquadrare per scaricare l\'app' }),
    h('strong', { class: 'cond-via' }, LINK.replace('https://', '')),
    h('button', { type: 'button', class: 'pulsante', onclick: () => manda(ctx, INVITO) }, 'Manda a qualcuno'),
    h('button', { type: 'button', class: 'pulsante secondario', onclick: (e) => copia(ctx, e.currentTarget) }, 'Copia il link')));
}
