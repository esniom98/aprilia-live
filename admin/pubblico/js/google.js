// Google e link, in tre schede: come ti trovano su Google (Search Console), chi ha messo il link, titoli e descrizioni (testi.js).
import { h, testa, scheda, scelte, numero, stato, tasto, avviso, icona, cifre, dataLunga } from './pezzi.js';
import { barre, linea } from './grafici.js';
import { chiLinka, numeriGoogle, sposta } from './conti.js';
import { cambiaGoogle } from './dati.js';
import { testi } from './testi.js';
import { titoloLeggibile, urlSicuro } from './app/logica.js';

const SCHEDE = { ricerche: 'Ricerche', link: 'Chi ti linka', testi: 'Titoli e descrizioni' };
const PERIODI = [[7, '7 giorni'], [28, '28 giorni'], [90, '3 mesi']];
const CONSOLE = 'https://search.google.com/search-console', PROPRIETA = 'resource_id=sc-domain:aprilialive.it';
const via = (testo, href) => h('a', { href, target: '_blank', rel: 'noopener' }, `${testo} ↗`);
const una = (n) => n.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const visite = (n) => (n === 1 ? '1 visita' : `${cifre(n)} visite`);
const volte = (n) => (n === 1 ? '1 volta' : `${cifre(n)} volte`);

export function google(ctx) {
  const qui = Object.hasOwn(SCHEDE, ctx.pagina.parte ?? '') ? ctx.pagina.parte : 'ricerche', periodo = ctx.periodoGoogle ?? 28;
  const linguette = h('nav', { class: 'linguette sempre', 'aria-label': 'Google e link' }, Object.entries(SCHEDE).map(([k, nome]) => h('a', { href: `#google/${k}`, 'aria-current': k === qui ? 'page' : null }, nome)));
  const scegli = scelte(PERIODI, periodo, (v) => { ctx.periodoGoogle = v; ctx.ridisegna(); }, 'Periodo');
  const g = ctx.dati.google, conPeriodo = qui === 'link' ? !!ctx.conti : qui === 'ricerche' && !!g?.dati;
  const sotto = { ricerche: 'Come ti trovano nelle ricerche', link: 'Da dove arrivano le persone e chi parla di te', testi: 'Come si presenta il sito nelle ricerche' }[qui];
  return [testa('Google e link', [sotto, qui === 'ricerche' && g?.collegato && stato(g.errore ? 'attenzione' : 'bene', g.errore ?? 'Collegato a Search Console')].filter(Boolean), conPeriodo && scegli), linguette,
    ...(qui === 'testi' ? testi(ctx) : qui === 'link' ? link(ctx, periodo) : ricerche(ctx, g, periodo))].filter(Boolean);
}

// ---------- Ricerche ----------

/** Un tasto che parla con Google e poi ridisegna la pagina. */
const azione = (ctx, testo, cosa, altro) => tasto(testo, async (e) => { e.target.disabled = true; await fai(ctx, cosa); }, altro);
async function fai(ctx, cosa) { try { await cambiaGoogle(cosa); } catch (e) { avviso(e.message, true); } if (cosa !== 'collega') ctx.ridisegna(); }

