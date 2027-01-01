// Le modifiche che il pannello può fare, una per una. Ognuna controlla quello che riceve prima di scriverlo:
// un valore sbagliato si ferma qui e non arriva all'app.
import { VOLTE, MASSIMI, nomeImmagine } from '../../app/js/messaggi.js';

export class Errore extends Error {}
const serve = (condizione, frase) => { if (!condizione) throw new Errore(frase); };

const CATEGORIE = ['cronaca', 'politica', 'sport', 'ambiente', 'eventi', 'viabilita', 'annunci'];
export const PAGINE_GOOGLE = ['menu', 'home', 'farmacie', 'bus', 'rifiuti', 'oggi', 'numeri', 'carburanti'];
const GIORNI_CORREZIONE = 60; // poi la notizia non c'è più nemmeno in archivio
const idNotizia = (x) => typeof x === 'string' && /^[0-9a-f]{12}$/.test(x);
const testo = (x, massimo, nome) => {
  serve(typeof x === 'string' && x.trim(), `Manca ${nome}`);
  const t = x.replace(/\s+/g, ' ').trim();
  serve(t.length <= massimo, `${nome[0].toUpperCase()}${nome.slice(1)}: al massimo ${massimo} caratteri`);
  return t;
};
export function indirizzo(x, nome = 'indirizzo del sito') {
  let u; try { u = new URL(/^https?:\/\//i.test(String(x).trim()) ? String(x).trim() : `https://${String(x).trim()}`); } catch { /* sotto */ }
  serve(u && /^https?:$/.test(u.protocol) && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !u.username && !u.port, `Controlla l'${nome}`);
  return u;
}
export const dominio = (x) => { try { return new URL(x).hostname.replace(/^www\./, ''); } catch { return ''; } };

/** Cambia le correzioni di alcune notizie; una correzione vuota sparisce, quelle vecchie anche. */
function correggi(file, ids, cambia, adesso) {
  const dati = { ultimora: { manuale: null }, ...file, notizie: { ...file?.notizie } };
  for (const id of ids) dati.notizie[id] = cambia(dati.notizie[id] ?? {}, id);
  const limite = adesso - GIORNI_CORREZIONE * 864e5;
  dati.notizie = Object.fromEntries(Object.entries(dati.notizie).filter(([, c]) => Object.keys(c).some((k) => k !== 'quando') && !(Date.parse(c.quando) < limite)));
  return dati;
}
const pulita = (c, adesso) => ({ ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null && v !== false && v !== undefined)), quando: new Date(adesso).toISOString() });
const listaId = (x) => { serve(Array.isArray(x) && x.length > 0 && x.length <= 40 && x.every(idNotizia), 'Notizia non riconosciuta'); return [...new Set(x)]; };

// Cerca l'indirizzo delle notizie automatiche (RSS) di un sito
async function trovaFeed(sito, dato, fetchFn) {
  const prove = [dato, ...['feed/', 'rss.xml', 'rss/', 'feed.xml'].map((x) => new URL(x, sito.href.endsWith('/') ? sito : `${sito.href}/`).href)].filter(Boolean);
  for (const url of [...new Set(prove)]) {
    try {
      const r = await fetchFn(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; ApriliaLive)', accept: 'application/rss+xml, application/xml, text/xml, */*' }, signal: AbortSignal.timeout(8000) });
      if (r.ok && /<(rss|feed|rdf:RDF)[\s>]/i.test((await r.text()).slice(0, 3000))) return url;
    } catch { /* si prova il prossimo */ }
  }
  throw new Errore('Su questo sito non trovo le notizie automatiche (RSS). Se conosci l\'indirizzo scrivilo, altrimenti chiedi a Claude di controllare');
}

