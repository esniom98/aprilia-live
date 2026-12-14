// Tasto "Indietro" del telefono (Android).
//  - da qualsiasi schermata che non sia la Home "Top": torna alla Home "Top"
//  - dalla Home "Top": avvisa "Premi ancora Indietro per chiudere l'app"; un secondo Indietro entro 3 secondi chiude l'app
// Il trucco: l'app tiene una voce in più nella cronologia del telefono, così il primo Indietro non esce davvero.
export function attivaIndietro({ siTrovaInTop, vaiInTop, bloccato, avvisa, chiudiSovrapposto = () => false }) {
  const AVVISO_MS = 3000;
  let timer = null;

  const riarma = () => history.pushState({ al: 'app' }, '');
  history.replaceState({ al: 'base' }, '');
  riarma();

  window.addEventListener('popstate', () => {
    if (history.state?.al !== 'base') return; // altri spostamenti: non ci riguardano
    clearTimeout(timer);
    if (bloccato()) { riarma(); return; } // finestra di aggiornamento obbligatoria: non si esce
    if (chiudiSovrapposto()) { riarma(); return; } // pannello aperto: Indietro lo chiude
    if (!siTrovaInTop()) { vaiInTop(); riarma(); return; }
    // già in Top: si avvisa. Se l'utente preme ancora Indietro, il telefono chiude l'app (qui non c'è più nulla da tornare).
    avvisa('Premi ancora Indietro per chiudere l\'app', AVVISO_MS);
    timer = setTimeout(() => { if (history.state?.al === 'base') riarma(); }, AVVISO_MS);
  });
}
