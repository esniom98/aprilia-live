#!/usr/bin/env bash
# Prova l'app su un telefono Android finto e salva le schermate in schermate/. Lo lancia android.yml, a telefono già acceso.
set -eu
mkdir -p schermate
foto() { adb exec-out screencap -p > "schermate/$1.png"; }

# La barra con l'indirizzo si vede? Nell'app non deve esserci, sull'articolo di un giornale sì (con la X per chiudere).
schermo() { for _ in 1 2 3; do adb shell uiautomator dump /sdcard/schermo.xml > /dev/null 2>&1 && adb shell cat /sdcard/schermo.xml && return; sleep 3; done; echo 'schermo non letto'; }
barra() { # $1: si o no; $2: dove siamo
  local s; s=$(schermo)
  local c=no; grep -q 'com.android.chrome:id/url_bar' <<< "$s" && c=si
  if [ "$c" != "$1" ] || [[ "$s" == *'schermo non letto'* ]]; then
    echo "::error::$2: barra dell'indirizzo = $c, doveva essere $1"
    grep -o 'resource-id="[^"]\+"' <<< "$s" | sort -u | head -40 || true
    esito=1
  else echo "bene: $2"; fi
}
esito=0

adb install -r prova.apk
# Senza la presentazione iniziale di Chrome, e fidandosi del sito anche se la firma di prova non è in assetlinks.json
adb shell 'echo "chrome --disable-fre --no-default-browser-check --no-first-run --disable-digital-asset-link-verification-for-url=https://aprilialive.it" > /data/local/tmp/chrome-command-line'
adb shell am set-debug-app --persistent com.android.chrome
adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS || true

# Gli avvisi di altre app lente del telefono finto ("Pixel Launcher non risponde") coprirebbero la nostra
adb shell settings put global hide_error_dialogs 1

adb logcat -c
adb shell am start -W -n it.aprilialive.app/.Avvio
sleep 2; foto 1-avvio
sleep 25; foto 2-menu
adb shell am start -W -a android.intent.action.VIEW -d https://aprilialive.it/farmacie it.aprilialive.app
sleep 15; foto 3-farmacie
adb shell am start -W -a android.intent.action.VIEW -d https://aprilialive.it/notizie it.aprilialive.app
sleep 15; foto 4-notizie; barra no 'Notizie a tutto schermo'
adb shell input tap 436 1280 # il titolo della seconda notizia
sleep 15; foto 5-articolo; barra si 'Articolo del giornale'

adb logcat -d > schermate/registro.txt
if grep -A5 'FATAL EXCEPTION' schermate/registro.txt | grep -q 'it.aprilialive.app'; then echo '::error::L'"'"'app si è chiusa da sola'; exit 1; fi
adb shell pidof it.aprilialive.app
exit $esito
