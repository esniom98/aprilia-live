// Finestra "Aggiorna per continuare": il messaggio lo scrive l'admin in dati/versione.json.
import { h, icona, ICONE } from './dom.js';
import { VERSIONE_APP, URL_VERSIONE, FILE_APP } from './config.js';
import { scaricaJson } from './dati.js';
import { serveAggiornamento, urlSicuro } from './logica.js';

const eAndroidApp = () => window.Capacitor?.getPlatform?.() === 'android';

// Aggiornamento dell'app web: spegne la copia vecchia, riscarica TUTTI i file saltando la memoria del
// telefono (cache: 'reload'), poi riapre l'app. Senza questo passaggio il telefono può rimostrare i file vecchi.
async function aggiornaPwa(pulsante, nota) {
  pulsante.disabled = true;
  pulsante.textContent = 'Aggiorno…';
  const tentativi = Number(sessionStorage.getItem('al_tentativi') || 0) + 1;
  sessionStorage.setItem('al_tentativi', String(tentativi));
  try {
    const registrazioni = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
    await Promise.all(registrazioni.map((r) => r.unregister()));
    for (const nome of (await caches?.keys?.()) ?? []) await caches.delete(nome);
  } catch { /* si va avanti */ }
  await Promise.all(FILE_APP.map((f) => fetch(f, { cache: 'reload' }).catch(() => null)));
  if (tentativi >= 2) nota.textContent = 'Se la finestra torna ancora, chiudi del tutto l\'app e riaprila.';
  location.replace(`./?aggiornato=${Date.now()}`);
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
  const nota = h('p', { class: 'nota' }, 'Le tue preferenze e le notizie salvate restano.');
  const pulsante = h('button', {
    type: 'button', class: 'pulsante',
    onclick: () => (android ? apri(info.apk) : aggiornaPwa(pulsante, nota))
  }, android ? 'Scarica e installa' : 'Aggiorna ora');
  velo.replaceChildren(
    h('div', { class: 'finestra', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'agg-titolo' },
      h('div', { class: 'icona-grande' }, icona(ICONE.scarica)),
      h('div', { class: 'etichetta-cat' }, `Nuova versione ${info.versione}`),
      h('h2', { id: 'agg-titolo' }, info.titolo || 'Aggiorna per continuare'),
      h('p', {}, info.messaggio || 'È disponibile una nuova versione di Aprilia Live. Aggiorna per continuare a leggere le notizie.'),
      pulsante,
      !obbligatoria && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { sessionStorage.setItem('al_rimanda', info.versione); velo.hidden = true; } }, 'Più tardi'),
      nota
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
