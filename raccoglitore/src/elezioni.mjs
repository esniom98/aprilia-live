// Notizie sulle elezioni comunali: dalle notizie già raccolte (dati/archivio.json) a dati/elezioni-notizie.json.
// Due elenchi: le notizie (sui candidati o sul voto) e le segnalazioni di possibili nuovi candidati.
// Il programma NON aggiunge mai candidati: segnala l'articolo, decide Simone (dati/elezioni.json si scrive a mano).
import { normalizza, parole, similarita } from './testo.mjs';

export const MAX_NOTIZIE = 60;
export const MAX_SEGNALAZIONI = 20;

const testoDi = (a) => ` ${normalizza(`${a.titolo ?? ''} ${a.sottotitolo ?? ''}`)} `;
const contiene = (testo, frase) => testo.includes(` ${normalizza(frase)} `);

/** Gli id dei candidati di cui parla l'articolo (solo se si parla di Aprilia, per non confondere gli omonimi). */
export function candidatiCitati(a, candidati) {
  let t = testoDi(a);
  if (!contiene(t, 'aprilia') && !contiene(t, 'apriliano')) return [];
  return candidati.filter((c) => {
    let pulito = t;
    for (const e of c.escludi ?? []) pulito = pulito.replaceAll(` ${normalizza(e)} `, ' ');
    return (c.cerca ?? [c.nome]).some((p) => contiene(pulito, p));
  }).map((c) => c.id);
}

const VOTO = /\b(elezioni (comunali|amministrative)|amministrative 2027|voto (ad aprilia|nel 2027)|alle urne)\b/;
const CANDIDATURA = /\b(candidat[oaie] (a )?sindaco|candidatura a sindaco|si candida|mi candido|in corsa per (il )?sindaco)\b/;
// gli altri comuni della zona: senza Aprilia nel titolo l'articolo non riguarda il nostro voto
const diAprilia = (a) => /\baprilia\b/.test(testoDi(a));

/** La voce da salvare, o null se l'articolo non riguarda le elezioni di Aprilia. */
export function classifica(a, dati) {
  if (!a?.titolo || !a?.link || !diAprilia(a)) return null;
  const citati = candidatiCitati(a, dati.candidati);
  const t = testoDi(a);
  const nuovo = !citati.length && CANDIDATURA.test(t) && !(dati.nonCandidati ?? []).some((n) => contiene(t, n));
  if (!citati.length && !VOTO.test(t) && !CANDIDATURA.test(t)) return null;
  return { titolo: a.titolo, link: a.link, fonte: a.fonte, data: a.data, candidati: citati, nuovo };
}

// Lo stesso fatto scritto da più giornali: se ne tiene uno (il primo uscito)
function senzaDoppioni(voci) {
  const tenute = [];
  for (const v of [...voci].sort((x, y) => String(x.data).localeCompare(String(y.data)))) {
    const p = parole(v.titolo);
    const gia = tenute.some((t) => t.v.link === v.link || (Math.abs(Date.parse(t.v.data) - Date.parse(v.data)) < 3 * 86400000 && similarita(t.p, p) >= 0.45));
    if (!gia) tenute.push({ v, p });
  }
  return tenute.map((t) => t.v).reverse();
}

/** Unisce le voci già salvate (l'archivio generale tiene circa due settimane) con quelle trovate adesso. */
export function costruisciElezioni(articoli, dati, prima = null) {
  const vecchie = [...(prima?.notizie ?? []), ...(prima?.segnalazioni ?? [])].map((v) => ({ ...v, sottotitolo: v.sottotitolo ?? '' }));
  const nuove = articoli.map((a) => classifica(a, dati)).filter(Boolean);
  const viste = new Set(nuove.map((v) => v.link));
  // le voci salvate si ricontrollano sui candidati di adesso: un nome confermato non resta "possibile candidato"
  const rimaste = vecchie.filter((v) => !viste.has(v.link)).map((v) => {
    const citati = candidatiCitati({ ...v, titolo: `${v.titolo} Aprilia` }, dati.candidati);
    const candidati = [...new Set([...(v.candidati ?? []), ...citati])];
    return { titolo: v.titolo, link: v.link, fonte: v.fonte, data: v.data, candidati, nuovo: v.nuovo && !candidati.length };
  });
  const tutte = senzaDoppioni([...nuove, ...rimaste]);
  return {
    notizie: tutte.filter((v) => !v.nuovo).slice(0, MAX_NOTIZIE),
    segnalazioni: tutte.filter((v) => v.nuovo).slice(0, MAX_SEGNALAZIONI)
  };
}
