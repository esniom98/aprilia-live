# Pannello admin, versione desktop, hosting, dominio e APK

> Piano del 24 dicembre 2026, richiesta di Simone. **Stato: niente è ancora costruito.** Scelte del 24/12: dominio `aprilialive.it`, hosting Cloudflare gratuito (Simone ha lasciato la scelta a Claude), APK fuori dal Play Store. **Da scegliere: la disposizione desktop.**
> Collegato a [PROGETTO.md](PROGETTO.md) (sezioni 5.8, 6, 7 e 9).
> Schermate di esempio nella cartella del progetto: `app-prove/desktop-e-admin/` (`desktop/` e `pannello/`).

## 1. In breve

- **Un solo indirizzo per tutto**: `aprilialive.it`. Sul telefono si vede l'app, sul computer la versione desktop, su `/scarica` l'APK e su `admin.aprilialive.it` il pannello, che apre solo Simone.
- **Titolo del sito**: "Aprilia Live - Tutto sulla città di Aprilia".
- **Hosting: Cloudflare, piano gratuito.** Si paga solo il dominio, circa 9-15 euro l'anno IVA compresa.
- **Prima il dominio, poi il resto**: l'indirizzo finisce su Google, dentro l'APK e nelle app installate.
- **Niente Play Store**: l'APK si scarica dal sito.

## 2. Com'è oggi

| Cosa | Oggi |
|---|---|
| Sul computer | L'app si apre, ma come una colonna stretta al centro dello schermo |
| Pannello | Non esiste. Il raccoglitore però legge già `dati/config/correzioni.json`: categoria, notizia nascosta, in evidenza, ultim'ora manuale |
| Hosting | GitHub Pages, gratuito, senza dominio proprio |
| Raccoglitore | GitHub Actions, acceso quasi tutto il giorno (aspetta 13 minuti tra un giro e l'altro) |
| APK | Non esiste ancora. La pagina di download è nella PR 36, preparata per l'indirizzo di oggi |

**Un rischio da togliere.** Le [regole di GitHub](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features) dicono che un uso eccessivo delle macchine gratuite può portare a limitazioni. Il nostro raccoglitore ne tiene accesa una quasi sempre, per lo più ferma ad aspettare. Con questo piano si accende solo per il tempo del giro.

## 3. Il pannello: cosa si gestisce

Schermate: `pannello/confronto-completo.png` (9 pagine). Su richiesta di Simone (24/12) il pannello ha più funzioni della prima proposta. I numeri di Statistiche, Segnalazioni e Google nelle schermate sono di esempio.

| Sezione | Cosa fa Simone | Quando |
|---|---|---|
| **Riepilogo** | Vede cosa richiede attenzione: fonti ferme, categorie incerte, siti nuovi, servizi non aggiornati | Prima parte |
| **Notizie** | Cambia categoria, mette in evidenza, nasconde, separa o unisce due notizie | Prima parte |
| **Fonti** | Aggiunge, mette in pausa o toglie un sito; approva o scarta quelli trovati | Prima parte |
| **Google** | Scrive titolo e descrizione di ogni pagina, vede l'anteprima e quali pagine sono su Google | Prima parte |
| **Avvisi** | Scrive un avviso con fonte, inizio e scadenza automatica, usa modelli pronti (strada chiusa, scuole chiuse, allerta meteo), sceglie l'importanza | Seconda parte |
| **Menù e aspetto** | Accende, spegne, riordina e rinomina le schede (anche Elezioni ed Eventi); messaggio di benvenuto con date; anteprima sul telefono | Seconda parte |
| **Aggiornamenti app** | Scrive il messaggio della finestra, decide se è obbligatoria, vede l'anteprima, pubblica l'APK | Seconda parte |
| **Servizi** | Corregge numeri utili e farmacie, carica il calendario dei turni | Seconda parte |
| **Storico e copie** | Vede chi ha cambiato cosa, torna indietro con un tocco, scarica una copia di tutto | Seconda parte |
| **Eventi** | Aggiunge a mano feste, mercati e spettacoli con data e luogo; spariscono da soli quando finiscono | Terza parte |
| **Statistiche** | Persone attive, schede più aperte, ricerche senza risultato, visite mandate a ogni giornale con rapporto da scaricare | Terza parte |
| **Segnalazioni** | Legge gli errori e le idee dei cittadini, apre la scheda da correggere, risponde | Terza parte |
| **Collaboratori** | Invita una persona e sceglie cosa può fare (per esempio solo gli avvisi) | Terza parte |
| **Notifiche** | Manda un avviso importante ai telefoni con l'APK che lo permettono | Dopo l'APK |

**Cosa c'è già sotto.** Il raccoglitore legge già `correzioni.json` (categoria, nascosta, in evidenza, ultim'ora manuale); esistono già `siti.json`, `siti-ignorati.json`, `stato.json` e `versione.json`. Il resto è da costruire.

