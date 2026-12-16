# Aprilia Live: come metterla in regola e farla usare da tutta la città

> Guida scritta il 16 dicembre 2026 su richiesta di Simone.
> Collegata al documento principale [PROGETTO.md](PROGETTO.md) (sezioni 8 e 9).
>
> **Attenzione: questa guida non è una consulenza legale o fiscale.** Riassume le regole che oggi si trovano nelle fonti ufficiali (link in fondo) e dice chiaramente cosa è sicuro e cosa conviene far controllare a un avvocato o a un commercialista.

---

## In breve

**Sì, può essere un ottimo strumento per la città.** Oggi ad Aprilia le notizie sono sparse su più di 20 siti e pagine; Aprilia Live le mette in un posto solo, gratis, senza pubblicità, e manda sempre le persone a leggere l'articolo sul sito del giornale. È una cosa utile sia ai cittadini sia ai giornali locali, che ricevono visite.

Per farla crescere con tranquillità servono tre cose, in quest'ordine:

1. **Trasparenza**: una pagina "Fonti e crediti", un'informativa privacy e un contatto per chiedere correzioni o rimozioni. Le posso preparare io.
2. **Buoni rapporti con i giornali**: scrivere a ogni testata per presentare l'app e chiedere il loro ok. La lettera la preparo io, la manda Simone.
3. **Ridurre l'uso di Google Notizie**, che per le sue regole non andrebbe usato da un'app pubblica (vedi punto 1.2).

Prima di mettere pubblicità o di chiedere soldi, meglio sentire un avvocato e un commercialista (punto 1.7).

---

## Parte 1. Mettere in regola l'app

### Com'è l'app oggi (punto di partenza)

- Mostra **titolo, sottotitolo breve** (in media 110 caratteri, al massimo circa 180), **foto di anteprima** e **nome della testata**. Il tocco apre l'articolo originale sul sito del giornale.
- Le foto **non vengono copiate**: il telefono le carica direttamente dal sito del giornale.
- Le notizie arrivano dai **feed RSS** dei siti (23 fonti in `dati/config/siti.json`) e da **7 ricerche su Google Notizie**.
- Il raccoglitore **rispetta robots.txt** e si presenta con un nome chiaro (`AprilialiveBot`, con il link al progetto).
- **Non raccoglie dati personali**: niente account, niente statistiche, niente cookie. Preferenze e notizie salvate restano solo sul telefono. (Accesso con Google e conteggio degli utenti sono previsti nel progetto ma **non ancora fatti**.)
- Nessuna pubblicità, nessun guadagno.
- Su iPhone e Android oggi si usa come **app web installabile** (PWA). L'APK Android non è ancora stato creato.

### 1.1 Diritto d'autore e diritti degli editori

**Cosa dice la legge (sicuro).** In Italia l'articolo 43-bis della legge sul diritto d'autore (introdotto nel 2021 dalla direttiva europea sul copyright, art. 15) dà agli editori di giornali un diritto sull'uso online dei loro articoli da parte dei servizi internet. Ma **non riguarda**:
- i **link** agli articoli;
- le **singole parole**;
- gli **estratti molto brevi**, cioè, dice la legge, "qualsiasi porzione che non dispensi dalla necessità di consultazione" dell'articolo: un pezzetto che non sostituisce la lettura.

Il diritto dura 2 anni dalla pubblicazione.

Nel maggio 2026 la Corte di giustizia europea (causa C-797/23, Meta contro AGCOM) ha confermato le regole italiane sull'equo compenso, precisando che **l'editore può dire di no o dare il permesso gratis**, e che si paga solo per un uso vero degli articoli. Il regolamento AGCOM (delibera 3/23/CONS) serve a fissare il compenso quando editore e piattaforma non si mettono d'accordo.

