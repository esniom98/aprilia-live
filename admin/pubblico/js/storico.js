// Storico: quello che è stato cambiato dal pannello. Le modifiche alle notizie si annullano da qui; le altre si riaprono nella loro pagina.
import { h, icona, testa, scheda, tasto, dataLunga, ora } from './pezzi.js';
import { salva, caricaStorico } from './dati.js';
import { oggiRoma } from './conti.js';

const nomi = (dati) => dati.notizie.categorie.nomi;
const PAGINA = { messaggi: ['messaggio', '#messaggi'], siti: ['fonti', '#fonti'], 'siti-ignorati': ['fonti', '#fonti'], distributori: ['pompa', '#carburanti'], 'pagine-google': ['cerca', '#google'] };
const maiuscola = (t) => t[0].toUpperCase() + t.slice(1);

/** Cosa è successo, in parole: [segno, frase]. */
export function racconta(v, categorie = {}) {
  if (v.cosa.startsWith('unite ')) return ['unisci', `Unite ${v.cosa.slice(6)} notizie`];
  const fissa = { separata: ['unisci', 'Articolo separato'], diverse: ['unisci', 'Segnate come diverse'], 'unione tolta': ['unisci', 'Unioni a mano tolte'], ultimora: ['lampo', 'Ultim\'ora scelta da te'], 'ultimora automatica': ['lampo', 'Ultim\'ora di nuovo automatica'] }[v.cosa];
  if (fissa) return fissa;
  const campi = Object.values(v.cambi ?? {}), dopo = (k) => campi.map((c) => c[k]).filter(Boolean);
  const frasi = [], nasc = [...dopo('nascondiStoria'), ...dopo('nascondi')], ev = dopo('evidenza'), cat = dopo('categoria');
  if (nasc.length) frasi.push(['occhio', nasc.some(([, d]) => d) ? 'Nascosta' : 'Di nuovo visibile']);
  if (ev.length) frasi.push(['stella', ev.some(([, d]) => d) ? 'Messa in evidenza' : 'Tolta dall\'evidenza']);
  if (cat.length) { const nuova = cat.map(([, d]) => d).find(Boolean); frasi.push(['etichetta', nuova ? `Categoria: ${categorie[nuova] ?? nuova}` : 'Categoria di nuovo automatica']); }
  return frasi.length ? [frasi[0][0], frasi.map(([, f], i) => (i ? f[0].toLowerCase() + f.slice(1) : f)).join(', ')] : ['notizie', 'Notizia corretta'];
}

export function storico(ctx) {
  const { dati } = ctx, posto = h('div', { class: 'griglia' });
  const disegna = (altre) => {
    const voci = [
      ...(dati.correzioni.storico ?? []).map((v) => { const [segno, frase] = racconta(v, nomi(dati)); return { quando: v.quando, segno, frase, sotto: v.titolo, fai: tasto('Annulla', async (e) => { e.target.disabled = true; await salva('annulla', { codice: v.codice }, 'Annullato. Nell\'app arriva tra pochi minuti'); ctx.ridisegna(); }, { leggero: true, 'aria-label': `Annulla: ${frase}, ${v.titolo}` }) }; }),
      ...(altre ?? []).map((v) => ({ quando: v.quando, segno: PAGINA[v.file][0], frase: maiuscola(v.frase), sotto: '', fai: h('a', { class: 'tasto leggero', href: PAGINA[v.file][1] }, 'Apri') }))
    ].sort((a, b) => b.quando.localeCompare(a.quando));
    const giorni = Map.groupBy(voci, (v) => oggiRoma(Date.parse(v.quando))), oggi = oggiRoma(Date.now());
    posto.replaceChildren(...(voci.length ? [...giorni].map(([g, sue]) => scheda(g === oggi ? 'Oggi' : dataLunga(g), {}, sue.map((v) => h('div', { class: 'riga' }, icona(v.segno), h('div', { class: 'testi' }, h('b', {}, v.frase), h('small', {}, [v.sotto, ora(v.quando)].filter(Boolean).join(' · '))), v.fai)))) : [h('section', { class: 'scheda' }, h('p', { class: 'vuoto' }, 'Ancora nessuna modifica.'))]),
      altre === null ? h('p', { class: 'nota' }, 'Le modifiche a messaggi, fonti, carburanti e Google non si leggono adesso. Riprova tra poco.') : '');
  };
  disegna(ctx.altroStorico);
  caricaStorico().then((altre) => { ctx.altroStorico = altre ?? undefined; if (posto.isConnected) disegna(altre); });
  return [testa('Storico', 'Quello che hai cambiato. Le modifiche alle notizie si annullano per 30 giorni'), posto];
}
