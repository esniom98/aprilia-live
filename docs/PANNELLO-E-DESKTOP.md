# Pannello admin, versione desktop, hosting, dominio e APK

> Piano del 24 dicembre 2026, richiesta di Simone. **Stato: proposta, niente è ancora costruito.**
> Collegato a [PROGETTO.md](PROGETTO.md) (sezioni 5.8, 6, 7 e 9).
> Schermate di esempio nella cartella del progetto: `app-prove/desktop-e-admin/` (`desktop/` e `pannello/`).

## 1. In breve

- **Un solo indirizzo per tutto**, per esempio `aprilialive.it`: sul telefono si vede l'app, sul computer la versione desktop, su `/scarica` l'APK e su `admin.` il pannello, che apre solo Simone.
- **Da comprare subito: solo il dominio**, circa 9-15 euro l'anno IVA compresa.
- **Hosting consigliato: Cloudflare, piano gratuito.** Un server a pagamento si può aggiungere dopo, senza cambiare indirizzo.
- **Prima il dominio, poi il resto**: l'indirizzo finisce dentro l'APK e nelle app installate, e cambiarlo dopo dà fastidio agli utenti.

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

In ordine di utilità. Schermate: `pannello/confronto.png`.

| Sezione | Cosa fa Simone | Cosa c'è già sotto |
|---|---|---|
| **Riepilogo** | Vede cosa richiede attenzione: fonti ferme, categorie incerte, siti nuovi, servizi non aggiornati | Quasi tutti i dati (`stato.json`, `suggerimenti-siti.json`) |
| **Notizie** | Cambia categoria, mette in evidenza, nasconde | Già letto dal raccoglitore. Da costruire: "Separa" due notizie unite per errore |
| **Fonti** | Aggiunge, mette in pausa o toglie un sito; approva o scarta quelli trovati | `siti.json`, `siti-ignorati.json` |
| **Avvisi** | Scrive un avviso breve con la fonte (strada chiusa, scuole chiuse) e quando farlo sparire | Ultim'ora manuale già letta; da costruire la scadenza |
| **Aggiornamenti app** | Scrive il messaggio della finestra, decide se è obbligatoria, vede l'anteprima | `versione.json`; da costruire la bozza |
| **Servizi** | Corregge numeri utili e farmacie, carica il nuovo calendario dei turni, accende o spegne una scheda (per esempio Elezioni) | File in `dati/`, oggi scritti a mano |
| **Statistiche** | Quante persone usano l'app, senza nomi | Da costruire, insieme all'informativa privacy |
| **Storico modifiche** | Vede cosa ha cambiato e torna indietro | Lo storico di GitHub |

Fuori dalla prima versione: parole chiave e pesi dell'algoritmo. Un numero sbagliato sposta tante notizie, quindi si continuano a cambiare con le prove automatiche.

**Come si entra.** Simone scrive la sua email e riceve un codice. Nessuna password da ricordare e nessuna registrazione aperta ad altri. Ogni salvataggio viene controllato prima di essere scritto, così un errore non blocca l'app.

**Quando si vede una modifica.** Oggi un cambio aspetta il giro successivo: fino a 15 minuti di giorno e circa un'ora di notte. Il pannello farà partire subito un giro.

## 4. La versione desktop: tre proposte

Stesso codice dell'app: su schermi larghi cambia solo la disposizione. Le correzioni valgono quindi per telefono e computer insieme.

| Proposta | Pro | Contro |
|---|---|---|
| **1. Menù a sinistra** (consigliata) | Tutte le sezioni e tutti i servizi sempre visibili; stessa forma del pannello, quindi meno lavoro | Su portatili piccoli la colonna di destra va sotto |
| **2. Come un giornale** | Notizie in grande, aspetto familiare | Necrologi e numeri utili solo nel menù in alto |
| **3. Riquadri colorati** | La più simile all'app | Meno notizie visibili, categorie a un clic di distanza |

## 5. Hosting: tre strade

Prezzi letti il 24 dicembre 2026 su pagine di confronto e listini, da ricontrollare al momento dell'acquisto. IVA al 22% dove indicato.

| | **A. Cloudflare gratuito** (consigliato) | **B. Server proprio** (es. Hetzner CX23) | **C. Hosting italiano** (es. Aruba Linux) |
|---|---|---|---|
| Costo l'anno | 0 € più il dominio | circa 88 € IVA compresa, più il dominio | circa 40-73 € IVA compresa al rinnovo, dominio incluso |
| Sito desktop e app | Sì | Sì | Sì |
| Pannello | Sì, accesso con codice via email incluso | Sì, accesso da costruire | Sì, da scrivere in PHP |
| Raccoglitore | Resta su GitHub, che Cloudflare avvia ogni 15 minuti | Gira sul server | Resta su GitHub |
| Manutenzione | Nessuna | Aggiornamenti di sicurezza e copie, a carico nostro | Poca |
| Punto debole | Limiti del piano gratuito, oggi larghi per noi | Se si blocca, qualcuno deve intervenire | Si paga senza avere più di A |

