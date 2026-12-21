// Menù iniziale: le schede delle sezioni (Notizie, Meteo, Farmacie, Rifiuti) e "Oggi ad Aprilia" con le informazioni del giorno.
// Una sezione compare solo se esiste; una riga di "Oggi ad Aprilia" solo se ha dati veri e recenti (meglio niente che un dato sbagliato).
import { h, icona } from './dom.js';
import { descrizioneMeteo, meteoValido, frasePerLettore } from './meteo.js';
import { turniAdesso } from './farmacie.js';
import { rifiutiValidi, oggiIso, riassuntoMenu, dataEstesa } from './rifiuti.js';
import { BIDONE } from './viste-rifiuti.js';

const ICONE_MENU = {
  notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  meteo: 'M7 18h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.4A3.3 3.3 0 0 0 7 18zM8 4.5l.7 1.6M3.5 9l1.6.6M12.5 3.8v1.7',
  farmacie: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  rifiuti: BIDONE
};

// vista = schermata che si apre; id = colore della scheda (--c-<id> in stile.css)
const SEZIONI = [
  { id: 'notizie', nome: 'Notizie', vista: 'home' },
  { id: 'meteo', nome: 'Meteo', vista: 'oggi' },
  { id: 'farmacie', nome: 'Farmacie', vista: 'farmacie' },
  { id: 'rifiuti', nome: 'Rifiuti', vista: 'rifiuti' }
];

const simbolo = (id, classe) => h('span', { class: `menu-simbolo ${classe}`, style: `--colore: var(--c-${id})`, 'aria-hidden': 'true' }, icona(ICONE_MENU[id]));

/** "Lunedì 21 dicembre" (data di oggi in Italia). */
function dataDiOggi(quando) {
  const t = dataEstesa(oggiIso(quando));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Le righe di "Oggi ad Aprilia": [{ id, etichetta, testo, voce, vista }]. */
export function righeOggi(ctx, quando = new Date()) {
  const righe = [];
  const m = ctx.meteo;
  if (meteoValido(m, quando.getTime())) {
    const { testo } = descrizioneMeteo(m.adesso.codice, m.adesso.giorno);
    const oggi = m.giorni?.find((g) => g.data === oggiIso(quando));
    righe.push({ id: 'meteo', etichetta: 'Meteo', testo: `${m.adesso.temp}° · ${testo}`, sotto: oggi && `max ${oggi.max}° · min ${oggi.min}°`, voce: frasePerLettore(m), vista: 'oggi' });
  }
  const turni = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando).ora;
  if (turni.length) {
    const nomi = turni.map((t) => t.f?.nome ?? t.nome);
    righe.push({ id: 'farmacie', etichetta: 'Farmacia di turno', testo: nomi.join(' · '), voce: `Farmacia di turno: ${nomi.join(', ')}`, vista: 'farmacie' });
  }
  const zona = ctx.impostazioni.zonaRifiuti;
  if (!zona) righe.push({ id: 'rifiuti', etichetta: 'Raccolta rifiuti', testo: 'Scegli la tua zona', voce: 'Raccolta rifiuti: scegli la tua zona', vista: 'rifiuti' });
  else if (rifiutiValidi(ctx.rifiuti)) {
    const r = riassuntoMenu(ctx.rifiuti, zona, oggiIso(quando));
    if (r) righe.push({ id: 'rifiuti', etichetta: `Rifiuti · Zona ${zona}`, testo: r.testo, voce: `Rifiuti, zona ${zona}. ${r.voce}`, vista: 'rifiuti' });
  }
  const oggi = oggiIso(quando);
  const n = (ctx.dati.storie ?? []).filter((s) => s.localita !== 'altro' && s.data && oggiIso(new Date(s.data)) === oggi).length;
  if (ctx.dati.storie?.length) righe.push({ id: 'notizie', etichetta: 'Notizie', testo: n === 0 ? 'Leggi le ultime notizie' : n === 1 ? '1 notizia di oggi' : `${n} notizie di oggi`, voce: `Notizie: ${n === 0 ? 'leggi le ultime' : n === 1 ? 'una notizia di oggi' : `${n} notizie di oggi`}`, vista: 'home' });
  return righe;
}

export function vistaMenu(ctx) {
  ctx.testaFarmacie([h('span', { class: 'menu-data' }, dataDiOggi(new Date()))]);
  const righe = righeOggi(ctx);
  return [
    h('nav', { class: 'menu-icone', 'aria-label': 'Sezioni' }, ...SEZIONI.map((s) => h('button', { type: 'button', class: 'menu-icona', 'data-vista': s.vista, onclick: () => ctx.vai(s.vista) }, simbolo(s.id, 'simb-grande'), h('span', {}, s.nome)))),
    righe.length > 0 && h('section', { class: 'menu-oggi', 'aria-label': 'Oggi ad Aprilia' },
      h('h2', {}, 'OGGI AD APRILIA'),
      ...righe.map((r) => h('button', { type: 'button', class: 'menu-riga', 'aria-label': r.voce, onclick: () => ctx.vai(r.vista) },
        simbolo(r.id, 'simb-piccolo'),
        h('span', { class: 'menu-riga-testi', 'aria-hidden': 'true' }, h('span', { class: 'menu-et' }, r.etichetta), h('strong', {}, r.testo), r.sotto && h('span', { class: 'menu-sotto' }, r.sotto)),
        h('span', { class: 'rif-vai', 'aria-hidden': 'true' }, '›'))))
  ].filter(Boolean);
}
