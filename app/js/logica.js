// Logica senza grafica: facile da provare con `node --test`.

/** Accetta solo indirizzi https (le notizie arrivano da siti esterni: mai fidarsi). */
export function urlSicuro(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** "12 min fa", "3 ore fa", "ieri", "3 giorni fa". */
export function tempoFa(dataIso, adesso = Date.now()) {
  const minuti = Math.round((adesso - new Date(dataIso).getTime()) / 60000);
  if (!Number.isFinite(minuti)) return '';
  if (minuti < 1) return 'adesso';
  if (minuti < 60) return `${minuti} min fa`;
  const ore = Math.round(minuti / 60);
  if (ore < 24) return ore === 1 ? '1 ora fa' : `${ore} ore fa`;
  const giorni = Math.round(ore / 24);
  return giorni === 1 ? 'ieri' : `${giorni} giorni fa`;
}

const senzaAccenti = (t = '') => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Sceglie le storie da mostrare.
 * - categoria: 'top' (tutte, per punteggio) oppure l'id di una categoria
 * - nascondiAltriComuni: toglie le notizie che parlano solo di altri comuni
 * - ricerca: testo cercato in titolo e sottotitolo (tutte le parole devono esserci)
 */
export function scegliStorie(storie, { categoria = 'top', nascondiAltriComuni = true, ricerca = '' } = {}) {
  const parole = senzaAccenti(ricerca).split(/\s+/).filter(Boolean);
  return storie.filter((s) => {
    if (nascondiAltriComuni && s.localita === 'altro') return false;
    if (categoria !== 'top' && s.categoria !== categoria) return false;
    if (parole.length) {
      const testo = senzaAccenti(`${s.titolo} ${s.sottotitolo}`);
      if (!parole.every((p) => testo.includes(p))) return false;
    }
    return true;
  });
}

/** Ordine delle schede: Top, poi le categorie preferite, poi le altre. Solo categorie con notizie. */
export function ordineSchede(categorie, preferite, storie) {
  const conNotizie = new Set(storie.map((s) => s.categoria));
  const tutte = categorie.ordine.filter((c) => conNotizie.has(c));
  const prime = tutte.filter((c) => preferite.includes(c));
  const altre = tutte.filter((c) => !preferite.includes(c));
  return ['top', ...prime, ...altre];
}

/** Confronta due versioni tipo "1.2.10" con "1.3.0": negativo se a è più vecchia di b. */
export function confrontaVersioni(a, b) {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}

/** Deve comparire la finestra di aggiornamento? */
export function serveAggiornamento(versioneApp, info) {
  if (!info?.versione) return false;
  return confrontaVersioni(versioneApp, info.versione) < 0;
}
