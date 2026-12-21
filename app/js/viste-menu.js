// Menù iniziale: una scheda per sezione (Notizie, Meteo, Farmacie, Rifiuti), ognuna con le informazioni del giorno dentro.
// Meglio niente che un dato sbagliato: un dettaglio compare solo se ha dati veri e recenti; senza dati la scheda resta, con una frase semplice.
import { h, icona } from './dom.js';
import { descrizioneMeteo, meteoValido, frasePerLettore } from './meteo.js';
import { turniAdesso, linkChiama, linkMappa, orarioTurno } from './farmacie.js';
import { croceFarmacia } from './viste-farmacie.js';
import { rifiutiValidi, oggiIso, piuGiorni, tipoDelGiorno, NOMI, dataEstesa } from './rifiuti.js';
import { BIDONE, tessera } from './viste-rifiuti.js';
import { tempoFa } from './logica.js';
import { CANDELA } from './viste-necrologi.js';
import { necrologiValidi, riassuntoNecrologi } from './necrologi.js';

const ICONE_MENU = {
  notizie: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
  rifiuti: BIDONE,
  necrologi: CANDELA
};

// Il simbolo di ogni sezione: colore proprio (--c-<id> in stile.css). Farmacie ha la croce con il bastone, Meteo il tempo di adesso.
function simbolo(id, meteoSimbolo) {
  const s = h('span', { class: `menu-simbolo${id === 'meteo' ? ' emoji' : ''}`, style: `--colore: var(--c-${id})`, 'aria-hidden': 'true' });
  if (id === 'meteo') s.append(meteoSimbolo ?? '🌡️');
  else s.append(id === 'farmacie' ? croceFarmacia() : icona(ICONE_MENU[id]));
  return s;
}

