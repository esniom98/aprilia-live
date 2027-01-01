// Salvataggio sul telefono (preferenze, notizie salvate, ultime notizie per l'uso senza rete).
const CHIAVI = { impostazioni: 'al_impostazioni', salvate: 'al_salvate', cache: 'al_cache', meteo: 'al_meteo', farmacie: 'al_farmacie', rifiuti: 'al_rifiuti', turno: 'al_turno', calendario: 'al_calendario', necrologi: 'al_necrologi', numeri: 'al_numeri', carburanti: 'al_carburanti', bus: 'al_bus', cotral: 'al_cotral', treni: 'al_treni', elezioni: 'al_elezioni', elNotizie: 'al_elezioni_notizie', pannello: 'al_pannello', messaggio: 'al_messaggio' };
// apriSu: 'menu' | 'notizie'; zonaRifiuti: numero 1-6 scelto dall'utente; barra: le tre sezioni nella barra in basso (Impostazioni > Barra in basso)
// ultimoViaggioBus: { da, a } (id dei posti, mai la posizione)
// conteggio: false = niente statistiche anonime (js/conta.js)
// testo: 'normale' | 'grande' | 'molto-grande'; contrastoAlto e tastiGrandi: Impostazioni > Testo e tasti
const PREDEFINITE = { stile: 'live', tema: 'scuro', preferite: [], nascondiAltriComuni: true, testo: 'normale', contrastoAlto: false, tastiGrandi: false, apriSu: 'menu', zonaRifiuti: null, carburante: 'benzina', barra: ['notizie', 'farmacie', 'rifiuti'], ultimoViaggioBus: null, miaFarmacia: null, conteggio: true };

function leggi(chiave, predefinito) {
  try {
    const t = localStorage.getItem(chiave);
    return t ? JSON.parse(t) : predefinito;
  } catch {
    return predefinito;
  }
}
function scrivi(chiave, valore) {
  try { localStorage.setItem(chiave, JSON.stringify(valore)); } catch { /* memoria piena o bloccata: si va avanti */ }
}

export const impostazioni = {
  leggi: () => ({ ...PREDEFINITE, ...leggi(CHIAVI.impostazioni, {}) }),
  scrivi: (v) => scrivi(CHIAVI.impostazioni, v)
};

export const salvate = {
  leggi: () => leggi(CHIAVI.salvate, []),
  scrivi: (v) => scrivi(CHIAVI.salvate, v),
  alterna(storia) {
    const lista = this.leggi();
    const i = lista.findIndex((s) => s.id === storia.id);
    if (i >= 0) lista.splice(i, 1);
    else lista.unshift({ id: storia.id, titolo: storia.titolo, sottotitolo: storia.sottotitolo, immagine: storia.immagine, altreFoto: storia.altreFoto, link: storia.link, fonte: storia.fonte, data: storia.data, categoria: storia.categoria, localita: storia.localita });
    this.scrivi(lista);
    return i < 0;
  }
};

export const cache = {
  leggi: () => leggi(CHIAVI.cache, null),
  scrivi: (v) => scrivi(CHIAVI.cache, v)
};

// Ultimo meteo visto (per l'uso senza rete: si mostra solo se è ancora abbastanza recente)
export const cacheMeteo = {
  leggi: () => leggi(CHIAVI.meteo, null),
  scrivi: (v) => scrivi(CHIAVI.meteo, v)
};

// Ultimo elenco delle farmacie visto (per l'uso senza rete)
export const cacheFarmacie = {
  leggi: () => leggi(CHIAVI.farmacie, null),
  scrivi: (v) => scrivi(CHIAVI.farmacie, v)
};

// Ultimo calendario dei rifiuti visto (per l'uso senza rete)
export const cacheRifiuti = {
  leggi: () => leggi(CHIAVI.rifiuti, null),
  scrivi: (v) => scrivi(CHIAVI.rifiuti, v)
};

// Ultima farmacia di turno vista: il menù può mostrarla subito all'avvio (l'app controlla che la data sia quella di oggi)
export const cacheTurno = {
  leggi: () => leggi(CHIAVI.turno, null),
  scrivi: (v) => scrivi(CHIAVI.turno, v)
};

// Ultimi numeri utili visti (si usano anche senza rete)
export const cacheNumeri = {
  leggi: () => leggi(CHIAVI.numeri, null),
  scrivi: (v) => scrivi(CHIAVI.numeri, v)
};

// Ultimi prezzi dei carburanti visti (si mostrano solo se recenti)
export const cacheCarburanti = {
  leggi: () => leggi(CHIAVI.carburanti, null),
  scrivi: (v) => scrivi(CHIAVI.carburanti, v)
};

// Ultimi annunci dei necrologi visti (per l'uso senza rete; i più vecchi di 30 giorni non si mostrano comunque)
export const cacheNecrologi = {
  leggi: () => leggi(CHIAVI.necrologi, null),
  scrivi: (v) => scrivi(CHIAVI.necrologi, v)
};

// Orari di bus urbani, Cotral e treni: l'ultima copia buona di ognuno, per aprire la scheda anche senza rete
const CHIAVI_RETI = { urbani: CHIAVI.bus, cotral: CHIAVI.cotral, treni: CHIAVI.treni };
export const cacheReti = {
  leggi: () => Object.fromEntries(Object.entries(CHIAVI_RETI).map(([rete, k]) => [rete, leggi(k, null)])),
  scrivi: (rete, v) => scrivi(CHIAVI_RETI[rete], v)
};

// Elezioni: candidati e notizie sul voto, l'ultima copia buona
export const cacheElezioni = {
  leggi: () => leggi(CHIAVI.elezioni, null),
  scrivi: (v) => scrivi(CHIAVI.elezioni, v)
};
export const cacheElNotizie = {
  leggi: () => leggi(CHIAVI.elNotizie, null),
  scrivi: (v) => scrivi(CHIAVI.elNotizie, v)
};
export const cacheCalendario = {
  leggi: () => leggi(CHIAVI.calendario, null),
  scrivi: (v) => scrivi(CHIAVI.calendario, v)
};
/** La riga "Pannello" nelle Impostazioni, solo sul telefono dell'admin: la accende e la spegne il pannello (?pannello=si o no). È una scorciatoia: per entrare serve sempre l'accesso. */
export const pannello = {
  leggi: () => leggi(CHIAVI.pannello, false) === true,
  scrivi: (v) => scrivi(CHIAVI.pannello, v)
};
/** L'ultimo messaggio dell'admin già letto: { id, quando, basta } (js/messaggi.js). Resta sul telefono. */
export const messaggioLetto = {
  leggi: () => leggi(CHIAVI.messaggio, null),
  scrivi: (v) => scrivi(CHIAVI.messaggio, v)
};