**Privacy.** Statistiche, segnalazioni e notifiche raccolgono dati: partono solo insieme all'informativa privacy. Statistiche senza nomi né email; nelle segnalazioni l'email è facoltativa.

Resta fuori la modifica di parole chiave e pesi dell'algoritmo: un numero sbagliato sposta tante notizie, quindi si continua con le prove automatiche.

**Come si entra.** Simone scrive la sua email e riceve un codice. Nessuna password e nessuna registrazione aperta. Ogni salvataggio viene controllato prima di essere scritto, così un errore non blocca l'app.

**Quando si vede una modifica.** Oggi un cambio aspetta il giro successivo: fino a 15 minuti di giorno e circa un'ora di notte. Il pannello farà partire subito un giro.

## 4. La versione desktop: otto proposte

Stesso codice dell'app: su schermi larghi cambia la disposizione. Schermate in `desktop/`: `confronto.png` (1-3) e `confronto-4-8.png` (4-8), tutte scure e chiare. Gli elementi si possono mischiare.

| Proposta | Pro | Contro |
|---|---|---|
| **1. Menù a sinistra** | Notizie e servizi insieme; stessa forma del pannello | Su portatili piccoli la colonna di destra va sotto |
| **2. Come un giornale** | Notizie in grande, servizi in una fila | Necrologi e numeri utili solo nel menù |
| **3. Riquadri colorati** | La più simile all'app | Meno notizie visibili |
| **4. Cerca al centro** (consigliata) | Si capisce subito a cosa serve, anche per chi arriva da Google | Le notizie partono a metà pagina; serve una ricerca unica su tutto |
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
| Pannello | Sì, accesso con codice via email incluso | Sì, accesso da costruire | Sì, da scrivere in PHP |
| Raccoglitore | Resta su GitHub, che Cloudflare avvia ogni 15 minuti | Gira sul server | Resta su GitHub |
| Manutenzione | Nessuna | Aggiornamenti di sicurezza e copie, a carico nostro | Poca |
| Punto debole | Limiti del piano gratuito, oggi larghi per noi | Se si blocca, qualcuno deve intervenire | Si paga senza avere più di A |