**Perché A.** Fa tutto quello che serve e non ha un server da curare. Le pagine e i file del sito hanno [richieste gratuite e senza limite](https://developers.cloudflare.com/workers/platform/pricing/); le operazioni del pannello stanno nelle 100.000 al giorno incluse; l'accesso protetto è gratuito [fino a 50 persone](https://www.cloudflare.com/plans/sase-zero-trust/).

**Quando passare a B.** Se arrivano gli account degli utenti, le notifiche a molti telefoni o se si vuole lasciare GitHub. Il dominio resta lo stesso, quindi chi usa l'app non se ne accorge.

**Codice privato.** Il piano già scelto (`docs/piano-codice-privato.md` nella cartella del progetto) resta valido e si fa nello stesso passaggio. Con la strada A il sito non è più su GitHub Pages: il repository pubblico serve solo al raccoglitore e ai dati.

**Da provare prima di spostare tutto:** pubblicazione dei dati ogni 15 minuti su Cloudflare e app già installate che continuano a ricevere le notizie dal vecchio indirizzo.

Fonti dei prezzi: [Hetzner](https://costgoat.com/pricing/hetzner) (5,99 € al mese più IVA, indirizzo IPv4 compreso), [Aruba hosting](https://supporthost.com/it/rinnovo-aruba/) (32,99-59,99 € più IVA al rinnovo).

## 6. Dominio

- **Nome consigliato: `aprilialive.it`**, uguale al nome dell'app. Da qui non è stato possibile controllare se è libero: si vede scrivendolo nella casella di ricerca di chi vende domini.
- **Costo**: rinnovo tra [7 e 12 euro l'anno più IVA](https://www.ecommerceit.it/dove-registrare-un-dominio-it-prezzi-e-provider-a-confronto/). Il primo anno spesso costa meno: **conta il prezzo di rinnovo**. [Aruba, a luglio 2026](https://www.danielechiuri.it/aruba-dominio-it-prezzo-rinnovo-2026/): 11,99 € più IVA.
- **Cosa comprare**: solo il dominio, intestato a Simone. Niente hosting, email o "protezioni" aggiunte al carrello.
- **Requisito**: poter cambiare i "nameserver", perché vanno puntati su Cloudflare. Chi vende domini di solito lo permette; meglio verificarlo prima di pagare.
- **Email**: con il dominio si può avere `info@aprilialive.it` inoltrata gratis alla propria casella ([Cloudflare Email Routing](https://www.cloudflare.com/developer-platform/email-routing/)). Serve anche per le pagine privacy e contatti.
- **Attenzione al nome**: "Aprilia" è anche il marchio delle moto. Usarlo per la città è un uso descrittivo, ma niente loghi o riferimenti alle moto. È una valutazione, non un parere legale.

## 7. APK Android

- L'app di oggi viene "impacchettata" con Capacitor e firmata da GitHub a ogni versione. Il file sta su `/scarica` e il link va in `versione.json`: la finestra di aggiornamento lo propone da sola.
- L'APK contiene l'app e scarica da internet solo i dati. Così si apre anche con rete debole e la finestra di aggiornamento ha senso.
- **Chiave di firma**: si crea una volta e si conserva in due posti. Se si perde, tutti devono disinstallare e reinstallare.
- **Regola nuova di Google.** Dal 2027 la verifica degli sviluppatori si estende [a tutto il mondo](https://android-developers.googleblog.com/2026/06/android-developer-verification.html), senza una data precisa per l'Italia. Senza verifica, chi installa deve attivare la modalità sviluppatore e aspettare un giorno. Il conto completo costa [25 dollari](https://developer.android.com/developer-verification/guides/faq?hl=en) e chiede un documento d'identità. Quello gratuito non basta: vale per pochi dispositivi (20 o 50, le due pagine di Google non coincidono).
- **iPhone**: resta l'app web da aggiungere alla schermata Home.

## 8. Passi, in ordine

| # | Passo | Chi |
|---|---|---|
| 1 | Scegliere la strada per l'hosting e la versione desktop | Simone |
| 2 | Comprare il dominio e aprire un conto Cloudflare gratuito | Simone, con guida |
| 3 | Spostare sito e dati sul dominio, con il codice privato nello stesso passaggio; prova delle app già installate | Claude, clic di Simone |
| 4 | Pannello, prima parte: accesso, Riepilogo, Notizie, Fonti | Claude |
| 5 | Versione desktop: Home e Notizie, poi le altre schede | Claude |
| 6 | Pannello, seconda parte: Avvisi, Aggiornamenti app, Servizi, Storico | Claude |
| 7 | APK: chiave di firma, creazione automatica, pagina `/scarica` sul nuovo dominio (rifacendo la PR 36), prova su un telefono vero | Claude, chiave a Simone |
| 8 | Pagine privacy, contatti e fonti, poi statistiche anonime | Claude, testi approvati da Simone |
| 9 | Verifica sviluppatore Google e uscita pubblica | Simone |

La versione desktop (passo 5) si può costruire anche prima del dominio. I passi 3, 4 e 7 no.

## 9. Costo totale con la strada consigliata

| Voce | Costo |
|---|---|
| Dominio | circa 9-15 € l'anno, IVA compresa |
| Hosting, pannello, email inoltrata | 0 € |
| Verifica sviluppatore Google | 25 dollari, una volta sola |
