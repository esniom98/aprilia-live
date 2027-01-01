# L'app Android e come si installa

> 28 dicembre 2026. Decisione di Simone: l'app si scarica **dal nostro sito**, non dal Play Store.
> Ci aveva ripensato la mattina stessa, ma il Play Store con un account personale obbliga a far provare l'app a 12 persone e a mostrare il proprio nome (sezione 6).

## 1. In breve

- **Pagina unica: `aprilialive.it/app`.** Riconosce il telefono e mostra solo i passi che servono.
- **Android: un tasto solo, "Installa l'app"** (deciso da Simone il 28/12: "un solo modo per scaricarla"). Se il browser sa installare, basta un tocco. Con gli altri lo stesso tasto scarica il file APK e mostra i passi.
- **iPhone:** si aggiunge alla schermata Home da Safari, in tre passi.
- **Computer:** un codice da inquadrare porta alla pagina giusta sul telefono.
- **Aggiornamenti:** le modifiche normali arrivano dal sito, in tutti i casi. Nessuno deve riscaricare niente, tranne chi ha l'APK quando cambia l'icona: glielo dice l'app (sezione 4).

## 2. La pagina per scaricare (`app/app/`)

**Indirizzo (30/12, scelta di Simone: "/app"):** prima era `/scarica`. Il vecchio indirizzo rimanda al nuovo, file APK compreso, e **non si toglie mai**: è nei link già mandati e nelle app già installate. Anche `/download` porta qui. I rinvii sono in `_redirects`, scritto da `sito/genera.mjs`.

**Condividere una pagina (31/12, richiesta di Simone: "condividere esternamente e facilmente le varie pagine"):** in Meteo, Farmacie, Rifiuti, Trasporti, Carburanti, Numeri utili e Necrologi il tasto in alto a destra apre subito il menù del telefono con il link di quella pagina e la riga "📲 App gratis: aprilialive.it/app" (`messaggioPagina` in `app/js/viste-condividi.js`). Nelle Notizie no: con un terzo tasto erano "troppi pulsanti in alto a destra" (Simone, 31/12), e ogni notizia ha già il suo Condividi. Dai Rifiuti parte il link generale, non la zona: chi lo riceve sceglie la sua. Immagine e titolo in chat sono in `sito/anteprime.mjs`. Proposte in `app-prove/condividi-pagine/`.

**Condividere l'app (30/12, richiesta di Simone: "facilmente condivisibile anche dagli utenti"):** nel menù il tasto in alto a destra, al posto delle Impostazioni (scelta di Simone; le Impostazioni si aprono da Sezioni), dalla 0.48.0 con la scritta "Condividi" sotto il simbolo (1/1, Simone: "Non è molto intuitivo al momento"; scelta B, `app-prove/condividi-home/`), e la riga "Condividi l'app" in Sezioni e nelle Impostazioni (`app/js/viste-condividi.js`). Apre un pannello con il codice da inquadrare, "Manda a qualcuno" (il menù di condivisione del telefono) e "Copia il link". Il messaggio è "Prova Aprilia Live, l'app gratis per chi vive ad Aprilia 👇" con il link. L'anteprima in chat (immagine `app/icone/link/app.jpg`, scelta "Telefono con l'app", titolo e didascalia) è in cima a `app/app/index.html`; l'immagine va rifatta se il menù cambia aspetto. Proposte, schermate e sorgenti in `app-prove/condividi-app/`.

`index.html` sono i testi, `pagina.css` l'aspetto, `pagina.js` i passi giusti per ogni telefono e i dati che si aggiornano.

**Cosa c'è, in ordine:** installazione, "Adesso ad Aprilia", cosa trovi, perché puoi fidarti, scheda dell'app, domande frequenti. Sul computer sta su due colonne.

| Si aggiorna da solo | Da dove |
|---|---|
| Meteo, farmacia di turno, numero di notizie, prezzo più basso | gli stessi dati e le stesse frasi del menù (`schedeMenu`); se mancano, il riquadro non si vede |

Il resto è testo fisso: **va cambiato a mano se si aggiunge o si toglie una sezione.** Niente nomi di persone: chi scrive usa info@aprilialive.it.

