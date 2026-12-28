// Carburanti: cosa vede l'app dei distributori di Aprilia; qui si nasconde un distributore o si correggono nome, via e posizione.
// I prezzi arrivano dal Ministero (dati/carburanti.json) e non si cambiano a mano. Le correzioni stanno in dati/config/carburanti.json.
import { h, testa, scheda, stato, levetta, tasto, campo, dataLunga, ora } from './pezzi.js';
import { salva } from './dati.js';

const NOMI = { benzina: 'benzina', gasolio: 'gasolio', gpl: 'GPL', metano: 'metano' };
/** Il Ministero pubblica ogni mattina: dopo tre giorni senza dati nuovi l'app non mostra più i prezzi. */
export const carburantiFermi = (d, adesso = Date.now()) => !!d.carburanti && (adesso - Date.parse(d.carburanti.vivo ?? d.carburanti.estrazione)) / 864e5 > 3;

export function carburanti(ctx) {
  const d = ctx.dati.carburanti, correzioni = ctx.dati.distributori?.distributori ?? {};
  if (!d) return [testa('Carburanti', 'I distributori di Aprilia'), h('p', { class: 'vuoto' }, 'I prezzi non sono ancora arrivati.')];
  const manda = async (tasto_, id, voce, fatto) => {
    tasto_.disabled = true;
    const c = { ...correzioni[id], ...voce };
    const ok = await salva('distributore', { id, nascosto: !!c.nascosto, nome: c.nome ?? '', indirizzo: c.indirizzo ?? '', posizione: c.posizione ?? (c.lat ? `${c.lat}, ${c.lon}` : '') }, fatto);
    if (ok) ctx.distributore = null;
    ctx.ridisegna();
  };
  const riga = (x) => {
    const c = correzioni[x.id] ?? {}, nascosto = !!c.nascosto, nome = c.nome ?? x.nome, via = c.indirizzo ?? x.indirizzo;
    const prezzi = Object.entries(x.prezzi).map(([t, p]) => `${NOMI[t]} ${p.prezzo.toFixed(3).replace('.', ',')}`).join(' · ');
    const aperto = ctx.distributore === x.id, v = { nome: c.nome ?? '', indirizzo: c.indirizzo ?? '', posizione: c.lat ? `${c.lat}, ${c.lon}` : '' };
    const casella = (chiave, etichetta, invito) => campo(etichetta, h('input', { value: v[chiave], placeholder: invito ?? '', oninput: (e) => { v[chiave] = e.target.value; } }));
    return h('div', {},
      h('div', { class: 'riga larga' }, h('div', { class: 'testi' }, h('b', {}, `${nome}, ${via}`), h('small', {}, [prezzi || 'nessun prezzo recente', Object.keys(c).some((k) => k !== 'nascosto') && 'corretto a mano'].filter(Boolean).join(' · '))),
        tasto(aperto ? 'Chiudi' : 'Correggi', () => { ctx.distributore = aperto ? null : x.id; ctx.ridisegna(); }, { leggero: true, 'aria-label': `${aperto ? 'Chiudi' : 'Correggi'} ${nome}, ${via}` }),
        levetta(`${nome}, ${via}: visibile nell'app`, !nascosto, (e) => manda(e.currentTarget, x.id, { nascosto: !nascosto }, nascosto ? 'Di nuovo visibile: ci vuole circa un quarto d\'ora' : 'Nascosto: ci vuole circa un quarto d\'ora'))),
      aperto && h('div', { class: 'modulo correggi' }, casella('nome', 'Nome', x.nome), casella('indirizzo', 'Via', x.indirizzo), casella('posizione', 'Posizione sulla mappa (da Google Maps)', x.lat ? `${x.lat}, ${x.lon}` : '41.59460, 12.65420'),
        h('p', { class: 'sotto' }, 'Lascia vuoto un campo per usare il dato del Ministero.'),
        h('div', { class: 'file' }, tasto('Salva', (e) => manda(e.target, x.id, { ...v, lat: null, lon: null }, 'Salvato: ci vuole circa un quarto d\'ora')),
          x.lat && h('a', { href: `https://www.google.com/maps?q=${c.lat ?? x.lat},${c.lon ?? x.lon}`, target: '_blank', rel: 'noopener' }, 'Vedi dov\'è adesso ↗'))));
  };
  const elenco = [...d.distributori].sort((a, b) => a.nome.localeCompare(b.nome) || a.indirizzo.localeCompare(b.indirizzo));
  return [
    testa('Carburanti', [d.vivo ? `Prezzi del Ministero letti il ${dataLunga(d.vivo.slice(0, 10))} alle ${ora(d.vivo)}` : `Prezzi del Ministero in vigore il ${dataLunga(d.estrazione)}`, ...(carburantiFermi(ctx.dati) ? [stato('male', 'Sono fermi da più di tre giorni: l\'app non li mostra. Chiedi a Claude di controllare')] : [])]),
    scheda(`Distributori (${elenco.length})`, { class: 'piena' }, ...elenco.map(riga))
  ];
}