**Scelta A il 24/12.** Fa tutto quello che serve e non ha un server da curare. Le pagine e i file del sito hanno [richieste gratuite e senza limite](https://developers.cloudflare.com/workers/platform/pricing/); le operazioni del pannello stanno nelle 100.000 al giorno incluse; l'accesso protetto è gratuito [fino a 50 persone](https://www.cloudflare.com/plans/sase-zero-trust/).

**Quando passare a B.** Se arrivano gli account degli utenti, le notifiche a molti telefoni o se si vuole lasciare GitHub. Il dominio resta lo stesso, quindi chi usa l'app non se ne accorge.

**Codice privato.** Il piano già scelto (`docs/piano-codice-privato.md` nella cartella del progetto) resta valido e si fa nello stesso passaggio. Con la strada A il sito non è più su GitHub Pages: il repository pubblico serve solo al raccoglitore e ai dati.

**Da provare prima di spostare tutto:** pubblicazione dei dati ogni 15 minuti su Cloudflare e app già installate che continuano a ricevere le notizie dal vecchio indirizzo.

Fonti dei prezzi: [Hetzner](https://costgoat.com/pricing/hetzner) (5,99 € al mese più IVA, indirizzo IPv4 compreso), [Aruba hosting](https://supporthost.com/it/rinnovo-aruba/) (32,99-59,99 € più IVA al rinnovo).

## 6. Dominio e Google

### 6.1 Comprare aprilialive.it

- **Prima cosa: controllare che sia libero**, scrivendolo nella ricerca di chi vende domini. Da qui non è stato possibile verificarlo.
- **Dove**: Cloudflare [non vende i domini .it](https://www.cloudflare.com/tld-policies), quindi si compra altrove e si collega a Cloudflare. Consigliato **Aruba**: azienda italiana, rinnovo di [11,99 € più IVA a luglio 2026](https://www.danielechiuri.it/aruba-dominio-it-prezzo-rinnovo-2026/), circa 14,63 € l'anno.
- **Cosa comprare**: solo il dominio, intestato a Simone. Niente hosting, email o altre aggiunte nel carrello.
- **Dopo l'acquisto**: aprire un conto Cloudflare gratuito e cambiare i "nameserver" su Aruba, con la guida di Claude.
- **Email**: `info@aprilialive.it` inoltrata gratis alla propria casella ([Cloudflare Email Routing](https://www.cloudflare.com/developer-platform/email-routing/)).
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

## 7. APK Android

- **Niente Play Store** (scelta di Simone, 24/12): si scarica da `aprilialive.it/scarica`.
- L'app di oggi viene "impacchettata" con Capacitor e firmata da GitHub a ogni versione. Il file sta su `/scarica` e il link va in `versione.json`: la finestra di aggiornamento lo propone da sola.
- L'APK contiene l'app e scarica da internet solo i dati. Così si apre anche con rete debole e la finestra di aggiornamento ha senso.
- **Chiave di firma**: si crea una volta e si conserva in due posti. Se si perde, tutti devono disinstallare e reinstallare.
- **Regola nuova di Google, che vale anche fuori dal Play Store.** Dal 2027 la verifica degli sviluppatori si estende [a tutto il mondo](https://android-developers.googleblog.com/2026/06/android-developer-verification.html), senza una data precisa per l'Italia. Senza verifica, chi installa deve attivare la modalità sviluppatore e aspettare un giorno. Il conto completo costa [25 dollari](https://developer.android.com/developer-verification/guides/faq?hl=en) e chiede un documento d'identità. Quello gratuito non basta: vale per pochi dispositivi (20 o 50, le due pagine di Google non coincidono).
- **iPhone**: resta l'app web da aggiungere alla schermata Home.

## 8. Passi, in ordine

| # | Passo | Chi |
|---|---|---|
| 1 | Scegliere la disposizione desktop | Simone |
| 2 | Comprare `aprilialive.it` e aprire un conto Cloudflare gratuito | Simone, con guida |
| 3 | Costruire la versione desktop con una pagina vera per ogni servizio, titoli e mappa del sito | Claude |
| 4 | Spostare sito e dati sul dominio, con il codice privato nello stesso passaggio; prova delle app già installate; Search Console | Claude, clic di Simone |
| 5 | Pagine privacy, contatti e fonti | Claude, testi approvati da Simone |
| 6 | Pannello, prima parte: accesso, Riepilogo, Notizie, Fonti, Google | Claude |
| 7 | APK: chiave di firma, creazione automatica, pagina `/scarica` (rifacendo la PR 36), prova su un telefono vero | Claude, chiave a Simone |
| 8 | Pannello, seconda parte: Avvisi, Menù e aspetto, Aggiornamenti app, Servizi, Storico | Claude |
| 9 | Pannello, terza parte: Eventi, Statistiche, Segnalazioni, Collaboratori | Claude |
| 10 | Decidere sulla verifica sviluppatore Google, poi uscita pubblica | Simone |

Il passo 3 può partire subito dopo la scelta, senza aspettare il dominio.

## 9. Costo totale con la strada consigliata

| Voce | Costo |
|---|---|
| Dominio | circa 9-15 € l'anno, IVA compresa |
| Hosting, pannello, email inoltrata | 0 € |
| Verifica sviluppatore Google (facoltativa) | 25 dollari, una volta sola |