| Chi la apre | Cosa vede |
|---|---|
| Android | "Installa l'app": un tocco se il browser lo permette, altrimenti il file APK e i passi per aprirlo |
| Android, dentro Facebook, Instagram e simili | "Apri nel browser" (quello scelto sul telefono): lì dentro non si può installare |
| iPhone | I tre passi con i simboli da cercare |
| iPhone, dentro Facebook, Instagram e simili | "Copia l'indirizzo", da aprire in Safari |
| Computer | Il codice (`app/icone/qr.svg`) e, con Chrome o Edge, "Installa su questo computer" |
| Chi l'ha già installata | "L'app è installata", anche se torna dal browser (`related_applications` nel manifest) |

**Nel sito:** una striscia "Installa" in cima al menù e alle Notizie, solo sul telefono e solo a chi non ha l'app. Si chiude con la X e non torna. In Impostazioni resta "Installa l'app". Codice in `app/js/viste-installa.js` e `installa.js`.

## 3. Come è fatta l'app (cartella `android/`)

| Cosa | Scelta | Perché |
|---|---|---|
| Tecnica | Una finestra nostra (WebView) che mostra aprilialive.it. Una sola libreria, `androidx.webkit` di Google, per l'impronta | Un solo codice per Android, iPhone e sito. La prima versione (1.0.1) passava da Chrome, che scriveva in basso "In esecuzione in Chrome": Simone non lo vuole (28/12) e non si può spegnere |
| Nome tecnico | `it.aprilialive.app` | Se cambia, per i telefoni è un'altra app |
| Android | da 8 in su, costruita per Android 16 | |
| Articoli dei giornali | `Articolo.java`: barra nostra con X, nome del sito, Condividi (dalla 1.3.0) e "Apri nel browser" | Come chiesto all'inizio del progetto |
| Pannello dell'admin | si apre nella stessa finestra degli articoli; solo lì il telefono concede l'impronta (dalla 1.2.0) | `docs/PANNELLO-E-DESKTOP.md` 3.2 |
| Mappe, telefonate, email, WhatsApp | si aprono nella loro app | |
| Condividi | il sito chiede all'app di aprire il menù del telefono (`aprilialive:condividi`) | Nella WebView `navigator.share` non c'è |
| Posizione | la chiede l'app, solo quando si tocca "vicino a me"; ai giornali è sempre negata | Provata sul telefono finto |
| Senza internet | si apre con le ultime informazioni; la prima volta in assoluto compare "Non c'è internet" | |
| Notifiche | non ci sono ancora | Serviranno un file nuovo |
| Icona | presa da `app/icone/` | Sta dentro il file: non può cambiare da sola, serve il file nuovo (sezione 4) |

- **Condividi dall'articolo aperto (1.3.0, APK 6, 31/12, richiesta di Simone: "quando una notizia è aperta in app la so può condividere da lì"):** il sito apre la notizia con `aprilialive:articolo?...` (`comandoArticolo` in `app/js/condividi.js`) e passa già le parole. L'app controlla che la nostra pagina `/n/<id>` ci sia e manda quella; altrimenti il link del giornale. Chi dall'articolo è passato a un'altra pagina manda quella. Con le app più vecchie l'articolo si apre come prima. Su iPhone e con l'app installata da Chrome la barra è del telefono, e lì il Condividi è il suo. Provata con il sito vero su Android 14 e 16; dal 31/12 è proposta a tutti.
- **Immagini nel pannello (1.4.0, APK 7, 1/1, Simone: "Non riesco ad aggiungere immagine al messaggio"):** dentro l'app il tasto "Scegli un'immagine" non apriva niente, perché la finestra non sapeva aprire la galleria. Ora lo fa (`onShowFileChooser` in `Articolo.java`), solo per il pannello e mai per i giornali, senza chiedere permessi. Serve solo all'admin: l'invito arriva solo ai telefoni con la riga "Pannello".
- **PDF dei turni delle farmacie:** l'app non può salvare un file fatto dalla pagina, quindi scarica quello pronto su `aprilialive.it/pdf/`. Dalla 1.2.1 (APK 5, 31/12, richiesta di Simone) per un PDF il telefono non scrive più "Scarico l'app nuova". L'invito a prenderla va a tutti quelli che hanno un APK più vecchio.
- **Come il sito riconosce l'app:** aggiunge `ApriliaLive/7` al nome del browser (il numero è `versioneCodice`). Codice in `app/js/installa.js`.
- **Preferenze:** sono separate da quelle di Chrome. Chi passa dalla 1.0.1 riparte dalle impostazioni iniziali.
- **Con "un tocco" da Chrome** (senza APK) l'app resta legata a Chrome, ma la scritta non compare.
- **Legame con il sito:** `app/.well-known/assetlinks.json` contiene l'impronta della nostra chiave. Fa aprire nell'app i collegamenti ad aprilialive.it.
- **Statistiche:** chi usa l'APK è contato come "Android, APK" nel pannello.