**Cosa vuol dire per noi (valutazione, non certezza).**
- Titolo + una riga + link è proprio il tipo di uso che la legge vuole lasciare libero, perché **manda il lettore al giornale**. È il nostro punto di forza.
- Il **sottotitolo** deve restare breve e non "raccontare tutta la notizia". Oggi è così; conviene fissare un limite (per esempio 160 caratteri, tagliando alla fine di una frase) e non mostrare mai il testo dell'articolo.
- Le **foto** hanno un diritto in più: quello del fotografo, che resta anche se la foto è nell'articolo. Caricarle dal sito originale (senza copiarle) è la scelta più prudente, ma non è una garanzia assoluta. Per questo il **permesso dei giornali** (punto 1.4) copre anche le foto. Se un giornale non vuole, si mostrano le sue notizie senza foto.
- Dove sta il confine preciso tra "estratto molto breve" e "troppo" lo decideranno i giudici caso per caso: **da chiedere a un avvocato** se l'app diventa grande o se si mette pubblicità.

### 1.2 Google Notizie: il punto più delicato

I **termini di Google Notizie** permettono solo un **uso personale e non commerciale**, vietano di **mostrare pubblicamente** o riformattare i risultati e vietano di usare **programmi automatici** per copiarli. Il nostro raccoglitore usa i feed di Google Notizie per trovare articoli di testate che non leggiamo direttamente: con queste regole, per un'app pubblica, è una zona a rischio (Google potrebbe bloccarci, e non possiamo dire di rispettare le sue regole).

**Proposta:**
1. Usare Google Notizie **solo come "radar" interno**: il raccoglitore lo usa per scoprire nuove testate (come fa già il controllo mensile), ma nell'app entrano solo notizie lette direttamente dai feed dei giornali.
2. Per le testate che oggi arrivano **solo** da Google (La Voce di Aprilia, Latina Oggi, Il Corriere di Latina e altre), chiedere al giornale un feed o il permesso di leggere la sua pagina.
3. Effetto: qualche notizia in meno all'inizio, ma un'app pulita e difendibile.

È una scelta di Simone: posso prepararla come modifica separata.

### 1.3 Regole dei siti e robots.txt

- **Fatto già bene**: rispettiamo `robots.txt`, leggiamo con calma (ogni 15 minuti), non aggiriamo blocchi, e il nostro programma dice chi è.
- **Da aggiungere**: nel nome del programma, un link a una pagina "Chi siamo / contatti" (non solo al codice), così un giornale sa subito chi scrivere.
- **Da controllare**: le "note legali" o "termini d'uso" di ogni sito. Alcuni vietano la riproduzione dei contenuti senza permesso. Un feed RSS pubblico è fatto per essere letto da altre app, ma **non è un permesso scritto**: per questo conta la lettera agli editori.
- **Promessa pubblica**: "se un giornale chiede di essere tolto, lo togliamo entro 24 ore". Tecnicamente basta togliere il sito da `siti.json`.

### 1.4 Avvisare i giornali e chiedere il permesso

Non è obbligatorio per legge chiedere il permesso per titolo + link, ma **è la cosa che conta di più** per stare tranquilli e per far crescere l'app. Un "sì" per email basta (meglio se scritto, da conservare).

