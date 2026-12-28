#!/usr/bin/env bash
# Prova l'app su un telefono Android finto e salva le schermate in schermate/. Lo lancia android.yml, a telefono già acceso.
set -eu
mkdir -p schermate
foto() { adb exec-out screencap -p > "schermate/$1.png"; }

adb install -r prova.apk
# Senza la presentazione iniziale di Chrome, e fidandosi del sito anche se la firma di prova non è in assetlinks.json
adb shell 'echo "chrome --disable-fre --no-default-browser-check --no-first-run --disable-digital-asset-link-verification-for-url=https://aprilialive.it" > /data/local/tmp/chrome-command-line'
adb shell am set-debug-app --persistent com.android.chrome
adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS || true

adb logcat -c
adb shell am start -W -n it.aprilialive.app/.Avvio
sleep 2; foto 1-avvio
sleep 25; foto 2-menu
adb shell am start -W -a android.intent.action.VIEW -d https://aprilialive.it/farmacie it.aprilialive.app
sleep 15; foto 3-farmacie
adb shell am start -W -a android.intent.action.VIEW -d https://aprilialive.it/notizie it.aprilialive.app
sleep 15; foto 4-notizie
adb shell input tap 436 1280 # il titolo della seconda notizia
sleep 15; foto 5-articolo

adb logcat -d > schermate/registro.txt
if grep -A5 'FATAL EXCEPTION' schermate/registro.txt | grep -q 'it.aprilialive.app'; then echo '::error::L'"'"'app si è chiusa da sola'; exit 1; fi
adb shell pidof it.aprilialive.app
