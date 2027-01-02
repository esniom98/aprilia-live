// Messaggi: quello che si legge aprendo l'app. Tre passi: elenco, scrivi, anteprima (ctx.messaggio tiene quello che si sta scrivendo).
import { h, testa, scheda, campo, menu, scelte, levetta, tasto, avviso, dataLunga, ora, cifre } from './pezzi.js';
import { salva } from './dati.js';
import { RACCOLTA, PAGINE, MODELLI, daCompletare } from './raccolta.js';
import { VOLTE, MASSIMI, messaggioValido, aggiorna, urlImmagine, risposteDi, scrittaChiudi, percentuali, linkEmail, leggiEmail } from './app/messaggi.js';

const LATO = 1000; // punti: basta per ogni telefono, e il file resta leggero
const giorno = (iso) => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Rome' });
const quando = (iso) => `${dataLunga(giorno(iso))}, ${ora(iso)}`;
const fra = (giorni) => { const d = new Date(Date.now() + giorni * 864e5); d.setHours(23, 59, 0, 0); return d; };
const domattina = () => { const d = new Date(Date.now() + 864e5); d.setHours(9, 0, 0, 0); return d; };
/** Data e ora come le vuole il campo del browser. */
const perCampo = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
const LETTURE_DAL = Date.parse('2027-01-01T14:30:00Z'); // da qui si contano le letture: prima il numero sarebbe a metà
/** Da un messaggio al modulo. id: si corregge quello, altrimenti se ne scrive uno nuovo uguale. aspetta: è in programma, non ancora uscito. */
const daMessaggio = (m, id, aspetta = false) => ({ id, aspetta, inizio: aspetta ? perCampo(new Date(m.dal)) : null, email: '', oggetto: '', ...leggiEmail(m.link?.url), porta: !m.link ? '' : leggiEmail(m.link.url) ? 'email' : Object.hasOwn(PAGINE, m.link.url) ? m.link.url : 'altro', titolo: m.titolo, testo: m.testo, url: m.link?.url ?? '', nome: m.link?.nome ?? '', chiudi: m.chiudi ?? '', immagine: m.immagine, volte: m.volte, risposte: risposteDi(m) && [...risposteDi(m)], fino: perCampo(id ? new Date(m.fino) : fra(7)) });
const VUOTO = () => ({ id: null, aspetta: false, inizio: null, porta: '', titolo: '', testo: '', url: '', email: '', oggetto: '', nome: '', chiudi: '', immagine: null, volte: 'una', risposte: null, fino: perCampo(fra(7)) });
/** Dove porta il tasto e che cosa c'è scritto, com'è adesso nel modulo. */
const link = (v) => (!v.porta ? null : { url: v.porta === 'email' ? linkEmail(v.email, v.oggetto) : v.url, nome: v.nome });
const scrittaLink = (v) => (v.porta === 'email' ? 'Scrivi un\'email' : 'Leggi tutto');
/** La scritta del tasto per chiudere, com'è adesso nel modulo. */
const chiusura = (v) => scrittaChiudi({ chiudi: v.chiudi, sondaggio: v.risposte && { risposte: v.risposte.map((x) => x || '?') } });
const foto = (x) => (x?.startsWith('data:') ? x : urlImmagine(x));

/** L'immagine scelta, rimpicciolita e senza le informazioni nascoste (posizione, telefono). */
async function rimpicciolisci(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scala = Math.min(1, LATO / Math.max(img.width, img.height)), c = h('canvas', { width: Math.round(img.width * scala), height: Math.round(img.height * scala) }), p = c.getContext('2d');
  p.fillStyle = '#fff'; p.fillRect(0, 0, c.width, c.height); p.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.82, 0.65, 0.45]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 450e3) return u; }
  throw new Error('troppo grande');
}

/** I risultati di un sondaggio: quanti voti e la quota di ogni risposta. */
function risultati(m, voti) {
  const risposte = risposteDi(m);
  if (!risposte) return null;
  if (!voti) return h('p', { class: 'mes-voti sotto' }, 'Non riesco a leggere i voti. Ricarica la pagina tra poco.');
  const n = risposte.map((_, i) => voti[m.id]?.[i] ?? 0), quote = percentuali(n), tutti = n.reduce((a, b) => a + b, 0), fermati = voti[m.id]?.[-1] ?? 0;
  return h('div', { class: 'mes-voti' }, h('b', {}, tutti === 1 ? '1 voto' : `${cifre(tutti)} voti`),
    risposte.map((x, i) => h('div', {}, h('span', {}, x), h('b', {}, `${quote[i]}%`), h('small', {}, cifre(n[i])), h('progress', { max: 100, value: quote[i], 'aria-label': x }))),
    fermati > 0 && h('small', { class: 'mes-fermati' }, fermati === 1 ? '1 voto ripetuto, fermato e non contato' : `${cifre(fermati)} voti ripetuti, fermati e non contati`));
}

