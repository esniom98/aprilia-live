// Mette insieme i necrologi di tutte le fonti in un elenco solo, senza doppioni, e costruisce dati/necrologi.json.
// Per aggiungere una fonte: un file suo che la legge e una riga in ALTRE_FONTI.
import { costruisciNecrologi, recenti, dataAnnuncio, FONTE, MAX_ANNUNCI } from './necrologi.mjs';
import { scaricaFantini, FONTE_FANTINI, LINK_FANTINI } from './necrologi-fantini.mjs';
import { scaricaCarosi, senzaAccenti, giorniTra, FONTE_CAROSI, LINK_CAROSI } from './necrologi-carosi.mjs';

// Oltre ad Aprilia News, in ordine di precedenza: se una persona è su più siti resta l'annuncio della prima fonte che ce l'ha
const ALTRE_FONTI = [
  { fonte: FONTE_FANTINI, link: LINK_FANTINI, scarica: scaricaFantini },
  { fonte: FONTE_CAROSI, link: LINK_CAROSI, scarica: scaricaCarosi }
];

const TITOLI = /^(?:dott|dottssa|prof|profssa|sig|sigra|ing|avv|geom|rag|cav|don|suor|ssa|ra)$/;
const parole = (nome) => new Set(senzaAccenti(nome).replace(/\([^)]*\)/g, ' ').split(/[^a-z]+/).filter((p) => p.length > 1 && !TITOLI.test(p)));

/** Stessa persona su due siti: stesse parole nel nome (in qualsiasi ordine, anche con un secondo nome in più) e annunci vicini nel tempo. */
export function stessaPersona(a, b) {
  const [corto, lungo] = [parole(a.nome), parole(b.nome)].sort((x, y) => x.size - y.size);
  return corto.size >= 2 && [...corto].every((p) => lungo.has(p)) && Math.abs(giorniTra(dataAnnuncio(a), dataAnnuncio(b))) <= 10;
}

// Il funerale della prima fonte; se le manca solo la chiesa, e giorno e ora sono gli stessi, la prende dall'altra
const funeraleUnito = (f, g) => (f && !f.luogo && g?.luogo && f.data === g.data && f.ora === g.ora ? { ...f, luogo: g.luogo } : f ?? g);

/** Unisce gli elenchi, dal più importante. Una persona già presente non si ripete: il suo annuncio prende solo i dati che gli mancano (funerale, chiesa, età). */
export function unisci(...elenchi) {
  const uniti = [];
  for (const elenco of elenchi) {
    const nuovi = [];
    for (const a of elenco) {
      const i = uniti.findIndex((u) => stessaPersona(u, a));
      if (i < 0) nuovi.push(a);
      else uniti[i] = { ...uniti[i], eta: uniti[i].eta ?? a.eta ?? null, funerale: funeraleUnito(uniti[i].funerale, a.funerale) };
    }
    uniti.push(...nuovi);
  }
  return uniti;
}

/** Costruisce dati/necrologi.json con tutte le fonti. Se una non risponde restano i suoi annunci già salvati; se non risponde nessuna: errore. */
export async function costruisciTutti({ oggi, adesso = new Date(), attuale = null, fetchFn = fetch, avvisa = console.log, ...resto }) {
  const salvati = (attuale?.annunci ?? []).filter((a) => a?.link && dataAnnuncio(a));
  const diAltri = (a) => ALTRE_FONTI.some((f) => f.link.test(a?.link ?? ''));
  const [an, ...altre] = await Promise.allSettled([
    costruisciNecrologi({ oggi, adesso, attuale: attuale && { ...attuale, annunci: (attuale.annunci ?? []).filter((a) => !diAltri(a)) }, fetchFn, ...resto }),
    ...ALTRE_FONTI.map((f) => f.scarica(fetchFn, { oggi, salvati, stessaPersona, ...resto }))
  ]);
  if ([an, ...altre].every((r) => r.status === 'rejected')) throw an.reason;
  if (an.status === 'rejected') avvisa(`Aprilia News non letta, tengo i suoi annunci già salvati: ${an.reason.message}`);
  const elenchi = ALTRE_FONTI.map((f, i) => {
    if (altre[i].status === 'fulfilled') return altre[i].value;
    avvisa(`${f.fonte.nome}: sito non letto, tengo i suoi annunci già salvati: ${altre[i].reason.message}`);
    return salvati.filter((a) => f.link.test(a.link));
  });
  return {
    aggiornato: adesso.toISOString(), fonte: FONTE, fonti: [FONTE, ...ALTRE_FONTI.map((f) => f.fonte)],
    annunci: recenti(unisci(an.value?.annunci ?? salvati.filter((a) => !diAltri(a)), ...elenchi), oggi).slice(0, MAX_ANNUNCI),
    scartati: an.value?.scartati ?? attuale?.scartati ?? []
  };
}
