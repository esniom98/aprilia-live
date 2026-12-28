# L'app Android e come si installa

> 28 dicembre 2026. Decisione di Simone: l'app si scarica **dal nostro sito**, non dal Play Store.
> Ci aveva ripensato la mattina stessa, ma il Play Store con un account personale obbliga a far provare l'app a 12 persone e a mostrare il proprio nome (sezione 6).

## 1. In breve

- **Pagina unica: `aprilialive.it/scarica`.** Riconosce il telefono e mostra solo i passi che servono.
- **Android:** un tasto installa l'app con un tocco (da Chrome, senza avvisi). Sotto c'è il file APK, per chi non usa Chrome o preferisce il file.
- **iPhone:** si aggiunge alla schermata Home da Safari, in tre passi.
- **Computer:** un codice da inquadrare porta alla pagina giusta sul telefono.
- **Aggiornamenti:** le modifiche normali arrivano dal sito, in tutti i casi. Nessuno deve riscaricare niente.

## 2. La pagina per scaricare (`app/scarica/`)

`index.html` sono i testi, `pagina.css` l'aspetto, `pagina.js` i passi giusti per ogni telefono e i dati che si aggiornano.

**Cosa c'è, in ordine:** installazione, "Adesso ad Aprilia", cosa trovi, perché puoi fidarti, scheda dell'app, domande frequenti. Sul computer sta su due colonne.

| Si aggiorna da solo | Da dove |
|---|---|
| Meteo, farmacia di turno, numero di notizie, prezzo più basso | gli stessi dati e le stesse frasi del menù (`schedeMenu`); se mancano, il riquadro non si vede |
| Versione | `app/js/config.js` |
| Data e ultima novità | `dati/novita.json` |

Il resto è testo fisso: **va cambiato a mano se si aggiunge o si toglie una sezione.** Niente nomi di persone: chi scrive usa info@aprilialive.it.

| Chi la apre | Cosa vede |
|---|---|
| Android | "Installa l'app". Se il browser non permette il tocco unico, compaiono i tre passi dal menù. Poi "Scarica il file APK", con i passi che compaiono dopo il tocco |
| Android, dentro Facebook, Instagram e simili | "Apri in Chrome": lì dentro non si può installare |
| iPhone | I tre passi con i simboli da cercare |
| iPhone, dentro Facebook, Instagram e simili | "Copia l'indirizzo", da aprire in Safari |
| Computer | Il codice (`app/icone/qr.svg`) e, con Chrome o Edge, "Installa su questo computer" |
| Chi l'ha già installata | "L'app è installata" |

**Nel sito:** una striscia "Installa" in cima al menù e alle Notizie, solo sul telefono e solo a chi non ha l'app. Si chiude con la X e non torna. In Impostazioni resta "Installa l'app". Codice in `app/js/viste-installa.js` e `installa.js`.

## 3. Come è fatta l'app (cartella `android/`)

| Cosa | Scelta | Perché |
|---|---|---|
| Tecnica | Trusted Web Activity: apre aprilialive.it a tutto schermo | Un solo codice per Android, iPhone e sito. Prima era previsto Capacitor: avrebbe chiesto un file nuovo, o un sistema di aggiornamento in più, a ogni modifica |
| Nome tecnico | `it.aprilialive.app` | Se cambia, per i telefoni è un'altra app |
| Android | da 8 in su, costruita per Android 16 | |
| Serve un browser | Chrome o un altro compatibile | È lui che disegna le pagine |
| Posizione | la chiede l'app, solo quando si tocca "vicino a me" | Da provare su un telefono vero |
| Notifiche | non ci sono ancora | Serviranno un file nuovo |
| Icona | presa da `app/icone/` | Se cambia, chi ha l'APK deve riscaricarlo per vederla |

- **Legame con il sito:** `app/.well-known/assetlinks.json` contiene l'impronta della nostra chiave. Senza, in alto compare la barra con l'indirizzo. Fa anche aprire nell'app i collegamenti ad aprilialive.it.
- **Statistiche:** chi usa l'APK è contato come "Android, APK" nel pannello.

## 4. Fare un APK nuovo

Serve solo per icona, notifiche, permessi o versioni nuove di Android.

1. Alzare `versioneCodice` e `versioneNome` in `android/gradle.properties`.
2. `android.yml` lo costruisce da solo, senza firma, e lo prova su un telefono finto: tutto schermo e apertura degli articoli.
3. Claude scarica il file, lo firma con `zipalign` e `apksigner` e lo mette in `app/scarica/aprilia-live.apk`.

## 5. La chiave di firma

- È nella cartella privata del progetto, `play-store/chiave/`, con la password. **Mai su GitHub**, che è pubblico. Simone ne tiene una copia in un altro posto sicuro.
- **Se si perde**, chi ha l'APK deve disinstallarlo e installare quello nuovo.

## 6. Regole di Google (lette il 28/12/2026)

- **Fuori dallo store, dal 2027:** Google comincia a [controllare chi pubblica le app](https://developer.android.com/blog/posts/android-developer-verification-2027) anche per gli APK, un po' alla volta in tutti i Paesi. Per l'Italia non c'è una data. Quando arriva, o Simone si fa verificare da Google con un documento, o chi installa l'APK deve fare passi in più. **Per questo il primo tasto della pagina installa da Chrome.**
- **Play Store, se un giorno si cambia idea:** con un account personale servono [12 tester per 14 giorni](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en), 25 dollari e il [nome legale visibile](https://support.google.com/googleplay/android-developer/answer/13628312?hl=en). Con un'associazione comparirebbe il nome dell'associazione, che deve avere un [codice D-U-N-S](https://support.google.com/googleplay/android-developer/answer/13634885). L'app è già costruita secondo le regole tecniche dello store.