Cosa offrire ai giornali:
- Tutte le visite vanno al loro sito (l'articolo si apre lì, con la loro pubblicità).
- Nome della testata sempre visibile; pagina "Fonti e crediti" con il loro link.
- Possibilità di dire no, di non mostrare le foto, o di essere tolti in 24 ore.
- (Più avanti) un conteggio mensile di quante persone hanno aperto i loro articoli dall'app (punto 2.7).

C'è una **bozza di email** in fondo a questa guida (Allegato A).

### 1.5 Serve registrare una testata giornalistica? Probabilmente no

- La registrazione in tribunale (legge 47/1948 art. 5, legge 62/2001 art. 1) riguarda i **giornali**: prodotti con un nome (testata), pubblicati con **regolarità** e con **contenuti propri** scritti da una redazione.
- Per i giornali online, il decreto legislativo 70/2003 (art. 7, comma 3) dice che la registrazione è obbligatoria **solo per chi vuole i contributi pubblici** all'editoria.
- Aprilia Live **non scrive notizie**: le raccoglie in automatico e manda ai siti originali. Quindi, secondo queste norme, **non serve registrarla** né iscriverla al ROC (il registro AGCOM degli operatori di comunicazione).
- **Cambia tutto se** Simone comincia a scrivere notizie proprie in modo regolare (es. "Ultim'ora" scritte a mano tutti i giorni, articoli, una newsletter con commenti), o vuole chiedere contributi pubblici. In quel caso serve un direttore responsabile iscritto all'albo dei giornalisti e la registrazione: **da chiedere a un avvocato**.
- Consiglio pratico: l'"Ultim'ora manuale" del pannello admin va usata solo per **avvisi di servizio** brevi (es. "strada chiusa, fonte: Comune") con link alla fonte, non come articoli.

### 1.6 Privacy (GDPR) e cookie

**Oggi.** L'app non chiede nome, email o accesso e non usa statistiche né cookie di tracciamento. Salva sul telefono solo preferenze (tema, stile, categorie, notizie salvate): per il Garante privacy sono **strumenti tecnici**, che **non richiedono il banner dei cookie** (linee guida del 10 giugno 2021).

Però **qualche dato passa lo stesso**, e va detto nell'informativa:
- l'app e le notizie si scaricano da **GitHub** (GitHub Pages e raw.githubusercontent.com), che registra l'indirizzo IP di chi si collega, come ogni sito;
- le **foto** si caricano dai siti dei giornali, che vedono l'indirizzo IP del telefono;
- l'**articolo** si apre sul sito del giornale, con i suoi cookie e la sua informativa (non dipende da noi).

**Cosa serve (sicuro):** un'**informativa privacy semplice**, nell'app (Impostazioni) e sul sito di download, con: chi è il titolare (Simone), un'email di contatto, cosa si raccoglie (oggi: niente, salvo quanto sopra), i servizi usati (GitHub), i diritti delle persone. La posso scrivere io; Simone deve solo darmi **un'email da pubblicare** (meglio una dedicata all'app, non quella personale).

**Quando arriveranno accesso con Google e statistiche (Firebase):** l'informativa va aggiornata **prima** di pubblicarli; serve un tasto per cancellare l'account e i dati; Firebase è un servizio di Google con server anche fuori dall'UE, quindi va indicato. Consiglio: **statistiche senza cookie e senza codici per persona** (punto 2.8), così la privacy resta semplicissima. Per le notifiche (punto 2.3) vale lo stesso discorso.

### 1.7 Pubblicità, donazioni, tasse

- **Oggi nessun problema**: niente guadagno, niente obblighi fiscali.
- **Se si mettono pubblicità o sponsor**, l'app diventa un'attività commerciale: aumenta il peso del diritto degli editori (punto 1.1), le regole di Google Notizie diventano un divieto chiaro, e per i guadagni serve capire se basta la "prestazione occasionale" o serve la partita IVA. **Da chiedere a un commercialista prima di partire.**
- Il costo di **25 dollari** una tantum per l'account sviluppatore Google (punto 1.10) è una spesa personale, senza obblighi.
- Consiglio: restare **gratis e senza pubblicità** almeno finché i giornali non hanno detto sì. È anche un messaggio forte: "l'app della città, non un affare".

### 1.8 Responsabilità sui contenuti

- Il contenuto degli articoli è responsabilità dei giornali. Ma **le scelte dell'app sono nostre**: quali notizie mettere in Top, in che categoria, come ripulire i titoli.
- Regole semplici: **non cambiare mai il senso dei titoli** (oggi si tolgono solo prefissi come "APRILIA |"), mostrare sempre la fonte, togliere subito una notizia se il giornale la rettifica o la cancella.
- Se una **persona** chiede di togliere una notizia che la riguarda (es. una vecchia notizia di cronaca), togliamola dall'app senza discutere: noi siamo solo un indice, l'articolo resta sul giornale.
- Le notizie restano nell'app 7 giorni e in archivio 30: è già una buona tutela.
- **Segnalazioni dei cittadini** (buche, rifiuti...): se un giorno si aggiungono, l'app ospiterebbe contenuti di altre persone e scatterebbero regole in più (Digital Services Act: moderazione, modo di segnalare contenuti illeciti, foto di persone). Vedi punto 2.9.

### 1.9 Accessibilità

- La legge europea sull'accessibilità (European Accessibility Act, in Italia d.lgs. 82/2022, in vigore dal 28 giugno 2025) obbliga alcune **aziende** che offrono certi servizi; le **microimprese** sono escluse. Un'app gratuita fatta da un privato, senza vendita, molto probabilmente non è obbligata. **Da confermare con un avvocato** se l'app diventa un'attività.
- Ma se l'obiettivo è "tutta la città", conviene farla accessibile comunque: testo più grande, buon contrasto, tasti grandi, lettura con il lettore di schermo (TalkBack, VoiceOver). Vedi punto 2.2. Riferimento tecnico: le linee guida WCAG 2.1 livello AA.

### 1.10 Android: la verifica degli sviluppatori di Google dal 2027

**I fatti (blog e FAQ ufficiali di Android, dicembre 2026):**
- Dal **gennaio 2027** Google comincia ad allargare a tutto il mondo l'obbligo: le app installate su telefoni Android certificati (Android 8 o più recente) devono venire da uno **sviluppatore verificato** e con l'app **registrata**, anche se l'APK si scarica da un sito. L'allargamento a tutti i Paesi e a tutti i modi di installazione arriva "**nel giro di alcuni mesi**": la data precisa per l'Italia non è ancora scritta.
- Si fa con l'**Android Developer Console**: account "distribuzione completa" con **25 dollari** una tantum e **documento d'identità**. Registrare un'app richiede pochi minuti (nome del pacchetto + chiave di firma).
- L'account **gratuito "distribuzione limitata"** (studenti e hobby) vale solo per **50 telefoni**: non basta per una città.
- Chi installa un'app **non registrata** deve passare un "percorso avanzato": modalità sviluppatore, riavvio, **attesa di 24 ore**. Per un cittadino qualsiasi è troppo complicato.
- Se si perde la chiave di firma, **non si può più registrare l'app**: la chiave va conservata in due posti sicuri (già scritto in PROGETTO.md, 6.1).

**Cosa fare:**
1. Fino a quando non c'è l'APK, **l'app web installabile funziona anche su Android** (Chrome: "Installa app" / "Aggiungi a schermata Home") e **non è toccata** da questa verifica. È una buona strada anche per partire.
2. Quando si crea l'APK: Simone apre l'account **distribuzione completa** (25 dollari, documento) e registra il pacchetto con la chiave di firma, **prima** di distribuirlo.
3. L'aggiornamento obbligatorio dentro l'app (finestra + APK nuovo) continua a funzionare, purché ogni versione sia firmata con la stessa chiave registrata.

### 1.11 Nome, stemma e marchi

- "Aprilia" è anche un marchio di moto: il logo non deve ricordarlo (già fatto: la nostra icona usa la piazza e il giornale).
- **Non usare lo stemma del Comune** senza autorizzazione scritta del Comune.
- Non usare i loghi dei giornali come se fossero nostri: va bene il nome della testata accanto alla notizia.

### 1.12 Cosa fare, in ordine di priorità

| # | Passo | Chi | Quanto è urgente |
|---|---|---|---|
| 1 | Creare un'**email dedicata** all'app (es. un nuovo indirizzo Gmail) da pubblicare come contatto | Simone | Subito: serve per tutto il resto |
| 2 | Pagina **"Fonti e crediti"** nell'app e sul sito: elenco delle testate con link, come scegliamo le notizie, "chiedi di essere tolto" | Claude | Subito |
| 3 | **Informativa privacy** semplice nell'app (Impostazioni) e sul sito | Claude (Simone rilegge) | Subito |
| 4 | Pagina **"Chi siamo / contatti"** e link nel nome del raccoglitore | Claude | Subito |
| 5 | **Lettera ai giornali** (Allegato A) e invio a ogni testata; conservare le risposte | Claude prepara, Simone invia | Prima di far conoscere l'app |
| 6 | **Google Notizie solo come radar** interno, non nell'app (1.2) | Simone decide, Claude fa | Prima di far conoscere l'app |
| 7 | Limite fisso al **sottotitolo** (es. 160 caratteri, fine frase) e regola "foto sì/no" per ogni testata in `siti.json` | Claude | Presto |
| 8 | Elenco "testate tolte su richiesta" e procedura "rimozione in 24 ore" | Claude | Presto |
| 9 | Account **Android Developer Console** (25 $, documento) e registrazione dell'app | Simone | Prima di distribuire l'APK (dal 2027) |
| 10 | Parere di **avvocato** (diritti editori, foto, Google) e **commercialista** | Simone | Solo prima di pubblicità, sponsor o guadagni |

---

## Parte 2. Idee per migliorare l'app e farla usare da tutta la città

Ordinate da **più utile e semplice** a **più impegnativo**. Nessuna è ancora stata fatta: dopo il sì di Simone, ognuna può diventare una modifica separata.

### 2.1 Tasto "Condividi" (molto utile, molto semplice)
Accanto a ogni notizia: condividi su WhatsApp, Telegram, Facebook (il menu di condivisione del telefono). Si condivide **il link all'articolo originale** (giusto verso il giornale) con sotto "Letta su Aprilia Live" e il link per scaricare l'app. È il modo più naturale per far girare l'app: ad Aprilia le notizie si passano nei gruppi WhatsApp.

### 2.2 Testo più grande e accessibilità (molto utile, semplice)
Nelle Impostazioni: **dimensione del testo** (normale, grande, molto grande), contrasto alto, tasti più grandi. Controllo con il lettore di schermo (etichette sui tasti, ordine di lettura). Fondamentale per le persone anziane, che sono una parte grande dei lettori di notizie locali.

### 2.3 Notifiche solo per le cose importanti (molto utile, medio)
Notifiche **facoltative** e **poche** (al massimo 2-3 al giorno): strade chiuse, allerte meteo, interruzioni dell'acqua, notizie gravi in Top. L'utente sceglie quali. Funzionano sia su Android sia su iPhone (da iOS 16.4, se l'app è stata aggiunta alla Home). Servono un piccolo servizio gratuito che invia le notifiche e un aggiornamento dell'informativa privacy. Rischio da evitare: troppe notifiche fanno disinstallare l'app.

### 2.4 "Aprilia oggi": informazioni pratiche (molto utile, medio)
Una scheda con: **meteo** di Aprilia, **farmacie di turno**, **allerte della Protezione civile**, **numeri utili**, giorni della **raccolta differenziata**, **eventi del weekend**. Solo da fonti pubbliche e con licenza chiara (es. Open-Meteo per il meteo, siti ufficiali di Comune, Regione e ASL), sempre con il link alla fonte. Per le farmacie di turno serve verificare se la fonte permette il riuso o chiedere il permesso.

### 2.5 Agenda degli eventi (utile, medio)
Dalla sezione Eventi e cultura, una vista "**cosa fare questa settimana**" in ordine di data (concerti, presepi, sagre, open day delle scuole), con il tasto "aggiungi al calendario". Le associazioni potrebbero segnalare i loro eventi via email (controllati da Simone prima di pubblicarli).

### 2.6 Far conoscere l'app (indispensabile, costo quasi zero)
- **Sito di download** semplice con schermate e due tasti (Android, iPhone) e un **codice QR**.
- **Locandine con QR** in bar, farmacie, edicole, parrocchie, biblioteca, palestre, sale d'attesa (chiedendo il permesso ai titolari).
- **Gruppi Facebook e WhatsApp** della città e dei quartieri (Campoverde, Carroceto, Campo di Carne, Toscanini...): presentarla come servizio gratuito, senza spam.
- **Associazioni, Pro Loco, comitati di quartiere, scuole**: sono già abituati a far girare informazioni.
- **I giornali stessi**: se sono contenti, possono citarla. Un articolo su un giornale locale vale più di cento post.
- **Il Comune**: presentarla all'ufficio comunicazione (URP) per pubblicare i suoi avvisi più importanti (es. Ultim'ora ufficiale). Va chiarito che l'app resta indipendente.

### 2.7 Un rapporto vero con gli editori (utile, semplice dopo il 2.8)
Ogni mese, un messaggio a ogni giornale: "**questo mese Aprilia Live vi ha mandato N lettori**". È il modo migliore per trasformare i giornali in alleati. Si possono anche offrire: correzione della categoria su loro richiesta, scelta della foto, esclusione di rubriche.

### 2.8 Statistiche rispettose della privacy (utile, semplice)
Contare **quante persone usano l'app** e **quante volte si apre un articolo per testata**, **senza cookie, senza account e senza codici personali** (contatori anonimi aggregati, oppure servizi di statistiche "senza cookie"). Bastano per capire se l'app cresce e per il punto 2.7. Vanno scritte nell'informativa. Più semplice e più leggero dell'accesso con Google previsto oggi, che si può rimandare.

### 2.9 Più avanti: segnalazioni dei cittadini (utile, impegnativo)
Buche, rifiuti abbandonati, lampioni spenti: molto richiesto, ma porta **responsabilità** (moderazione, foto di persone, offese, regole europee sui contenuti degli utenti). Proposta: per ora **solo un link ai canali ufficiali del Comune**; segnalazioni dentro l'app solo se la città risponde bene e con l'aiuto di qualcuno per moderarle.

---

## Allegato A. Bozza di email ai giornali

> **Oggetto:** Aprilia Live, app gratuita con le notizie di Aprilia: vi chiediamo un parere
>
> Buongiorno,
>
> mi chiamo Simone e ho realizzato **Aprilia Live**, un'app gratuita e senza pubblicità che raccoglie in un solo posto le notizie su Aprilia pubblicate dai giornali locali, tra cui [nome testata].
>
> Dalle vostre notizie l'app mostra solo **il titolo, una riga di presentazione, la foto di anteprima e il nome della vostra testata**. Toccando la notizia, l'articolo si apre **sul vostro sito**: tutte le letture (e la vostra pubblicità) restano vostre. Le notizie vengono lette dal vostro feed RSS pubblico, rispettando le regole del vostro sito (robots.txt).
>
> Vi scrivo per chiedervi se siete d'accordo. Potete anche:
> - chiederci di **non mostrare le foto**;
> - indicarci un feed o una sezione da preferire;
> - chiederci di **non mostrare le vostre notizie**: le togliamo entro 24 ore.
>
> Se vi fa piacere, ogni mese possiamo mandarvi il numero di lettori che l'app vi ha portato.
>
> L'app si trova qui: [link]. Per qualsiasi cosa potete rispondere a questa email.
>
> Grazie e buon lavoro,
> Simone, Aprilia Live

---

## Fonti (controllate il 16 dicembre 2026)

- Legge sul diritto d'autore, art. 43-bis (testo e commento): https://brocardi.it/legge-diritto-autore/titolo-i/capo-iv/sezione-ii/art43bis.html
- Decreto legislativo 177/2021 (recepimento della direttiva copyright): https://www.normattiva.it/eli/id/2021/11/27/21G00192/ORIGINAL
- Corte di giustizia UE, causa C-797/23, comunicato del 12 maggio 2026: https://curia.europa.eu/site/jcms/p1_1000083513
- Commento alla sentenza: https://www.diritto.it/equo-compenso-editori-la-corte-ue-salva-agcom/
- AGCOM, delibera 3/23/CONS (regolamento sull'equo compenso): https://www.agcom.it/sites/default/files/migration/delibera/Delibera%203-23-CONS.pdf
- Termini di servizio di Google Notizie: https://www.google.com/intl/en_us/terms_google_news.html
- Legge 62/2001 sull'editoria: https://www.normattiva.it/eli/id/2001/03/21/001G0116/CONSOLIDATED
- Quando è obbligatorio registrare una testata online: https://www.punto-informatico.it/editoria-quando-obbligatorio-registrarsi/
- Garante privacy, linee guida cookie del 10 giugno 2021: https://www.garanteprivacy.it/home/docweb/-/docweb-display/print/9677876
- AgID, linee guida sull'accessibilità dei servizi (European Accessibility Act): https://www.agid.gov.it/index.php/it/notizie/european-accessibility-act-eaa-pubblicate-le-linee-guida-agid-sullaccessibilita-dei-servizi
- Android, verifica degli sviluppatori nel 2027 (blog ufficiale): https://developer.android.com/blog/posts/android-developer-verification-2027
- Android, domande frequenti sulla verifica: https://developer.android.com/developer-verification/guides/faq?hl=en
