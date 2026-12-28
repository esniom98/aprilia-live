// Le pagine per computer già disegnate, con le stesse funzioni che usa il browser (app/js/pc.js): chi apre il sito vede subito la pagina, senza attese.
// Stanno in un <template>: sul telefono e per Google resta il testo semplice di pagine.mjs. I dati si rinfrescano con app/js/sito.js.
import { senzaBrowser } from './dom-finto.mjs';
import { statoSito } from '../app/js/pc-stato.js';
import { componi } from '../app/js/pc.js';
import { vistaPrivacy, vistaContatti, vistaFonti } from '../app/js/viste-info.js';
import { unisciReti } from '../app/js/bus.js';
import { leggiIndirizzo } from '../app/js/indirizzi.js';

const COLONNA = { privacy: vistaPrivacy, contatti: vistaContatti, fonti: vistaFonti };
// Dipendono da chi legge, o contengono nomi di persone (necrologi): qui solo menù e titolo, il resto lo mette il browser
const DOPO = ['necrologi', 'cerca', 'salvate', 'impostazioni', 'elezioni'];

/** L'HTML da mettere nella pagina. dati: i file di dati/, con i nomi che hanno lì. */
export function paginaComputer(dati, via) {
  const { vista, zona, categoria } = leggiIndirizzo({ pathname: via, hash: '' }, true);
  const reti = Object.fromEntries([['urbani', dati.bus], ['cotral', dati.cotral], ['treni', dati.treni]].filter(([, d]) => d));
  return senzaBrowser(() => {
    const ctx = statoSito({});
    Object.assign(ctx, { vista, categoria: categoria ?? 'top', dati: dati.notizie ?? ctx.dati, meteo: dati.meteo, rifiuti: dati.rifiuti, necrologi: dati.necrologi, numeri: dati.numeri, carburanti: dati.carburanti, cosaButto: dati['cosa-butto'], turno: dati.turno, farmacie: dati.farmacie, calendario: dati['calendario-turni'], elezioni: dati.elezioni, elNotizie: dati['elezioni-notizie'], bus: unisciReti(reti) });
    if (zona) ctx.impostazioni.zonaRifiuti = zona;
    const vuota = DOPO.includes(vista);
    if (vuota) Object.assign(ctx, { necrologi: null });
    const { fascia, testata, pagina } = componi(ctx, vuota ? () => [] : COLONNA[vista]);
    if (vuota) pagina.at(-1).replaceChildren();
    return `<template id="pagina-sito" data-fascia="${fascia}"><header id="pc-testa">${testata.join('')}</header>${pagina.join('')}</template>`;
  });
}
