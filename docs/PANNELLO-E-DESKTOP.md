# Pannello admin, versione desktop, hosting, dominio e APK

> Piano del 24 dicembre 2026, richiesta di Simone. **Stato: versione per computer e finestra con le novità nella 0.20.0 (24/12), approvate e pubblicate all'indirizzo di oggi; pagine per Google caricate su Cloudflare (6.3), sito online su `aprilialive.it` dal 24/12; prima parte del pannello costruita (3.2), non ancora online; il resto è da costruire.** Scelte del 24/12: dominio `aprilialive.it`, hosting Cloudflare gratuito (Simone ha lasciato la scelta a Claude), APK fuori dal Play Store, disposizione desktop 9 ("la 4 migliorata") con il meteo in evidenza. Schermate delle schede e della finestra approvate il 24/12: "Sul telefono lascia così com'è. Procediamo".
> Collegato a [PROGETTO.md](PROGETTO.md) (sezioni 5.8, 6, 7 e 9).
> Schermate di esempio nella cartella del progetto: `app-prove/desktop-e-admin/` (`versione-0.20.0/` le schermate vere, `schede/` la bozza scelta, `desktop/` le proposte, `pannello/`, `aggiornamenti/`).

## 1. In breve

- **Un solo indirizzo per tutto**: `aprilialive.it`. Sul telefono si vede l'app, sul computer la versione desktop, su `/app` l'APK e su `admin.aprilialive.it` il pannello, che apre solo Simone.
- **Titolo del sito**: "Aprilia Live - Tutto sulla città di Aprilia".
- **Hosting: Cloudflare, piano gratuito.** Si paga solo il dominio, circa 9-15 euro l'anno IVA compresa.
- **Prima il dominio, poi il resto**: l'indirizzo finisce su Google, dentro l'APK e nelle app installate.
- **Niente Play Store**: l'app si installa da `aprilialive.it/app` ([APP-ANDROID.md](APP-ANDROID.md)).

## 2. Com'è oggi

| Cosa | Oggi |
|---|---|
| Sul computer | Fino alla 0.19.2 una colonna stretta al centro; dalla 0.20.0 pagine fatte per il computer |
| Pannello | Non esiste. Il raccoglitore però legge già `dati/config/correzioni.json`: categoria, notizia nascosta, in evidenza, ultim'ora manuale |
| Hosting | GitHub Pages, gratuito, senza dominio proprio |
| Raccoglitore | GitHub Actions, acceso quasi tutto il giorno (aspetta 13 minuti tra un giro e l'altro) |
| APK | Online dal 28/12, con la pagina `/app` (0.29.0) |

**Un rischio da togliere.** Le [regole di GitHub](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features) dicono che un uso eccessivo delle macchine gratuite può portare a limitazioni. Il nostro raccoglitore ne tiene accesa una quasi sempre, per lo più ferma ad aspettare. Con questo piano si accende solo per il tempo del giro.

## 3. Il pannello: cosa si gestisce

Schermate: `pannello/confronto-completo.png` (14 pagine, arricchite due volte il 24/12 su richiesta di Simone). I numeri di Installazioni, Utilizzo, Aggiornamenti, Segnalazioni e Google nelle schermate sono di esempio.

| Sezione | Cosa fa Simone | Quando |
|---|---|---|
| **Oggi** (prima Riepilogo) | Chi c'è adesso, app in uso, cose da fare e scadenze, notizie più lette, stato dei servizi (3.3) | Prima parte |
| **Notizie** | Cambia categoria, mette in evidenza, nasconde, separa o unisce due notizie | Prima parte |
| **Fonti** | Aggiunge, mette in pausa o toglie un sito; approva o scarta quelli trovati | Prima parte |
| **Carburanti** (0.23.0) | Vede i distributori e i prezzi che mostra l'app, ne nasconde uno o corregge nome, via e posizione | Prima parte |
| **Google** | Scrive titolo e descrizione di ogni pagina, vede l'anteprima e quali pagine sono su Google | Prima parte |
| **Avvisi** | Scrive un avviso con fonte, inizio e scadenza automatica, usa modelli pronti (strada chiusa, scuole chiuse, allerta meteo), sceglie l'importanza | Seconda parte |
| **Menù e aspetto** | Accende, spegne, riordina e rinomina le schede (anche Elezioni ed Eventi); messaggio di benvenuto con date; anteprima sul telefono | Seconda parte |
| **Aggiornamenti app** | Scrive l'avviso con le novità voce per voce e l'anteprima accanto (sezione 7.3), lo prova sul suo telefono, lo pubblica subito o a un'ora scelta, vede quanti hanno aggiornato, torna indietro (sezione 7.2) | Seconda parte |
| **Servizi** | Corregge numeri utili e farmacie (anche le ferie), carica il PDF dei turni e vede cosa cambia prima di confermare | Seconda parte |
| **Storico e copie** | Vede chi ha cambiato cosa, torna indietro con un tocco, scarica una copia di tutto | Seconda parte |
| **Eventi** | Calendario di feste, mercati e spettacoli: aggiunti a mano o proposti dalle notizie; spariscono da soli quando finiscono | Terza parte |
| **Numeri** | Quanti dispositivi usano l'app adesso, oggi, in 7 e 30 giorni; giorno per giorno; schede e giornali (sezione 3.1) | Prima parte |
| **Sicurezza** | Quando scadono chiave GitHub, token di Cloudflare e dominio, con i passi per rinnovare; ultima copia di sicurezza. Da un mese prima compare anche in Oggi (`docs/SICUREZZA.md`) | Fatta il 25/12 |
| **Segnalazioni** | Legge gli errori e le idee dei cittadini, apre la scheda da correggere, risponde | Terza parte |
| **Collaboratori** | Invita una persona, sceglie cosa può fare, approva quello che scrive prima che esca | Terza parte |
| **Notifiche** | Manda un avviso importante ai telefoni con l'APK che lo permettono | Terza parte |

**Cosa c'è già sotto.** Il raccoglitore legge già `correzioni.json` (categoria, nascosta, in evidenza, ultim'ora manuale); esistono già `siti.json`, `siti-ignorati.json`, `stato.json` e `versione.json`. Il resto è da costruire.

**Privacy.** Statistiche, segnalazioni e notifiche partono solo insieme all'informativa privacy. Nelle segnalazioni l'email è facoltativa.

Resta fuori la modifica di parole chiave e pesi dell'algoritmo: un numero sbagliato sposta tante notizie, quindi si continua con le prove automatiche.

**Come si entra.** Simone apre `admin.aprilialive.it`, scrive la sua email e riceve un codice. Nessuna password e nessuna registrazione aperta. Ogni salvataggio viene controllato prima di essere scritto, così un errore non blocca l'app.

**Quando si vede una modifica.** Oggi un cambio aspetta il giro successivo: fino a 15 minuti di giorno e circa un'ora di notte. Con il pannello il giro riparte entro pochi secondi dal salvataggio: la modifica si vede in pochi minuti.

### 3.1 Come si contano i dispositivi

Senza Play Store nessuno conta l'uso dell'app per noi: lo fa l'app. **Rifatto nella 0.33.2** (Simone, 29/12: "Servono dati attendibili, facili da consultare"; approvata il 29/12, PR 162). Pagina unica **Numeri** (`pubblico/js/numeri.js`) al posto di Installazioni e Utilizzo. Proposte in `numeri-29-12/`.

**Il metodo, uno solo per tutti i periodi** (`app/js/presenze.js`, `server/totali.mjs`):
- Il dispositivo ricorda l'ultima volta che è stato contato e la dice insieme a quella nuova. Il server toglie uno dal giorno vecchio e aggiunge uno a oggi (voce `ultima_volta`). Ogni dispositivo sta quindi in una sola casella, e "oggi", "7 giorni" e "30 giorni" sono somme di caselle: nessuno conta due volte, senza nessun codice che lo riconosca.
- **Adesso** funziona allo stesso modo, minuto per minuto (tabella `adesso`): dispositivi diversi negli ultimi 5 minuti. Dopo cinque minuti senza toccare niente non si conta più.
- Si conta all'apertura, non alla chiusura. Senza rete non si segna niente, e si riprova dopo.
- Su Android app e browser hanno la stessa memoria: chi ha l'app resta "app" anche quando apre il sito, per 30 giorni.
- **Non si contano** i dispositivi con la riga "Pannello", i telefoni finti, le prove automatiche e i motori di ricerca (`ePersona`, `daContare`).
- Ogni sera si segna quanti dispositivi ci sono stati in 7 giorni (voce `sette`), per il confronto con la settimana prima.
- **Articoli e pagine (rivisti nella 0.50.0, 2/1):** un articolo aperto si manda subito, le pagine guardate ogni minuto e uscendo. Prima partiva tutto solo uscendo dall'app, e se il telefono la chiudeva senza avvisare si perdeva. Sul computer si contano anche le notizie toccate prima che l'elenco sia arrivato, e ovunque quelle di Salvate ed Elezioni che non sono più nell'elenco.
- **Link condivisi** (`/n/...`, `sito/condivise.mjs`, voce `condivisa`): chi li tocca va dritto al giornale, quindi li conta quella pagina, con le stesse esclusioni. Prima del 2/1 non si contavano.
- Schede, articoli e orari sono totali di quante volte si apre qualcosa. **Mai quello che si scrive o si cerca**: in una ricerca può esserci il nome di una persona.

