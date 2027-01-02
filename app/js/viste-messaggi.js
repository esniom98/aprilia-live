// La finestra con il messaggio dell'admin. Usa lo stesso velo dell'aggiornamento: mai due finestre insieme, e l'aggiornamento passa sempre prima.
import { h } from './dom.js';
import { scaricaJson } from './dati.js';
import { urlSicuro } from './logica.js';
import { messaggioLetto } from './memoria.js';
import { URL_MESSAGGI, aggiorna, daMostrare, urlImmagine, risposteDi, scrittaChiudi, edizioneDi, leggiEmail, linkEmail } from './messaggi.js';
import { contaLetto } from './conta.js';
import { INDIRIZZO_CONTEGGIO } from './config.js';

let avvio = true, controllo = false, chiudi = null;

/** Indietro del telefono ed Esc: come "Ho capito". Falso se non c'è nessun messaggio aperto. */
export function chiudiMessaggio() { if (!chiudi) return false; chiudi(); return true; }

/** Falso se da questa connessione si era già votato (lo dice il server). Il voto parte solo quando si tocca Vota: numero del messaggio e della risposta, nient'altro. I risultati non tornano indietro: li vede solo l'admin nel pannello. */
async function vota(id, risposta) {
  const r = await fetch(INDIRIZZO_CONTEGGIO, { method: 'POST', body: JSON.stringify({ voto: id, risposta }), signal: AbortSignal.timeout(8000) });
  if (r.status === 403) return false;
  if (!r.ok) throw new Error(`risposta ${r.status}`);
  return true;
}

/** Le risposte da scegliere e il tasto Vota; dopo il voto, un grazie. fatto: si chiama appena il server ha risposto. */
function sondaggio(risposte, id, fatto) {
  const nota = h('p', { class: 'mes-nota', role: 'status' }, 'Voto anonimo, uno per dispositivo');
  let scelta = null;
  const tasto = h('button', { type: 'button', class: 'pulsante', disabled: true, onclick: async () => {
    tasto.disabled = true;
    try {
      const contato = await vota(id, scelta);
      fatto();
      nota.textContent = contato ? 'Grazie, il tuo voto è arrivato.' : 'Da questa connessione è già arrivato un voto: questo non si aggiunge.';
      scelte.remove();
      tasto.remove();
    } catch { nota.textContent = 'Il voto non è partito. Riprova tra poco.'; tasto.disabled = false; }
  } }, 'Vota');
  const scelte = h('div', { class: 'mes-scelte', role: 'radiogroup', 'aria-labelledby': 'mes-titolo' }, risposte.map((x, i) => h('label', {}, h('input', { type: 'radio', name: 'mes-risposta', onchange: () => { scelta = i; tasto.disabled = false; } }), h('span', {}, x))));
  return { scelte, nota, tasto };
}

function mostra(velo, m, apri) {
  const email = leggiEmail(m.link?.url); // il tasto può anche scrivere un'email: la apre il programma di posta
  const foto = urlImmagine(m.immagine), link = urlSicuro(m.link?.url), risposte = INDIRIZZO_CONTEGGIO ? risposteDi(m) : null, app = document.getElementById('app'), prima = document.activeElement;
  const basta = h('input', { type: 'checkbox', role: 'switch' }), interruttore = m.volte !== 'una' && h('label', { class: 'mes-basta' }, h('span', {}, 'Non mostrare più'), basta);
  const segna = () => { const primo = messaggioLetto.leggi()?.id !== m.id; messaggioLetto.scrivi({ id: m.id, quando: Date.now(), basta: basta.checked, edizione: edizioneDi(m) }); if (primo) contaLetto(m.id); };
  const voto = risposte && sondaggio(risposte, m.id, () => { basta.checked = true; segna(); interruttore?.remove?.(); finestra.focus({ preventScroll: true }); }); // chi ha votato non lo rivede
  const finestra = h('div', { class: 'finestra mes', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mes-titolo', 'aria-describedby': 'mes-testo' },
    h('div', { class: 'mes-corpo' }, foto && h('img', { src: foto, alt: '', onerror: (e) => e.target.remove() }),
      h('h2', { id: 'mes-titolo' }, m.titolo), m.testo && h('p', { id: 'mes-testo' }, m.testo), voto?.scelte, voto?.nota),
    interruttore,
    email && h('a', { class: 'pulsante mes-link', href: linkEmail(email.email, email.oggetto), onclick: () => setTimeout(() => chiudi?.()) }, m.link.nome || 'Scrivi un\'email'),
    link && h('button', { type: 'button', class: 'pulsante mes-link', onclick: () => { chiudi?.(); apri(link); } }, m.link.nome || 'Leggi tutto'),
    voto?.tasto, h('button', { type: 'button', class: `pulsante${voto ? ' mes-link' : ''}`, onclick: () => chiudi?.() }, scrittaChiudi(m)));
  const tasti = (e) => { if (e.key === 'Escape') chiudiMessaggio(); };
  // l'aggiornamento può prendere il posto del messaggio: allora il messaggio non conta come letto
  const via = () => { guarda.disconnect(); removeEventListener('keydown', tasti); app.inert = false; chiudi = null; };
  const guarda = new MutationObserver(() => { if (!finestra.isConnected) via(); });
  chiudi = () => { segna(); via(); velo.hidden = true; velo.replaceChildren(); prima?.focus?.({ preventScroll: true }); };
  velo.replaceChildren(finestra);
  guarda.observe(velo, { childList: true });
  addEventListener('keydown', tasti);
  app.inert = true;
  velo.hidden = false;
  finestra.focus({ preventScroll: true });
}

const libero = (velo) => velo.hidden ? Promise.resolve() : new Promise((fatto) => {
  const o = new MutationObserver(() => { if (velo.hidden) { o.disconnect(); fatto(); } });
  o.observe(velo, { attributes: true, attributeFilter: ['hidden'] });
});

/** All'apertura e quando si torna all'app. apri: come si apre il link. */
export async function controllaMessaggio(velo, apri) {
  if (controllo || chiudi) return;
  controllo = true;
  try {
    await libero(velo); // prima l'aggiornamento
    const m = aggiorna(await scaricaJson(URL_MESSAGGI), Date.now()).attivo;
    await libero(velo);
    if (daMostrare(m, messaggioLetto.leggi(), Date.now(), avvio)) mostra(velo, m, apri);
    avvio = false;
  } catch { /* senza rete niente messaggio: si riprova alla prossima apertura */ } finally { controllo = false; }
}
