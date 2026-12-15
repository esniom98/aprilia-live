// Mette insieme le notizie che parlano della stessa cosa (anche da siti diversi).
//  - titoli simili (parole in comune) = stesso fatto...
//  - ...ma non se i due titoli nominano persone, scuole o posti diversi (es. open day alla "Orzini" e alla "Pascoli")
//  - per eventi e cultura basta anche lo stesso nome proprio raro (es. "Antonino" in tre articoli sullo stesso concerto)
import { parole, similarita, normalizza, creaDizionario, nomiPropri } from './testo.mjs';
import { nomiRari } from './categorie.mjs';

export function raggruppa(articoli, { sogliaSimilarita, finestraRaggruppamentoOre, raggruppaPerNome = {}, sogliaNomiDiversi = 0.75 }) {
  const ordinati = [...articoli].sort((a, b) => new Date(a.data) - new Date(b.data));
  const dizionario = creaDizionario(articoli);
  const rari = nomiRari(articoli, dizionario, raggruppaPerNome.massimoTitoli ?? 3);
  const categoriePerNome = new Set(raggruppaPerNome.categorie ?? []);
  const prepara = (a) => ({
    ...a,
    _parole: parole(a.titolo),
    _tutte: new Set(normalizza(a.titolo).split(' ')),
    _nomi: nomiPropri(a.titolo, dizionario),
    _nomiInMezzo: nomiPropri(a.titolo, dizionario, { soloInMezzo: true })
  });
  // nomi propri in comune: un nome di uno dei due titoli che compare in tutti e due
  const nomiComuni = (a, b) => [...new Set([...a._nomi, ...b._nomi])].filter((n) => a._tutte.has(n) && b._tutte.has(n));
  const somiglianza = (a, b) => {
    const sim = similarita(a._parole, b._parole);
    const comuni = nomiComuni(a, b);
    // nomi diversi: tutti e due i titoli nominano qualcuno, ma non lo stesso → fatti diversi (salvo titoli quasi uguali)
    if (sim < sogliaNomiDiversi && a._nomiInMezzo.size && b._nomiInMezzo.size && !comuni.length) return 0;
    if (sim < sogliaSimilarita && a.categoria && a.categoria === b.categoria && categoriePerNome.has(a.categoria) && comuni.some((n) => rari.has(n))) return sogliaSimilarita;
    return sim;
  };
  const storie = [];
  const finestra = finestraRaggruppamentoOre * 3600e3;
  for (const originale of ordinati) {
    const art = prepara(originale);
    const t = new Date(art.data).getTime();
    let scelta = null;
    let migliore = 0;
    for (const s of storie) {
      if (Math.abs(t - s.ultimaData) > finestra) continue;
      if (s.articoli.some((x) => x.link === art.link)) continue;
      const sim = Math.max(...s.articoli.map((x) => somiglianza(art, x)));
      if (sim >= sogliaSimilarita && sim > migliore) { migliore = sim; scelta = s; }
    }
    if (scelta) {
      scelta.articoli.push(art);
      scelta.ultimaData = Math.max(scelta.ultimaData, t);
    } else {
      storie.push({ articoli: [art], ultimaData: t });
    }
  }
  return storie;
}