function elenco(ctx) {
  const { attivo, passati, programma } = aggiorna(ctx.dati.messaggi, Date.now()), vivo = messaggioValido(attivo, Date.now());
  const scrivi = (v) => { ctx.messaggio = { passo: 'scrivi', ...v }; ctx.ridisegna(); scrollTo(0, 0); };
  const togli = (m, fatto) => async (e) => { e.target.disabled = true; await salva('messaggioTogli', { id: m.id }, fatto); ctx.ridisegna(); };
  const letture = (m) => { const n = ctx.dati.letture?.[m.id] ?? 0; return !ctx.dati.letture || Date.parse(m.dal) < LETTURE_DAL ? '' : n === 1 ? '. Letto su 1 dispositivo' : `. Letto su ${cifre(n)} dispositivi`; };
  const vecchi = vivo || !attivo ? passati : [attivo, ...passati];
  const riga = (m, sotto, ...altro) => h('div', { class: 'riga' }, foto(m.immagine) && h('img', { src: foto(m.immagine), alt: '', onerror: (e) => e.target.remove() }), h('div', { class: 'testi' }, h('b', {}, m.titolo), h('small', {}, sotto)), ...altro);
  return [
    testa('Messaggi', 'Quello che si legge aprendo l\'app', tasto('Nuovo messaggio', () => scrivi(VUOTO()))),
    h('div', { class: 'griglia' },
      scheda('Adesso nell\'app', {}, ...(vivo ? [riga(attivo, `${VOLTE[attivo.volte]}, fino al ${quando(attivo.fino)}${letture(attivo)}`), risultati(attivo, ctx.dati.voti),
        h('div', { class: 'file mes-tasti' }, tasto('Modifica', () => scrivi(daMessaggio(attivo, attivo.id)), { leggero: true }), tasto('Togli subito', togli(attivo, 'Tolto. Dall\'app sparisce entro qualche minuto'), { leggero: true }))] : [h('p', { class: 'vuoto' }, 'Nessun messaggio. Chi apre l\'app va dritto al menù.')])),
      programma.length > 0 && scheda('In programma', {}, programma.flatMap((m) => [riga(m, `Esce il ${quando(m.dal)}, fino al ${quando(m.fino)}`),
        h('div', { class: 'file mes-tasti' }, tasto('Modifica', () => scrivi(daMessaggio(m, m.id, true)), { leggero: true }), tasto('Annulla l\'uscita', togli(m, 'Annullato: questo messaggio non esce più'), { leggero: true }))])),
      vecchi.length > 0 && scheda('Passati', {}, vecchi.flatMap((m) => [riga(m, `Dal ${dataLunga(giorno(m.dal))}${letture(m)}`, tasto('Usa di nuovo', () => scrivi(daMessaggio(m, null)), { leggero: true })), risultati(m, ctx.dati.voti)].filter(Boolean))))
  ];
}

/** Le immagini pronte, a gruppi: un tocco e l'immagine è scelta. */
const raccolta = (v, scegli) => h('div', { class: 'mes-raccolta' }, Object.entries(RACCOLTA).map(([gruppo, voci]) => h('div', { role: 'group', 'aria-label': gruppo }, h('b', {}, gruppo),
  h('div', {}, voci.map(([file, nome]) => h('button', { type: 'button', 'aria-pressed': String(v.immagine === `${file}.jpg`), onclick: () => scegli(`${file}.jpg`) }, h('img', { src: urlImmagine(`${file}.jpg`), alt: '', loading: 'lazy' }), nome))))));

