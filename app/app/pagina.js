// La pagina Scarica: fa vedere i passi del telefono che la apre e i dati di oggi.
import { installata, eIos, eAndroid, puoInstallareConUnTocco, installa, nellApp, numeroApk } from '../js/installa.js';
import { h, icona } from '../js/dom.js';
import { URL_NOTIZIE, URL_METEO, URL_TURNO, URL_FARMACIE, URL_CARBURANTI, APK_PER_TUTTI } from '../js/config.js';
import { SIMBOLI_SEZIONI } from '../js/novita.js';
import { scaricaJson } from '../js/dati.js';

const $ = (id) => document.getElementById(id);
const mostra = (id, si = true) => { $(id).hidden = !si; };
const scopri = (id) => { mostra(id); $(id).focus({ preventScroll: true }); $(id).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

const mio = eIos() ? 'iphone' : eAndroid() ? 'android' : 'computer';
const dentroUnApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Twitter|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent);
for (const id of ['android', 'iphone', 'computer']) if (id !== mio && id !== 'computer') $('altri').append($(id));
if (mio !== 'computer') mostra('computer', false);
mostra('altri');
if (mio === 'computer') $('altri').firstElementChild.textContent = 'I passi per Android e iPhone';
if (dentroUnApp && mio !== 'computer') { mostra(`dentro-${mio}`); mostra(mio, false); }
if (mio !== 'android') { mostra('installa', false); mostra('nota-installa', false); mostra('android-altrove'); }

const vecchia = nellApp() && numeroApk() < APK_PER_TUTTI;
const finito = () => { mostra(vecchia ? 'nuova' : 'fatto'); mostra('riscarica', mio === 'android' && !nellApp()); for (const id of ['android', 'iphone', 'computer', 'altri', 'dentro-android', 'dentro-iphone']) mostra(id, false); scrollTo(0, 0); };
if (installata()) finito();
addEventListener('appinstalled', finito);
$('aggiorna').addEventListener('click', () => { $('nuova-testo').textContent = 'Quando ha finito, tocca la notifica del file, poi "Aggiorna".'; });

// Un tasto solo. Il browser che sa installare lo fa con un tocco; gli altri scaricano il file, e compaiono i passi per aprirlo.
const tasto = $('installa');
const pronto = new Promise((ok) => { document.addEventListener('al-installabile', ok, { once: true }); setTimeout(ok, 2500); }); // il permesso di installare può arrivare un attimo dopo la pagina
let scarica = false;
tasto.addEventListener('click', async (e) => {
  if (scarica) { scopri('passi-apk'); return; }
  e.preventDefault();
  tasto.textContent = 'Un attimo…';
  await pronto;
  tasto.textContent = 'Installa l\'app';
  if (puoInstallareConUnTocco()) { await installa(); return; }
  scarica = true;
  tasto.click();
});
// Chi ha già l'app e torna qui dal browser non deve installarla due volte
navigator.getInstalledRelatedApps?.().then((app) => { if (app.length) finito(); }).catch(() => {});

const suComputer = () => mostra('installa-computer', mio === 'computer' && puoInstallareConUnTocco());
suComputer();
document.addEventListener('al-installabile', suComputer);
$('installa-computer').onclick = async () => { await installa(); suComputer(); };
$('copia').onclick = async (e) => { try { await navigator.clipboard.writeText('https://aprilialive.it/app'); e.target.textContent = 'Copiato: ora apri Safari'; } catch { e.target.textContent = 'Tieni premuto l\'indirizzo qui sotto'; } };

// --- Quello che si aggiorna da solo. Un dato che non arriva resta nascosto: la pagina serve comunque a installare. ---
for (const li of document.querySelectorAll('.servizi li')) li.prepend(icona(SIMBOLI_SEZIONI[li.dataset.segno]));

const leggi = (indirizzi) => scaricaJson(indirizzi).catch(() => null);

// Le stesse frasi delle schede del menù, così app e pagina dicono la stessa cosa
async function adesso() {
  // caricati dopo, così il tasto per installare è pronto subito anche con poca rete
  const [{ schedeMenu }, { oraAggiornamento, datiFermi }] = await Promise.all([import('../js/viste-menu.js'), import('../js/logica.js')]);
  const [notizie, meteo, turno, farmacie, carburanti] = await Promise.all([URL_NOTIZIE, URL_METEO, URL_TURNO, URL_FARMACIE, URL_CARBURANTI].map(leggi));
  const s = schedeMenu({ dati: notizie ?? {}, meteo, turno, farmacie, carburanti, impostazioni: {} });
  const fresche = notizie?.storie?.length && !datiFermi(notizie.aggiornato);
  const schede = [
    s.meteo.gradi && ['meteo', 'Meteo', `${s.meteo.simbolo} ${s.meteo.gradi}`, s.meteo.testo],
    s.farmacie.nome === 'Farmacia di turno' && ['farmacie', s.farmacie.nome, s.farmacie.evidenza, s.farmacie.sotto],
    fresche && ['notizie', 'Notizie', `${notizie.storie.length} notizie`, `Aggiornate alle ${oraAggiornamento(notizie.aggiornato)}`],
    s.carburanti.sotto && ['carburanti', s.carburanti.nome, s.carburanti.evidenza, s.carburanti.sotto]
  ].filter(Boolean);
  if (schede.length < 2) return;
  $('adesso-schede').replaceChildren(...schede.map(([id, nome, evidenza, sotto]) => h('a', { href: id, 'data-segno': id }, h('b', {}, nome), h('strong', {}, evidenza), h('span', {}, sotto))));
  $('adesso-ora').textContent = 'Sono i dati veri dell\'app, letti in questo momento.';
  mostra('adesso');
}
adesso().catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden) adesso().catch(() => {}); }); // chi torna sulla pagina trova i dati nuovi
