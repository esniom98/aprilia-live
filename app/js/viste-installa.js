// L'invito a installare l'app: la striscia in cima (menù e notizie) e il riquadro nelle Impostazioni. I passi, telefono per telefono, sono in scarica/index.html.
import { h, icona } from './dom.js';
import { installata, eIos, eAndroid, puoInstallareConUnTocco, installa, bannerChiuso, chiudiBanner } from './installa.js';

export const PAGINA_SCARICA = 'scarica/';

/** Un tocco dove il browser lo permette, altrimenti la pagina con i passi. */
async function installaOra(ctx) {
  if (!puoInstallareConUnTocco()) { location.href = PAGINA_SCARICA; return; }
  if (await installa()) { chiudiBanner(); ctx.ridisegna(); }
}

export function bannerInstalla(ctx) {
  if (installata() || bannerChiuso() || !(eIos() || eAndroid())) return null;
  return h('div', { class: 'banner', role: 'region', 'aria-label': 'Installa l\'app' },
    h('img', { src: 'icone/icona-192.png', alt: '', width: 44, height: 44 }),
    h('div', { class: 'banner-testo' }, h('strong', {}, 'Aprilia Live sul telefono'), h('span', {}, 'Gratis, senza pubblicità')),
    h('button', { type: 'button', class: 'pulsante piccolo', onclick: () => installaOra(ctx) }, 'Installa'),
    h('button', { type: 'button', class: 'banner-chiudi', 'aria-label': 'Chiudi l\'invito a installare', onclick: () => { chiudiBanner(); ctx.ridisegna(); } }, icona('M6 6l12 12M18 6L6 18')));
}

export function gruppoInstalla(ctx) {
  if (installata()) return null; // già installata: la sezione non serve e non si mostra
  return h('section', { class: 'gruppo', id: 'installa' }, h('h3', {}, 'Installa l\'app'),
    h('p', { class: 'nota' }, 'Si apre con la sua icona, come le altre app. È gratis.'),
    h('button', { type: 'button', class: 'pulsante', onclick: () => installaOra(ctx) }, puoInstallareConUnTocco() ? 'Installa l\'app' : 'Come si installa'));
}
