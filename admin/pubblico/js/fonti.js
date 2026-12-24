// Fonti: i siti da cui arrivano le notizie, quelli nuovi trovati e come stanno andando.
import { h, icona, testa, scheda, stato, levetta, tasto, campo, menu, ora } from './pezzi.js';
import { erroreFonte } from './conti.js';
import { salva } from './dati.js';

const QUALI = [['tutte', 'Tutte'], ['aprilia', 'Solo su Aprilia'], ['nazionale', 'Solo se è certo che parla della città']];
const qualiDi = (s) => (s.soloAprilia === 'nazionale' ? 'nazionale' : s.soloAprilia ? 'aprilia' : 'tutte');
const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const siti = (d) => d.siti.filter((s) => s.tipo !== 'googlenews'); // Google Notizie serve solo a scoprire siti nuovi

export const fontiRotte = (d) => siti(d).filter((s) => s.attivo && d.stato.siti[s.id]?.ok === false);
export const sitiNuovi = (d) => { const no = new Set([...(d['siti-ignorati']?.domini ?? []), ...d.siti.map((s) => dominio(s.sito))]); return (d['suggerimenti-siti']?.suggerimenti ?? []).filter((s) => !no.has(s.dominio)); };

export function fonti(ctx) {
  const { dati } = ctx, nuovi = sitiNuovi(dati), rotte = new Set(fontiRotte(dati).map((s) => s.id));
  const manda = async (bottone, ...x) => { bottone.disabled = true; await salva(...x); ctx.ridisegna(); };
  const come = (s) => {
    const x = dati.stato.siti[s.id];
    if (!s.attivo) return h('b', { class: 'stato' }, 'In pausa');
    if (!x) return h('b', { class: 'stato attenzione' }, icona('orologio'), 'Letta al prossimo giro');
    return x.ok ? stato('bene', x.lette ? `${x.lette} ${x.lette === 1 ? 'letta' : 'lette'} alle ${ora(x.ultimoSuccesso)}` : 'Nessuna novità') : stato('male', erroreFonte(x.errore));
  };
  const modulo = h('form', { class: 'scheda piena modulo', hidden: !ctx.aggiungiSito, onsubmit: async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(modulo)), b = modulo.querySelector('[type=submit]');
    b.disabled = true; b.textContent = 'Controllo il sito…';
    if (await salva('sitoAggiungi', v, `${v.nome} aggiunto. Le notizie arrivano tra pochi minuti`)) { ctx.aggiungiSito = null; ctx.ridisegna(); } else { b.disabled = false; b.textContent = 'Aggiungi'; }
  } }, h('h2', {}, 'Aggiungi un sito'),
    h('div', { class: 'griglia pari' }, campo('Nome', h('input', { name: 'nome', required: true, maxlength: '40', value: ctx.aggiungiSito?.nome ?? '' })), campo('Indirizzo del sito', h('input', { name: 'sito', required: true, placeholder: 'www.esempio.it', inputmode: 'url', autocapitalize: 'none', value: ctx.aggiungiSito?.sito ?? '' })),
      campo('Quali notizie prendere', menu(QUALI, ctx.aggiungiSito?.quali ?? 'aprilia', { name: 'quali' })), campo('Indirizzo RSS, se lo conosci', h('input', { name: 'feed', placeholder: 'Se è vuoto lo cerco io', inputmode: 'url', autocapitalize: 'none', value: ctx.aggiungiSito?.feed ?? '' }))),
    h('div', { class: 'file' }, h('button', { type: 'submit', class: 'tasto' }, 'Aggiungi'), tasto('Annulla', () => { ctx.aggiungiSito = null; ctx.ridisegna(); }, { leggero: true })));
  const apri = (valori) => { ctx.aggiungiSito = valori; ctx.ridisegna(); document.querySelector('[name=nome]').focus(); };
  const ordinati = siti(dati).sort((x, y) => rotte.has(y.id) - rotte.has(x.id) || y.attivo - x.attivo);
  return [
    testa('Fonti', 'I siti da cui arrivano le notizie', tasto('+ Aggiungi un sito', () => apri({}))),
    h('div', { class: 'griglia' }, modulo,
      nuovi.length > 0 && scheda(`Siti nuovi trovati, ${nuovi.length}`, {}, nuovi.map((s) => h('div', { class: 'riga larga' }, icona('fonti'), h('div', { class: 'testi' }, h('b', {}, s.nome), h('small', {}, `${s.dominio} · ${s.notizie} ${s.notizie === 1 ? 'notizia' : 'notizie'} su Aprilia. Esempio: "${s.esempi[0]}"`)),
        h('div', { class: 'file' }, tasto('Aggiungi', () => apri({ nome: s.nome, sito: s.sito, feed: s.feed ?? '', quali: s.tipoSuggerito === 'nazionale' ? 'nazionale' : 'aprilia' })), tasto('Scarta', (e) => manda(e.target, 'sitoScarta', { dominio: s.dominio }, `${s.nome} scartato: non lo propongo più`), { leggero: true }))))),
      h('section', { class: 'scheda fonti', 'aria-label': 'Siti letti' }, h('div', { class: 'riga intestazione' }, h('b', { class: 'testi' }, 'Sito'), h('b', { class: 'quali' }, 'Quali notizie prende'), h('b', { class: 'come-va' }, 'Stato'), h('b', { class: 'leva' }, 'Attivo')),
        ordinati.map((s) => h('div', { class: 'riga' }, h('div', { class: 'testi' }, h('b', {}, s.nome), h('small', {}, dominio(s.sito))),
          h('label', { class: 'campo quali' }, menu(QUALI, qualiDi(s), { 'aria-label': `Quali notizie prende ${s.nome}`, onchange: (e) => manda(e.target, 'sitoQuali', { id: s.id, quali: e.target.value }, `${s.nome}: scelta salvata`) })),
          h('div', { class: 'come-va' }, come(s)),
          h('div', { class: 'leva' }, levetta(`${s.nome} attivo`, s.attivo, (e) => manda(e.currentTarget, 'sitoAttivo', { id: s.id, attivo: !s.attivo }, s.attivo ? `${s.nome} in pausa: le sue notizie spariscono dall'app` : `${s.nome} riacceso`)))))))
  ];
}
