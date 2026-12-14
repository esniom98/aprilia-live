// "Tira per aggiornare": si trascina il dito dall'alto verso il basso (come su Facebook e Instagram).
import { tiraAggiorna } from './logica.js';

export function attivaTira(lista, indicatore, azione) {
  let inizio = null;
  let inizioX = 0;
  let distanza = 0;
  let occupato = false;

  const mostra = (spostamento, avanzamento, pronta) => {
    lista.style.transform = spostamento ? `translateY(${spostamento}px)` : '';
    indicatore.classList.toggle('attiva', spostamento > 0);
    indicatore.style.opacity = String(avanzamento);
    indicatore.style.transform = `translateY(${spostamento - 44}px) rotate(${pronta ? 180 : 0}deg)`;
  };
  const rimetti = () => {
    lista.classList.add('rientra');
    indicatore.classList.add('rientra');
    mostra(0, 0, false);
    setTimeout(() => { lista.classList.remove('rientra'); indicatore.classList.remove('rientra', 'gira', 'attiva'); }, 260);
  };

  lista.addEventListener('touchstart', (e) => {
    inizio = !occupato && lista.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    inizioX = e.touches[0].clientX;
    distanza = 0;
  }, { passive: true });

  lista.addEventListener('touchmove', (e) => {
    if (inizio === null) return;
    distanza = e.touches[0].clientY - inizio;
    // gesto più orizzontale che verticale: è lo scorrimento tra le categorie, non il tira-per-aggiornare
    if (Math.abs(e.touches[0].clientX - inizioX) > Math.abs(distanza)) { inizio = null; mostra(0, 0, false); return; }
    if (distanza <= 0 || lista.scrollTop > 0) { if (distanza <= 0) mostra(0, 0, false); return; }
    e.preventDefault(); // la lista resta ferma, si muove solo l'effetto
    const t = tiraAggiorna(distanza);
    mostra(t.spostamento, t.avanzamento, t.pronta);
  }, { passive: false });

  const fine = async () => {
    if (inizio === null) return;
    const { pronta } = tiraAggiorna(distanza);
    inizio = null;
    if (!pronta) { rimetti(); return; }
    occupato = true;
    lista.classList.add('rientra');
    lista.style.transform = 'translateY(56px)';
    indicatore.classList.add('rientra', 'gira', 'attiva');
    indicatore.style.transform = 'translateY(12px)';
    indicatore.style.opacity = '1';
    const minimo = new Promise((r) => setTimeout(r, 700)); // si vede che sta lavorando
    try { await Promise.all([azione(), minimo]); } finally { occupato = false; rimetti(); }
  };
  lista.addEventListener('touchend', fine);
  lista.addEventListener('touchcancel', fine);
}
