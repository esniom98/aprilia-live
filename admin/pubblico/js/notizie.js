// Notizie: categoria, in evidenza, nascosta, separare e unire. Le unioni stanno in unire.js.
import { h, icona, testa, scelte, campo, menu, levetta, tasto } from './pezzi.js';
import { FILTRI, legami } from './conti.js';
import { salva } from './dati.js';
import { fonti, spunta, proposte, barraScelte, conferma } from './unire.js';
import { titoloLeggibile, tempoFa, urlSicuro } from './app/logica.js';

const PRESTO = 'Nell\'app arriva tra pochi minuti';
const semplice = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const vuota = () => h('span', { class: 'senza-foto' });
const foto = (n, grande) => (urlSicuro(n.immagine) ? h('img', { src: urlSicuro(n.immagine), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => (grande ? e.target.remove() : e.target.replaceWith(vuota())) }) : vuota());

export function notizie(ctx) {
  const { notizie: tutte, dati, pagina } = ctx, scelgo = ctx.unione;
  const filtro = pagina.parte === 'unire' || Object.hasOwn(FILTRI, pagina.parte ?? '') ? pagina.parte : 'top';
  const nomi = dati.notizie.categorie.nomi, ordine = dati.notizie.categorie.ordine;
  const nomeCategoria = (n) => nomi[n.scelta.categoria ?? n.categoria];
  if (scelgo?.conferma) { const passo = conferma(ctx); if (passo) return [testa('Diventano una sola', 'Scegli il titolo che si legge nell\'app'), ...passo]; }
  const schede = scelte([...Object.entries(FILTRI).flatMap(([k, [nome, f]]) => {
    const n = tutte.filter(f).length, voce = [k, ['dubbie', 'nascoste', 'evidenza'].includes(k) ? `${nome} · ${n}` : nome];
    return k === 'dubbie' ? [['unire', `Da unire · ${ctx.gruppi.length}`], voce] : k === 'evidenza' && !n && filtro !== k ? [] : [voce]; // "In evidenza" solo se ce n'è
  })], filtro, (k) => { ctx.cercaNotizie = ''; ctx.notizia = null; location.hash = `notizie/${k}`; }, 'Quali notizie');
  const scegli = (ids = []) => { ctx.unione = { ids: new Set(ids) }; if (pagina.parte === 'tutte') ctx.ridisegna(); else location.hash = 'notizie/tutte'; };
  const daScegliere = tasto('Scegli da unire', () => scegli(), { leggero: true });
  if (filtro === 'unire' && !scelgo) return [testa('Notizie', [], daScegliere), schede, proposte(ctx)];

  const elenco = h('div', { class: `scheda elenco${scelgo ? ' da-spuntare' : ''}` }), dettaglio = h('aside', { class: 'scheda dettaglio modulo', 'aria-label': 'Notizia scelta' });
  const visibili = () => { const q = semplice(ctx.cercaNotizie ?? '').trim(); return tutte.filter(q ? (n) => semplice(`${n.titolo} ${n.fonte} ${n.altreFonti.map((f) => f.fonte).join(' ')}`).includes(q) && !(scelgo && n.scelta.nascondi) : scelgo ? FILTRI.tutte[1] : FILTRI[filtro][1]); };

  const sotto = (n) => [fonti(n), tempoFa(n.data), n.scelta.evidenza && 'in evidenza', n.scelta.nascondi && 'nascosta', n.attesa && 'modifica in arrivo nell\'app'].filter(Boolean).join(' · ');
  const testi = (n) => h('span', { class: 'testi' }, h('b', {}, titoloLeggibile(n)), h('small', {}, sotto(n)));

  // Un tocco e la modifica parte: quello che non si tocca resta com'è
  const cambia = (n, valori, fatto) => manda('notizia', { ids: n.ids.slice(0, 40), categoria: n.scelta.categoria, evidenza: n.scelta.evidenza, nascondi: n.scelta.nascondi, ...valori, nome: titoloLeggibile(n) }, fatto);
  const rapidi = (n) => h('div', { class: 'rapidi' },
    h('label', { class: 'rapido' }, icona('etichetta'), menu([['sola', n.scelta.categoria ? 'Falla scegliere al programma' : nomi[n.categoria]], ...ordine.filter((c) => n.scelta.categoria || c !== n.categoria).map((c) => [c, nomi[c]])], n.scelta.categoria ?? 'sola', { 'aria-label': `Categoria di ${titoloLeggibile(n)}`, onchange: (e) => cambia(n, { categoria: e.target.value === 'sola' ? null : e.target.value }, e.target.value === 'sola' ? 'La categoria la sceglie il programma' : `Spostata in ${nomi[e.target.value]}`) })),
    h('button', { type: 'button', class: 'rapido', 'aria-pressed': String(n.scelta.evidenza), onclick: () => cambia(n, { evidenza: !n.scelta.evidenza }, n.scelta.evidenza ? 'Tolta dall\'evidenza' : 'Messa in evidenza') }, icona('stella'), 'Evidenza'),
    h('button', { type: 'button', class: 'rapido', onclick: () => cambia(n, { nascondi: !n.scelta.nascondi }, n.scelta.nascondi ? 'Di nuovo nell\'app' : 'Nascosta') }, icona('occhio'), n.scelta.nascondi ? 'Mostra' : 'Nascondi'));
  const voce = (n) => h('div', { class: 'voce', 'data-scelta': String(n.id === ctx.notizia) },
    h('button', { type: 'button', class: 'riga notizia', 'aria-current': String(n.id === ctx.notizia), onclick: () => { ctx.notizia = n.id; disegna(); dettaglio.classList.add('aperto'); dettaglio.scrollTop = 0; } }, foto(n), testi(n)), rapidi(n));
  const daSpuntare = (n) => { const si = scelgo.ids.has(n.id); return h('button', { type: 'button', class: 'riga notizia', role: 'checkbox', 'aria-checked': String(si), onclick: () => { if (si) scelgo.ids.delete(n.id); else scelgo.ids.add(n.id); disegna(); } }, spunta(si), testi(n)); };

  const disegna = () => {
    // mentre si spunta, quelle scelte restano in cima anche se non c'entrano con la ricerca
    const trovate = visibili(), voci = scelgo ? [...tutte.filter((n) => scelgo.ids.has(n.id)), ...trovate.filter((n) => !scelgo.ids.has(n.id))] : trovate;
    if (!scelgo && !voci.some((n) => n.id === ctx.notizia)) ctx.notizia = voci[0]?.id;
    elenco.replaceChildren(...(voci.length ? voci.map(scelgo ? daSpuntare : voce) : [h('p', { class: 'vuoto' }, ctx.cercaNotizie ? 'Nessuna notizia con queste parole.' : filtro === 'dubbie' ? 'Nessuna notizia da controllare.' : 'Qui non c\'è ancora niente.')]));
    if (scelgo) { document.querySelector('.barra-scelte')?.replaceWith(barraScelte(ctx)); return; }
    const scelta = voci.find((n) => n.id === ctx.notizia);
    dettaglio.hidden = !scelta;
    if (scelta) dettaglio.replaceChildren(...aperta(scelta));
  };

  const manda = async (operazione, valori, fatto) => { [elenco, dettaglio].forEach((x) => x.querySelectorAll('button, select').forEach((b) => { b.disabled = true; })); await salva(operazione, valori, `${fatto}. ${PRESTO}`, ctx.ridisegna); ctx.ridisegna(); };

  function aperta(n) {
    const v = { categoria: n.scelta.categoria ?? 'sola', evidenza: n.scelta.evidenza, nascondi: n.scelta.nascondi };
    const categorie = menu([['sola', n.scelta.categoria ? 'Falla scegliere al programma' : `Scelta da sola: ${nomi[n.categoria]}`], ...dati.notizie.categorie.ordine.map((c) => [c, nomi[c]])], v.categoria, { onchange: (e) => { v.categoria = e.target.value; } });
    const leva = (nome, segno, chiave, alContrario) => { const l = levetta(nome, v[chiave] !== alContrario, () => { v[chiave] = !v[chiave]; l.setAttribute('aria-checked', String(v[chiave] !== alContrario)); }); return h('div', { class: 'con-levetta' }, icona(segno), h('span', {}, nome), l); };
    const id = (f) => dati.archivio.articoli.find((a) => a.link === f.link)?.id;
    const chiudi = () => dettaglio.classList.remove('aperto');
    return [
      tasto('Torna all\'elenco', chiudi, { leggero: true, class: 'tasto leggero chiudi' }),
      urlSicuro(n.immagine) && foto(n, true),
      h('div', {}, h('h2', {}, titoloLeggibile(n)), h('a', { class: 'sotto', href: urlSicuro(n.link), target: '_blank', rel: 'noopener noreferrer' }, `Leggi su ${n.fonte} ↗`)),
      campo('Categoria', categorie, n.dubbia && h('small', { class: 'nota' }, `Incerta: poteva essere ${nomi[n.dubbia.scartata] ?? 'un\'altra'}`)),
      leva('Metti in evidenza', 'stella', 'evidenza', false), leva('Mostra nell\'app', 'occhio', 'nascondi', true),
      h('div', { class: 'file' }, tasto('Salva', () => cambia(n, { categoria: v.categoria === 'sola' ? null : v.categoria, evidenza: v.evidenza, nascondi: v.nascondi }, 'Salvato')), tasto('Annulla', () => { chiudi(); disegna(); }, { leggero: true })),
      !n.scelta.nascondi && h('div', {}, h('b', {}, n.altreFonti.length ? `Stessa storia, ${n.altreFonti.length + 1} fonti` : 'Una sola fonte'),
        n.altreFonti.map((f) => h('div', { class: 'fonte' }, h('span', { title: f.titolo }, f.fonte), id(f) && h('button', { type: 'button', class: 'testo-tasto', 'aria-label': `Separa ${f.fonte}`, onclick: () => manda('separa', { id: id(f), resto: n.id, nome: f.titolo }, `${f.fonte} ora sta da sola`) }, 'Separa'))),
        h('button', { type: 'button', class: 'testo-tasto', onclick: () => scegli([n.id]) }, 'Unisci ad altre notizie'),
        n.scelta.aMano && h('div', {}, h('button', { type: 'button', class: 'testo-tasto', onclick: () => manda('annullaUnione', { ids: collegati(n), nome: titoloLeggibile(n) }, 'Tornata com\'era') }, 'Annulla le unioni e separazioni a mano')))
    ].filter(Boolean);
  }
  // anche le notizie unite a questa che l'app non ha ancora messo insieme
  const collegati = (n) => [...new Set([...n.ids, ...Object.entries(dati.correzioni.notizie).filter(([, c]) => legami(c).some((x) => n.ids.includes(x))).map(([id]) => id)])];

  disegna();
  const cerca = h('input', { type: 'search', class: 'cerca', placeholder: 'Cerca per titolo o fonte', 'aria-label': 'Cerca per titolo o fonte', value: ctx.cercaNotizie ?? '', oninput: (e) => { ctx.cercaNotizie = e.target.value; disegna(); } });
  if (scelgo) return [testa('Scegli le notizie', 'Spunta quelle che raccontano lo stesso fatto', cerca), elenco, barraScelte(ctx)];
  return [testa('Notizie', [], daScegliere, cerca), schede, h('div', { class: 'notizie' }, elenco, dettaglio)];
}