/** Per ogni operazione: { file, frase (che resta nella storia), modifica(dati) }. */
export const OPERAZIONI = {
  // Una notizia con tutte le sue fonti: la scelta vale per la storia intera e sta sul primo articolo
  notizia({ ids, categoria, evidenza, nascondi }, { adesso }) {
    const tutti = listaId(ids);
    serve(categoria === null || CATEGORIE.includes(categoria), 'Categoria sconosciuta');
    serve(typeof evidenza === 'boolean' && typeof nascondi === 'boolean', 'Scelta non valida');
    return { file: 'correzioni', frase: nascondi ? 'notizia nascosta' : evidenza ? 'notizia in evidenza' : 'notizia corretta',
      modifica: (f) => correggi(f, tutti, (c, id) => pulita({ ...c, categoria: id === tutti[0] ? categoria : null, evidenza: id === tutti[0] && evidenza, nascondiStoria: id === tutti[0] && nascondi, ...(!nascondi && { nascondi: null }) }, adesso), adesso) };
  },
  separa({ id }, { adesso }) {
    const [uno] = listaId([id]);
    return { file: 'correzioni', frase: 'articolo separato dalla storia',
      // via anche le unioni a mano che portavano a questo articolo
      modifica: (f) => correggi(f, [uno, ...Object.entries(f?.notizie ?? {}).filter(([, c]) => c.unitaA === uno).map(([k]) => k)], (c, k) => pulita({ ...c, unitaA: null, ...(k === uno && { separata: true }) }, adesso), adesso) };
  },
  unisci({ id, con }, { adesso }) {
    const [uno, due] = listaId([id, con]);
    serve(due, 'Scegli un\'altra notizia');
    return { file: 'correzioni', frase: 'due notizie unite',
      modifica: (f) => correggi(f, [uno, due], (c, k) => pulita({ ...c, separata: null, unitaA: k === uno ? due : c.unitaA === uno ? null : c.unitaA }, adesso), adesso) };
  },
  // Toglie 'separa' o 'unisci' da una storia: torna come la mette insieme il programma
  annullaUnione({ ids }, { adesso }) {
    const tutti = listaId(ids);
    return { file: 'correzioni', frase: 'unione delle notizie com\'era',
      modifica: (f) => correggi(f, tutti, (c) => pulita({ ...c, separata: null, unitaA: null }, adesso), adesso) };
  },
  sitoAttivo({ id, attivo }) {
    serve(typeof attivo === 'boolean', 'Scelta non valida');
    return { file: 'siti', frase: attivo ? 'fonte riaccesa' : 'fonte in pausa', modifica: (siti) => { trovaSito(siti, id); return siti.map((s) => (s.id === id ? { ...s, attivo } : s)); } };
  },
  sitoQuali({ id, quali }) {
    const soloAprilia = qualiNotizie(quali);
    return { file: 'siti', frase: 'cambiate le notizie prese da una fonte', modifica: (siti) => { trovaSito(siti, id); return siti.map((s) => (s.id === id ? { ...s, soloAprilia } : s)); } };
  },
  async sitoAggiungi({ nome, sito, feed, quali }, { fetchFn }) {
    const comeSiChiama = testo(nome, 40, 'nome del sito'), u = indirizzo(sito), soloAprilia = qualiNotizie(quali);
    const trovato = await trovaFeed(u, feed ? indirizzo(feed, 'indirizzo RSS').href : null, fetchFn);
    const id = dominio(u.href).replace(/\.[a-z]+$/, '').replace(/[^a-z0-9]/g, '');
    return { file: 'siti', frase: `aggiunta la fonte ${dominio(u.href)}`, modifica: (siti) => {
      serve(!siti.some((s) => s.id === id || (dominio(s.sito) === dominio(u.href) && s.feed === trovato)), 'Questo sito c\'è già');
      return [...siti, { id, nome: comeSiChiama, sito: u.href.replace(/\/$/, ''), feed: trovato, soloAprilia, attivo: true, ambito: 'provincia' }];
    } };
  },
  sitoScarta({ dominio: d }) {
    serve(typeof d === 'string' && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d), 'Sito non riconosciuto');
    return { file: 'siti-ignorati', frase: `scartato il sito ${d}`, modifica: (f) => ({ ...f, domini: [...new Set([...(f?.domini ?? []), d])] }) };
  },
  // Correzioni di un distributore: i campi vuoti tornano al dato del Ministero. Il raccoglitore le applica al giro dopo
  distributore({ id, nascosto, nome, indirizzo: via, posizione }) {
    serve(typeof id === 'string' && /^\d{1,9}$/.test(id), 'Distributore non riconosciuto');
    serve(typeof nascosto === 'boolean', 'Scelta non valida');
    const voce = { ...(nascosto && { nascosto }), ...(nome && { nome: testo(nome, 40, 'il nome') }), ...(via && { indirizzo: testo(via, 90, 'la via') }), ...(posizione && punto(posizione)) };
    return { file: 'distributori', frase: nascosto ? 'distributore nascosto' : 'distributore corretto', modifica: (f) => {
      const { [id]: _, ...altri } = f?.distributori ?? {};
      return { ...f, distributori: { ...altri, ...(Object.keys(voce).length && { [id]: voce }) } };
    } };
  },
  // Il messaggio all'apertura dell'app. Con id si corregge quello di adesso: chi l'ha già letto non lo rivede, e il sondaggio non cambia per non mescolare i voti. Senza, ne esce uno nuovo.
  messaggio({ id, titolo, testo: scritto, link, volte, fino, immagine, risposte, chiudi }, { adesso }) {
    serve(!risposte || (Array.isArray(risposte) && risposte.length >= 2 && risposte.length <= MASSIMI.risposte), `Il sondaggio: da 2 a ${MASSIMI.risposte} risposte`);
    const sondaggio = risposte ? { risposte: risposte.map((x, i) => testo(x, MASSIMI.risposta, `la risposta ${i + 1}`)) } : null;
    serve(!sondaggio || new Set(sondaggio.risposte.map((x) => x.toLowerCase())).size === risposte.length, 'Due risposte sono uguali');
    serve(typeof scritto === 'string' && (scritto.trim() || sondaggio), 'Manca il messaggio');
    const righe = scritto.replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), fine = Date.parse(fino);
    serve(righe.length <= MASSIMI.testo, `Il messaggio: al massimo ${MASSIMI.testo} caratteri`);
    serve(typeof volte === 'string' && Object.hasOwn(VOLTE, volte), 'Scegli quante volte mostrarlo');
    serve(fine > adesso, 'La scadenza è già passata');
    serve(fine < adesso + 366 * 864e5, 'La scadenza è troppo lontana: al massimo un anno');
    let porta = null;
    if (link?.url) {
      const u = indirizzo(link.url, 'indirizzo del link');
      serve(u.protocol === 'https:', 'Il link deve iniziare con https://');
      porta = { url: u.href, nome: link.nome ? testo(link.nome, MASSIMI.tasto, 'la scritta del link') : 'Leggi tutto' };
    }
    const nuova = typeof immagine === 'string' && /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]+={0,2})$/.exec(immagine)?.[1];
    serve(!immagine || nuova || nomeImmagine(immagine), 'Immagine non valida');
    const codice = adesso.toString(36);
    const voce = { id: codice, titolo: testo(titolo, MASSIMI.titolo, 'il titolo'), testo: righe, link: porta, immagine: nuova ? `${codice}.jpg` : immagine || null, sondaggio, chiudi: chiudi ? testo(chiudi, MASSIMI.tasto, 'la scritta del tasto per chiudere') : null, volte, dal: new Date(adesso).toISOString(), fino: new Date(fine).toISOString() };
    return { file: 'messaggi', frase: id ? 'messaggio corretto' : 'messaggio pubblicato', ...(nuova && { immagine: { nome: voce.immagine, contenuto: nuova } }), modifica: (f) => {
      if (!id) return { ...f, attivo: voce, passati: archivia(f) };
      serve(f?.attivo?.id === id, 'Questo messaggio non è più nell\'app: pubblicane uno nuovo');
      return { ...f, attivo: { ...voce, id, dal: f.attivo.dal, sondaggio: f.attivo.sondaggio ?? null } };
    } };
  },
  messaggioTogli({ id }) {
    return { file: 'messaggi', frase: 'messaggio tolto', modifica: (f) => { serve(f?.attivo && f.attivo.id === id, 'Questo messaggio non è più nell\'app'); return { ...f, attivo: null, passati: archivia(f) }; } };
  },
  // Titolo e descrizione per Google; vuoti = si torna a quelli dell'app
  google({ pagina, titolo, descrizione }) {
    serve(PAGINE_GOOGLE.includes(pagina), 'Pagina sconosciuta');
    const voce = titolo || descrizione ? { titolo: testo(titolo, 70, 'il titolo'), descrizione: testo(descrizione, 200, 'la descrizione') } : null;
    return { file: 'pagine-google', frase: 'titolo e descrizione per Google', modifica: (f) => {
      const { [pagina]: _, ...altre } = f?.pagine ?? {};
      return { _aiuto: AIUTO_GOOGLE, ...f, pagine: { ...altre, ...(voce && { [pagina]: voce }) } };
    } };
  }
};
const archivia = (f) => [f?.attivo, ...(f?.passati ?? [])].filter(Boolean).slice(0, 20); // i messaggi passati, dal più nuovo
/** "41.59460, 12.65420" come si copia da Google Maps; solo punti attorno ad Aprilia. */
function punto(x) {
  const [lat, lon, ...altro] = String(x).split(/[,; ]+/).filter(Boolean).map(Number);
  serve(!altro.length && lat > 41.4 && lat < 41.75 && lon > 12.4 && lon < 12.9, 'Posizione non valida: copia da Google Maps due numeri come 41.59460, 12.65420, nella zona di Aprilia');
  return { lat, lon };
}
const AIUTO_GOOGLE = 'Titoli e descrizioni per Google scritti dal pannello admin. Le pagine che non ci sono usano quelli di app/js/indirizzi.js.';
const QUALI = { tutte: false, aprilia: true, nazionale: 'nazionale' };
function qualiNotizie(x) { serve(typeof x === 'string' && Object.hasOwn(QUALI, x), 'Scegli quali notizie prendere'); return QUALI[x]; }
function trovaSito(siti, id) { serve(siti.some((s) => s.id === id), 'Fonte non trovata'); }
