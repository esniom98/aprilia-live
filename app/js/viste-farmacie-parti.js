// Pezzi della pagina Farmacie usati da elenco, calendario e mappa: simboli, tasti, fogli che salgono dal basso
// (scheda di una farmacia e scelta del servizio) e condivisione.
import { h } from './dom.js';
import { statoFarmacia, linkChiama, linkMappa, numeroLeggibile, prossimoTurno, giornoFarmacia, oggiAprilia, spostaGiorni, daIso, nomeGiorno, SERVIZI, serviziDi, conServizio, messaggioTurno, dataParole, turniDelGiorno, eFestivo, nomeFesta } from './farmacie.js';
import { daiPdf, nomeMese, settimaneDelMese } from './pdf-turni.js';
import { apriFoglio, apriAnteprima, chiudiFoglio } from './anteprima.js';
import { condividiTesto } from './condividi.js';
import { INDIRIZZO_APP } from './config.js';

const SVG = 'http://www.w3.org/2000/svg';
function disegno(viewBox, percorso, classe) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); if (classe) s.setAttribute('class', classe);
  const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', percorso); s.append(p);
  return s;
}
// Croce verde con il bastone e il serpente di Asclepio: il simbolo delle farmacie.
export function croceFarmacia(classe = 'croce') {
  const s = disegno('0 0 24 24', 'M9 1.5h6V9h7.5v6H15v7.5H9V15H1.5V9H9z', classe);
  const el = (nome, attr) => { const e = document.createElementNS(SVG, nome); for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v); return e; };
  const bianco = { stroke: '#fff', fill: 'none', 'stroke-linecap': 'round' };
  s.append(el('path', { ...bianco, d: 'M12 4.2v15.6', 'stroke-width': '1.5' }),
    el('path', { ...bianco, d: 'M12 7c3.4 0 3.4 3.1 0 3.1s-3.4 3.1 0 3.1 3.4 3.1 0 3.1', 'stroke-width': '1.4' }),
    el('circle', { cx: '12', cy: '4.6', r: '1.1', fill: '#fff' }));
  return s;
}
export const telefono = () => disegno('0 0 24 24', 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.250.2 2.450.6 3.600a1 1 0 0 1-.25 1z');
export const posizione = () => disegno('0 0 24 24', 'M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 9.500A2.500 2.500 0 1 1 12 6.500a2.500 2.500 0 0 1 0 5z');
export const lente = () => disegno('0 0 24 24', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5');
export const imbuto = () => disegno('0 0 24 24', 'M4 6h16M7 12h10M10 18h4', 'imbuto');

export async function condividiMessaggio(ctx, messaggio) {
  const esito = await condividiTesto(messaggio);
  if (esito === 'copiata') ctx.avvisa('Messaggio copiato: incollalo dove vuoi.');
  if (esito === 'errore') ctx.avvisa('Non riesco a condividere da questo dispositivo.');
}

/** I due tondi verde (chiama) e blu (indicazioni). */
export function tondi(f) {
  const chiama = linkChiama(f), mappa = linkMappa(f);
  return (chiama || mappa) && h('div', { class: 'farmacia-azioni' },
    chiama && h('a', { class: 'tondo chiama', href: chiama, 'aria-label': `Chiama ${f.nome}` }, telefono()),
    mappa && h('a', { class: 'tondo mappa', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': `Indicazioni stradali per ${f.nome}` }, posizione()));
}

/** La scelta del servizio (tasto filtro). */
export function apriServizi(ctx, stato, dati) {
  const tessera = (s) => h('button', { type: 'button', class: 'serv-tessera', 'aria-pressed': String(stato.servizio === s.id), onclick: () => { chiudiFoglio(); stato.servizio = stato.servizio === s.id ? null : s.id; ctx.ridisegna(); document.getElementById('contenuto').scrollTop = 0; } },
    h('span', { class: 'serv-simbolo', 'aria-hidden': 'true' }, s.simbolo), h('strong', {}, s.nome), h('small', {}, `${conServizio(dati.farmacie, s.id).length} farmacie`));
  apriFoglio('Cosa ti serve?', h('h3', {}, 'Cosa ti serve?'), h('div', { class: 'serv-griglia' }, ...SERVIZI.map(tessera)),
    h('p', { class: 'nota' }, 'Servizi indicati su farmaciediturno.org: prima di andare, chiama per prenotare.'));
}

/** La scheda di una farmacia: stato, tasti, prossimo turno, settimana, servizi. */
export function apriScheda(ctx, f, dati) {
  const quando = new Date(), oggi = oggiAprilia(quando), stato = statoFarmacia(f, quando, dati);
  const chiama = linkChiama(f), mappa = linkMappa(f);
  const mia = ctx.impostazioni.miaFarmacia === f.id;
  const stella = h('button', { type: 'button', class: 'scheda-stella', 'aria-pressed': String(mia), 'aria-label': mia ? 'Togli dalla mia farmacia' : 'Segna come la mia farmacia',
    onclick: () => { ctx.cambiaImpostazioni({ miaFarmacia: mia ? null : f.id }); apriScheda(ctx, f, dati); } }, mia ? '★' : '☆');
  const prossimo = prossimoTurno(ctx.calendario, ctx.turno, f, oggi, dati.farmacie);
  const contesto = { dati, calendario: ctx.calendario, turno: ctx.turno, elenco: dati.farmacie, quando };
  const giorni = Array.from({ length: 7 }, (_, i) => { const iso = spostaGiorni(oggi, i); return { iso, ...giornoFarmacia(f, iso, contesto) }; });
  const orari = h('p', { class: 'scheda-orari', 'aria-live': 'polite' });
  const bottoni = giorni.map((g, i) => h('button', { type: 'button', class: `sett-giorno ${g.stato}`, 'aria-pressed': 'false', 'aria-label': `${dataParole(g.iso)}: ${g.orari}`, onclick: () => scegli(i) },
    h('span', {}, nomeGiorno(g.iso).slice(0, 3)), h('strong', {}, String(daIso(g.iso).d)), h('small', {}, g.stato === '?' ? '—' : g.stato)));
  const scegli = (i) => {
    bottoni.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    orari.replaceChildren(h('strong', {}, i ? `${nomeGiorno(giorni[i].iso).replace(/^./, (c) => c.toUpperCase())}: ` : 'Oggi: '), giorni[i].orari);
  };
  scegli(0);
  const gruppi = SERVIZI.map((s) => serviziDi(f, s.id)).flat();
  apriFoglio(f.nome,
    h('div', { class: 'scheda-testa' }, h('div', {}, h('h2', {}, f.nome), h('p', {}, [f.indirizzo ?? f.localita, chiama && numeroLeggibile(f.telefono)].filter(Boolean).join(' · '))), stella),
    h('div', { class: `scheda-stato ${stato?.tipo === 'aperta' ? 'si' : 'no'}` }, h('strong', {}, stato?.testo ?? 'Orari da controllare'), stato?.conferma && h('span', {}, 'Fonti non concordi: chiama per conferma')),
    h('div', { class: 'scheda-tasti' },
      chiama && h('a', { class: 'scheda-tasto chiama', href: chiama }, 'Chiama'),
      mappa && h('a', { class: 'scheda-tasto mappa', href: mappa, target: '_blank', rel: 'noopener' }, 'Portami lì'),
      h('button', { type: 'button', class: 'scheda-tasto', onclick: () => condividiMessaggio(ctx, messaggioFarmacia(f)) }, 'Condividi')),
    prossimo && h('button', { type: 'button', class: 'scheda-turno', onclick: () => { chiudiFoglio(); ctx.apriCalendario(prossimo); } },
      h('span', {}, h('small', {}, 'PROSSIMO TURNO'), h('strong', {}, prossimo === oggi ? 'Oggi, anche la notte' : `${dataParole(prossimo).replace(/^./, (c) => c.toUpperCase())}, anche la notte`)), h('b', { 'aria-hidden': 'true' }, '›')),
    h('h3', {}, 'Questa settimana'), h('div', { class: 'sett' }, ...bottoni), orari,
    gruppi.length > 0 && h('h3', {}, 'Servizi'),
    gruppi.length > 0 && h('div', { class: 'scheda-servizi' }, ...[...new Set(gruppi)].map((s) => h('span', {}, s.replace(/^./, (c) => c.toUpperCase())))),
    gruppi.length > 0 && h('p', { class: 'nota' }, 'Da farmaciediturno.org: chiama per prenotare.'),
    h('button', { type: 'button', class: 'nota-link', onclick: () => { chiudiFoglio(); ctx.vai('contatti'); } }, 'Segnala un errore'));
}

/** L'anteprima dei turni del mese: lo stesso foglio del PDF, ma grande da leggere sul telefono. Da qui si chiama e si scarica. */
export function apriMese(ctx, dati, giorno) {
  const oggi = oggiAprilia(), titolo = nomeMese(giorno).replace(/^./, (c) => c.toUpperCase());
  const riga = (iso) => {
    const l = turniDelGiorno(ctx.calendario, ctx.turno, iso, dati.farmacie), festa = eFestivo(daIso(iso));
    return h('li', { class: `${festa ? 'festa' : ''}${iso === oggi ? ' oggi' : ''}${iso < oggi ? ' passato' : ''}` },
      h('span', { class: 'ant-data' }, h('small', {}, nomeGiorno(iso).slice(0, 3)), h('strong', {}, String(daIso(iso).d))),
      h('span', { class: 'ant-testo' }, (nomeFesta(iso) || iso === oggi) && h('em', {}, [iso === oggi && 'Oggi', nomeFesta(iso)].filter(Boolean).join(' · ')),
        ...(l.length ? l.flatMap((f) => [h('strong', {}, f.nome.replace(/ \(.*\)/, '')), h('small', {}, f.indirizzo ?? f.localita)]) : [h('small', {}, 'Turno non ancora pubblicato')])),
      ...l.filter(linkChiama).map((f) => h('a', { class: 'ant-chiama', href: linkChiama(f), 'aria-label': `Chiama ${f.nome}` }, telefono())));
  };
  apriAnteprima({ sopra: 'Farmacie di turno ad Aprilia', titolo, settimane: settimaneDelMese(giorno).map((s) => s.map(riga)), avviso: 'Possono esserci errori: telefona sempre prima di andare.',
    dai: () => daiPdf(giorno, { calendario: ctx.calendario, turno: ctx.turno, elenco: dati.farmacie }) });
}

const messaggioFarmacia = (f) => ({ title: f.nome, text: [`💊 ${f.nome}`, f.indirizzo ?? f.localita, linkChiama(f) && `📞 ${numeroLeggibile(f.telefono)}`, linkMappa(f), '', `${INDIRIZZO_APP}farmacie`].filter((r) => r != null && r !== false).join('\n') });

/** "Condividi" del riquadro di turno: chi è di turno oggi. */
export function condividiTurno(ctx, farmacie, iso = oggiAprilia()) {
  return condividiMessaggio(ctx, messaggioTurno(farmacie, iso, INDIRIZZO_APP));
}
