// Finestra "Aggiorna per continuare": il messaggio lo scrive l'admin in dati/versione.json.
import { h, icona, ICONE } from './dom.js';
import { VERSIONE_APP, URL_VERSIONE, FILE_APP, APK_NUMERO, APK_PER_TUTTI, APK_NOVITA, APK_NOVITA_PANNELLO, APK_FILE } from './config.js';
import { scaricaJson } from './dati.js';
import { serveAggiornamento, urlSicuro } from './logica.js';
import { pannello } from './memoria.js';
import { numeroApk } from './installa.js';
import { oggiIso } from './rifiuti.js';
import { vociNovita, elencoNovita, testataNovita } from './novita.js';

const eAndroidApp = () => window.Capacitor?.getPlatform?.() === 'android';

// Aggiornamento dell'app web, in modo robusto:
// 1. controlla che il file nuovo sia davvero online (con un indirizzo "nuovo" ogni volta, così non pesca copie vecchie);
//    se non lo è ancora, NON ricarica (altrimenti la finestra tornerebbe uguale) e chiede di riprovare tra poco;
// 2. spegne il service worker e cancella tutte le copie (cache) dell'app;
// 3. riscarica tutti i file saltando la memoria del telefono;
// 4. riapre l'app con un parametro unico anti-cache.
async function aggiornaPwa(pulsante, nota, info, avanti = () => {}) {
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
  let fatti = 0;
  const conta = () => avanti(++fatti / (FILE_APP.length * 2));
  avanti(0);
  await Promise.all(FILE_APP.flatMap((f) => [
    fetch(f, { cache: 'reload' }).catch(() => null).then(conta),
    fetch(`${f}${f.includes('?') ? '&' : '?'}r=${ts}`, { cache: 'no-store' }).catch(() => null).then(conta)
  ]));
  if (tentativi >= 2) nota.textContent = 'Se la finestra torna ancora: chiudi del tutto l\'app (toglila dalle app recenti) e riaprila. Se non basta, cancella i dati del sito dalle impostazioni del browser e riapri il link.';
  location.replace(`./?aggiornato=${ts}`);
}

function apri(url) {
  const sicuro = urlSicuro(url);
  if (!sicuro) return;
  const browser = window.Capacitor?.Plugins?.Browser;
  if (browser) browser.open({ url: sicuro });
  else window.open(sicuro, '_blank', 'noopener');
}

// Mentre si scarica: quanto manca, al posto dell'elenco delle novità.
function mostraScaricamento(finestra, info, nota) {
  const barra = h('div');
  const quanto = h('strong', {}, '0%');
  const passo = (segno, testo, classe) => h('li', { class: classe }, icona(segno), testo);
  finestra.replaceChildren(testataNovita(info, 'Sto aggiornando…'), h('div', { class: 'nov-corpo' },
    h('div', { class: 'nov-scarico' }, h('strong', {}, 'Scarico la versione nuova'), quanto),
    h('div', { class: 'barra-avanzamento', role: 'progressbar', 'aria-label': 'Scaricamento' }, barra),
    h('ul', { class: 'nov-passi' }, passo('M5 12.5l4.5 4.5L19 7.5', 'Versione controllata', 'fatto'), passo(ICONE.scarica, 'Sto scaricando', 'ora'), passo('M4 11l8-7 8 7v9h-5v-6H9v6H4z', 'Poi l\'app si riapre da sola')),
    nota));
  return (parte) => {
    const n = Math.round(parte * 100);
    quanto.textContent = `${n}%`;
    barra.style.width = `${n}%`;
    barra.parentElement.setAttribute('aria-valuenow', String(n));
  };
}