## 4. Fare un APK nuovo (per esempio quando cambia l'icona)

**Cosa vede chi ha l'app quando cambia l'icona:**

| Installata con | Cosa succede |
|---|---|
| Un tocco dal browser | Di solito cambia da sola in qualche giorno; Chrome può chiedere conferma |
| File APK | All'apertura compare un invito, al massimo una volta al giorno. Scarica il file e lo installa sopra: le preferenze restano |
| iPhone | Va tolta e rimessa sulla schermata Home |

Se il numero dell'app è più basso di `APK_PER_TUTTI`, compare l'invito (`aggiornamento.js`), al massimo una volta al giorno per ogni APK nuovo. Fino al 31/12 era una volta al giorno in tutto: chi aveva visto l'invito della 1.2.1 non vedeva quello della 1.3.0, uscita lo stesso giorno. Anche `aprilialive.it/app`, aperta da un'app vecchia, propone di scaricare quella nuova; da Chrome, con l'app già installata, ha la riga "Scarica di nuovo l'app" (31/12, Simone: "Legge che già ce l'ho e quindi non mi dice installa"). Se l'APK nuovo serve solo all'admin, come la 1.2.0, si alza solo `APK_NUMERO`: l'invito arriva solo ai telefoni con la riga "Pannello". `npm test` si ferma se l'icona è cambiata senza un APK nuovo.

Serve solo per icona, barra degli articoli, notifiche, permessi o versioni nuove di Android.

1. In `android/gradle.properties` alzare `versioneCodice` e `versioneNome`, e aggiornare `improntaIcona`. Mettere lo stesso numero in `APK_NUMERO` (`app/js/config.js`). Se serve a tutti alzare anche `APK_PER_TUTTI`. Scrivere in `APK_NOVITA`, lì sotto, il testo dell'invito.
2. `android.yml` lo costruisce da solo, senza firma, e lo prova su un telefono finto: menù, posizione, articoli, pannello, scelta di un'immagine, uso senza internet, e che Chrome non si veda mai.
3. Claude scarica il file, lo firma con `zipalign` e `apksigner` (`apt-get install apksigner zipalign`) e lo mette in `app/app/aprilia-live.apk`. File e numero vanno online insieme.

## 5. La chiave di firma

- È nella cartella privata del progetto, `play-store/chiave/`, con la password. **Mai su GitHub**, che è pubblico. Simone ne tiene una copia in un altro posto sicuro.
- **Se si perde**, chi ha l'APK deve disinstallarlo e installare quello nuovo.

## 6. Regole di Google (lette il 28/12/2026)

- **Fuori dallo store, dal 2027:** Google comincia a [controllare chi pubblica le app](https://developer.android.com/blog/posts/android-developer-verification-2027) anche per gli APK, un po' alla volta in tutti i Paesi. Per l'Italia non c'è una data. Quando arriva, o Simone si fa verificare da Google con un documento, o chi installa l'APK deve fare passi in più. **Per questo il tasto usa il file solo se il browser non sa installare da solo.**
- **Play Store, se un giorno si cambia idea:** con un account personale servono [12 tester per 14 giorni](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en), 25 dollari e il [nome legale visibile](https://support.google.com/googleplay/android-developer/answer/13628312?hl=en). Con un'associazione comparirebbe il nome dell'associazione, che deve avere un [codice D-U-N-S](https://support.google.com/googleplay/android-developer/answer/13634885). L'app è già costruita secondo le regole tecniche dello store.
