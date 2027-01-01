#!/usr/bin/env bash
# Prova l'app su un telefono Android finto e salva le schermate in schermate/. Lo lancia android.yml, a telefono già acceso.
set -eu
mkdir -p schermate
foto() { adb exec-out screencap -p > "schermate/$1.png"; }
schermo() { for _ in 1 2 3 4; do adb shell uiautomator dump /sdcard/schermo.xml > /dev/null 2>&1 && adb shell cat /sdcard/schermo.xml && return; sleep 3; done; echo 'schermo non letto'; }

esito=0
# controlla "dove siamo" "quello che si deve vedere". Chrome non deve comparire mai.
controlla() {
  local s
  for _ in 1 2 3 4; do s=$(schermo); if grep -qE "$2" <<< "$s"; then break; fi; sleep 4; done # la pagina può metterci un attimo a farsi leggere
  if grep -q 'com.android.chrome' <<< "$s"; then echo "::error::$1: si vede Chrome"; esito=1; fi
  if grep -qE "$2" <<< "$s"; then echo "bene: $1"; else
    echo "::error::$1: non trovo $2"; esito=1
    grep -oE '(text|content-desc|resource-id|package)="[^"]+"' <<< "$s" | sort -u | head -60 || true
  fi
}
# Tocca il centro dell'elemento che contiene il testo; se non c'è non fa niente
tocca() {
  local b; b=$(schermo | tr '>' '\n' | grep -E "$1" | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' ') || true
  [ -n "$b" ] || { echo "non c'è da toccare: $1"; return 1; }
  set -- $b
  adb shell input tap $((($1 + $3) / 2)) $((($2 + $4) / 2))
}
NOSTRA='package="it.aprilialive.app"'
apri() { adb shell am start -W -a android.intent.action.VIEW -d "https://aprilialive.it/$1" it.aprilialive.app > /dev/null; sleep 12; }

adb install -r prova.apk
# Gli avvisi di altre app lente del telefono finto ("Pixel Launcher non risponde") coprirebbero la nostra
adb shell settings put global hide_error_dialogs 1
# Appena acceso, il telefono finto può non avere ancora internet
for _ in $(seq 30); do adb shell 'echo | nc -w 3 aprilialive.it 443' > /dev/null 2>&1 && break; sleep 2; done # il nome non basta: il sito deve rispondere
adb logcat -c

adb shell am start -W -n it.aprilialive.app/.Avvio
sleep 2; foto 1-avvio
sleep 23; foto 2-menu; controlla 'Menù nella nostra finestra' "$NOSTRA"; controlla 'Il menù è pieno' 'Farmaci'

apri farmacie; foto 3-farmacie
# Un PDF dei turni: lo scarica il telefono nella cartella dell'app
if tocca 'Turni di [A-Z][a-z]+ 20'; then
  sleep 3; foto 3-anteprima; tocca 'Scarica il PDF' || true
  sleep 3; foto 3-pdf; pdf=''
  for _ in 1 2 3 4 5 6; do pdf=$(adb shell ls /sdcard/Android/data/it.aprilialive.app/files/Download 2> /dev/null | grep -m1 '\.pdf' || true); [ -n "$pdf" ] && break; sleep 4; done
  if [ -n "$pdf" ]; then echo "bene: PDF scaricato, $pdf"; else echo '::error::il PDF dei turni non si scarica'; esito=1; fi
else echo '::error::manca il riquadro Turni del mese'; esito=1; fi
apri carburanti
if tocca '[Vv]icin'; then sleep 4; foto 4-posizione; controlla 'Chiede la posizione' 'permissioncontroller'; tocca 'permission_deny_button' || esito=1; sleep 4; controlla 'Senza permesso si va avanti' 'Dal più vicino|Vicino a me'; else esito=1; fi

apri notizie; foto 5-notizie; controlla 'Notizie' "$NOSTRA"
for y in 1280 1500 1050 800; do # il titolo di una notizia
  adb shell input tap 436 $y; sleep 12
  if schermo | grep -q 'it.aprilialive.app:id/chiudi'; then break; fi