**Visualizzazioni (0.50.0, richiesta di Simone, 2/1: "C'è la possibilità di vedere quante visualizzazioni ha ogni pagina?"; approvata il 2/1, PR 199):** in Numeri, per oggi, 7 e 30 giorni, le aperture di ogni pagina e di ogni articolo, la media di articoli per dispositivo e quanti arrivano da un link condiviso (`articoliAperti` in `conti.js`). La media lascia fuori i link condivisi, perché chi li tocca non è tra i dispositivi. Schermate con numeri di esempio in `app-prove/desktop-e-admin/visualizzazioni-02-01/`.

**Chi legge, chi torna e controllo ogni giorno (0.51.0, Simone, 2/1: "Cosa si può fare per renderle più complete e soprattutto ben funzionanti?", poi "Ok unisci e continua"; approvata il 2/1, PR 200):**
- **App e sito separati** in Visualizzazioni: "App e sito", "Solo app", "Solo sito". I link condivisi valgono come sito.
- **Dispositivi che hanno letto** almeno un articolo, in 1, 7 e 30 giorni: stesso metodo dei dispositivi, con un'altra data ricordata sul telefono (`segnaLettura`, voci `ultima_lettura` e `lettori`). La percentuale compare quando il periodo è tutto dopo l'inizio del conteggio.
- **Tornano dopo il primo giorno:** il dispositivo ricorda se è al primo giorno e, la prima volta che torna in un altro, lo dice. Voci `nuovi` e `tornati`, tutte e due nel primo giorno del dispositivo. Chi c'era già prima della 0.51.0 non è compreso.
- **Controllo** (`guastoConteggi` in `conti.js`): avvisa se non arrivano segnali da dodici ore, o se ieri, con almeno 10 dispositivi, non si è contata nessuna pagina o nessun articolo. Si vede in Oggi; `sicurezza/conteggi.mjs` lo ripete ogni notte da `proteggi.yml`, che se qualcosa non va finisce in errore, così GitHub può mandare l'email. Il registro è pubblico: non ci si scrivono numeri.

**Cosa non andava prima (24-29/12):** le prove automatiche dell'app Android contavano come installazioni (fino a 26), chi reinstallava contava di nuovo, "in uso" partiva da zero il 29/12 accanto a numeri del 24/12, e le visite dell'admin erano mescolate a quelle dei cittadini. Il conteggio nuovo riparte da zero; i dati vecchi restano nell'archivio ma il pannello non li legge.

**Limiti, scritti anche in "Come contiamo":** un dispositivo non è una persona; su iPhone e con l'APK chi apre anche il sito nel browser compare pure tra "Solo il sito"; chi ha spento le statistiche non c'è; chi cancella i dati o reinstalla conta come nuovo. Un codice per dispositivo toglierebbe questi limiti ma cambierebbe gli obblighi sulla privacy.

### 3.2 La prima parte, come è costruita (24/12)

Cartella `admin/`, senza librerie. Schermate: `pannello/prima-parte/`. Pagine: Oggi (3.3), Notizie, Fonti, Google, Numeri (3.1) e, dal 25/12, Sicurezza; chiaro e scuro seguono il computer, sul telefono il menù sta in basso.

- **Accesso** (`server/accesso.mjs`, `accesso.sql`): email `info@aprilialive.it` e password, scelto da Simone il 24/12 al posto del codice via email di Cloudflare, che chiede una carta. La prima password (almeno 14 caratteri) sta solo nei segreti. Si resta dentro 30 giorni per dispositivo. Dopo 5 tentativi dalla stessa rete ci si ferma 15 minuti. Cambiando la password si chiudono tutti gli accessi. Se manca un'impostazione non entra nessuno. Più avanti si può aggiungere un secondo codice dal telefono.
- **Password dimenticata** (richiesta di Simone, approvata il 29/12, PR 159): dalla pagina per entrare si chiede un link, che arriva solo a `info@aprilialive.it`, vale 15 minuti e una volta sola. La password nuova sta nell'archivio D1 come impronta, mai leggibile; chiude tutti gli accessi aperti e parte un'email di avviso. Al massimo 5 link ogni 15 minuti. Se si cambia il segreto `PANNELLO_PASSWORD` torna a valere quello: è la via di riserva se l'email non arriva.
  - Le email partono da `pannello@aprilialive.it` con [Cloudflare Email Service](https://developers.cloudflare.com/email-service/platform/pricing/), gratis verso gli indirizzi confermati. La posta resta su Aruba: non si attiva la ricezione (Email Routing), che cambierebbe i record MX.
  - Impostato da Simone su Cloudflare e provato il 29/12. Se va rifatto, in Compute > Email Service: in Email Sending "Onboard Domain" con `aprilialive.it`; in Email Routing > Destination Addresses aggiungere `info@aprilialive.it` e confermare dall'email che arriva.
- **Impronta e volto** (richiesta di Simone, approvata il 29/12, PR 160; `server/impronta.mjs`, `pubblico/js/impronta.js`, `entra.js`, `impronte.js`): sono passkey (WebAuthn). Si attivano da dentro, nella proposta in Oggi o in Sicurezza, e poi nella pagina per entrare compare "Entra con impronta o volto". Vale anche il blocco schermo del dispositivo. Il dito e il viso restano sul telefono: noi teniamo solo una chiave pubblica.
  - Quando se ne attiva una arriva un'email. In Sicurezza si vedono i dispositivi, al massimo 10, e si tolgono. Se si cambia la password vanno attivate di nuovo.
  - La password resta: serve la prima volta su ogni dispositivo e se l'impronta non va.
  - Dentro l'app Android serve la 1.2.0. Il legame è in `pubblico/.well-known/assetlinks.json` (stessa chiave di firma dell'app): se cambia la chiave, va cambiato lì, in `app/.well-known/` e in `ORIGINE_APP`; una prova lo controlla.
- **Salvataggi** (`server/modifiche.mjs`, `archivio.mjs`): il pannello manda un'operazione ("nascondi questa notizia"), il server la controlla e la scrive su GitHub. Ogni modifica resta nella storia, firmata "Pannello Aprilia Live", senza l'email di Simone.
- **Notizie**: categoria, in evidenza, nascosta con tutte le fonti (anche quelle che arrivano dopo), separa, unisci, annulla (rinnovate, 3.5). Le regole sono in `gruppiCorretti` (`raccoglitore/src/classifica.mjs`). Le correzioni si cancellano dopo 60 giorni.
- **Modifiche rapide**: `raccogli.yml`, mentre aspetta il giro successivo, guarda ogni 20 secondi se `dati/config` è cambiato.
- **Fonti**: un sito nuovo entra solo se il server trova davvero le sue notizie automatiche (RSS).
- **Google**: titoli e descrizioni in `dati/config/pagine-google.json`, usati da `sito/genera.mjs`. Lo stato delle pagine su Google si guarda in Search Console, non nel pannello.
- **Conteggi** (`app/js/conta.js`, `server/conta.mjs`, `totali.mjs`): programma separato e pubblico su `conta.aprilialive.it`, che può solo aggiungere numeri. **Acceso dal 24/12** (0.21.1) con `INDIRIZZO_CONTEGGIO` in `app/js/config.js`; `app/js/pagine-info.js` lo descrive da sola. `pubblica-pannello.yml` pubblica il programma, senza i segreti del pannello, e controlla che risponda. Chi ha chiesto al browser di non essere seguito non viene contato.

**Online dal 24/12 su https://admin.aprilialive.it.** Alla pubblicazione pensa `pubblica-pannello.yml`: prove, archivio D1 (creato la prima volta), segreti, pubblicazione e controllo che chi non è entrato non veda niente. Finché mancano i segreti non pubblica. Li mette Simone in GitHub, Settings > Secrets and variables > Actions:

1. `PANNELLO_PASSWORD`: la prima password e quella di riserva, almeno 14 caratteri, non usata altrove. Dopo averla cambiata si avvia a mano `pubblica-pannello.yml`.
2. `PANNELLO_GITHUB_TOKEN`: chiave "fine-grained" limitata a questo progetto, permesso Contents in lettura e scrittura. Scade: la data e i passi per rifarla sono nella pagina Sicurezza (`docs/SICUREZZA.md`).
3. Il token di Cloudflare già in uso deve avere anche il permesso D1 > Edit.

Il programma dei conteggi (`wrangler-conta.jsonc`) si pubblica a parte, insieme all'informativa privacy.

### 3.3 Pannello rinnovato (0.33.0, approvato il 29/12)

Richiesta di Simone: più professionale, raggiungibile anche dall'app, installazioni in tempo reale. Ha scelto "Tutto in una pagina" per il computer e "Barra in basso" per il telefono, senza il suo nome ("troppo personale"). Proposte in `pannello/proposte-29-12/`, schermate vere in `pannello/versione-0.33.0/`.

- **Oggi** (`oggi.js`, prima "Riepilogo"): chi c'è adesso, app in uso, dispositivi, cose da fare, notizie più lette. **Ricerca** nel menù (`ricerca.js`): pagine, notizie e fonti.
- **Sul telefono** quattro tasti in basso: Oggi, Notizie, Numeri e Altro (`altro.js`).
- **Conteggi**: rifatti nella 0.33.2, vedi 3.1.
- **Notizie più lette** (voce `articolo`): si conta il codice della notizia, mai chi l'ha aperta. Si cancella dopo 60 giorni.
- **Limite da tenere d'occhio**: Cloudflare gratis accetta [100.000 richieste al giorno](https://developers.cloudflare.com/workers/platform/limits/) tra pannello e conteggi. Bastano per circa 70 persone presenti in media in ogni minuto, giorno e notte. Oltre, pannello e conteggi si fermano fino alle 2 di notte (l'una d'inverno); app e sito no.
- **Cosa non si può sapere**: la disinstallazione nel momento in cui avviene, chi scarica il file e non apre mai l'app, chi ha spento le statistiche.
- **Riga "Pannello" nelle Impostazioni dell'app**: si mette e si toglie dal pannello, in Altro (`?pannello=si` o `no`), e vale solo su quel telefono (`al_pannello`). Il codice è pubblico su GitHub: la riga è una scorciatoia, a proteggere è l'accesso controllato dal server.

**Prossima parte, in ordine:** storico con "annulla" (fatto, 3.5), avvisi all'admin quando qualcosa si rompe o scade, avvisi ai cittadini.

### 3.4 Messaggi all'apertura dell'app (0.42.0, approvati da Simone l'1/1, PR 185)
Richiesta di Simone: "un sistema di messaggio da parte mia all'apertura dell'app", scritto nel pannello. Ha scelto la finestra con titolo, testo e "Ho capito", sobria, con il tasto **blu tenue**. Proposte in `app-prove/messaggi/`, schermate vere in `app-prove/messaggi/versione-0.42.0/` (i testi sono di esempio).