/** "Lunedì 21 dicembre" (data di oggi in Italia). */
function dataDiOggi(quando) {
  const t = dataEstesa(oggiIso(quando));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Le cinque schede: { id, nome, vista, simbolo, righe: [nodi], voce (per il lettore di schermo), azioni: [nodi] }. */
export function schedeMenu(ctx, quando = new Date()) {
  const riga = (testo, classe = '') => h('span', { class: classe }, testo);

  // Notizie: quante di oggi, la più importante e la fonte
  const storie = (ctx.dati.storie ?? []).filter((s) => s.localita !== 'altro');
  const oggi = oggiIso(quando);
  const n = storie.filter((s) => s.data && oggiIso(new Date(s.data)) === oggi).length;
  const top = storie[0];
  const notizie = { id: 'notizie', nome: 'Notizie', vista: 'home', righe: [], azioni: [] };
  const contaTesto = n === 0 ? 'Leggi le ultime notizie' : n === 1 ? '1 notizia di oggi' : `${n} notizie di oggi`;
  notizie.righe.push(h('strong', {}, storie.length ? contaTesto : 'Le notizie di Aprilia'));
  if (top?.titolo) {
    notizie.righe.push(riga(top.titolo.replace(/^Aprilia\s*[-–]\s*/i, ''), 'evid clamp'));
    notizie.righe.push(riga([top.fonte, top.data && tempoFa(top.data, quando.getTime())].filter(Boolean).join(' · ')));
  }
  notizie.voce = storie.length ? `${contaTesto}.${top?.titolo ? ` La più importante: ${top.titolo}.` : ''}` : 'Le notizie di Aprilia';

  // Meteo: gradi e tempo di adesso, massima e minima, pioggia, vento, tramonto
  const meteo = { id: 'meteo', nome: 'Meteo', vista: 'oggi', righe: [], azioni: [] };
  const m = ctx.meteo;
  if (meteoValido(m, quando.getTime())) {
    const d = descrizioneMeteo(m.adesso.codice, m.adesso.giorno);
    const g = m.giorni?.find((x) => x.data === oggi);
    meteo.simbolo = d.simbolo;
    meteo.righe.push(h('strong', {}, `${m.adesso.temp}° · ${d.testo}`));
    if (g) meteo.righe.push(riga(`max ${g.max}° · min ${g.min}°`));
    const dettagli = [];
    if (g && typeof g.pioggia === 'number') dettagli.push(['Pioggia', `${g.pioggia}%`]);
    if (typeof m.adesso.vento === 'number') dettagli.push(['Vento', `${m.adesso.vento} km/h`]);
    if (g?.tramonto) dettagli.push(['Tramonto', g.tramonto]);
    if (dettagli.length) meteo.righe.push(h('span', { class: 'menu-dettagli' }, ...dettagli.map(([e, v]) => h('span', {}, `${e} `, h('b', {}, v)))));
    meteo.voce = frasePerLettore(m);
  } else {
    meteo.righe.push(h('strong', {}, 'Previsioni di Aprilia'));
    meteo.voce = 'Meteo: previsioni di Aprilia';
  }

  // Farmacie: la farmacia di turno, l'orario, quella di domani, chiama e mappa solo se sicuri
  const farmacie = { id: 'farmacie', nome: 'Farmacie', vista: 'farmacie', righe: [], azioni: [] };
  const t = turniAdesso(ctx.turno, ctx.farmacie?.farmacie ?? [], quando);
  const f0 = t.ora[0];
  if (f0) {
    const nome = f0.f?.nome ?? f0.nome;
    farmacie.righe.push(riga(t.titolo ? t.titolo.charAt(0) + t.titolo.slice(1).toLowerCase() : 'Di turno', 'et'));
    farmacie.righe.push(h('strong', {}, t.ora.map((x) => x.f?.nome ?? x.nome).join(' · ')));
    if (f0.f?.indirizzo && t.ora.length === 1) farmacie.righe.push(riga(f0.f.indirizzo));
    const orario = orarioTurno(f0.turno);
    if (orario && t.ora.length === 1) farmacie.righe.push(riga(orario.charAt(0).toUpperCase() + orario.slice(1)));
    if (t.domani[0]) farmacie.righe.push(riga(`${t.etichettaDomani === 'Oggi' ? 'Oggi' : 'Domani'}: ${t.domani.map((x) => x.f?.nome ?? x.nome).join(' · ')}`));
    if (t.ora.length === 1 && f0.f) {
      const tel = linkChiama(f0.f), mappa = linkMappa(f0.f);
      if (tel) farmacie.azioni.push(h('a', { class: 'menu-az', href: tel, 'aria-label': `Chiama ${nome}` }, 'Chiama'));
      if (mappa) farmacie.azioni.push(h('button', { type: 'button', class: 'menu-az', 'aria-label': `Mappa: ${nome}`, onclick: () => ctx.apri({ link: mappa }) }, 'Mappa'));
    }
    farmacie.voce = `Farmacia di turno: ${t.ora.map((x) => x.f?.nome ?? x.nome).join(', ')}`;
  } else {
    farmacie.righe.push(h('strong', {}, 'Orari e farmacia di turno'));
    farmacie.voce = 'Farmacie: orari e farmacia di turno';
  }

  // Rifiuti: oggi e domani nella zona scelta; senza zona un invito a sceglierla
  const zona = ctx.impostazioni.zonaRifiuti;
  const rifiuti = { id: 'rifiuti', nome: zona ? `Rifiuti · Zona ${zona}` : 'Rifiuti', vista: 'rifiuti', righe: [], azioni: [] };
  const voci = [];
  if (zona && rifiutiValidi(ctx.rifiuti)) {
    for (const [quandoTesto, data] of [['Oggi', oggi], ['Domani', piuGiorni(oggi, 1)]]) {
      const tp = tipoDelGiorno(ctx.rifiuti, zona, data);
      if (tp == null) continue;
      const nome = tp === '-' ? 'Nessuna raccolta' : NOMI[tp];
      rifiuti.righe.push(h('span', { class: `menu-rif${tp === '-' ? ' niente' : ''}` }, tessera(tp), h('span', { class: 'quando' }, quandoTesto), h('strong', {}, nome)));
      voci.push(`${quandoTesto.toLowerCase()} ${tp === '-' ? 'nessuna raccolta' : NOMI[tp].toLowerCase()}`);
    }
  }
  if (!rifiuti.righe.length) rifiuti.righe.push(h('strong', {}, zona ? 'Giorni di raccolta' : 'Scegli la tua zona'));
  rifiuti.voce = voci.length ? `Rifiuti, zona ${zona}: ${voci.join(', ')}` : zona ? 'Rifiuti: giorni di raccolta' : 'Rifiuti: scegli la tua zona';

  // Necrologi: solo quante esequie ci sono (niente nomi nel menù); senza dati, un invito semplice
  const necrologi = { id: 'necrologi', nome: 'Necrologi', vista: 'necrologi', righe: [], azioni: [] };
  const r = necrologiValidi(ctx.necrologi) ? riassuntoNecrologi(ctx.necrologi, oggi) : null;
  if (r && r.totale > 0) {
    const frase = r.oggi > 0 ? (r.oggi === 1 ? '1 esequie oggi' : `${r.oggi} esequie oggi`) : r.prossime > 0 ? (r.prossime === 1 ? '1 esequie nei prossimi giorni' : `${r.prossime} esequie nei prossimi giorni`) : 'Annunci degli ultimi giorni';
    necrologi.righe.push(h('strong', {}, frase));
    necrologi.righe.push(riga(r.oggi > 0 || r.prossime > 0 ? 'Vedi giorno, ora e luogo' : `${r.totale} ${r.totale === 1 ? 'annuncio recente' : 'annunci recenti'}`));
    necrologi.voce = `Necrologi: ${frase}`;
  } else {
    necrologi.righe.push(h('strong', {}, 'Annunci e esequie'));
    necrologi.voce = 'Necrologi: annunci e esequie';
  }

  return [notizie, meteo, farmacie, rifiuti, necrologi];
}

export function vistaMenu(ctx) {
  ctx.testaFarmacie([h('span', { class: 'menu-data' }, dataDiOggi(new Date()))]);
  return [h('div', { class: 'menu-schede' }, ...schedeMenu(ctx).map((s) => h('div', { class: 'menu-scheda', style: `--colore: var(--c-${s.id})` },
    h('button', { type: 'button', class: 'menu-scheda-main', 'data-vista': s.vista, 'aria-label': `${s.nome}. ${s.voce}`, onclick: () => ctx.vai(s.vista) },
      h('span', { class: 'menu-testa', 'aria-hidden': 'true' }, simbolo(s.id, s.simbolo), h('b', {}, s.nome), h('span', { class: 'rif-vai' }, '›')),
      h('span', { class: 'menu-corpo', 'aria-hidden': 'true' }, ...s.righe)),
    s.azioni.length > 0 && h('div', { class: 'menu-azioni' }, ...s.azioni))))];
}
