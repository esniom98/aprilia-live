// La pagina per entrare: se c'è un'impronta attiva, mostra il tasto per usarla.
import { possibile, firma, fraseErrore } from './impronta.js';

const tasto = document.getElementById('impronta'), errore = document.getElementById('errore-impronta');
const FRESCA = 4 * 60e3; // la domanda del server vale 5 minuti
let sfida, presa;
async function chiedi() { const r = await (await fetch('/impronta')).json(); [sfida, presa] = [r.sfida, Date.now()]; return r.attiva; }
const mostra = (frase) => { errore.textContent = frase; errore.hidden = !frase; };

tasto.addEventListener('click', async () => {
  tasto.disabled = true; mostra('');
  try {
    if (Date.now() - presa > FRESCA) await chiedi();
    const risposta = await firma(sfida);
    const r = await fetch('/impronta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(risposta) });
    if (r.ok) { localStorage.setItem('impronta_qui', risposta.id); location.replace('/'); return; }
    mostra((await r.json()).errore);
    await chiedi();
  } catch (e) { mostra(fraseErrore(e) ?? ''); }
  tasto.disabled = false;
});
if (await possibile() && await chiedi().catch(() => false)) tasto.hidden = false;
