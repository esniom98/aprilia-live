// Messaggi dell'admin all'apertura dell'app (dati/messaggi.json, li scrive il pannello): regole su quali mostrare e quante volte.
// Le usa anche il pannello (admin/prepara.mjs): questo file non importa niente.
const DATI = 'https://raw.githubusercontent.com/esniom98/aprilia-live/main/dati/';
export const URL_MESSAGGI = [`${DATI}messaggi.json`]; // niente copia di riserva: potrebbe far tornare un messaggio già tolto
export const VOLTE = { una: 'Una volta sola', giorno: 'Una volta al giorno', sempre: 'A ogni apertura' };
export const MASSIMI = { titolo: 60, testo: 300, tasto: 24, oggetto: 80, risposta: 40, risposte: 5 };
const ORA = 3600e3;

export const nomeImmagine = (x) => typeof x === 'string' && /^[a-z0-9]{1,20}\.jpg$/.test(x);
export const urlImmagine = (nome) => (nomeImmagine(nome) ? `${DATI}messaggi/${nome}` : null);
/** Il messaggio è scritto bene e non è scaduto? */
export const messaggioValido = (m, adesso) => !!m && typeof m.id === 'string' && !!m.id && typeof m.titolo === 'string' && !!m.titolo.trim() && typeof m.testo === 'string' && Object.hasOwn(VOLTE, m.volte ?? '') && Date.parse(m.fino) > adesso;

/** I messaggi com'è giusto vederli adesso: quelli in programma arrivati alla loro ora prendono il posto di quello di prima. */
export function aggiorna(f, adesso) {
  const inizio = (m) => Date.parse(m.dal), programma = [...(f?.programma ?? [])].sort((a, b) => inizio(a) - inizio(b)), partiti = programma.filter((m) => inizio(m) <= adesso).reverse();
  const tutti = [...partiti, f?.attivo].filter(Boolean);
  return { ...f, attivo: tutti[0] ?? null, passati: [...tutti.slice(1), ...(f?.passati ?? [])].slice(0, 20), programma: programma.filter((m) => inizio(m) > adesso) };
}

/** Le risposte del sondaggio (da 2 a 5), o null se il messaggio non ne ha uno. */
export const risposteDi = (m) => { const r = m?.sondaggio?.risposte; return Array.isArray(r) && r.length >= 2 && r.length <= MASSIMI.risposte && r.every((x) => typeof x === 'string' && x.trim()) ? r : null; };
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
/** Il link che scrive un'email: un solo indirizzo e, se c'è, l'oggetto. null se l'indirizzo non va bene. */
export const linkEmail = (email, oggetto = '') => { const a = String(email ?? '').trim(), o = String(oggetto ?? '').trim(); return EMAIL.test(a) ? `mailto:${a}${o ? `?subject=${encodeURIComponent(o)}` : ''}` : null; };
/** Da un link mailto: a { email, oggetto }; null se non lo è. Tutto il resto (copie nascoste, testo già scritto) si scarta. */
export function leggiEmail(url) {
  const [, email, resto] = /^mailto:([^?]*)\??(.*)$/i.exec(String(url ?? '').trim()) ?? [];
  if (!email) return null;
  let a; try { a = decodeURIComponent(email); } catch { return null; }
  return linkEmail(a) ? { email: a, oggetto: new URLSearchParams(resto.replaceAll('+', '%2B')).get('subject') ?? '' } : null;
}

/** La scritta sul tasto che chiude: quella scelta nel pannello, altrimenti quella di sempre. */
export const scrittaChiudi = (m) => (typeof m?.chiudi === 'string' && m.chiudi.trim()) || (risposteDi(m) ? 'Chiudi' : 'Ho capito');
/** Voti in percentuale, arrotondati: [52, 31, 17]. */
export const percentuali = (voti) => { const tutti = voti.reduce((a, b) => a + b, 0); return voti.map((n) => (tutti ? Math.round((n / tutti) * 100) : 0)); };

/** Quante volte l'admin ha chiesto di far rivedere un messaggio modificato: 0 se mai. */
export const edizioneDi = (x) => (Number.isInteger(x?.edizione) && x.edizione > 0 ? x.edizione : 0);

/** Va mostrato adesso? letto: quello che ricorda il telefono ({ id, quando, basta, edizione }); avvio: l'app si è appena aperta.
 *  Tornando all'app già aperta vale come una nuova apertura solo dopo un'ora: chi passa un attimo a un'altra app non lo rivede. */
export function daMostrare(m, letto, adesso, avvio) {
  if (!messaggioValido(m, adesso)) return false;
  if (letto?.id !== m.id) return true;
  if (letto.basta) return false; // ha scelto "Non mostrare più", o ha già votato
  if (edizioneDi(m) > edizioneDi(letto)) return true; // modificato, e l'admin vuole farlo rivedere
  if (m.volte === 'una') return false;
  const giorno = (t) => new Date(t).toLocaleDateString('sv', { timeZone: 'Europe/Rome' });
  return m.volte === 'giorno' ? giorno(letto.quando) !== giorno(adesso) : avvio || adesso - letto.quando > ORA;
}
