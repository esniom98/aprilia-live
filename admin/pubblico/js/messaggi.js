// Messaggi: quello che si legge aprendo l'app. Tre passi: elenco, scrivi, anteprima (ctx.messaggio tiene quello che si sta scrivendo).
import { h, testa, scheda, campo, scelte, tasto, avviso, dataLunga, ora } from './pezzi.js';
import { salva } from './dati.js';
import { VOLTE, MASSIMI, messaggioValido, urlImmagine } from './app/messaggi.js';

const LATO = 1000; // punti: basta per ogni telefono, e il file resta leggero
const giorno = (iso) => new Date(iso).toLocaleDateString('sv', { timeZone: 'Europe/Rome' });
const quando = (iso) => `${dataLunga(giorno(iso))}, ${ora(iso)}`;
const fra = (giorni) => { const d = new Date(Date.now() + giorni * 864e5); d.setHours(23, 59, 0, 0); return d; };
/** Data e ora come le vuole il campo del browser. */
const perCampo = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
const daMessaggio = (m, id) => ({ id, titolo: m.titolo, testo: m.testo, url: m.link?.url ?? '', nome: m.link?.nome ?? '', immagine: m.immagine, volte: m.volte, fino: perCampo(id ? new Date(m.fino) : fra(7)) });
const VUOTO = () => ({ id: null, titolo: '', testo: '', url: '', nome: '', immagine: null, volte: 'una', fino: perCampo(fra(7)) });
const foto = (x) => (x?.startsWith('data:') ? x : urlImmagine(x));

/** L'immagine scelta, rimpicciolita e senza le informazioni nascoste (posizione, telefono). */
async function rimpicciolisci(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scala = Math.min(1, LATO / Math.max(img.width, img.height)), c = h('canvas', { width: Math.round(img.width * scala), height: Math.round(img.height * scala) }), p = c.getContext('2d');
  p.fillStyle = '#fff'; p.fillRect(0, 0, c.width, c.height); p.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.82, 0.65, 0.45]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 450e3) return u; }
  throw new Error('troppo grande');
}

function elenco(ctx) {
  const { attivo, passati = [] } = ctx.dati.messaggi, vivo = messaggioValido(attivo, Date.now());
  const scrivi = (v) => { ctx.messaggio = { passo: 'scrivi', ...v }; ctx.ridisegna(); scrollTo(0, 0); };
  const togli = async (e) => { e.target.disabled = true; await salva('messaggioTogli', { id: attivo.id }, 'Tolto. Dall\'app sparisce entro qualche minuto'); ctx.ridisegna(); };
  const vecchi = vivo || !attivo ? passati : [attivo, ...passati];
  const riga = (m, sotto, ...altro) => h('div', { class: 'riga' }, foto(m.immagine) && h('img', { src: foto(m.immagine), alt: '', onerror: (e) => e.target.remove() }), h('div', { class: 'testi' }, h('b', {}, m.titolo), h('small', {}, sotto)), ...altro);
  return [
    testa('Messaggi', 'Quello che si legge aprendo l\'app', tasto('Nuovo messaggio', () => scrivi(VUOTO()))),
    h('div', { class: 'griglia' },
      scheda('Adesso nell\'app', {}, ...(vivo ? [riga(attivo, `${VOLTE[attivo.volte]}, fino al ${quando(attivo.fino)}`),
        h('div', { class: 'file mes-tasti' }, tasto('Modifica', () => scrivi(daMessaggio(attivo, attivo.id)), { leggero: true }), tasto('Togli subito', togli, { leggero: true }))] : [h('p', { class: 'vuoto' }, 'Nessun messaggio. Chi apre l\'app va dritto al menù.')])),
      vecchi.length > 0 && scheda('Passati', {}, vecchi.map((m) => riga(m, `Dal ${dataLunga(giorno(m.dal))}`, tasto('Usa di nuovo', () => scrivi(daMessaggio(m, null)), { leggero: true })))))
  ];
}