function scrivi(ctx, v) {
  const conta = (massimo, chiave) => h('small', {}, `${v[chiave].length} caratteri su ${massimo}`);
  const quantiT = conta(MASSIMI.titolo, 'titolo'), quantiM = conta(MASSIMI.testo, 'testo');
  const scrive = (chiave, sotto, massimo) => (e) => { v[chiave] = e.target.value; if (sotto) sotto.textContent = `${v[chiave].length} caratteri su ${massimo}`; };
  const scegli = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => {
    if (!e.target.files[0]) return;
    try { v.immagine = await rimpicciolisci(e.target.files[0]); v.raccolta = false; ctx.ridisegna(); } catch { avviso('Non riesco a usare questa immagine, provane un\'altra', true); }
  } });
  const avanti = () => {
    if (v.porta === 'altro' && (leggiEmail(v.url) || linkEmail(v.url))) Object.assign(v, { porta: 'email', url: '' }, leggiEmail(v.url) ?? { email: v.url.trim() }); // un'email scritta al posto dell'indirizzo del sito
    const buco = v.modello && daCompletare(`${v.titolo} ${v.testo}`);
    const manca = buco === '[sezione]' ? 'Scegli la pagina: il nome della sezione si scrive da solo' : buco ? `Completa o togli la parte ${buco}` : v.inizio !== null && !(new Date(v.inizio) > new Date()) ? 'L\'inizio è già passato: scegli Subito' : v.inizio !== null && !(new Date(v.fino) > new Date(v.inizio)) ? 'La scadenza viene prima dell\'inizio' : v.porta === 'altro' && !v.url.trim() ? 'Scrivi l\'indirizzo del tasto, o scegli Nessuno' : v.porta === 'email' && !linkEmail(v.email) ? 'Controlla l\'indirizzo email del tasto' : !v.titolo.trim() ? 'Scrivi il titolo' : !v.testo.trim() && !v.risposte ? 'Scrivi il messaggio' : v.risposte?.some((x) => !x.trim()) ? 'Scrivi tutte le risposte, o togli quelle vuote' : !(new Date(v.fino) > new Date()) ? 'Scegli una scadenza che non sia già passata' : null;
    if (manca) { avviso(manca, true); return; }
    v.passo = 'anteprima'; ctx.ridisegna(); scrollTo(0, 0);
  };
  const prendi = (x) => { v.immagine = x; v.raccolta = false; ctx.ridisegna(); };
  // un modello non cancella mai quello che si è già scritto
  const usa = (chiave) => {
    const di = MODELLI[v.modello], x = MODELLI[chiave];
    if ((v.titolo || v.testo) && !(di && v.titolo === di.titolo && v.testo === di.testo)) { avviso('Hai già scritto qualcosa: svuota titolo e messaggio per usare un modello', true); return; }
    Object.assign(v, { porta: '', url: '', email: '', oggetto: '', nome: '', chiudi: '', risposte: null }, x, { nome: '', modello: chiave, raccolta: false, risposte: x.risposte ? [...x.risposte] : null }); ctx.ridisegna();
  };
  const pagine = Object.values(PAGINE), dallaPagina = (nome) => !nome || pagine.some((p) => nome === `Apri ${p.nome}`);
  const verso = (scelta) => {
    const p = PAGINE[scelta];
    if (dallaPagina(v.nome)) v.nome = p ? `Apri ${p.nome}` : '';
    v.url = p ? scelta : ''; v.porta = scelta;
    if (p) { for (const c of ['titolo', 'testo']) v[c] = v[c].replaceAll('[sezione]', p.nome); if (!v.immagine || pagine.some((x) => x.immagine === v.immagine)) v.immagine = p.immagine; }
    ctx.ridisegna();
  };
  const esce = (x) => { v.inizio = x === 'subito' ? null : perCampo(domattina()); if (v.inizio && v.fino <= v.inizio) v.fino = perCampo(fra(8)); ctx.ridisegna(); };
  const eccezioni = [v.risposte && 'ha già votato', v.volte !== 'una' && 'ha scelto "Non mostrare più"'].filter(Boolean).join(' o ');
  const rifai = (r) => { v.risposte = r; ctx.ridisegna(); };
  const domanda = h('div', { class: 'campo' }, h('span', {}, 'Sondaggio, se serve'), v.id && !v.aspetta ? h('small', {}, v.risposte ? 'Le risposte non si cambiano, per non mescolare i voti. Per cambiarle pubblica un messaggio nuovo.' : 'Si aggiunge solo a un messaggio nuovo.')
    : !v.risposte ? tasto('Aggiungi un sondaggio', () => rifai(['', '']), { leggero: true })
      : [h('small', {}, 'La domanda è il titolo. Niente domande sul voto: i sondaggi elettorali hanno regole di legge.'),
        h('div', { class: 'mes-risposte' }, v.risposte.map((x, i) => h('div', {}, h('input', { value: x, maxlength: MASSIMI.risposta, placeholder: `Risposta ${i + 1}`, 'aria-label': `Risposta ${i + 1}`, oninput: (e) => { v.risposte[i] = e.target.value; } }),
          v.risposte.length > 2 && tasto('Togli', () => rifai(v.risposte.filter((_, k) => k !== i)), { leggero: true, 'aria-label': `Togli la risposta ${i + 1}` })))),
        h('div', { class: 'file' }, v.risposte.length < MASSIMI.risposte && tasto('Altra risposta', () => rifai([...v.risposte, '']), { leggero: true }), tasto('Togli il sondaggio', () => rifai(null), { leggero: true }))]);
  return [
    testa(v.id ? 'Modifica il messaggio' : 'Nuovo messaggio', v.aspetta ? 'Non è ancora uscito: puoi cambiare tutto' : v.id ? 'È già nell\'app' : []),
    h('div', { class: 'scheda piena modulo mes-modulo' },
      !v.id && h('div', { class: 'campo' }, h('span', {}, 'Parti da un modello'), scelte(Object.entries(MODELLI).map(([k, m]) => [k, m.nome]), v.modello, usa, 'Modello'), v.modello && h('small', {}, 'Completa le parti tra parentesi quadre')),
      campo('Titolo', h('input', { value: v.titolo, maxlength: MASSIMI.titolo, oninput: scrive('titolo', quantiT, MASSIMI.titolo) }), quantiT),
      campo('Messaggio', h('textarea', { maxlength: MASSIMI.testo, oninput: scrive('testo', quantiM, MASSIMI.testo) }, v.testo), quantiM),
      h('div', { class: 'campo' }, h('span', {}, 'Immagine, se serve'), foto(v.immagine) && h('img', { class: 'mes-foto', src: foto(v.immagine), alt: 'Immagine scelta' }), scegli,
        h('div', { class: 'file' }, tasto(v.raccolta ? 'Chiudi la raccolta' : 'Scegli dalla raccolta', () => { v.raccolta = !v.raccolta; ctx.ridisegna(); }, { leggero: true, 'aria-expanded': String(!!v.raccolta) }),
          tasto('Carica una foto', () => scegli.click(), { leggero: true }), v.immagine && tasto('Togli', () => prendi(null), { leggero: true })),
        v.raccolta && raccolta(v, prendi)),
      campo('Tasto in più, se serve', menu([['', 'Nessuno'], ['email', 'Scrivere un\'email'], ...Object.entries(PAGINE).map(([url, p]) => [url, p.nome]), ['altro', 'Un altro indirizzo']], v.porta, { onchange: (e) => verso(e.target.value) })),
      v.porta === 'altro' && campo('Indirizzo', h('input', { type: 'url', inputmode: 'url', value: v.url, placeholder: 'https://', oninput: scrive('url') })),
      v.porta === 'email' && [campo('Indirizzo email', h('input', { type: 'email', inputmode: 'email', autocapitalize: 'none', value: v.email, placeholder: 'info@aprilialive.it', oninput: scrive('email') }), h('small', {}, 'Scrivilo anche nel messaggio: chi non ha la posta sul dispositivo può copiarlo')),
        campo('Oggetto dell\'email, se serve', h('input', { value: v.oggetto, maxlength: MASSIMI.oggetto, placeholder: 'Orari della farmacia', oninput: scrive('oggetto') }), h('small', {}, 'Chi tocca il tasto lo trova già scritto'))],
      v.porta && campo('Scritta su questo tasto', h('input', { value: v.nome, maxlength: MASSIMI.tasto, placeholder: scrittaLink(v), oninput: scrive('nome') })),
      domanda,
      campo('Scritta sul tasto per chiudere', h('input', { value: v.chiudi, maxlength: MASSIMI.tasto, placeholder: chiusura({ ...v, chiudi: '' }), oninput: scrive('chiudi') }), h('small', {}, `Se la lasci vuota resta "${chiusura({ ...v, chiudi: '' })}"`)),
      h('div', { class: 'campo' }, h('span', {}, 'Quante volte'), scelte(Object.entries(VOLTE), v.volte, (x) => { v.volte = x; ctx.ridisegna(); }, 'Quante volte'),
        v.volte !== 'una' && h('small', {}, 'Chi lo legge può accendere "Non mostrare più"')),
      (!v.id || v.aspetta) && h('div', { class: 'campo' }, h('span', {}, 'Quando esce'), scelte([['subito', 'Subito'], ['dopo', 'Scegli quando']], v.inizio === null ? 'subito' : 'dopo', esce, 'Quando esce'),
        v.inizio !== null && h('input', { type: 'datetime-local', value: v.inizio, 'aria-label': 'Esce il', oninput: scrive('inizio') })),
      campo('Fino al', h('input', { type: 'datetime-local', value: v.fino, oninput: scrive('fino') })),
      v.id && !v.aspetta && h('div', { class: 'campo' }, h('div', { class: 'con-levetta' }, h('span', {}, 'Mostra di nuovo a chi l\'ha già letto'), levetta('Mostra di nuovo a chi l\'ha già letto', !!v.rimostra, () => { v.rimostra = !v.rimostra; ctx.ridisegna(); })),
        h('small', {}, !v.rimostra ? 'Spenta: la modifica la vede solo chi non l\'ha ancora letto' : `Accesa: lo rivedono tutti${eccezioni && `, tranne chi ${eccezioni}`}`)),
      h('div', { class: 'file' }, tasto('Guarda l\'anteprima', avanti), tasto('Annulla', () => { ctx.messaggio = null; ctx.ridisegna(); }, { leggero: true })))
  ];
}

