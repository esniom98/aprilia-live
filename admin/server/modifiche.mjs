// Le modifiche che il pannello può fare, una per una. Ognuna controlla quello che riceve prima di scriverlo:
// un valore sbagliato si ferma qui e non arriva all'app.
import { VOLTE, MASSIMI, nomeImmagine, aggiorna, edizioneDi, leggiEmail, linkEmail } from '../../app/js/messaggi.js';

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
  dati.diverse = (file?.diverse ?? []).filter((d) => Date.parse(d.quando) >= adesso - GIORNI_CORREZIONE * 864e5);
  if (!dati.diverse.length) delete dati.diverse;
  for (const id of ids) dati.notizie[id] = cambia(dati.notizie[id] ?? {}, id);
  const limite = adesso - GIORNI_CORREZIONE * 864e5;
  dati.notizie = Object.fromEntries(Object.entries(dati.notizie).filter(([, c]) => Object.keys(c).some((k) => k !== 'quando') && !(Date.parse(c.quando) < limite)));
  return dati;
}
const pulita = (c, adesso) => ({ ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null && v !== false && v !== undefined)), quando: new Date(adesso).toISOString() });
const legami = (c) => [c?.unitaA ?? []].flat(); // le storie a cui una notizia è unita a mano: un codice o più di uno
const uniti = (lista) => { const l = [...new Set(lista)]; return l.length > 1 ? l : l[0] ?? null; };
const uguali = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Applica una modifica alle correzioni e la segna nello storico con quello che serve per annullarla (pagina Storico). */
const GIORNI_STORICO = 30, MASSIMO_STORICO = 60;
function conStorico(cosa, nome, adesso, modifica) {
  const titolo = typeof nome === 'string' ? nome.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
  return (f) => {
    const dopo = modifica(f), cambi = {};
    for (const id of new Set([...Object.keys(f?.notizie ?? {}), ...Object.keys(dopo.notizie)])) {
      const a = f?.notizie?.[id] ?? {}, b = dopo.notizie[id] ?? {};
      if (a.quando && !dopo.notizie[id] && Date.parse(a.quando) < adesso - GIORNI_CORREZIONE * 864e5) continue; // tolta perché vecchia
      const campi = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => k !== 'quando' && !uguali(a[k], b[k]));
      if (campi.length) cambi[id] = Object.fromEntries(campi.map((k) => [k, [a[k] ?? null, b[k] ?? null]]));
    }
    const vecchie = (f?.diverse ?? []).map((d) => d.codice), diverse = (dopo.diverse ?? []).map((d) => d.codice).filter((c) => !vecchie.includes(c));
    const manuale = [f?.ultimora?.manuale ?? null, dopo.ultimora?.manuale ?? null];
    if (!Object.keys(cambi).length && !diverse.length && uguali(...manuale)) return dopo;
    const passato = (f?.storico ?? []).filter((v) => Date.parse(v.quando) >= adesso - GIORNI_STORICO * 864e5);
    let codice = adesso.toString(36); while (passato.some((v) => v.codice === codice)) codice += 'x';
    return { ...dopo, storico: [{ codice, quando: new Date(adesso).toISOString(), cosa, titolo, ...(Object.keys(cambi).length && { cambi }), ...(diverse.length && { diverse }), ...(!uguali(...manuale) && { ultimora: manuale }) }, ...passato].slice(0, MASSIMO_STORICO) };
  };
}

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
  notizia({ ids, categoria, evidenza, nascondi, nome }, { adesso }) {
    const tutti = listaId(ids);
    serve(categoria === null || CATEGORIE.includes(categoria), 'Categoria sconosciuta');
    serve(typeof evidenza === 'boolean' && typeof nascondi === 'boolean', 'Scelta non valida');
    return { file: 'correzioni', frase: nascondi ? 'notizia nascosta' : evidenza ? 'notizia in evidenza' : 'notizia corretta',
      modifica: conStorico('notizia', nome, adesso, (f) => correggi(f, tutti, (c, id) => pulita({ ...c, categoria: id === tutti[0] ? categoria : null, evidenza: id === tutti[0] && evidenza, nascondiStoria: id === tutti[0] && nascondi, ...(!nascondi && { nascondi: null }) }, adesso), adesso)) };
  },
  // 'resto' è un altro articolo della stessa storia: chi era unito a questo articolo resta con lui
  separa({ id, resto = null, nome }, { adesso }) {
    const [uno, altro] = listaId([id, ...(resto ? [resto] : [])]);
    return { file: 'correzioni', frase: 'articolo separato dalla storia', modifica: conStorico('separata', nome, adesso, (f) => {
      const scelte = f?.notizie ?? {}, vicini = [...new Set([...legami(scelte[uno]), ...Object.keys(scelte).filter((k) => legami(scelte[k]).includes(uno))])].filter((k) => k !== uno);
      const perno = altro ?? vicini[0], daLegare = vicini.filter((k) => k !== perno);
      return correggi(f, [uno, ...vicini], (c, k) => pulita({ ...c, ...(k === uno && { separata: true, principale: null }), unitaA: k === uno ? null : uniti([...legami(c).filter((x) => x !== uno), ...(daLegare.includes(k) ? [perno] : [])]) }, adesso), adesso);
    }) };
  },
  /**
   * Più storie diventano una. 'storie': gli articoli di ognuna; 'principale': la notizia di cui resta il titolo; 'categoria' facoltativa.
   * Le unioni fatte prima restano. 'diverse': storie proposte insieme a queste e lasciate fuori, che non si propongono più.
   */
  unisci({ storie, principale, categoria = null, diverse = [], nome }, { adesso }) {
    serve(Array.isArray(storie) && storie.length >= 2 && storie.length <= 20, 'Scegli almeno due notizie');
    const gruppi = storie.map(listaId), tutti = gruppi.flat();
    serve(new Set(tutti).size === tutti.length, 'La stessa notizia c\'è due volte');
    serve(tutti.includes(principale), 'Scegli il titolo che resta');
    serve(categoria === null || CATEGORIE.includes(categoria), 'Categoria sconosciuta');
    const fuori = diverse.length ? listaId(diverse) : [], prime = gruppi.filter((g) => !g.includes(principale)).map((g) => g[0]);
    return { file: 'correzioni', frase: `${storie.length} notizie unite`, modifica: conStorico(`unite ${storie.length}`, nome, adesso, (f) => {
      const dati = correggi(f, tutti, (c, k) => pulita({ ...c, principale: k === principale, ...(categoria && { categoria: k === principale ? categoria : null }), unitaA: uniti([...legami(c), ...(prime.includes(k) ? [principale] : [])]) }, adesso), adesso);
      return fuori.length ? segnaDiverse(dati, fuori.map((x) => [principale, x]), adesso) : dati;
    }) };
  },
  // "Sono diverse": le notizie di questo gruppo non si propongono più insieme
  diverse({ ids, nome }, { adesso }) {
    const tutti = listaId(ids);
    serve(tutti.length >= 2, 'Scegli almeno due notizie');
    return { file: 'correzioni', frase: 'notizie simili ma diverse', modifica: conStorico('diverse', nome, adesso, (f) => segnaDiverse(correggi(f, [], null, adesso), [tutti], adesso)) };
  },
  // Toglie 'separa' o 'unisci' da una storia: torna come la mette insieme il programma
  annullaUnione({ ids, nome }, { adesso }) {
    const tutti = listaId(ids);
    return { file: 'correzioni', frase: 'unione delle notizie com\'era',
      modifica: conStorico('unione tolta', nome, adesso, (f) => correggi(f, tutti, (c) => pulita({ ...c, separata: null, unitaA: null, principale: null }, adesso), adesso)) };
  },
  // L'ultim'ora scelta a mano: sta davanti alle altre per le ore scelte. Senza titolo torna a scegliere il programma
  ultimora({ titolo = null, link = null, ore = null }, { adesso }) {
    let manuale = null;
    if (titolo !== null) {
      serve([3, 6, 12, 24].includes(ore), 'Scegli per quante ore');
      const u = indirizzo(link, 'indirizzo della notizia');
      manuale = { titolo: testo(titolo, 250, 'il titolo'), link: String(link).trim(), scade: new Date(adesso + ore * 36e5).toISOString() };
      serve(u.protocol === 'https:' || u.protocol === 'http:', 'Controlla l\'indirizzo della notizia');
    }
    return { file: 'correzioni', frase: manuale ? 'ultim\'ora scelta a mano' : 'ultim\'ora automatica',
      modifica: conStorico(manuale ? 'ultimora' : 'ultimora automatica', titolo ?? '', adesso, (f) => ({ ...correggi(f, [], null, adesso), ultimora: { ...f?.ultimora, manuale } })) };
  },
  // Annulla una voce dello storico. Si rimette solo quello che da allora non è stato cambiato di nuovo
  annulla({ codice }, { adesso }) {
    serve(typeof codice === 'string' && /^[0-9a-z]{6,20}$/.test(codice), 'Modifica non riconosciuta');
    return { file: 'correzioni', frase: 'modifica annullata', modifica: (f) => {
      const voce = (f?.storico ?? []).find((v) => v.codice === codice);
      serve(voce, 'Questa modifica è già stata annullata');
      let fatto = false;
      const dati = correggi(f, Object.keys(voce.cambi ?? {}), (c, id) => {
        const nuova = { ...c };
        for (const [campo, [prima, dopo]] of Object.entries(voce.cambi[id])) {
          if (campo === 'unitaA') { // dei legami si tolgono solo quelli messi allora e si rimettono solo quelli tolti allora
            const p = [prima ?? []].flat(), d = [dopo ?? []].flat(), ora = legami(c), poi = [...ora.filter((x) => p.includes(x) || !d.includes(x)), ...p.filter((x) => !d.includes(x))];
            if (!uguali(uniti(poi), uniti(ora))) { nuova.unitaA = uniti(poi); fatto = true; }
          } else if (uguali(c[campo], dopo)) { nuova[campo] = prima; fatto = true; }
        }
        return pulita(nuova, adesso);
      }, adesso);
      if (voce.diverse) { const resta = (dati.diverse ?? []).filter((d) => !voce.diverse.includes(d.codice)); fatto ||= resta.length !== (dati.diverse ?? []).length; if (resta.length) dati.diverse = resta; else delete dati.diverse; }
      if (voce.ultimora && uguali(dati.ultimora?.manuale, voce.ultimora[1])) { dati.ultimora = { ...dati.ultimora, manuale: voce.ultimora[0] }; fatto = true; }
      serve(fatto, 'Dopo l\'hai già cambiata di nuovo: annulla prima la modifica più recente');
      return { ...dati, storico: f.storico.filter((v) => v.codice !== codice) };
    } };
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
  // Il messaggio all'apertura dell'app. Con id si corregge quello di adesso: chi l'ha già letto non lo rivede, a meno che si chieda con rimostra, e il sondaggio non cambia per non mescolare i voti. Senza, ne esce uno nuovo. Con dal esce da solo più avanti, e fino ad allora si cambia tutto.
  messaggio({ id, titolo, testo: scritto, link, volte, fino, immagine, risposte, chiudi, dal, rimostra }, { adesso }) {
    serve(!risposte || (Array.isArray(risposte) && risposte.length >= 2 && risposte.length <= MASSIMI.risposte), `Il sondaggio: da 2 a ${MASSIMI.risposte} risposte`);
    const sondaggio = risposte ? { risposte: risposte.map((x, i) => testo(x, MASSIMI.risposta, `la risposta ${i + 1}`)) } : null;
    serve(!sondaggio || new Set(sondaggio.risposte.map((x) => x.toLowerCase())).size === risposte.length, 'Due risposte sono uguali');
    serve(typeof scritto === 'string' && (scritto.trim() || sondaggio), 'Manca il messaggio');
    const righe = scritto.replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), fine = Date.parse(fino);
    serve(righe.length <= MASSIMI.testo, `Il messaggio: al massimo ${MASSIMI.testo} caratteri`);
    serve(typeof volte === 'string' && Object.hasOwn(VOLTE, volte), 'Scegli quante volte mostrarlo');
    const inizio = dal ? Date.parse(dal) : null;
    serve(!dal || inizio > adesso, 'L\'inizio è già passato: scegli Subito');
    serve(!dal || inizio < adesso + 366 * 864e5, 'L\'inizio è troppo lontano: al massimo un anno');
    serve(fine > adesso, 'La scadenza è già passata');
    serve(!dal || fine > inizio, 'La scadenza viene prima dell\'inizio');
    serve(fine < adesso + 366 * 864e5, 'La scadenza è troppo lontana: al massimo un anno');
    let porta = null;
    if (/^\s*mailto:/i.test(link?.url ?? '')) {
      const e = leggiEmail(link.url);
      serve(e, 'Controlla l\'indirizzo email del tasto');
      porta = { url: linkEmail(e.email, e.oggetto && testo(e.oggetto, MASSIMI.oggetto, 'l\'oggetto dell\'email')), nome: link.nome ? testo(link.nome, MASSIMI.tasto, 'la scritta del link') : 'Scrivi un\'email' };
    } else if (link?.url) {
      const u = indirizzo(link.url, 'indirizzo del link');
      serve(u.protocol === 'https:', 'Il link deve iniziare con https://');
      porta = { url: u.href, nome: link.nome ? testo(link.nome, MASSIMI.tasto, 'la scritta del link') : 'Leggi tutto' };
    }
    const nuova = typeof immagine === 'string' && /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]+={0,2})$/.exec(immagine)?.[1];
    serve(!immagine || nuova || nomeImmagine(immagine), 'Immagine non valida');
    const codice = adesso.toString(36);
    const voce = { id: codice, titolo: testo(titolo, MASSIMI.titolo, 'il titolo'), testo: righe, link: porta, immagine: nuova ? `${codice}.jpg` : immagine || null, sondaggio, chiudi: chiudi ? testo(chiudi, MASSIMI.tasto, 'la scritta del tasto per chiudere') : null, volte, dal: new Date(inizio ?? adesso).toISOString(), fino: new Date(fine).toISOString() };
    return { file: 'messaggi', frase: id ? 'messaggio corretto' : 'messaggio pubblicato', ...(nuova && { immagine: { nome: voce.immagine, contenuto: nuova } }), modifica: (prima) => {
      const f = aggiorna(prima, adesso), resto = f.programma.filter((m) => m.id !== id);
      if (!id || resto.length < f.programma.length) { // nuovo, o non ancora uscito
        const nuovo = id ? { ...voce, id } : voce;
        serve(!inizio || resto.length < IN_PROGRAMMA, `Ci sono già ${IN_PROGRAMMA} messaggi in programma`);
        return inizio ? { ...f, programma: [...resto, nuovo] } : { ...f, attivo: nuovo, passati: archivia(f), programma: resto };
      }
      serve(f.attivo?.id === id, 'Questo messaggio non è più nell\'app: pubblicane uno nuovo');
      serve(!inizio, 'Questo messaggio è già uscito');
      const edizione = edizioneDi(f.attivo) + (rimostra === true ? 1 : 0); // cresce: l'app lo fa rivedere a chi aveva letto quella di prima
      return { ...f, attivo: { ...voce, id, dal: f.attivo.dal, sondaggio: f.attivo.sondaggio ?? null, ...(edizione && { edizione }) } };
    } };
  },
  messaggioTogli({ id }, { adesso }) {
    return { file: 'messaggi', frase: 'messaggio tolto', modifica: (prima) => {
      const f = aggiorna(prima, adesso), resto = f.programma.filter((m) => m.id !== id);
      if (resto.length < f.programma.length) return { ...f, programma: resto };
      serve(f.attivo && f.attivo.id === id, 'Questo messaggio non è più nell\'app');
      return { ...f, attivo: null, passati: archivia(f) };
    } };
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
/** Aggiunge gruppi di notizie che l'admin dice diverse: in ogni gruppo non si propongono più insieme. */
function segnaDiverse(dati, gruppi, adesso) {
  const base = adesso.toString(36), gia = (dati.diverse ?? []).length;
  return { ...dati, diverse: [...(dati.diverse ?? []), ...gruppi.map((ids, i) => ({ codice: `${base}-${gia + i}`, ids, quando: new Date(adesso).toISOString() }))] };
}
const IN_PROGRAMMA = 5; // quanti messaggi possono aspettare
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