done
foto 6-articolo; controlla 'Articolo con la nostra barra' 'it.aprilialive.app:id/chiudi'; controlla 'Tasto per il browser' 'Apri nel browser'
if tocca 'id/condividi'; then sleep 5; foto 6-condividi; controlla 'Menù per condividere la notizia' 'aprilialive.it/n/|https?://'; adb shell input keyevent 4; sleep 2; else esito=1; fi
if tocca 'id/chiudi'; then sleep 4; foto 7-chiuso; controlla 'La X torna alle notizie' 'Cerca nelle notizie'; schermo | grep -q 'id/chiudi' && { echo '::error::la X non chiude'; esito=1; }; fi

# Il pannello, dalla riga nelle Impostazioni: si apre nella nostra finestra e il telefono concede l'impronta. Con i componenti vecchi l'app va avanti con la password
apri 'impostazioni?pannello=si'; foto 8-impostazioni
adb shell input swipe 500 1800 500 600; sleep 3 # la riga è in fondo: prima di scorrere sta sotto la barra, e si toccherebbe quella
for _ in 1 2 3; do if tocca 'Numeri, notizie|"Pannello"'; then break; fi; adb shell input swipe 500 1800 500 600; sleep 3; done
sleep 12; foto 9-pannello; controlla 'Pannello nella nostra finestra' 'it.aprilialive.app:id/chiudi'; controlla 'Pagina per entrare' 'Password dimenticata'
if [ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" -ge 36 ]; then attesa='impronta permessa'; else attesa='impronta non disponibile'; fi
if adb logcat -d -s ApriliaLive | grep "$attesa"; then echo "bene: $attesa"; else echo "::error::mi aspettavo: $attesa"; adb logcat -d -s ApriliaLive; adb shell dumpsys webviewupdate | head -5; esito=1; fi

# L'immagine di un messaggio: dal pannello si apre la galleria e la foto scelta arriva alla pagina
adb push schermate/2-menu.png /sdcard/Pictures/prova.png > /dev/null
adb shell content call --uri content://media --method scan_volume --arg external_primary > /dev/null || true
nostro=$(adb shell pidof it.aprilialive.app | tr -d '\r') # a parte: dentro la riga sotto mangerebbe quello che legge grep
porta=$(adb shell cat /proc/net/unix | grep -ow "webview_devtools_remote_$nostro" | head -1 || true) # solo la nostra pagina: quelle di altre app addormentate non rispondono
if [ -n "$porta" ]; then
  adb forward tcp:9333 "localabstract:$porta" > /dev/null
  pagina() { node --experimental-websocket android/prova/scegli-immagine.mjs "$1" 2>&1 || true; }
  pagina tocca; sleep 6; foto 9-scegli-immagine; controlla 'Si apre la galleria' 'package="com.(google.)?android.(documentsui|providers.media[a-z.]*|photopicker)'
  tocca 'Photo taken|Media item|prova.png' || true; sleep 6; foto 9-immagine-scelta
  arrivata=$(pagina leggi)
  if grep -q '^immagine [0-9]' <<< "$arrivata"; then echo "bene: $arrivata"; else echo "::error::la foto scelta non arriva: $arrivata"; esito=1; schermo | grep -oE '(text|content-desc|resource-id|package)="[^"]+"' | sort -u | head -60 || true; fi
elif [ "$attesa" = 'impronta permessa' ]; then echo '::error::non riesco a parlare con la pagina del pannello'; esito=1
else echo 'scelta di un'"'"'immagine non provata: con i componenti vecchi non si parla con la pagina'; fi

# Senza internet: l'app si apre lo stesso, con le ultime notizie scaricate
adb shell svc wifi disable; adb shell svc data disable; sleep 3
adb shell am force-stop it.aprilialive.app
adb shell am start -W -n it.aprilialive.app/.Avvio
sleep 12; foto 10-senza-rete; controlla 'Si apre senza internet' 'Farmaci'

adb logcat -d > schermate/registro.txt
if grep -A8 'FATAL EXCEPTION' schermate/registro.txt | grep 'it.aprilialive.app'; then echo '::error::L'"'"'app si è chiusa da sola'; exit 1; fi
adb shell pidof it.aprilialive.app
exit $esito
