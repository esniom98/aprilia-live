// Sicurezza: quando scadono chiavi e dominio, con i passi per rinnovare, e l'ultima copia di sicurezza. Le date le legge ogni giorno sicurezza/scadenze.mjs.
import { h, stato, testa, scheda } from './pezzi.js';
import { scadenzeAccessi } from './conti.js';

const conAnno = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', year: 'numeric' });
const via = (testo, href) => h('a', { href, target: '_blank', rel: 'noopener' }, `${testo} ↗`);

/** La scadenza in parole semplici. */
export function frase({ cosa, esito, data, giorni }) {
  if (esito === 'manca') return cosa === 'copia' ? 'ancora nessuna copia' : 'data non ancora letta';
  if (esito === 'mai') return 'non ha una scadenza';
  if (esito === 'rifiutata') return 'non funziona più, va rifatta';
  if (cosa === 'copia') return `ultima il ${conAnno(data)}`;
  if (giorni < 0) return `scaduta il ${conAnno(data)}`;
  return `scade ${giorni === 0 ? 'oggi' : giorni === 1 ? 'domani' : `il ${conAnno(data)}, tra ${giorni} giorni`}`;
}

// Cosa si ferma, e cosa fare in ordine. p: indirizzo del progetto su GitHub
const PASSI = {
  github: { senza: 'Il pannello non legge e non salva più. L\'app e il sito restano online.', passi: (p) => [
    ['Apri ', via('le tue chiavi su GitHub', 'https://github.com/settings/personal-access-tokens'), ' e tocca quella del pannello.'],
    ['Tocca "Regenerate token", scegli la durata più lunga e copia la chiave nuova. Si vede una volta sola.'],
    ['Apri ', via('i segreti del progetto', `${p}/settings/secrets/actions`), ', tocca la matita accanto a PANNELLO_GITHUB_TOKEN, incolla e salva.'],
    ['Apri ', via('Pubblica il pannello', `${p}/actions/workflows/pubblica-pannello.yml`), ' e tocca "Run workflow".'],
    ['Dopo due minuti ricarica il pannello: se le notizie si vedono, è a posto.']] },
  ponte: { senza: 'Le notizie non si aggiornano più e le novità non arrivano sul sito. Quello che è già online resta.', passi: (p) => [
    ['Apri ', via('le tue chiavi su GitHub', 'https://github.com/settings/personal-access-tokens'), ' e tocca quella chiamata "aprilia-live-ponte".'],
    ['Tocca "Regenerate token", scegli 366 giorni e copia la chiave nuova. Si vede una volta sola.'],
    ['Apri ', via('i segreti del progetto', `${p}/settings/secrets/actions`), ', tocca la matita accanto a CHIAVE_PONTE, incolla e salva.'],
    ['Apri ', via('Collega il repository pubblico', `${p}/actions/workflows/collega-pubblico.yml`), ' e tocca "Run workflow": copia la chiave anche nel repository dei dati.']] },
  cloudflare: { senza: 'Le novità non arrivano più sul sito e si ferma la copia di sicurezza. Quello che è già online resta.', passi: (p) => [
    ['Apri ', via('i tuoi token su Cloudflare', 'https://dash.cloudflare.com/profile/api-tokens'), ' e trova quello di Aprilia Live.'],
    ['Se non è ancora scaduto: tocca i tre puntini, "Edit", e sposta avanti la data in fondo (TTL). Hai finito: la chiave resta la stessa.'],
    ['Se è già scaduto: tocca i tre puntini, "Roll", e copia il token nuovo.'],
    ['Solo in questo caso apri ', via('i segreti del progetto', `${p}/settings/secrets/actions`), ', tocca la matita accanto a CLOUDFLARE_API_TOKEN, incolla e salva.'],
    ['Se il progetto è già diviso in codice e dati, apri anche ', via('Collega il repository pubblico', `${p}/actions/workflows/collega-pubblico.yml`), ' e tocca "Run workflow": copia il token nel repository dei dati.']] },
  dominio: { senza: 'Si spengono il sito, l\'app per chi la apre da aprilialive.it, il pannello e l\'email info@aprilialive.it.', passi: () => [
    ['Entra nell\'', via('area clienti di Aruba', 'https://admin.aruba.it'), '.'],
    ['Apri il dominio aprilialive.it e controlla che il rinnovo automatico sia acceso e che la carta sia valida.'],
    ['Se non è automatico, rinnova a mano almeno due settimane prima.'],
    ['Nella stessa pagina controlla anche la scadenza della casella email: può averne una sua, che da qui non si legge.']] },
  copia: { senza: 'Se il progetto su GitHub venisse cancellato, si recupererebbe solo l\'ultima copia riuscita.', passi: (p) => [
    ['Apri ', via('Copia di sicurezza e scadenze', `${p}/actions/workflows/proteggi.yml`), ' e tocca "Run workflow".'],
    ['Se diventa rosso, scrivi a Claude: "la copia di sicurezza non riesce".']] }
};

export function sicurezza({ dati }) {
  const voci = scadenzeAccessi(dati.sicurezza, Date.now());
  if (!voci.length) return [testa('Sicurezza', 'Scadenze e copia di sicurezza'), h('p', { class: 'attesa' }, 'Le scadenze non si leggono. Riprova tra poco.')];
  const progetto = `https://github.com/${dati.sicurezza.progetto}`, letto = Math.max(...voci.map((v) => v.controllato ?? 0));
  return [
    testa('Sicurezza', ['Quando scadono le chiavi e il dominio, e cosa fare', letto ? `Controllo automatico ogni giorno. Ultimo: ${new Date(letto).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long' })}` : 'Il primo controllo deve ancora partire']),
    h('div', { class: 'griglia pari' }, voci.map((v) => scheda(v.nome, { class: 'piena modulo' },
      stato(v.esito === 'rifiutata' || (v.urgente && v.giorni <= 7) ? 'male' : v.urgente || v.esito === 'manca' ? 'attenzione' : 'bene', frase(v).replace(/^./, (c) => c.toUpperCase())),
      h('details', { open: v.urgente }, h('summary', {}, v.cosa === 'copia' ? 'Come rifarla subito' : 'Passi per rinnovare'), h('ol', {}, PASSI[v.cosa].passi(progetto).map((passo) => h('li', {}, passo)))),
      h('p', { class: 'sotto' }, `${v.cosa === 'copia' ? 'Perché serve' : 'Se scade'}: ${PASSI[v.cosa].senza[0].toLowerCase()}${PASSI[v.cosa].senza.slice(1)}`))))
  ];
}