function scrivi(ctx, v) {
  const conta = (massimo, chiave) => h('small', {}, `${v[chiave].length} caratteri su ${massimo}`);
  const quantiT = conta(MASSIMI.titolo, 'titolo'), quantiM = conta(MASSIMI.testo, 'testo');
  const scrive = (chiave, sotto, massimo) => (e) => { v[chiave] = e.target.value; if (sotto) sotto.textContent = `${v[chiave].length} caratteri su ${massimo}`; };
  const scegli = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => {
    if (!e.target.files[0]) return;
    try { v.immagine = await rimpicciolisci(e.target.files[0]); ctx.ridisegna(); } catch { avviso('Non riesco a usare questa immagine, provane un\'altra', true); }
  } });
  const avanti = () => {
    const manca = !v.titolo.trim() ? 'Scrivi il titolo' : !v.testo.trim() ? 'Scrivi il messaggio' : !(new Date(v.fino) > new Date()) ? 'Scegli una scadenza che non sia già passata' : null;
    if (manca) { avviso(manca, true); return; }
    v.passo = 'anteprima'; ctx.ridisegna(); scrollTo(0, 0);
  };
  return [
    testa(v.id ? 'Modifica il messaggio' : 'Nuovo messaggio', v.id ? 'Chi l\'ha già letto non lo rivede' : []),
    h('div', { class: 'scheda piena modulo mes-modulo' },
      campo('Titolo', h('input', { value: v.titolo, maxlength: MASSIMI.titolo, oninput: scrive('titolo', quantiT, MASSIMI.titolo) }), quantiT),
      campo('Messaggio', h('textarea', { maxlength: MASSIMI.testo, oninput: scrive('testo', quantiM, MASSIMI.testo) }, v.testo), quantiM),
      h('div', { class: 'campo' }, h('span', {}, 'Immagine, se serve'), foto(v.immagine) && h('img', { class: 'mes-foto', src: foto(v.immagine), alt: 'Immagine scelta' }), scegli,
        h('div', { class: 'file' }, tasto(v.immagine ? 'Cambia' : 'Scegli un\'immagine', () => scegli.click(), { leggero: true }), v.immagine && tasto('Togli', () => { v.immagine = null; ctx.ridisegna(); }, { leggero: true }))),
      campo('Link, se serve', h('input', { type: 'url', inputmode: 'url', value: v.url, placeholder: 'https://', oninput: scrive('url') })),
      campo('Scritta sul tasto del link', h('input', { value: v.nome, maxlength: MASSIMI.tasto, placeholder: 'Leggi tutto', oninput: scrive('nome') })),
      h('div', { class: 'campo' }, h('span', {}, 'Quante volte'), scelte(Object.entries(VOLTE), v.volte, (x) => { v.volte = x; ctx.ridisegna(); }, 'Quante volte'),
        v.volte !== 'una' && h('small', {}, 'Chi lo legge può accendere "Non mostrare più"')),
      campo('Fino al', h('input', { type: 'datetime-local', value: v.fino, oninput: scrive('fino') })),
      h('div', { class: 'file' }, tasto('Guarda l\'anteprima', avanti), tasto('Annulla', () => { ctx.messaggio = null; ctx.ridisegna(); }, { leggero: true })))
  ];
}

function anteprima(ctx, v) {
  const fino = new Date(v.fino).toISOString(), indietro = () => { v.passo = 'scrivi'; ctx.ridisegna(); };
  const pubblica = async (e) => {
    e.target.disabled = true;
    const fatto = await salva('messaggio', { id: v.id, titolo: v.titolo, testo: v.testo, link: v.url.trim() ? { url: v.url, nome: v.nome } : null, immagine: v.immagine, volte: v.volte, fino }, v.id ? 'Modificato. Nell\'app si vede entro qualche minuto' : 'Pubblicato. Nell\'app arriva entro qualche minuto');
    if (fatto) ctx.messaggio = null;
    ctx.ridisegna();
  };
  return [
    testa('Anteprima', 'Così si vede nell\'app'),
    h('div', { class: 'mes-anteprima' }, foto(v.immagine) && h('img', { src: foto(v.immagine), alt: '' }), h('h2', {}, v.titolo), h('p', {}, v.testo.trim()),
      v.volte !== 'una' && h('div', { class: 'mes-basta' }, 'Non mostrare più', h('i', {})), v.url.trim() && h('div', { class: 'mes-finto leggero' }, v.nome || 'Leggi tutto'), h('div', { class: 'mes-finto' }, 'Ho capito')),
    h('p', { class: 'mes-riassunto' }, `${VOLTE[v.volte]}, fino al ${quando(fino)}`, messaggioValido(ctx.dati.messaggi.attivo, Date.now()) && !v.id && h('small', {}, `Prende il posto di "${ctx.dati.messaggi.attivo.titolo}"`)),
    h('div', { class: 'file' }, tasto(v.id ? 'Salva' : 'Pubblica', pubblica), tasto('Torna a modificare', indietro, { leggero: true }))
  ];
}

export function messaggi(ctx) {
  if (!ctx.dati.messaggi) return [testa('Messaggi'), h('p', { class: 'vuoto' }, 'Non riesco a leggere i messaggi. Ricarica la pagina tra poco.')];
  const v = ctx.messaggio;
  return !v ? elenco(ctx) : v.passo === 'anteprima' ? anteprima(ctx, v) : scrivi(ctx, v);
}
