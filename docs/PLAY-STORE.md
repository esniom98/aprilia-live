# Aprilia Live sul Play Store

> 28 dicembre 2026. Simone ha cambiato idea: l'app Android esce **sul Play Store** (prima era "solo APK dal sito").
> Regole di Google lette il 28/12/2026: cambiano spesso, ricontrollarle prima di ogni invio.

## 1. In breve

- **Simone può pubblicare da solo**, con un account "Personale". Non serve la partita IVA.
- **Prima dell'uscita: almeno 12 persone per 14 giorni di fila** in un "test chiuso" ([regola](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en), vale per gli account personali creati dopo il 13/11/2023). Poi si chiede l'uscita pubblica: Google risponde di solito entro 7 giorni.
- **L'app Android apre aprilialive.it a tutto schermo**, senza la barra del browser. Le modifiche normali arrivano dal sito, senza mandare un file nuovo a Google.
- **Costo:** [25 dollari, una volta sola](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en-GB).

## 2. Come è fatta (cartella `android/`)

| Cosa | Scelta | Perché |
|---|---|---|
| Tecnica | Trusted Web Activity, la strada ufficiale di Google per le app web | Un solo codice per Android, iPhone e sito. Prima era previsto Capacitor: avrebbe chiesto un file nuovo, o un sistema di aggiornamento in più, a ogni modifica |
| Nome tecnico | `it.aprilialive.app` | **Dopo il primo caricamento non si cambia più** |
| Android | da 8 in su, costruita per Android 16 (API 36) | [Obbligatorio](https://developer.android.com/google/play/requirements/target-sdk) dal 31/8/2026 |
| Posizione | la chiede l'app, solo quando si tocca "vicino a me" | Farmacie, fermate, distributori |
| Notifiche | non ci sono ancora | Si aggiungono con un file nuovo |
| Icona | presa da `app/icone/` | Se cambia, cambia al file successivo |

- **Costruzione:** `android.yml` parte quando cambia `android/`, o a mano. Prepara il file per Google (`.aab`) e l'APK, senza firma, poi apre l'app su un telefono finto e salva le schermate.
- **Legame con il sito:** `app/.well-known/assetlinks.json` dice che app e sito sono della stessa persona. Senza, in alto compare la barra con l'indirizzo.
- **Finestra di aggiornamento:** resta quella di oggi e aggiorna la parte web. Un'app del Play Store non può far scaricare un APK da un sito: nell'app non va mai messo quel link.

**Quando serve un file nuovo per Google:** icona, notifiche, permessi, e una volta l'anno la versione di Android richiesta. Si alza `versioneCodice` in `android/gradle.properties`.

## 3. La chiave di firma

- La chiave di caricamento e la sua password sono nella cartella privata del progetto, `play-store/chiave/`. **Mai su GitHub**, che è pubblico. Simone ne tiene una copia in un altro posto sicuro.
- La firma definitiva la custodisce Google ("Play App Signing"). Se si perde la chiave di caricamento, si chiede a Google di cambiarla.
- **Da fare dopo il primo caricamento:** copiare da Play Console (pagina "Firma dell'app") l'impronta SHA-256 di Google e aggiungerla in `assetlinks.json`, accanto a quella che c'è già.

## 4. Passi, in ordine

| # | Passo | Chi |
|---|---|---|
| 1 | Aprire l'account "Personale" su [Play Console](https://play.google.com/console/signup), pagare, confermare l'identità | Simone |
| 2 | Confermare il telefono con l'app Play Console ([Android 10 o più](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en)) | Simone |
| 3 | Trovare 15-20 tester e le loro email Google | Simone |
| 4 | Scrivere ai giornali (testo in `NORME-E-PRIVACY.md`, sezione 4) e conservare i sì | Simone |
| 5 | Scegliere l'icona definitiva | Simone |
| 6 | Creare l'app: nome, italiano, App, Gratuita. Compilare la scheda (sezione 5) e i moduli (sezione 6) | Simone, con guida |
| 7 | Caricare il file nel test chiuso e mandare l'invito | Simone, con guida |
| 8 | Aggiungere l'impronta di Google in `assetlinks.json` | Claude |
| 9 | 14 giorni di prova. Chiedere ai tester di usarla davvero e di scrivere cosa non va: Google lo chiede dopo | Tester |
| 10 | Correzioni, poi "Richiedi accesso alla produzione" | Claude e Simone |
| 11 | Uscita, e tasto "Google Play" sul sito | Claude |

**iPhone:** resta l'app web da aggiungere alla schermata Home.

## 5. Testi e immagini della scheda

Immagini in `play-store/scheda/` nella cartella del progetto. Si rifanno con `node sito/genera.mjs && node android/negozio/immagini.mjs CARTELLA`. Niente foto dei giornali e niente necrologi. L'icona è `app/icone/icona-512.png`.

- **Nome (massimo 30 caratteri):** Aprilia Live
- **Categoria:** Notizie e riviste
- **Email:** info@aprilialive.it · **Sito:** https://aprilialive.it · **Privacy:** https://aprilialive.it/privacy
- **Descrizione breve (massimo 80):** Notizie, farmacie di turno, rifiuti, bus e meteo della città di Aprilia (LT)

**Descrizione completa:**

> Aprilia Live mette in un solo posto quello che serve ogni giorno a chi vive ad Aprilia, in provincia di Latina. È gratuita, senza pubblicità e senza registrazione.
>
> • Notizie: i titoli dei giornali locali. Tocchi e leggi l'articolo sul sito che l'ha scritto.
> • Farmacie: quella di turno, quelle aperte adesso e quelle vicine.
> • Rifiuti: cosa esporre oggi e domani nella tua zona, e dove si butta ogni cosa.
> • Trasporti: bus urbani, Cotral e treni.
> • Meteo: ora per ora e nei prossimi giorni.
> • Carburanti: i prezzi dei distributori.
> • Numeri utili, necrologi ed elezioni comunali.
>
> APP INDIPENDENTE
> Aprilia Live è un progetto privato. Non è il Comune di Aprilia e non rappresenta nessun ente pubblico o partito politico.
>
> DA DOVE ARRIVANO LE INFORMAZIONI
> • Notizie: ogni titolo riporta il nome del giornale. Elenco completo: https://aprilialive.it/fonti
> • Comune di Aprilia: https://www.comune.aprilia.lt.it
> • Rifiuti: Progetto Ambiente, https://www.progettoambientespa.it
> • Prezzi dei carburanti: Ministero delle Imprese e del Made in Italy, https://www.mimit.gov.it
> • Farmacie: https://www.farmaciediturno.org e https://www.federfarmalatina.it
> • Trasporti: Astral https://udr10.astralspa.it, Cotral https://www.cotralspa.it, Trenitalia https://www.trenitalia.com
> • Meteo: https://open-meteo.com
>
> Per errori, richieste e idee: info@aprilialive.it

## 6. Risposte ai moduli di Google

Proposte da controllare con le domande vere, che si leggono solo dentro Play Console.

| Modulo | Risposta | Perché |
|---|---|---|
| Accesso all'app | Tutto si usa senza registrazione | |
| Annunci | No | |
| Fascia d'età | Dai 18 anni (o dai 16) | Cronaca e necrologi: non è un'app per bambini |
| [Notizie](https://support.google.com/googleplay/android-developer/answer/10523915?hl=en) | Sì, aggregatore. Contatti: https://aprilialive.it/contatti | Vuole la fonte di ogni articolo, contatti facili e contenuti aggiornati: ci sono |
| [Informazioni pubbliche](https://support.google.com/googleplay/android-developer/answer/9514050?hl=en) | Non siamo un ente e non lavoriamo per un ente | Fonti e avviso stanno nella descrizione e nella pagina Contatti |
| Salute, funzioni finanziarie | Nessuna | Turni e orari delle farmacie, niente dati o consigli medici |
| [Sicurezza dei dati](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en): interazioni con l'app | Raccolte per le statistiche, facoltative, cifrate, non condivise | Sono totali anonimi, ma si dichiarano per prudenza |
| Sicurezza dei dati: posizione | Approssimativa, temporanea, facoltativa, per il funzionamento | La posizione resta sul telefono, ma le mappe di OpenStreetMap ricevono la zona che si guarda |
| Commerciante (regola europea) | No, finché l'app non fa guadagnare | Con pubblicità o pagamenti la risposta cambia |

## 7. Rischi

| Rischio | Cosa facciamo |
|---|---|
| **Giornali:** Google [vieta](https://support.google.com/googleplay/android-developer/answer/9899034?hl=en) di mostrare siti altrui senza permesso, e un giornale può chiedere la rimozione dell'app | Estratto breve, articolo aperto dal giornale, permessi scritti prima dell'invio |
| **Sembrare l'app del Comune** | Avviso e fonti nella descrizione |
| **Nome "Aprilia":** è anche un marchio di moto | Usato solo per la città; nessuna moto o logo. Da chiedere all'avvocato insieme agli altri punti |
| **Nome vero visibile** | Google mostra [nome legale, Paese ed email](https://support.google.com/googleplay/android-developer/answer/13628312?hl=en) degli account personali |
| **Tester che escono presto** | Chi esce prima dei 14 giorni non conta: invitarne 15-20 |
