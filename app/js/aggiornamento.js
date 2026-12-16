// Finestra "Aggiorna per continuare": il messaggio lo scrive l'admin in dati/versione.json.
import { h, icona, ICONE } from './dom.js';
import { VERSIONE_APP, URL_VERSIONE, FILE_APP } from './config.js';
import { scaricaJson } from './dati.js';
import { serveAggiornamento, urlSicuro } from './logica.js';

const eAndroidApp = () => window.Capacitor?.getPlatform?.() === 'android';

// Aggiornamento dell'app web, in modo robusto:
// 1. controlla che il file nuovo sia davvero online (con un indirizzo "nuovo" ogni volta, così non pesca copie vecchie);
//    se non lo è ancora, NON ricarica (altrimenti la finestra tornerebbe uguale) e chiede di riprovare tra poco;
// 2. spegne il service worker e cancella tutte le copie (cache) dell'app;
// 3. riscarica tutti i file saltando la memoria del telefono;
// 4. riapre l'app con un parametro unico anti-cache.
async function aggiornaPwa(pulsante, nota, info) {
  pulsante.disabled = true;
  pulsante.textContent = 'Aggiorno…';
  const tentativi = Number(sessionStorage.getItem('al_tentativi') || 0) + 1;
  sessionStorage.setItem('al_tentativi', String(tentativi));
  const ts = Date.now();
  try {
    const r = await fetch(`js/config.js?r=${ts}`, { cache: 'no-store' });
    const testo = await r.text();
    if (r.ok && info?.versione && !testo.includes(`'${info.versione}'`)) {
      nota.textContent = `La versione ${info.versione} non è ancora pronta online. Aspetta un minuto e tocca di nuovo "Aggiorna ora".`;
      pulsante.disabled = false;
      pulsante.textContent = 'Riprova';
      return;
    }
  } catch { /* senza rete si prova lo stesso */ }
  try {
    const registrazioni = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
    await Promise.all(registrazioni.map((r) => r.unregister()));
    for (const nome of (await caches?.keys?.()) ?? []) await caches.delete(nome);
  } catch { /* si va avanti */ }
  await Promise.all(FILE_APP.flatMap((f) => [
    fetch(f, { cache: 'reload' }).catch(() => null),
    fetch(`${f}${f.includes('?') ? '&' : '?'}r=${ts}`, { cache: 'no-store' }).catch(() => null)
  ]));
  if (tentativi >= 2) nota.textContent = 'Se la finestra torna ancora: chiudi del tutto l\'app (toglila dalle app recenti) e riaprila. Se non basta, cancella i dati del sito dalle impostazioni del browser e riapri il link.';
  location.replace(`./?aggiornato=${ts}`);
}

/** Dalle Impostazioni: spegne le copie vecchie e riscarica l'app da capo (senza controllare la versione). */
export function riscaricaApp(pulsante) {
  return aggiornaPwa(pulsante, h('p'), null);
}

function apri(url) {
  const sicuro = urlSicuro(url);
  if (!sicuro) return;
  const browser = window.Capacitor?.Plugins?.Browser;
  if (browser) browser.open({ url: sicuro });
  else window.open(sicuro, '_blank', 'noopener');
}

export function mostraFinestra(velo, info) {
  const android = eAndroidApp();
  // nell'app Android senza un link valido al file APK il tasto non potrebbe fare niente:
  // la finestra non blocca l'app (resta "Più tardi"), così nessuno resta chiuso fuori
  const obbligatoria = info.obbligatoria !== false && !(android && !urlSicuro(info.apk));
  const nota = h('p', { class: 'nota' }, 'Le tue preferenze e le notizie salvate restano.');
  const pulsante = h('button', {
    type: 'button', class: 'pulsante',
    onclick: () => (android ? apri(info.apk) : aggiornaPwa(pulsante, nota, info))
  }, android ? 'Scarica e installa' : 'Aggiorna ora');
  velo.replaceChildren(
    h('div', { class: 'finestra', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'agg-titolo' },
      h('div', { class: 'icona-grande' }, icona(ICONE.scarica)),
      h('div', { class: 'etichetta-cat' }, `Nuova versione ${info.versione}`),
      h('h2', { id: 'agg-titolo' }, info.titolo || 'Aggiorna per continuare'),
      h('p', {}, info.messaggio || 'È disponibile una nuova versione di Aprilia Live. Aggiorna per continuare a leggere le notizie.'),
      pulsante,
      !obbligatoria && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { sessionStorage.setItem('al_rimanda', info.versione); velo.hidden = true; } }, 'Più tardi'),
      nota,
      h('p', { class: 'nota versione-attuale' }, `La tua versione: ${VERSIONE_APP} · nuova: ${info.versione}`)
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
