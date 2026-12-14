// Finestra "Aggiorna per continuare": il messaggio lo scrive l'admin in dati/versione.json.
import { h, icona, ICONE } from './dom.js';
import { VERSIONE_APP, URL_VERSIONE } from './config.js';
import { scaricaJson } from './dati.js';
import { serveAggiornamento, urlSicuro } from './logica.js';

const eAndroidApp = () => window.Capacitor?.getPlatform?.() === 'android';

async function aggiornaPwa() {
  // cancella la copia vecchia e ricarica: torna con l'ultima versione
  try {
    const registrazioni = await navigator.serviceWorker?.getRegistrations?.();
    await Promise.all((registrazioni ?? []).map((r) => r.unregister()));
    for (const nome of (await caches?.keys?.()) ?? []) await caches.delete(nome);
  } catch { /* si ricarica comunque */ }
  location.reload();
}

function apri(url) {
  const sicuro = urlSicuro(url);
  if (!sicuro) return;
  const browser = window.Capacitor?.Plugins?.Browser;
  if (browser) browser.open({ url: sicuro });
  else window.open(sicuro, '_blank', 'noopener');
}

export function mostraFinestra(velo, info) {
  const obbligatoria = info.obbligatoria !== false;
  const android = eAndroidApp();
  const pulsante = h('button', {
    type: 'button', class: 'pulsante',
    onclick: () => (android ? apri(info.apk) : aggiornaPwa())
  }, android ? 'Scarica e installa' : 'Aggiorna ora');
  velo.replaceChildren(
    h('div', { class: 'finestra', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'agg-titolo' },
      h('div', { class: 'icona-grande' }, icona(ICONE.scarica)),
      h('div', { class: 'etichetta-cat' }, `Nuova versione ${info.versione}`),
      h('h2', { id: 'agg-titolo' }, info.titolo || 'Aggiorna per continuare'),
      h('p', {}, info.messaggio || 'È disponibile una nuova versione di Aprilia Live. Aggiorna per continuare a leggere le notizie.'),
      pulsante,
      !obbligatoria && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { sessionStorage.setItem('al_rimanda', info.versione); velo.hidden = true; } }, 'Più tardi'),
      h('p', { class: 'nota' }, 'Le tue preferenze e le notizie salvate restano.')
    )
  );
  velo.hidden = false;
  pulsante.focus();
}

export async function controllaAggiornamento(velo) {
  try {
    const info = await scaricaJson(URL_VERSIONE, 6000);
    if (!serveAggiornamento(VERSIONE_APP, info)) return;
    if (info.obbligatoria === false && sessionStorage.getItem('al_rimanda') === info.versione) return;
    mostraFinestra(velo, info);
  } catch { /* senza rete non si blocca nessuno */ }
}
