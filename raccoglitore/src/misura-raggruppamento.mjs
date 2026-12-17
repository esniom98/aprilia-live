// Misura quanto è giusto il raggruppamento rispetto a un banco di prova fatto a mano
// (test/fixture/raggruppa-banco-di-prova.json: per ogni articolo la storia giusta).
// Conta gli errori nelle due direzioni:
//  - unioni sbagliate: storie dell'app che mettono insieme fatti diversi (e quante coppie di articoli sbagliate)
//  - unioni mancate: fatti che nell'app sono spezzati in più storie (e quante coppie di articoli mancano)
// Le coppie in 'dubbi' (possono stare sia insieme sia separate) non contano.

/** storie: [{ articoli: [{ id }] }], articoli: [{ id, storia }], dubbi: [[idA, idB]] */
export function misura(storie, articoli, dubbi = []) {
  const giusta = new Map(articoli.map((a) => [a.id, a.storia]));
  const dellApp = new Map();
  storie.forEach((s, i) => s.articoli.forEach((a) => dellApp.set(a.id, i)));
  // dubbi tra storie giuste: tutte le coppie tra le due storie sono "libere"
  const libere = new Set(dubbi.map(([x, y]) => [giusta.get(x), giusta.get(y)].sort().join('|')));
  const libera = (x, y) => libere.has([giusta.get(x), giusta.get(y)].sort().join('|'));
  const ids = articoli.map((a) => a.id);
  let coppieSbagliate = 0, coppieMancate = 0, coppieGiuste = 0;
  const sbagliate = [], mancate = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const x = ids[i], y = ids[j];
    const insiemeApp = dellApp.get(x) === dellApp.get(y);
    const insiemeGiusto = giusta.get(x) === giusta.get(y);
    if (insiemeGiusto) coppieGiuste++;
    if (insiemeApp === insiemeGiusto || libera(x, y)) continue;
    if (insiemeApp) { coppieSbagliate++; sbagliate.push([x, y]); } else { coppieMancate++; mancate.push([x, y]); }
  }
  // a livello di storie, più facile da leggere
  const perId = new Map(articoli.map((a) => [a.id, a]));
  const storieMiste = [];
  storie.forEach((s) => {
    const fatti = new Map();
    for (const a of s.articoli) {
      const g = giusta.get(a.id);
      if (!fatti.has(g)) fatti.set(g, []);
      fatti.get(g).push(perId.get(a.id)?.titolo ?? a.titolo);
    }
    const nomi = [...fatti.keys()];
    const tuttiLiberi = nomi.every((p, i) => nomi.every((q, j) => i >= j || libere.has([p, q].sort().join('|'))));
    if (fatti.size > 1 && !tuttiLiberi) storieMiste.push([...fatti.entries()].map(([storia, titoli]) => ({ storia, titoli })));
  });
  const pezzi = new Map();
  for (const a of articoli) {
    if (!pezzi.has(a.storia)) pezzi.set(a.storia, new Map());
    const p = pezzi.get(a.storia);
    const k = dellApp.get(a.id);
    if (!p.has(k)) p.set(k, []);
    p.get(k).push(a.titolo);
  }
  const fattiSpezzati = [];
  for (const [storia, p] of pezzi) {
    if (p.size < 2) continue;
    fattiSpezzati.push({ storia, pezzi: [...p.values()] });
  }
  return {
    articoli: ids.length,
    storieGiuste: pezzi.size,
    storieApp: storie.length,
    coppieGiuste,
    coppieSbagliate,
    coppieMancate,
    storieMiste,
    fattiSpezzati,
    sbagliate,
    mancate
  };
}