function anteprima(ctx, v) {
  const { attivo } = aggiorna(ctx.dati.messaggi, Date.now());
  const fino = new Date(v.fino).toISOString(), dal = v.inizio === null ? null : new Date(v.inizio).toISOString(), indietro = () => { v.passo = 'scrivi'; ctx.ridisegna(); };
  const pubblica = async (e) => {
    e.target.disabled = true;
    const fatto = await salva('messaggio', { id: v.id, titolo: v.titolo, testo: v.testo, link: link(v), immagine: v.immagine, chiudi: v.chiudi.trim(), volte: v.volte, risposte: v.risposte, fino, dal, rimostra: !!v.rimostra }, dal ? `In programma: esce il ${quando(dal)}` : v.id && !v.aspetta ? (v.rimostra ? 'Modificato. Torna anche a chi l\'aveva letto, entro qualche minuto' : 'Modificato. Nell\'app si vede entro qualche minuto') : 'Pubblicato. Nell\'app arriva entro qualche minuto');
    if (fatto) ctx.messaggio = null;
    ctx.ridisegna();
  };
  return [
    testa('Anteprima', 'Così si vede nell\'app'),
    h('div', { class: 'mes-anteprima' }, foto(v.immagine) && h('img', { src: foto(v.immagine), alt: '' }), h('h2', {}, v.titolo), v.testo.trim() && h('p', {}, v.testo.trim()), v.risposte?.map((x) => h('div', { class: 'mes-finta-risposta' }, x)),
      v.volte !== 'una' && h('div', { class: 'mes-basta' }, 'Non mostrare più', h('i', {})), v.porta && h('div', { class: 'mes-finto leggero' }, v.nome || scrittaLink(v)), v.risposte && h('div', { class: 'mes-finto' }, 'Vota'), h('div', { class: `mes-finto${v.risposte ? ' leggero' : ''}` }, chiusura(v))),
    h('p', { class: 'mes-riassunto' }, `${VOLTE[v.volte]}, ${dal ? `dal ${quando(dal)} ` : ''}fino al ${quando(fino)}`, v.porta === 'email' && h('small', {}, `Il tasto scrive a ${v.email.trim()}${v.oggetto.trim() && `, oggetto "${v.oggetto.trim()}"`}`), messaggioValido(attivo, Date.parse(dal ?? new Date())) && (!v.id || v.aspetta) && h('small', {}, `Prende il posto di "${attivo.titolo}"`), v.id && !v.aspetta && h('small', {}, v.rimostra ? 'Lo rivede anche chi l\'ha già letto' : 'Chi l\'ha già letto non lo rivede')),
    h('div', { class: 'file' }, tasto(dal ? 'Metti in programma' : v.id && !v.aspetta ? (v.rimostra ? 'Salva e mostra di nuovo' : 'Salva') : 'Pubblica', pubblica), tasto('Torna a modificare', indietro, { leggero: true }))
  ];
}

export function messaggi(ctx) {
  if (!ctx.dati.messaggi) return [testa('Messaggi'), h('p', { class: 'vuoto' }, 'Non riesco a leggere i messaggi. Ricarica la pagina tra poco.')];
  const v = ctx.messaggio;
  return !v ? elenco(ctx) : v.passo === 'anteprima' ? anteprima(ctx, v) : scrivi(ctx, v);
}