export function mostraFinestra(velo, info) {
  const voci = vociNovita(info.novita);
  const android = eAndroidApp();
  // nell'app Android senza un link valido al file APK il tasto non potrebbe fare niente:
  // la finestra non blocca l'app (resta "Più tardi"), così nessuno resta chiuso fuori
  const obbligatoria = info.obbligatoria !== false && !(android && !urlSicuro(info.apk));
  const nota = h('p', { class: 'nota' }, 'Le tue preferenze e le notizie salvate restano.');
  const pulsante = h('button', {
    type: 'button', class: 'pulsante',
    onclick: () => (android ? apri(info.apk) : aggiornaPwa(pulsante, nota, info, voci.length ? (parte) => { avanza ??= mostraScaricamento(velo.firstElementChild, info, nota); avanza(parte); } : undefined))
  }, info.tasto || (android ? 'Scarica e installa' : 'Aggiorna ora'));
  let avanza = null;
  const piuTardi = !obbligatoria && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { sessionStorage.setItem('al_rimanda', info.versione); velo.hidden = true; } }, 'Più tardi');
  velo.replaceChildren(voci.length ? h('div', { class: 'finestra nov-finestra', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'agg-titolo' },
    testataNovita(info, info.titolo || 'Aprilia Live si aggiorna'),
    h('div', { class: 'nov-corpo scorre', tabindex: '0' }, info.messaggio && h('p', {}, info.messaggio), h('h3', {}, 'Cosa è cambiato'), elencoNovita(voci)),
    h('div', { class: 'nov-corpo nov-fondo' }, pulsante, piuTardi, nota)) :
    h('div', { class: 'finestra', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'agg-titolo' },
      h('div', { class: 'icona-grande' }, icona(ICONE.scarica)),
      h('div', { class: 'etichetta-cat' }, `Nuova versione ${info.versione}`),
      h('h2', { id: 'agg-titolo' }, info.titolo || 'Aggiorna per continuare'),
      h('p', {}, info.messaggio || 'È disponibile una nuova versione di Aprilia Live. Aggiorna per continuare a leggere le notizie.'),
      pulsante,
      piuTardi,
      nota,
      h('p', { class: 'nota versione-attuale' }, `La tua versione: ${VERSIONE_APP} · nuova: ${info.versione}`)
    )
  );
  velo.hidden = false;
  pulsante.focus();
}

// Icona e finestre dell'app Android stanno nel file APK e dal sito non si possono cambiare: chi ne ha uno vecchio scarica quello nuovo e lo installa sopra.
function finestraApk(velo, novita, numero) {
  const chiudi = h('button', { type: 'button', class: 'pulsante secondario', onclick: () => { velo.hidden = true; } }, 'Più tardi');
  const passi = h('p', { class: 'nota' }, novita.nota);
  const scarica = h('a', { class: 'pulsante', href: APK_FILE, download: 'aprilia-live.apk', type: 'application/vnd.android.package-archive',
    onclick: () => { passi.textContent = 'Quando ha finito, tocca la notifica del file, poi "Aggiorna".'; chiudi.textContent = 'Chiudi'; } }, 'Scarica la nuova app');
  try { localStorage.setItem('al_apk_invito', `${oggiIso()} ${numero}`); } catch { /* al massimo l'invito torna prima */ }
  velo.replaceChildren(h('div', { class: 'finestra', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'agg-titolo' },
    h('img', { src: 'icone/icona-192.png', alt: '', width: 88, height: 88 }),
    h('h2', { id: 'agg-titolo' }, novita.titolo),
    h('p', {}, novita.testo),
    scarica, chiudi, passi));
  velo.hidden = false;
  scarica.focus();
}

/** L'APK in uso è vecchio? Per ogni APK nuovo lo si chiede al massimo una volta al giorno: due nello stesso giorno sono due inviti. */
export function serveApkNuovo(mio, attuale, ultimoInvito, oggi) {
  return mio > 0 && mio < attuale && ultimoInvito !== `${oggi} ${attuale}`;
}

export async function controllaAggiornamento(velo) {
  let invito = null;
  try { invito = localStorage.getItem('al_apk_invito'); } catch { /* niente */ }
  if (serveApkNuovo(numeroApk(), APK_PER_TUTTI, invito, oggiIso())) { finestraApk(velo, APK_NOVITA, APK_PER_TUTTI); return; }
  if (pannello.leggi() && serveApkNuovo(numeroApk(), APK_NUMERO, invito, oggiIso())) { finestraApk(velo, APK_NOVITA_PANNELLO, APK_NUMERO); return; }
  try {
    const info = await scaricaJson(URL_VERSIONE, 6000);
    if (!serveAggiornamento(VERSIONE_APP, info)) return;
    if (info.obbligatoria === false && sessionStorage.getItem('al_rimanda') === info.versione) return;
    mostraFinestra(velo, info);
  } catch { /* senza rete non si blocca nessuno */ }
}
