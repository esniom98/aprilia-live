// Entrare con l'impronta o il volto: la proposta in Oggi e l'elenco dei dispositivi in Sicurezza.
import { h, tasto, scheda, avviso } from './pezzi.js';
import { dati, chiedi, caricaImpronte } from './dati.js';
import { possibile, crea, fraseErrore } from './impronta.js';

const NON_ORA = 'impronta_non_ora', QUI = 'impronta_qui'; // QUI: il codice della chiave fatta su questo dispositivo
const sa = await possibile();
const elenco = () => dati.impronte?.dispositivi ?? [];
const attivaQui = () => elenco().some((d) => d.id === localStorage.getItem(QUI));
const giorno = (t) => new Date(t).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long' });
const manda = (corpo) => chiedi('/api/impronte', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });

async function attiva(ctx, bottone) {
  bottone.disabled = true;
  try {
    await caricaImpronte(); // la domanda del server dura poco: se ne prende una fresca
    if (!dati.impronte) throw new Error('Il pannello non risponde, riprova tra poco');
    let nuova; try { nuova = await crea(dati.impronte.sfida, elenco().map((d) => d.id)); } catch (e) { const frase = fraseErrore(e); if (e.name === 'InvalidStateError') localStorage.setItem(NON_ORA, '1'); if (frase) avviso(frase, true); bottone.disabled = false; return; }
    await manda(nuova);
    localStorage.setItem(QUI, nuova.id);
    await caricaImpronte(); avviso('Fatto: la prossima volta entri con l\'impronta o il volto'); ctx.ridisegna();
  } catch (e) { avviso(e.message, true); bottone.disabled = false; }
}
async function togli(ctx, id) {
  try { await manda({ togli: id }); await caricaImpronte(); avviso('Tolto: da lì ora serve la password'); ctx.ridisegna(); } catch (e) { avviso(e.message, true); }
}
const tastoAttiva = (ctx) => tasto('Attiva', (e) => attiva(ctx, e.currentTarget));

/** In Oggi: la proposta, finché non si attiva o si dice di no. */
export const proposta = (ctx) => sa && dati.impronte && !attivaQui() && !localStorage.getItem(NON_ORA) && scheda('Entra con l\'impronta', { class: 'piena modulo proposta' },
  h('p', {}, 'La prossima volta basta l\'impronta, il volto o il blocco schermo di questo dispositivo, senza password.'),
  h('div', { class: 'coppia' }, tastoAttiva(ctx), tasto('Non ora', () => { localStorage.setItem(NON_ORA, '1'); ctx.ridisegna(); }, { leggero: true })));

/** In Sicurezza: i dispositivi attivi, da togliere o aggiungere. */
export const impronte = (ctx) => scheda('Impronta e volto', { class: 'piena modulo' },
  elenco().length ? elenco().map((d) => h('div', { class: 'riga' }, h('div', { class: 'testi' }, h('b', {}, d.nome), h('small', {}, `${d.id === localStorage.getItem(QUI) ? 'Questo dispositivo. ' : ''}Attivato il ${giorno(d.creata)}${d.usata ? `, usato il ${giorno(d.usata)}` : ''}`)), tasto('Togli', () => togli(ctx, d.id), { leggero: true, 'aria-label': `Togli ${d.nome}` })))
    : h('p', {}, 'Nessun dispositivo attivo: si entra con la password.'),
  sa ? !attivaQui() && h('div', {}, tastoAttiva(ctx)) : h('p', { class: 'sotto' }, 'Qui non si può attivare: serve un blocco schermo sul dispositivo e, dentro l\'app Android, l\'ultima versione dell\'app.'));
