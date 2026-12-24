// Notizie: categoria, in evidenza, nascosta, separare e unire.
import { h, icona, testa, scelte, campo, menu, levetta, tasto, avviso } from './pezzi.js';
import { FILTRI } from './conti.js';
import { salva } from './dati.js';
import { titoloLeggibile, tempoFa, urlSicuro } from './app/logica.js';

const PRESTO = 'Nell\'app arriva tra pochi minuti';
const semplice = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fonti = (n) => (n.altreFonti.length ? `${n.fonte} +${n.altreFonti.length}` : n.fonte);
const vuota = () => h('span', { class: 'senza-foto' });
const foto = (n, grande) => (urlSicuro(n.immagine) ? h('img', { src: urlSicuro(n.immagine), alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => (grande ? e.target.remove() : e.target.replaceWith(vuota())) }) : vuota());

export function notizie(ctx) {
  const { notizie: tutte, dati, pagina } = ctx;
  const filtro = Object.hasOwn(FILTRI, pagina.parte ?? '') ? pagina.parte : 'top';
  const nomi = dati.notizie.categorie.nomi;
  const nomeCategoria = (n) => nomi[n.scelta.categoria ?? n.categoria];
  const elenco = h('div', { class: 'scheda elenco' }), dettaglio = h('aside', { class: 'scheda dettaglio modulo', 'aria-label': 'Notizia scelta' });
  const visibili = () => { const q = semplice(ctx.cercaNotizie ?? '').trim(); return tutte.filter(q ? (n) => semplice(`${n.titolo} ${n.fonte} ${n.altreFonti.map((f) => f.fonte).join(' ')}`).includes(q) : FILTRI[filtro][1]); };

  const disegna = () => {
    const voci = visibili();
    if (!voci.some((n) => n.id === ctx.notizia)) ctx.notizia = voci[0]?.id;
    elenco.replaceChildren(...(voci.length ? voci.map((n) => h('button', { type: 'button', class: 'riga notizia', 'aria-current': String(n.id === ctx.notizia), onclick: () => { ctx.notizia = n.id; disegna(); dettaglio.classList.add('aperto'); dettaglio.scrollTop = 0; } },
      foto(n), h('span', { class: 'testi' }, h('b', {}, titoloLeggibile(n)), h('small', {}, [fonti(n), tempoFa(n.data), n.scelta.evidenza && 'in evidenza', n.scelta.nascondi && 'nascosta', n.attesa && 'modifica in arrivo nell\'app'].filter(Boolean).join(' · '))),
      h('span', { class: 'etichetta' }, nomeCategoria(n)))) : [h('p', { class: 'vuoto' }, ctx.cercaNotizie ? 'Nessuna notizia con queste parole.' : filtro === 'dubbie' ? 'Nessuna notizia da controllare.' : 'Qui non c\'è ancora niente.')]));
    const scelta = voci.find((n) => n.id === ctx.notizia);
    dettaglio.hidden = !scelta;
    if (scelta) dettaglio.replaceChildren(...aperta(scelta));
  };

  const manda = async (operazione, valori, fatto) => { dettaglio.querySelectorAll('button').forEach((b) => { b.disabled = true; }); await salva(operazione, valori, `${fatto}. ${PRESTO}`); ctx.ridisegna(); };

  function aperta(n) {
    const v = { categoria: n.scelta.categoria ?? 'sola', evidenza: n.scelta.evidenza, nascondi: n.scelta.nascondi };
    const categorie = menu([['sola', n.scelta.categoria ? 'Falla scegliere al programma' : `Scelta da sola: ${nomi[n.categoria]}`], ...dati.notizie.categorie.ordine.map((c) => [c, nomi[c]])], v.categoria, { onchange: (e) => { v.categoria = e.target.value; } });
    const leva = (nome, segno, chiave, alContrario) => { const l = levetta(nome, v[chiave] !== alContrario, () => { v[chiave] = !v[chiave]; l.setAttribute('aria-checked', String(v[chiave] !== alContrario)); }); return h('div', { class: 'con-levetta' }, icona(segno), h('span', {}, nome), l); };
    const unisci = h('div', { hidden: true });
    const altre = tutte.filter((x) => x.id !== n.id && !x.scelta.nascondi);
    const cercaAltra = () => {
      const lista = h('div', { class: 'unisci' });
      const mostra = (q) => { const p = semplice(q).split(' ').filter(Boolean); lista.replaceChildren(...altre.filter((x) => p.every((w) => semplice(x.titolo).includes(w))).slice(0, 8).map((x) => h('button', { type: 'button', onclick: () => manda('unisci', { id: n.id, con: x.id }, 'Le due notizie diventano una') }, titoloLeggibile(x), h('small', {}, ` · ${x.fonte}`)))); };
      mostra('');
      unisci.replaceChildren(campo('Con quale notizia?', h('input', { type: 'search', placeholder: 'Scrivi una parola del titolo', oninput: (e) => mostra(e.target.value) })), lista);
      unisci.hidden = false; unisci.querySelector('input').focus();
    };
    const id = (f) => dati.archivio.articoli.find((a) => a.link === f.link)?.id;
    const chiudi = () => dettaglio.classList.remove('aperto');
    return [
      tasto('Torna all\'elenco', chiudi, { leggero: true, class: 'tasto leggero chiudi' }),
      urlSicuro(n.immagine) && foto(n, true),
      h('div', {}, h('h2', {}, titoloLeggibile(n)), h('a', { class: 'sotto', href: urlSicuro(n.link), target: '_blank', rel: 'noopener noreferrer' }, `Leggi su ${n.fonte} ↗`)),
      campo('Categoria', categorie, n.dubbia && h('small', { class: 'nota' }, `Incerta: poteva essere ${nomi[n.dubbia.scartata] ?? 'un\'altra'}`)),
      leva('Metti in evidenza', 'stella', 'evidenza', false), leva('Mostra nell\'app', 'occhio', 'nascondi', true),
      h('div', { class: 'file' }, tasto('Salva', () => manda('notizia', { ids: n.ids, categoria: v.categoria === 'sola' ? null : v.categoria, evidenza: v.evidenza, nascondi: v.nascondi }, 'Salvato')), tasto('Annulla', () => { chiudi(); disegna(); }, { leggero: true })),
      !n.scelta.nascondi && h('div', {}, h('b', {}, n.altreFonti.length ? `Stessa storia, ${n.altreFonti.length + 1} fonti` : 'Una sola fonte'),
        n.altreFonti.map((f) => h('div', { class: 'fonte' }, h('span', { title: f.titolo }, f.fonte), id(f) && h('button', { type: 'button', class: 'testo-tasto', 'aria-label': `Separa ${f.fonte}`, onclick: () => manda('separa', { id: id(f) }, `${f.fonte} ora sta da sola`) }, 'Separa'))),
        h('button', { type: 'button', class: 'testo-tasto', onclick: cercaAltra }, 'Unisci a un\'altra notizia'),
        n.scelta.aMano && h('div', {}, h('button', { type: 'button', class: 'testo-tasto', onclick: () => manda('annullaUnione', { ids: collegati(n) }, 'Tornata com\'era') }, 'Annulla le unioni e separazioni a mano')), unisci)
    ].filter(Boolean);
  }
  // anche le notizie unite a questa che l'app non ha ancora messo insieme
  const collegati = (n) => [...new Set([...n.ids, ...Object.entries(dati.correzioni.notizie).filter(([, c]) => n.ids.includes(c.unitaA)).map(([id]) => id)])];

  disegna();
  return [
    testa('Notizie', [], h('input', { type: 'search', class: 'cerca', placeholder: 'Cerca per titolo o fonte', 'aria-label': 'Cerca per titolo o fonte', value: ctx.cercaNotizie ?? '', oninput: (e) => { ctx.cercaNotizie = e.target.value; disegna(); } })),
    scelte(Object.entries(FILTRI).map(([k, [nome, f]]) => [k, ['dubbie', 'nascoste', 'evidenza'].includes(k) ? `${nome} · ${tutte.filter(f).length}` : nome]), filtro, (k) => { ctx.cercaNotizie = ''; ctx.notizia = null; location.hash = `notizie/${k}`; }, 'Quali notizie'),
    h('div', { class: 'notizie' }, elenco, dettaglio)
  ];
}