- **Pannello** (`admin/pubblico/js/messaggi.js`, pagina "Messaggi"): si scrive, si guarda l'anteprima, si pubblica; poi "Modifica" (chi l'ha già letto non lo rivede, salvo la scelta della 0.47.0 qui sotto) o "Togli subito". Uno alla volta: uno nuovo prende il posto di quello di adesso. Gli ultimi 20 restano in "Passati" e si riusano.
- **Contenuto:** titolo (60 caratteri), testo (300), link facoltativo (`https` o, dalla 0.53.0, un'email) con la sua scritta, immagine facoltativa. L'immagine si rimpicciolisce nel browser, così perde anche posizione e dati del telefono.
- **Quante volte:** una volta sola (di norma), una volta al giorno, a ogni apertura (tornando all'app rimasta aperta, dopo un'ora). Scadenza obbligatoria, al massimo un anno. **"Non mostrare più"** c'è solo nei messaggi che si ripetono e vale per quel messaggio.
- **Dati:** `dati/messaggi.json` e le immagini in `dati/messaggi/`, scritti dal pannello (operazioni `messaggio` e `messaggioTogli`). L'app li legge solo da GitHub, senza copia di riserva che farebbe tornare un messaggio tolto: un cambio arriva entro qualche minuto.
- **App e sito per computer:** regole in `app/js/messaggi.js` (le usa anche il pannello), finestra in `viste-messaggi.js`. Si chiude con "Ho capito", Indietro o Esc. Il telefono ricorda da solo l'ultimo letto (`al_messaggio`), niente parte verso di noi: l'informativa privacy lo dice.
- **Con la finestra di aggiornamento:** stesso spazio, mai due insieme. Prima l'aggiornamento, poi il messaggio.
- **Scritta sul tasto per chiudere (0.44.0, 1/1, richiesta di Simone: "voglio personalizzare il tasto di chiusura", approvata l'1/1, PR 188):** facoltativa, 24 caratteri. Vuota resta "Ho capito", o "Chiudi" nei sondaggi (`scrittaChiudi` in `app/js/messaggi.js`).
- **Mostra di nuovo a chi l'ha già letto (0.47.0, 1/1, Simone: "chi lo ha letto in precedenza non gli comparirà nuovamente con la modifica effettuata", approvata l'1/1, PR 195):** levetta in "Modifica", spenta ogni volta, così correggere un refuso non disturba nessuno. Accesa, il messaggio torna una volta a chi l'aveva letto (poi vale di nuovo "Quante volte"). Non torna a chi ha scelto "Non mostrare più" né a chi ha votato. I voti restano e le letture contano sempre i dispositivi: chi lo rilegge non si conta due volte. Nei dati è il numero `edizione`, che cresce di uno ogni volta.
- **Raccolta di immagini pronte (1/1, richiesta di Simone: "Implementa questa cosa nei messaggi"):** "Scegli dalla raccolta" mostra 14 immagini, con un tocco sono scelte. Generiche: Novità, Avviso, Evento, Sondaggio, Auguri, Lavori in corso. Sezioni: le otto dell'app, con gli oggetti realistici. Resta "Carica una foto", dal telefono o dal computer.
  - Elenco in `admin/pubblico/js/raccolta.js`, file in `dati/messaggi/` (1000x563). L'app non cambia: le legge come le altre immagini. **Non si tolgono mai i file usati da un messaggio**, anche passato.
  - Versioni grandi da scaricare e sorgenti in `app-prove/messaggi/immagini-sezioni/`.
- **Cornice e quattro migliorie (0.46.0, 1/1, richiesta di Simone: "Falle tutte visto che ci sei e nel messaggio in app serve un sottile bordo in cornice", approvata l'1/1, PR 194):**
  - **Filo azzurro** attorno alla finestra, scelto da Simone tra tre (`app-prove/messaggi/cornice/`).
  - **Modelli:** sei, in `raccolta.js`. Le parti tra parentesi quadre vanno completate, altrimenti non si pubblica. Un modello non cancella mai quello che è già scritto.
  - **Tasto che porta a una pagina:** si sceglie la sezione da un elenco; scritta, immagine e nome nel testo si riempiono da soli. Le nostre pagine si aprono dentro l'app (`paginaNostra` in `app/js/indirizzi.js`), gli altri indirizzi come gli articoli.
  - **Quando esce:** subito o a una data. Al massimo 5 in attesa, nel campo `programma` di `messaggi.json`. Li fa uscire l'app stessa, guardando l'ora (`aggiorna` in `app/js/messaggi.js`): niente lavori automatici. Il file è pubblico: chi sa dove guardare può leggere un messaggio in programma prima che esca.
  - **Letto su N dispositivi:** si conta la prima chiusura su ogni dispositivo, solo il totale (tabella `letture`). Non conta chi ha spento le statistiche; chi cancella i dati può contare due volte. Scritto nell'informativa privacy.
- **Tasto che scrive un'email (0.53.0, 2/1, Simone: "Occorre migliorare il tasto per permettere anche di inserire un mailto", approvata il 2/1, PR 202):** in "Tasto in più" c'è "Scrivere un'email", con indirizzo, oggetto facoltativo (80 caratteri) e scritta. Toccandolo si apre il programma di posta. Nei dati è un link `mailto:`: restano solo un indirizzo e l'oggetto (`linkEmail` e `leggiEmail` in `app/js/messaggi.js`, usate da pannello, server e app). Un'email scritta in "Un altro indirizzo" diventa da sola un tasto email. Chi ha l'app ferma a prima della 0.53.0 vede il messaggio senza il tasto. L'APK non cambia. Schermate in `app-prove/messaggi/tasto-email/`.
- **Immagine dal telefono:** nel browser funziona; dentro l'app Android serve la 1.4.0 (APK 7), perché prima il pannello non poteva aprire la galleria ([APP-ANDROID.md](APP-ANDROID.md), sezione 3). Il resto arriva dal sito.
- **Sondaggi (0.43.0, approvati da Simone l'1/1, PR 186):** il titolo è la domanda, da 2 a 5 risposte (40 caratteri). **I risultati li vede solo l'admin** (Simone: "senza fare sapere i risultati di voto agli altri"): dopo "Vota" compare solo un grazie, e il server non manda i totali. Quel messaggio non torna più su quel dispositivo. Nel pannello si leggono i voti, anche dei messaggi passati; correggendo un messaggio le risposte non cambiano, per non mescolare i voti.
  - Il voto va a `conta.aprilialive.it` (`admin/server/voti.mjs`), che controlla in `messaggi.json` che il sondaggio sia aperto e salva solo il totale di ogni risposta (tabella `voti`). Parte anche se le statistiche sono spente, perché è una scelta di chi vota: l'informativa lo spiega.
  - **Contro i voti ripetuti (0.49.0, 1/1, Simone: "chi apre in incognito su desktop gli compare ogni volta giusto? [...] Dobbiamo migliorare questo aspetto", approvata l'1/1, PR 196):** il telefono ricorda chi ha votato, ma in incognito si dimentica. Ora anche il server controlla: **da un computer un voto per connessione**, con qualsiasi browser; **da un telefono al massimo tre per connessione e modello**, perché su rete mobile tante persone hanno lo stesso indirizzo. Chi è oltre legge "Da questa connessione è già arrivato un voto". Nel pannello si vede quanti ne sono stati fermati.
    - **Privacy:** si salva solo un'impronta (SHA-256 con un sale a caso, diverso per ogni sondaggio), separata dalla risposta, e si cancella entro un giorno dalla chiusura. Scritto nell'informativa e nel registro. Codice in `admin/server/voti.mjs`, tabelle `votanti` e `votanti_sale`.
  - **Limite:** in incognito la finestra compare lo stesso. Chi cambia rete può votare ancora, e da un ufficio o una casa con più computer passa un solo voto da computer. Un voto per persona sicuro vorrebbe la registrazione: il risultato resta indicativo.
  - **Niente domande sul voto:** nei 15 giorni prima delle elezioni è vietato diffonderne i risultati, anche se informali (legge 28/2000, art. 8). Il pannello lo ricorda.

### 3.5 Unire le notizie, tasti rapidi, ultim'ora e storico (scelte di Simone dell'1/1/2027, approvate l'1/1, PR 190)
Richiesta di Simone: accorpamento "un po' troppo macchinoso" e pannello "più intuitivo e funzionale". Tra tre proposte ha scelto la **scheda "Da unire"** (scartate: avviso dentro l'elenco, una domanda alla volta). Proposte e schermate vere in `app-prove/desktop-e-admin/pannello/proposte-2027-01-01/` e `versione-2027-01-01/`. Cambiano pannello e raccoglitore, non l'app.

- **Da unire** (`admin/pubblico/js/unire.js`): il raccoglitore scrive in `stato.json` → `daUnire` le coppie di storie simili rimaste divise (`coppieDaUnire` in `raggruppa.mjs`, somiglianza almeno 0,25, mai quelle con date, età o nomi in contrasto). Il pannello ne fa gruppi: spunte, titolo che resta, "Unisci" o "Sono diverse". Sotto 0,3 la spunta è spenta. **Non unisce mai da solo.** Prova sulle notizie dell'1/1: 4 gruppi, 3 utili e uno sbagliato.
- **Scegli da unire**: si spuntano le notizie dall'elenco, anche cercando, poi si scelgono titolo e categoria.
- **Dati** (`correzioni.json`): `unitaA` è un codice o un elenco, così una seconda unione non cancella la prima (errore corretto l'1/1); `principale` è il titolo scelto a mano; `diverse` i gruppi da non proporre più (60 giorni); `storico` le ultime 60 modifiche (30 giorni).
- **Tasti rapidi nell'elenco**: categoria, evidenza, nascondi, senza aprire la notizia. Dopo ogni modifica compare "Annulla".
- **Storico** (`storico.js`): le modifiche alle notizie si annullano una per una; si rimette solo quello che non è stato cambiato di nuovo. Messaggi, fonti, carburanti e Google si leggono dalla storia su GitHub (`/api/storico`) e si riaprono nella loro pagina.
- **Ultim'ora** (`ultimora.js`): una notizia davanti alle altre per 3, 6, 12 o 24 ore, poi torna quella automatica. Le altre recenti restano nella striscia.
- **Oggi**: prima "Da fare" e "Fai subito", poi i numeri e le più lette.
- **Per dopo**: correggere numeri utili e farmacie dal pannello.

## 4. La versione desktop

**Scelta il 24/12: la proposta 9, "la 4 migliorata"**, con il meteo ben visibile. Schermate: `schede/tutte-chiaro.png` e `schede/tutte-scuro.png`, più una per scheda.

Stesso codice dell'app: su schermi larghi cambia la disposizione. Ogni scheda ha in alto una fascia del suo colore (gli stessi dell'app), il menù, la temperatura e "Scarica l'app".

| Scheda | Cosa si vede sul computer |
|---|---|
| **Home** | Ricerca al centro con i "più cercati"; fascia del meteo con adesso, prossime ore e tre giorni; cinque riquadri che danno già la risposta; notizie con le categorie |
| **Notizie** | Notizia principale, griglia con foto, "Le più raccontate", scelta delle categorie |
| **Farmacie** | Di turno adesso in grande, turni di domani, elenco di quelle aperte con telefono e mappa |
| **Trasporti** | Parto da e vado a, passaggi numerati, percorso sulla mappa, alternative, partenze verso Roma, linee urbane |
| **Rifiuti** | Zona, ritiro di oggi, prossimi giorni, calendario di quattro settimane a colori, PDF del mese (dalla 0.39.0), "Cosa butto?", ecocentro ed eco sportello |
| **Meteo** | Adesso, le prossime ore divise in quattro momenti della giornata con l'ora per ora di quello scelto (0.28.0), sette giorni, vento, umidità, raggi UV, aria, tramonto |
| **Necrologi** | Prossimi funerali per giorno, annunci recenti, ricerca, contatto per i familiari. Fuori da Google |
| **Carburanti** | Il più economico in evidenza con il risparmio su 50 litri, elenco dal più economico o dal più vicino, scelta del carburante, mappa dei prezzi accanto |
| **Numeri utili** | 112 in alto, poi Salute, Comune, Rifiuti e Guasti |

La ricerca risponde mentre si scrive: "farmacia" mostra subito quella di turno con il tasto per chiamare (`desktop/9-ricerca-aperta-chiaro.png`).

### 4.1 Come è costruita (0.20.0, sito a sé dalla 0.22.0)

- **Un sito a sé, separato dall'app (0.22.0, richiesta di Simone del 26/12: "deve agire come un vero e proprio sito web", con la grafica uguale a prima).** Niente finestra di caricamento: la pagina arriva già disegnata e completa, poi si aggiorna da sola. Scorre la pagina intera, menù e categorie sono collegamenti veri, Indietro torna al punto in cui si era. Il sito non si installa e non mostra la finestra di aggiornamento: quelle sono cose dell'app.
- **Due programmi**: `app/js/sito.js` avvia il sito, `app/js/main.js` avvia l'app. Hanno in comune solo i dati e le regole. `index.html` sceglie quale caricare in base alla larghezza; se la finestra cambia da larga a stretta, o al contrario, la pagina si ricarica nell'altra versione.
- **Pagine già disegnate**: `sito/computer.mjs` usa le stesse funzioni del sito (con `sito/dom-finto.mjs`, un piccolo sostituto del browser) e mette il risultato in ogni pagina. Necrologi, Cerca, Salvate, Impostazioni ed Elezioni arrivano con menù e titolo e si riempiono subito dopo: nessun nome di defunto è scritto nelle pagine. Sull'indirizzo di riserva di GitHub le pagine non sono già pronte e si disegnano appena arrivano i dati.

- **Quando compare**: da 970 punti di larghezza in su (`SCHERMO_LARGO` in `index.html`). Prima erano 1024, ma un telefono in "modalità desktop" si presenta con 980 punti e riceveva l'app allargata. Sotto resta l'app del telefono, uguale a prima.
- **File**: `app/js/sito.js` (avvio, dati, indirizzi), `pc-stato.js` (stato comune), `pc.js` (menù, fascia, piè di pagina, scelta della pagina), `pc-home.js` (Home, Notizie, Cerca), `pc-farmacie.js` (Farmacie), `pc-servizi.js` (Rifiuti, Meteo, Necrologi, Numeri), `pc-bus.js` (Trasporti), `pc-pezzi.js` (pezzi comuni), `css/pc.css`. Impostazioni e Salvate riusano le pagine del telefono.
- **Farmacie (0.26.0, 28/12, scelta "Unione delle due")**: a sinistra turno e mese in piccolo, al centro l'elenco con i filtri (aperte, tutte, servizi), a destra la mappa con gli stessi numeri (sopra l'elenco dove tre colonne non ci stanno). Un giorno del mese apre il calendario grande, con i PDF dei turni (dalla 0.35.0, vedi sotto) e WhatsApp. Il nome di una farmacia apre la sua scheda. Proposte in `app-prove/desktop-e-admin/proposte-28-12/`.
- **Turni delle farmacie in PDF (0.35.0, 29/12, scelte di Simone: "Elenco con fascia verde", migliorato, e due pulsanti distinti in alto accanto alla ricerca)**: "Turni della settimana" (7 giorni da oggi) e "Turni del mese", bianchi con il foglio rosso PDF e le date (scartati: uniti in un riquadro solo, trasparenti sul verde). Gli stessi due sono nel calendario grande, dove valgono dal giorno scelto e per il mese aperto; prendono il posto di "Stampa il mese". Si scarica un vero file, un foglio A4: settimane separate, domeniche e feste in arancione con il nome della festa, telefoni e vie che si possono toccare, codice da inquadrare, 112 e guardia medica. In fondo, in due righe brevi (Simone: "Sii più sintetico"), l'avviso "Possono esserci errori: telefona sempre prima di andare" e chi fa il foglio con le fonti, senza la data del controllo. **Nessun orario** (Simone: "Meglio informazioni in meno che in più ma errate"); per lo stesso motivo il calendario, su computer e telefono, non scrive più "dalle 8:30 al mattino dopo". Tra le feste ci sono anche il 29 settembre (San Michele, patrono di Aprilia) e il 4 ottobre, festa nazionale dal 2026 (legge 151/2025), che valgono pure per gli orari delle farmacie nell'app. Un giorno senza turno dice "Turno non ancora pubblicato". Lo scrive il browser con `app/js/pdf.js` e `pdf-turni.js`, senza librerie né server. Proposte e risultato in `app-prove/farmacie/pdf-turni-29-12/`. **Dalla 0.37.0 (30/12)** c'è un terzo pulsante, "Mese prossimo", solo quando il mese dopo ha il turno di tutti i giorni; fino a 1200 punti di larghezza la ricerca va nella riga sotto. **Dalla 0.38.0 (31/12, Simone: "Togliamo il PDF della settimana, non serve")** restano "Turni del mese" e "Mese prossimo"; com'è andato lo scaricamento si legge nel pulsante, senza messaggio in basso.
- **Mappe di Farmacie e Carburanti (0.30.0, 28/12)**: prima la mappa era alta quasi quanto lo schermo ma partiva sotto il titolo, quindi il fondo e i tasti + e − restavano fuori. Ora la pagina sta tutta nello schermo e scorrono solo gli elenchi. La mappa inquadra da sola tutti i punti (`inquadraPrecisa` in `mappa.js`); in alto **Tutta Aprilia** e **Solo centro**. I numeri delle farmacie vicine si allontanano e una linea porta al punto vero (`allarga`). Passando su una riga si accende il suo segnaposto e viceversa; un clic apre un cartellino sulla mappa. I prezzi di oltre 7 giorni sono segnalati. Proposte (tutto in una schermata, mappa sopra, mappa a tutto schermo) in `app-prove/desktop-e-admin/mappe-28-12/`.
- **Larghezza (0.30.0)**: tutte le pagine arrivano a 1760 punti (prima 1320). La misura è `--pagina` in `css/pc.css`.
- **Ordine del menù in alto (0.34.1, 29/12, approvato da Simone)**: Notizie, Necrologi, Farmacie, Rifiuti, Trasporti, Carburanti, Meteo, Numeri utili (più Elezioni in fondo, quando è visibile). Prima le sezioni che si guardano ogni giorno, poi quelle che servono ogni tanto; il Meteo sta verso la fine perché i gradi sono già in alto a destra. È una scelta di buon senso, da ricontrollare con le visite vere verso fine gennaio 2027. L'ordine è `MENU` in `pc.js`: indirizzi, titoli, `sitemap.xml` e date per Google non ne dipendono (controllato confrontando il sito generato prima e dopo).
- **Aspetto del menù in alto (0.34.2, 29/12, approvato da Simone)**: la sezione aperta è in una pastiglia bianca con la scritta del colore della sezione (`--fa`), al posto della riga sottile; al passaggio del mouse compare piano una pastiglia trasparente. Niente icone né colori diversi per voce: con otto voci sarebbe affollato. Sotto 1240 e 1100 punti gli spazi si stringono, così resta su una riga. Prima e dopo in `app-prove/desktop-e-admin/menu-in-alto-29-12/`.
- **Piè di pagina (0.34.0, 29/12, scelta di Simone: A "Fascia blu")**: fascia blu a tutta larghezza, uguale con i colori chiari e scuri; quattro colonne (chi siamo, Servizi, Notizie, Aprilia Live), avviso legale (`AVVISO` in `pagine-info.js`), riga finale con Privacy, Contatti e "Torna su". L'anno del copyright si aggiorna da solo (`annoDiOggi` in `pc.js`). Scartate "Giornali in evidenza" (21 nomi in vista) ed "Essenziale" (senza i collegamenti alle sezioni). Proposte in `app-prove/desktop-e-admin/fondo-pagina-29-12/`.
- **Ricerca unica** (`app/js/ricerca.js`): pagine, farmacie, numeri, oggetti da buttare, posti da raggiungere, annunci e notizie.
- **Cosa butto?**: 223 oggetti dall'elenco ufficiale di Progetto Ambiente, in `dati/cosa-butto.json`. È una copia a mano: va ricontrollata ogni tanto.
- **Meteo, le prossime ore (0.28.0, 28/12, Simone: "non si capisce niente"; scelta "Quattro momenti della giornata"):** in cima una frase (quando piove, quando fa più caldo e più freddo), poi quattro riquadri (notte 0-6, mattina 6-12, pomeriggio 12-18, sera 18-24, a partire da quello in corso) con simbolo, gradi, cielo, pioggia e vento a parole; sotto, le ore del riquadro scelto. **Un solo riquadro colorato alla volta** (richiesta di Simone: prima il riquadro "Domani" sembrava bloccato): segue il clic, resta quando la pagina si aggiorna e, se il suo momento è passato, torna al primo. Calcoli in `app/js/meteo.js` (`momentiDelleOre`, `riassuntoOre`), provati in `app/test/meteo.test.mjs`. Scartati il grafico dei gradi e l'elenco a righe (`app-prove/meteo/ore-computer-2026-12-28/`).
- **Meteo ora per ora**: il raccoglitore salva `oraPerOra` (24 ore con pioggia e vento). Il telefono continua a usare le fasce di due ore. Finché il file non ha ancora questo campo, il computer mostra le fasce di due ore.
- **Indirizzi**: su GitHub Pages `#farmacie`, `#rifiuti`...; sul dominio indirizzi veri, `/farmacie` (6.3). Nomi, titoli e descrizioni stanno in `app/js/indirizzi.js`.
- **"App sul telefono"**: codice da inquadrare (`app/icone/qr.svg`) che apre `/app`, dalla 0.29.0. **Il codice va rifatto quando cambia l'indirizzo.**
- **"Più cercati"** è scritto a mano: le ricerche non si contano (3.1). **"Le più raccontate"** ordina per numero di giornali che ne parlano.
- **Titoli tutti in maiuscolo**: sul computer diventano normali (`titoloLeggibile` in `logica.js`).
- **Prove**: `app/test/ricerca.test.mjs`, `app/test/novita.test.mjs`, `raccoglitore/test/meteo.test.mjs`.

**Scartata:** la 10, la 4 unita alla 8 (`desktop/confronto-9-10.png`).

### Primo giro: otto proposte

Schermate in `desktop/`: `confronto.png` (1-3) e `confronto-4-8.png` (4-8), tutte scure e chiare. Gli elementi si possono mischiare.

| Proposta | Pro | Contro |
|---|---|---|
| **1. Menù a sinistra** | Notizie e servizi insieme; stessa forma del pannello | Su portatili piccoli la colonna di destra va sotto |
| **2. Come un giornale** | Notizie in grande, servizi in una fila | Necrologi e numeri utili solo nel menù |
| **3. Riquadri colorati** | La più simile all'app | Meno notizie visibili |
| **4. Cerca al centro** (scelta, poi migliorata) | Si capisce subito a cosa serve, anche per chi arriva da Google | Le notizie partono a metà pagina; serve una ricerca unica su tutto |
| **5. Mappa della città** | Diversa da tutti i siti locali | La più lunga da fare: mancano le coordinate di farmacie e uffici |
| **6. Colonne affiancate** | Tutto a colpo d'occhio, ognuno sceglie le colonne | Fitta; meno adatta a chi usa poco il computer |
| **7. Foto a tutto schermo** | Molto d'effetto | Dipende dalla foto: molte sono piccole o sono locandine |
| **8. Prima pagina** | La più comoda per leggere | Sembra un giornale più che un servizio per la città |

## 5. Hosting: tre strade

Prezzi letti il 24 dicembre 2026 su pagine di confronto e listini, da ricontrollare al momento dell'acquisto. IVA al 22% dove indicato.

| | **A. Cloudflare gratuito** (scelto) | **B. Server proprio** (es. Hetzner CX23) | **C. Hosting italiano** (es. Aruba Linux) |
|---|---|---|---|
| Costo l'anno | 0 € più il dominio | circa 88 € IVA compresa, più il dominio | circa 40-73 € IVA compresa al rinnovo, dominio incluso |
| Sito desktop e app | Sì | Sì | Sì |
| Pannello | Sì, accesso con email e password costruito da noi | Sì, accesso da costruire | Sì, da scrivere in PHP |
| Raccoglitore | Resta su GitHub, che Cloudflare avvia ogni 15 minuti | Gira sul server | Resta su GitHub |
| Manutenzione | Nessuna | Aggiornamenti di sicurezza e copie, a carico nostro | Poca |
| Punto debole | Limiti del piano gratuito, oggi larghi per noi | Se si blocca, qualcuno deve intervenire | Si paga senza avere più di A |

**Scelta A il 24/12.** Fa tutto quello che serve e non ha un server da curare. Le pagine e i file del sito hanno [richieste gratuite e senza limite](https://developers.cloudflare.com/workers/platform/pricing/); le operazioni del pannello stanno nelle 100.000 al giorno incluse.

**Quando passare a B.** Se arrivano gli account degli utenti, le notifiche a molti telefoni o se si vuole lasciare GitHub. Il dominio resta lo stesso, quindi chi usa l'app non se ne accorge.

**Codice privato.** Il piano già scelto (`docs/piano-codice-privato.md` nella cartella del progetto) resta valido e si fa nello stesso passaggio. Con la strada A il sito non è più su GitHub Pages: il repository pubblico serve solo al raccoglitore e ai dati.

**Da provare prima di spostare tutto:** pubblicazione dei dati ogni 15 minuti su Cloudflare e app già installate che continuano a ricevere le notizie dal vecchio indirizzo.

Fonti dei prezzi: [Hetzner](https://costgoat.com/pricing/hetzner) (5,99 € al mese più IVA, indirizzo IPv4 compreso), [Aruba hosting](https://supporthost.com/it/rinnovo-aruba/) (32,99-59,99 € più IVA al rinnovo).

## 6. Dominio e Google

### 6.1 Comprare aprilialive.it

- **Prima cosa: controllare che sia libero**, scrivendolo nella ricerca di chi vende domini. Da qui non è stato possibile verificarlo.
- **Dove**: Cloudflare [non vende i domini .it](https://www.cloudflare.com/tld-policies), quindi si compra altrove e si collega a Cloudflare. Consigliato **Aruba**: azienda italiana, rinnovo di [11,99 € più IVA a luglio 2026](https://www.danielechiuri.it/aruba-dominio-it-prezzo-rinnovo-2026/), circa 14,63 € l'anno.
- **Cosa comprare**: dominio ed email su Aruba (scelta di Simone, 24/12), intestati a lui. Niente hosting o altre aggiunte.
- **Dopo l'acquisto**: aprire un conto Cloudflare gratuito e cambiare i "nameserver" su Aruba, con la guida di Claude.
- **Email**: `info@aprilialive.it` su Aruba. **Prima di cambiare i nameserver** si copiano su Cloudflare tutti i record dell'email di Aruba (MX, SPF, DKIM e gli altri), poi si prova a inviare e ricevere. Non si attiva l'inoltro email di Cloudflare, che prenderebbe il posto di Aruba.
- **Attenzione al nome**: "Aprilia" è anche il marchio delle moto. Usarlo per la città è un uso descrittivo, ma niente loghi o riferimenti alle moto. È una valutazione, non un parere legale.

### 6.2 Farsi trovare su Google

**Il problema di oggi.** L'app è una pagina sola che si riempie con un programma: farmacie, rifiuti e trasporti non hanno un indirizzo proprio, quindi Google non può proporli. [Google consiglia](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) indirizzi veri, titoli diversi per ogni pagina e testo già pronto.

**Cosa si fa**

1. **Una pagina vera per ogni servizio**, con il testo già dentro, rifatta quando cambiano i dati:

| Indirizzo | Titolo |
|---|---|
| `/` | Aprilia Live - Tutto sulla città di Aprilia |
| `/farmacie` | Farmacia di turno oggi ad Aprilia - Aprilia Live |
| `/rifiuti` e `/rifiuti/zona-1` ... `zona-6` | Calendario rifiuti Aprilia, zona 1 - Aprilia Live |
| `/trasporti` | Autobus e treni ad Aprilia: orari - Aprilia Live |
| `/meteo` | Meteo Aprilia oggi e domani - Aprilia Live |
| `/numeri-utili` | Numeri utili di Aprilia - Aprilia Live |
| `/notizie` e una per categoria | Notizie di Aprilia oggi - Aprilia Live |

2. **Descrizione** per ogni pagina e immagine per quando si condivide il link.
3. **Mappa del sito** (`sitemap.xml`), `robots.txt` e dati strutturati con nome e logo.
4. **Google Search Console** e Bing Webmaster Tools: si registra il sito e si vede cosa funziona.
5. **Un indirizzo solo**: quello vecchio su GitHub e `www` portano ad `aprilialive.it`, così Google non vede doppioni.
6. **Velocità**: pagine leggere e foto della misura giusta.
7. **Link da altri siti**: giornali, associazioni e Comune, chiedendolo.

**Cosa non finisce su Google.** Il pannello, le ricerche interne e la pagina dei necrologi, per rispetto delle famiglie. Per le singole notizie non si creano pagine nostre: il testo è dei giornali e Google [penalizza chi ripubblica contenuti altrui](https://developers.google.com/search/docs/essentials/spam-policies) senza aggiungere niente.

**Cosa aspettarsi.** Nessuno può garantire una posizione. La parola "Aprilia" da sola è dominata dalle moto; le ricerche utili sono "farmacia di turno Aprilia", "calendario rifiuti Aprilia zona 1", "autobus Aprilia". Un sito nuovo può impiegare settimane o mesi.

### 6.3 Come è fatto il sito per il dominio (24/12)

- **`sito/genera.mjs`** (senza librerie; per le TV vedi 6.4) prende l'app e i dati e scrive in `_sito/` una pagina per ogni indirizzo della tabella qui sopra, più `sitemap.xml`, `robots.txt` e `404.html`. I testi sono in `sito/pagine.mjs` e usano le stesse regole dell'app, quindi non possono dire cose diverse.
- Nella pagina il testo c'è subito (farmacia di turno, ritiri, meteo, numeri, titoli delle notizie); sul telefono poi l'app prende il suo posto, sul computer c'è la pagina già disegnata (4.1). Necrologi, Cerca, Salvate e Impostazioni hanno `noindex` e sono fuori dalla mappa del sito; nella pagina dei necrologi non è scritto nessun nome.
- **`.github/workflows/pubblica-dominio.yml`** la pubblica su Cloudflare (`sito/wrangler.jsonc`) a ogni modifica e **ogni ora**. Finché mancano `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` nei segreti di GitHub, o finché il dominio non usa i nameserver di Cloudflare, non fa niente; poi parte da sola.
- **Anteprima dei link condivisi (28/12, richiesta di Simone: "qualcosa di più personalizzato per ogni scheda"; scelto "un ibrido tra A e C", con oggetti realistici).** Ogni sezione ha immagine, titolo e didascalia suoi in `sito/anteprime.mjs`; le immagini (1200x630) sono in `app/icone/link/`, i sorgenti e le altre proposte in `app-prove/anteprime-link/` nella cartella del progetto. I testi per Google non cambiano. Le zone dei rifiuti e le categorie usano l'immagine della sezione e il loro titolo. La pagina per scaricare l'app ha la sua immagine (`app.jpg`, [APP-ANDROID.md](APP-ANDROID.md) 2). Pagina iniziale e pagine informative tengono `app/icone/condividi.png`. Prove: `app/test/sito.test.mjs`.
- **Notizie condivise (0.31.0, 29/12, richiesta di Simone: "fare in modo che compaia che è stata condivisa tramite aprilialive ... in modo tale da poter diffondere indirettamente l'app"; scelta "Foto con fascia Aprilia Live"; aspetto nuovo nella 0.41.0).** Il tasto Condividi manda `aprilialive.it/n/<id>`: immagine e nome del giornale si vedono solo nell'anteprima in chat, chi tocca il link arriva subito all'articolo sul sito del giornale. Nessuna pagina in mezzo (Simone: "Non deve essere invasiva"). Il testo: "Da <giornale>:", il link, poi "📲 Tutta Aprilia in un'app, gratis:" e aprilialive.it/app (31/12); `/app` è la pagina per scaricare l'app. Il rinvio è con uno script, perché le chat leggono la pagina senza eseguirlo.
  - `sito/condivise.mjs` fa pagine e immagini per tutte le notizie dell'archivio (30 giorni, poi il link porta alla pagina "non c'è"), escluse quelle nascoste dal pannello. Usa `sharp` (`sito/package.json`), solo qui. **Aspetto (31/12, Simone: "Deve capirsi meglio da dove viene presa una notizia, altrimenti potrebbero pensare che Aprilia Live sia una testata giornalistica", poi "Voglio anche l'iconcina della fonte e quella di Aprilia Live"; scelta A, etichetta "Articolo di"):** foto a tutta immagine, etichetta bianca con icona e nome del giornale e, più piccolo a destra, "condiviso con Aprilia Live". Il giornale resta sempre più in vista di noi. L'icona si prende dal sito del giornale; se manca o è troppo piccola resta il nome. Foto in piedi intere su sfondo sfocato; senza foto il titolo in grande. Firma, "Articolo di" e carattere sono in `sito/condivise/`.
  - Le immagini già fatte e le icone dei giornali restano nella cache di GitHub (`.cache/condivise`), mai nel repository. Le pagine hanno `noindex`.
  - `raccogli.yml` ripubblica il sito appena arriva una notizia nuova. Se la pagina non c'è ancora (`app/js/condividi.js` lo chiede al sito), si condivide il link del giornale come prima.
  - Prove: `npm test --prefix sito`.

**Impostazioni dell'email (24/12).** Cloudflare aveva copiato le voci di Aruba con il "proxy" acceso (la posta non passa) e senza la firma DKIM `a1._domainkey`. Il file giusto, 37 voci tutte "DNS only", è `dominio/dns-email-aprilialive.txt` nella cartella del progetto. Restano fuori apposta `www`, `ftp`, `localhost`, `admin`, `_domainconnect` e l'indirizzo principale: quelli del sito li crea la pubblicazione. Nameserver di Cloudflare: `adaline.ns.cloudflare.com` e `jacob.ns.cloudflare.com`.

**Online dal 24/12, ore 16:20.** `https://aprilialive.it` risponde, le pagine per Google anche, e i collegamenti della posta di Aruba ci sono. A ogni pubblicazione si controlla da solo il registro .it, poi le pagine e la posta.

**Mappa del sito e segnali per Google (25/12, richiesta di Simone: "professionale, utilissima a Google").**
- **Date vere.** Prima ogni pagina aveva sempre la data di oggi, anche se non era cambiata. Google [usa la data (`lastmod`) solo se è sempre vera](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), altrimenti la ignora. Ora `genera.mjs` calcola un'impronta del testo di ogni pagina e la confronta con quella dell'ultima pubblicazione (`https://aprilialive.it/mappa-stato.json`, pubblicato insieme al sito): la data, con l'ora, cambia solo se cambia il testo. Le stesse notizie in un altro ordine non contano. Se lo stato non si riesce a leggere, la pubblicazione va avanti e la data manca finché la pagina non cambia: mai una data inventata.
- **Aggiornamento davvero ogni ora.** Il cron di GitHub saltava quasi tutti i giri (tra il 24/12 sera e il 25/12 mattina ne sono partiti 2 in 11 ore). Ora la pubblicazione la fa ripartire `raccogli.yml`, che gira sempre, se l'ultima è di almeno 50 minuti fa; il cron resta di riserva.
- **Cosa non c'è, apposta.** `priority` e `changefreq` (Google li ignora), i Necrologi e le pagine personali, le pagine rimaste senza dati (una categoria senza notizie). Niente "mappa notizie": serve a chi pubblica articoli propri.
- **Collegamenti veri tra le pagine.** Google legge la versione per telefono, dove i tasti del menù, delle categorie e delle zone dei rifiuti non erano collegamenti: ne trovava zero. Ora lo sono (`collegamento` in `app/js/dom.js`), con lo stesso aspetto e lo stesso comportamento. La pagina Notizie porta a tutte le categorie.
- **Dati strutturati.** Nome e logo nella pagina iniziale; nelle altre il percorso, per esempio "Aprilia Live > Rifiuti > Zona 1".
- **Descrizioni.** Una scritta apposta per ogni categoria di notizie; nelle zone dei rifiuti prima cosa si trova, poi le località.
- **Indirizzo di riserva su GitHub.** `app/index.html` indica come pagina principale `https://aprilialive.it/`, così Google non vede un doppione.

**Controllo del 25/12, ore 12.** Titoli e descrizioni delle 23 pagine riletti online: tutti diversi e della misura giusta, nessuna correzione. Le date della mappa si muovono solo dove cambia il testo (Notizie e Meteo sì, Privacy e Numeri utili no). La ripubblicazione fatta partire dal raccoglitore funziona, a distanza di circa un'ora. L'indirizzo di riserva su GitHub indica `aprilialive.it` come principale. `www` e l'indirizzo senza https portano già a quello giusto.

**Nome accanto ai risultati (28/12, segnalazione di Simone: si leggeva "aprilialive.it").** [Google sceglie il nome da solo](https://developers.google.com/search/docs/appearance/site-names). Tolto l'indirizzo dai nomi alternativi nei dati strutturati e messo "Aprilia Live" anche nel manifest (prima "Aprilia Live News"). Dopo la pubblicazione Simone chiede l'indicizzazione della pagina principale; possono volerci settimane. La scritta "3 giorni fa" e il menù sotto il risultato li decide Google e non si possono impostare.

**Icona accanto ai risultati (25/12, segnalazione di Simone: su Google si vedeva un globo).** Il sito dichiarava l'icona solo in SVG, formato che [Google non elenca tra quelli accettati](https://developers.google.com/search/docs/appearance/favicon-in-search). Ora dichiara `icone/favicon.png` (192x192) e pubblica anche `/favicon.ico`, che `genera.mjs` ricava da quel PNG se in `app/` non ce n'è uno fatto a mano. Su Google l'icona è minuscola, quindi `favicon.png` può essere una versione semplice, senza scritte. **Per cambiarla basta sostituire il file**, sempre quadrato da 192, allo stesso indirizzo. Google può metterci da qualche giorno ad alcune settimane.

**Cosa resta, in ordine:**
1. ✅ In Cloudflare: https sempre e `www` che porta all'indirizzo senza `www`. Resta la prova di invio e ricezione di un'email.
2. ✅ `INDIRIZZO_APP` in `app/js/config.js` e codice da inquadrare `app/icone/qr.svg` con il nuovo indirizzo.
3. Il vecchio indirizzo su GitHub avvisa e porta al nuovo. **Attenzione:** preferenze, zona e notizie salvate stanno nel browser e non passano da sole da un indirizzo all'altro; chi ha l'app installata va accompagnato, non spostato di colpo.
4. ✅ Google Search Console (25/12): dominio verificato con Cloudflare da Simone, mappa inviata e leggibile da Google. Resta Bing Webmaster Tools, facoltativo.

### 6.4 Smart TV e browser vecchi (2/1, segnalazione di Simone)

Sulla Smart TV Samsung di Simone si vedeva solo il testo. Le TV non aggiornano il browser: quello di una Samsung del 2021 è un Chrome 76, del 2019. Si fermava alla prima istruzione moderna e restava in vista il testo scritto per Google.

- **`sito/vecchi.mjs`**, dopo `genera.mjs`, traduce gli stessi file dell'app (`app/js`, `app/css`) e li mette in `_sito/vecchi/`. Non c'è una seconda versione da tenere aggiornata: ogni modifica all'app arriva anche lì.
- **Sceglie la pagina**: una riga in cima (`VECCHIO`) guarda cosa sa fare il browser. I browser nuovi usano i file di sempre e non scaricano niente in più.
- **`sito/rimedi.js`** aggiunge quello che manca: gli spazi tra gli elementi (`gap`, prima di Chrome 84), i colori mescolati (`color-mix`), i tasti a griglia. Lì il carattere usa i due file a spessore fisso dei PDF, perché quello a spessore variabile può uscire con le lettere distanziate.
- **Pubblicazione**: se la traduzione non riesce il sito esce lo stesso, con un avviso in GitHub, e sulle TV torna il solo testo. Nel foglio di stile, una misura o un `@container` scritti in un modo che il traduttore non conosce fermano la traduzione: lo dicono le prove (`sito/test/vecchi.test.mjs`).
- **Provato** con i Chromium 63, 69, 76, 85 e 94, a 1280 e 1920 punti, e 76 anche a misura di telefono. Samsung usa Chrome [63 nelle TV del 2019, 69 nel 2020, 76 nel 2021, 85 nel 2022, 94 nel 2023](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html). Le TV del 2018 e precedenti (Chrome 56 o meno) non sono provate: lì la pagina può restare incompleta.

## 7. APK Android e aggiornamenti

> **Costruita il 28/12 in modo diverso da questo piano:** l'app Android apre aprilialive.it a tutto schermo, quindi tutti gli aggiornamenti normali arrivano dal sito. Vale [APP-ANDROID.md](APP-ANDROID.md); qui sotto resta il piano di prima.

### 7.1 L'APK

- **Niente Play Store** (scelta di Simone, 24/12): si scarica da `aprilialive.it/app`.
- L'app di oggi viene "impacchettata" con Capacitor e firmata da GitHub a ogni versione. Il file sta su `/app` e il link va in `versione.json`: la finestra di aggiornamento lo propone da sola.
- L'APK contiene l'app, quindi si apre anche con rete debole. Dati e aggiornamenti leggeri arrivano da internet.
- **Chiave di firma**: si crea una volta e si conserva in due posti. Se si perde, tutti devono disinstallare e reinstallare.
- **Regola nuova di Google, che vale anche fuori dal Play Store.** Dal 2027 la verifica degli sviluppatori si estende [a tutto il mondo](https://android-developers.googleblog.com/2026/06/android-developer-verification.html), senza una data precisa per l'Italia. Senza verifica, chi installa deve attivare la modalità sviluppatore e aspettare un giorno. Il conto completo costa [25 dollari](https://developer.android.com/developer-verification/guides/faq?hl=en) e chiede un documento d'identità. Quello gratuito non basta: vale per pochi dispositivi (20 o 50, le due pagine di Google non coincidono).
- **iPhone**: resta l'app web da aggiungere alla schermata Home.

### 7.2 Come arrivano gli aggiornamenti

Schema: `app-prove/desktop-e-admin/aggiornamenti/come-funzionano.png`.

| Tipo | Quando | Cosa fa chi usa l'app |
|---|---|---|
| **Notizie e dati** | Ogni 15 minuti; comprende avvisi, orari e quello che si cambia nel pannello | Niente |
| **Aggiornamento leggero** | Quasi sempre: grafica, schede nuove, correzioni. Android, iPhone e computer | Tocca "Aggiorna ora" e l'app si riapre nuova |
| **Aggiornamento completo** | Poche volte, solo Android: funzioni che toccano il telefono, come le notifiche | Tocca "Scarica e installa", poi conferma quando lo chiede Android |

Il sito si aggiorna da solo: chi lo apre vede già la versione nuova.

**Dalla richiesta all'uscita**
1. Simone chiede una modifica; Claude la costruisce e la prova.
2. La versione nuova esce prima **solo sul telefono di Simone**.
3. Nel pannello Simone corregge l'elenco delle novità (sezione 7.3), sceglie se è obbligatoria e quando, e tocca **Pubblica**.
4. La finestra compare a tutti alla prima apertura. Il pannello mostra quanti hanno aggiornato.
5. **Se qualcosa va storto**, "Torna a questa" ripubblica la versione di prima con un numero più alto, perché Android non permette di installare un numero più basso.

**Prima volta con un aggiornamento completo**: Android chiede di permettere le installazioni da questa app. L'app lo spiega e porta all'interruttore. Preferenze e notizie salvate restano.

**Come si realizza.** Gli aggiornamenti leggeri nell'APK usano [capacitor-updater](https://www.npmjs.com/package/%40capgo%2Fcapacitor-updater), gratuito e con codice aperto, con i file sul nostro sito. Se la versione nuova non parte, torna da sola a quella che funzionava. Da provare su un telefono vero prima dell'uscita.

**Oggi** esiste già la finestra per l'app web (`app/js/aggiornamento.js`), comandata da `dati/versione.json`. Prova su un solo telefono, percentuali e ritorno indietro sono da costruire.

### 7.3 La finestra con le novità

Richiesta di Simone, 24/12. Schermate: `aggiornamenti/finestra-novita-*.png` e, per il pannello, `pannello/08-aggiornamenti-app-*.png` e `pannello/08b-versioni-e-dispositivi-*.png`.

**Cosa vede il cittadino**
- **L'avviso**: testata colorata con versione e titolo, messaggio, elenco "Cosa è cambiato". Ogni voce ha il simbolo della scheda e un'etichetta: **Novità**, **Migliorato** o **Corretto**.
- **Lo scaricamento**: percentuale e fasi. Se la connessione cade, resta la versione di prima.
- **"Novità dell'app"**: la storia di tutte le versioni. **Tolta nella 0.32.0** (scelta di Simone, 29/12): resta in `dati/novita.json` per l'admin.

**Cosa decide Simone dal pannello**: titolo, messaggio, voci (aggiungere, togliere, riordinare, etichetta, simbolo), colore della testata, simbolo o foto, scritta del tasto, obbligatorio o no, avviso anche sul sito, a chi e quando. L'anteprima del telefono cambia mentre scrive. Le voci arrivano già scritte da Claude insieme alla versione.

**Costruita nella 0.20.0** (`app/js/novita.js`, `aggiornamento.js`), tranne foto, avviso sul sito, scelta di chi la riceve e orario, che arrivano con il pannello. `dati/versione.json` può avere `novita` (elenco di `tipo`, `sezione`, `titolo`, `testo`), `colore`, `simbolo` e `tasto`; le istruzioni sono nel file. Senza `novita` compare la finestra semplice di prima. La storia delle versioni sta in `dati/novita.json` (dalla 0.32.0 non si legge più nell'app). La finestra resta spenta finché `versione` non supera quella dell'app.

**Limiti da tenere**: al massimo cinque voci e testi brevi, così il tasto si vede senza scorrere sui telefoni comuni; con testi grandi scorre solo l'elenco e il tasto resta fermo in basso.

## 8. Passi, in ordine

| # | Passo | Chi |
|---|---|---|
| 1 ✅ | Approvare le schermate delle schede e della finestra con le novità (disposizione già scelta: 9) | Simone |
| 2 (dominio ed email comprati il 24/12) | Comprare `aprilialive.it` e aprire un conto Cloudflare gratuito | Simone, con guida |
| 3 | ✅ Versione desktop e finestra con le novità (0.20.0). ✅ Una pagina vera per ogni servizio, titoli e mappa del sito (6.3) | Claude |
| 4 | Spostare sito e dati sul dominio, con il codice privato nello stesso passaggio; prova delle app già installate; Search Console | Claude, clic di Simone |
| 5 | ✅ (24/12, 0.21.1) Pagine privacy, contatti e fonti; conteggio anonimo di installazioni e utilizzo | Claude, testi approvati da Simone |
| 6 (online dal 24/12: 3.2) | Pannello, prima parte: accesso, Riepilogo, Notizie, Fonti, Google, Installazioni, Utilizzo | Claude |
| 7 (✅ online dal 28/12) | APK e pagina `/app`: [APP-ANDROID.md](APP-ANDROID.md) | Claude |
| 8 | Pannello, seconda parte: Avvisi, Menù e aspetto, Aggiornamenti app, Servizi, Storico | Claude |
| 9 | Pannello, terza parte: Eventi, Segnalazioni, Collaboratori, Notifiche | Claude |
| 10 | Decidere sulla verifica sviluppatore Google, poi uscita pubblica | Simone |

## 9. Costo totale con la strada consigliata

| Voce | Costo |
|---|---|
| Dominio | circa 9-15 € l'anno, IVA compresa |
| Email su Aruba | da leggere nel carrello, guardando il rinnovo |
| Hosting e pannello | 0 € |
| Verifica sviluppatore Google (facoltativa) | 25 dollari, una volta sola |
