// La pagina Scarica: mostra i passi del telefono che la apre e riempie da sola versione, date e dati di oggi.
import { installata, eIos, eAndroid, puoInstallareConUnTocco, installa } from '../js/installa.js';
import { h, icona } from '../js/dom.js';
import { VERSIONE_APP, URL_NOVITA, URL_NOTIZIE, URL_METEO, URL_TURNO, URL_FARMACIE, URL_CARBURANTI } from '../js/config.js';
import { SIMBOLI_SEZIONI, dataVersione } from '../js/novita.js';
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
if (mio !== 'android') { mostra('installa', false); mostra('nota-installa', false); } // l'installazione con un tocco vale solo per il dispositivo che si ha in mano

const finito = () => { mostra('fatto'); for (const id of ['android', 'iphone', 'computer', 'altri']) mostra(id, false); scrollTo(0, 0); };
if (installata()) finito();
addEventListener('appinstalled', finito);

$('installa').onclick = async () => { if (puoInstallareConUnTocco()) await installa(); else scopri('passi-chrome'); };
$('apk').addEventListener('click', () => scopri('passi-apk'));
const suComputer = () => mostra('installa-computer', mio === 'computer' && puoInstallareConUnTocco());
suComputer();
document.addEventListener('al-installabile', suComputer);
$('installa-computer').onclick = async () => { await installa(); suComputer(); };
$('copia').onclick = async (e) => { try { await navigator.clipboard.writeText('https://aprilialive.it/scarica/'); e.target.textContent = 'Copiato: ora apri Safari'; } catch { e.target.textContent = 'Tieni premuto l\'indirizzo qui sotto'; } };

// --- Quello che si aggiorna da solo. Un dato che non arriva resta nascosto: la pagina serve comunque a installare. ---
for (const li of document.querySelectorAll('.servizi li')) li.prepend(icona(SIMBOLI_SEZIONI[li.dataset.segno]));

const leggi = (indirizzi) => scaricaJson(indirizzi).catch(() => null);
const riga = (nome, testo) => { const el = document.querySelector(`[data-riga="${nome}"]`); el.lastElementChild.textContent = testo; el.hidden = !testo; };
riga('versione', VERSIONE_APP);
leggi(URL_NOVITA).then((d) => {
  const v = d?.versioni?.find((x) => x.versione === VERSIONE_APP);
  riga('data', dataVersione(v?.data));
  riga('novita', v?.titolo ?? '');
});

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