function ricerche(ctx, g, periodo) {
  if (!g) return [h('p', { class: 'attesa' }, 'I numeri di Google non si leggono. Riprova tra poco.')];
  if (!g.collegato && !g.dati) return [collegamento(ctx, g)];
  if (!g.dati) {
    if (!g.errore && !ctx.leggeGoogle) { ctx.leggeGoogle = true; fai(ctx, 'aggiorna'); } // appena collegato: la prima lettura parte da sola
    return [scheda(g.errore ? 'La lettura non è riuscita' : 'Sto leggendo i numeri da Google', { class: 'piena modulo' }, h('p', {}, g.errore ?? 'Ci vuole circa mezzo minuto. Puoi restare su questa pagina.'), g.errore && h('div', { class: 'file' }, azione(ctx, 'Riprova', 'aggiorna'), azione(ctx, 'Scollega', 'scollega', { leggero: true })))];
  }
  const n = numeriGoogle(g.dati, periodo), { ricerche: parole, pagine } = g.dati.periodi[periodo], indice = g.dati.indice, su = indice.filter(([, x]) => x).length, mancano = indice.filter(([, x]) => x === false).map(([p]) => p);
  return [
    !g.collegato && collegamento(ctx, g),
    h('div', { class: 'griglia quattro' }, numero('Visite da Google', n.visite, n.prima === null ? `fino al ${dataLunga(g.dati.fine)}` : `nei ${periodo} giorni prima erano ${cifre(n.prima)}`), numero('Volte che sei comparso', n.comparse, 'nei risultati di ricerca'),
      numero('Posizione media', n.posizione === null ? 'Nessun dato' : una(n.posizione), 'più è bassa, meglio è'), numero('Pagine su Google', indice.length ? `${su} di ${indice.length}` : 'Nessun dato', mancano.length ? 'le altre sono qui sotto' : null)),
    h('div', { class: 'griglia pari' }, scheda('Visite da Google al giorno', { class: 'piena' }, linea(n.punti, 'Visite da Google', innerWidth < 700 ? 420 : 620), h('p', { class: 'sotto' }, 'Google dà i numeri con due o tre giorni di ritardo.')),
      scheda('Pagine più visitate da Google', { class: 'piena' }, barre(pagine.filter(([, v]) => v > 0).slice(0, 8).map(([u, v]) => [nomePagina(u), v])))),
    h('div', { class: 'griglia' }, scheda('Con quali ricerche ti trovano', { class: 'piena' }, parole.length ? tabella(parole) : h('p', { class: 'sotto' }, 'Ancora nessuna ricerca in questo periodo.'), h('p', { class: 'sotto' }, 'Google non mostra le ricerche fatte da pochissime persone, quindi la somma può essere più bassa del totale.'))),
    mancano.length > 0 && h('div', { class: 'griglia' }, scheda('Pagine non ancora su Google', { class: 'piena modulo' }, h('p', {}, mancano.map(nomePagina).join(', ')), h('p', { class: 'sotto' }, 'Di solito entrano da sole in qualche settimana. Per chiederlo tu: ', via('Search Console', `${CONSOLE}/inspect?${PROPRIETA}`), ', incolla l\'indirizzo della pagina e tocca "Richiedi indicizzazione".'))),
    h('div', { class: 'file' }, g.collegato && azione(ctx, 'Aggiorna adesso', 'aggiorna', { leggero: true }), h('a', { class: 'tasto leggero', href: `${CONSOLE}?${PROPRIETA}`, target: '_blank', rel: 'noopener' }, 'Apri Search Console ↗'), g.collegato && azione(ctx, 'Scollega', 'scollega', { leggero: true })),
    h('p', { class: 'sotto a-capo' }, `Si aggiorna da solo ogni mattina. Ultima lettura: ${new Date(g.dati.letto).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}.`)
  ];
}

const nomePagina = (u) => { const p = decodeURIComponent(u.replace(/^https?:\/\/[^/]+/, '')).replace(/^\/|\/$/g, ''); return p ? p.replace(/^./, (c) => c.toUpperCase()).replaceAll('-', ' ').replaceAll('/', ', ') : 'Home'; };
const tabella = (parole) => h('table', { class: 'tabella' }, h('thead', {}, h('tr', {}, ['Ricerca', 'Visite', 'Comparse', 'Posizione'].map((x) => h('th', { scope: 'col' }, x)))),
  h('tbody', {}, parole.map(([q, v, c, p]) => h('tr', {}, h('td', {}, q), h('td', {}, cifre(v)), h('td', {}, cifre(c)), h('td', { class: p <= 3 ? 'su' : null }, una(p))))));

/** Prima del collegamento: i passi, oppure il tasto se i due codici ci sono già. */
function collegamento(ctx, g) {
  if (g.pronto) return scheda('Collega Search Console', { class: 'piena modulo proposta' }, g.errore && stato('attenzione', g.errore), h('p', {}, 'Google ti chiede il permesso di far leggere al pannello i numeri di Search Console. Il pannello può solo leggere. Usa lo stesso account di Search Console.'), h('div', {}, azione(ctx, 'Collega Google', 'collega')));
  const segreti = ctx.dati.sicurezza?.progetto ? `https://github.com/${ctx.dati.sicurezza.progetto}` : 'https://github.com';
  const passi = [
    ['Con l\'account Google che usi per Search Console apri ', via('la pagina per creare l\'accesso personale', 'https://console.cloud.google.com/auth/overview/personal'), '.'],
    ['Come tipo scegli "Web application". In "Authorized redirect URIs" incolla: ', h('code', {}, `${location.origin}/google/ritorno`)],
    ['Accetta le condizioni e tocca Continue. Compaiono due codici, Client ID e Client secret: lascia la finestra aperta, il secondo si vede una volta sola.'],
    ['Apri ', via('i segreti del progetto', `${segreti}/settings/secrets/actions`), ', tocca "New repository secret" e crea GOOGLE_CLIENT_ID con il primo codice. Poi crea GOOGLE_CLIENT_SECRET con il secondo.'],
    ['Apri ', via('Google Search Console API', 'https://console.cloud.google.com/apis/library/searchconsole.googleapis.com'), ', controlla in alto che ci sia lo stesso progetto e tocca Enable (Abilita).'],
    ['Apri ', via('Pubblica il pannello', `${segreti}/actions/workflows/pubblica-pannello.yml`), ' e tocca "Run workflow". Dopo due minuti ricarica questa pagina: qui trovi il tasto "Collega Google".']];
  return scheda('Collega Search Console', { class: 'piena modulo proposta' }, h('p', {}, 'Si fa una volta sola. Dopo, i numeri arrivano qui da soli ogni mattina. Il pannello può solo leggere.'), h('ol', { class: 'passi' }, passi.map((p) => h('li', {}, p))));
}

