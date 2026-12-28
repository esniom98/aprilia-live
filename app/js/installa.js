// Aiuta l'utente a mettere l'app nella schermata Home (iPhone e Android).
let evento = null;
globalThis.addEventListener?.('beforeinstallprompt', (e) => {
  e.preventDefault(); // teniamo il messaggio del telefono per mostrarlo quando l'utente tocca il nostro tasto
  evento = e;
  document.dispatchEvent(new Event('al-installabile'));
});

export const installata = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true || window.Capacitor?.isNativePlatform?.() === true;
// L'app Android (APK) apre il sito con "?apk=" e il suo numero, ma solo alla prima pagina: si ricorda finché resta aperta.
try {
  const n = /[?&]apk=(\d{1,6})(&|$)/.exec(location.search)?.[1];
  if (n) sessionStorage.setItem('al_apk', n);
} catch { /* senza memoria l'app funziona lo stesso */ }
/** Il numero dell'APK in uso; 0 se l'app non è stata installata da lì. */
export const numeroApk = () => { try { return Number(sessionStorage.getItem('al_apk')) || 0; } catch { return 0; } };
export const eIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const eAndroid = () => /android/i.test(navigator.userAgent);
export const puoInstallareConUnTocco = () => evento !== null;

export async function installa() {
  if (!evento) return false;
  evento.prompt();
  const scelta = await evento.userChoice;
  evento = null;
  return scelta.outcome === 'accepted';
}

const CHIAVE_BANNER = 'al_banner_installa';
export const bannerChiuso = () => { try { return localStorage.getItem(CHIAVE_BANNER) === '1'; } catch { return false; } };
export const chiudiBanner = () => { try { localStorage.setItem(CHIAVE_BANNER, '1'); } catch { /* niente */ } };
