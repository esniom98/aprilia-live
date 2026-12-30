// "Condividi l'app": la scheda in fondo al menù e il pannello con il codice da inquadrare. La stessa cosa si apre da Sezioni e dalle Impostazioni.
import { h, icona, ICONE } from './dom.js';
import { INDIRIZZO_APP } from './config.js';
import { condividiTesto } from './condividi.js';
import { mostraFoglio } from './viste.js';

const LINK = `${INDIRIZZO_APP}app`; // immagine e titolo che si vedono in chat sono in app/index.html
export const INVITO = { title: 'Aprilia Live', text: `Prova Aprilia Live, l'app gratis per chi vive ad Aprilia 👇\n${LINK}` };

async function manda(ctx) {
  const esito = await condividiTesto(INVITO);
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
    h('button', { type: 'button', class: 'pulsante', onclick: () => manda(ctx) }, 'Manda a qualcuno'),
    h('button', { type: 'button', class: 'pulsante secondario', onclick: (e) => copia(ctx, e.currentTarget) }, 'Copia il link')));
}

export const cardCondividi = (ctx) => h('button', { type: 'button', class: 'cond-card', onclick: () => apriCondividiApp(ctx) }, icona(ICONE.condividi),
  h('span', {}, h('strong', {}, 'Condividi l\'app'), h('small', {}, 'Mandala o fai inquadrare il codice')));