// ---------- Chi ti linka ----------

function link(ctx, periodo) {
  const c = ctx.conti;
  if (!c) return [h('p', { class: 'attesa' }, 'I numeri compaiono appena la prima persona apre il sito.')];
  const x = chiLinka(c, ctx.dati.archivio.articoli, sposta(c.oggi, 1 - periodo));
  return [
    h('div', { class: 'griglia quattro' }, numero('Siti che ti linkano', x.siti, 'senza social e motori di ricerca'), numero('Visite dai social', x.social, 'Facebook, Instagram e altri'), numero('Link condivisi aperti', x.condivisi, 'notizie mandate con Condividi'), numero('Articoli che ti nominano', x.citati, 'nei giornali che leggiamo')),
    h('div', { class: 'griglia pari' },
      scheda('Chi ha messo il tuo link', {}, x.posti.length ? x.posti.slice(0, 15).map(posto) : h('p', { class: 'vuoto' }, 'Ancora nessuno in questo periodo.')),
      scheda('Da dove arrivano sul sito', { class: 'piena' }, barre(x.arrivi.slice(0, 9)), h('p', { class: 'sotto a-capo' }, '"Link condivisi" e "Non si sa" comprendono molte chat: l\'app da cui arriva la persona non lo dice.'))),
    h('div', { class: 'griglia' }, scheda('Notizie rilanciate di più', {}, x.condivise.length ? x.condivise.slice(0, 8).map(([a, n]) => h('div', { class: 'riga' }, h('div', { class: 'testi' }, h('b', {}, titoloLeggibile(a)), h('small', {}, `${a.fonte}. Link condiviso aperto ${volte(n)}`)))) : h('p', { class: 'vuoto' }, 'Ancora nessun link condiviso aperto in questo periodo.'))),
    h('div', { class: 'griglia' }, scheda('Cosa non si vede da qui', { class: 'piena modulo' }, h('p', {}, 'Le chat private, i gruppi chiusi, il post preciso e chi l\'ha scritto. Un sito compare solo dopo che qualcuno ha toccato il link.'),
      h('div', {}, h('a', { class: 'tasto leggero', href: `${CONSOLE}/links?${PROPRIETA}`, target: '_blank', rel: 'noopener' }, 'Vedi i link che conosce Google ↗')))),
    h('p', { class: 'sotto' }, 'Conteggio anonimo: si salva solo il nome del sito, per 90 giorni.')
  ];
}

// Il nome di un sito può scriverlo chiunque: si mostra come testo, mai come collegamento da toccare
const posto = (p) => {
  const articolo = p.articolo && urlSicuro(p.articolo.link), sotto = p.articolo ? `${titoloLeggibile(p.articolo)}, ${dataLunga(p.articolo.data.slice(0, 10))}` : p.nuovo || p.visite < 5 ? `${visite(p.visite)}, la prima il ${dataLunga(p.prima)}` : `${visite(p.visite)}, giorno più alto il ${dataLunga(p.picco[0])} con ${cifre(p.picco[1])}`;
  const dentro = [h('div', { class: 'testi' }, h('b', {}, p.nome, p.nuovo && h('span', { class: 'novita' }, 'Nuovo')), h('small', {}, sotto)), h('span', { class: 'etichetta' }, p.tipo), articolo && icona('avanti')];
  return articolo ? h('a', { class: 'riga apre', href: articolo, target: '_blank', rel: 'noopener' }, dentro) : h('div', { class: 'riga' }, dentro);
};
