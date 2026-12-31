# Norme e privacy: le regole che Aprilia Live segue

> Scritto il 24/12/2026. Non è un parere legale: raccoglie le regole scelte, perché, e cosa resta da chiedere a un avvocato.
> I testi pubblici sono in `app/js/pagine-info.js`. Se cambia una regola qui, si cambia anche lì, **prima** di pubblicare.

## 1. Articoli e foto dei giornali

| Regola | Dove | Perché |
|---|---|---|
| Titolo, nome del giornale, collegamento ed estratto di 140 caratteri al massimo | `MASSIMO_ESTRATTO` in `raccogli.mjs` | [Art. 43-bis, legge 633/1941](https://www.brocardi.it/legge-diritto-autore/titolo-i/capo-iv/sezione-ii/art43bis.html), commi 6 e 7: collegamenti ed estratti molto brevi sono liberi se non sostituiscono la lettura |
| L'articolo si legge sul sito del giornale | app | Come sopra |
| Nell'app foto mai copiate (nelle anteprime condivise sì, vedi sotto), chieste dicendo che arriviamo da aprilialive.it; con 401 o 403 si tolgono | `immagini.mjs`, `viste.js` | Corte UE, C-392/19: se il sito blocca l'uso su altre pagine serve il permesso |
| `robots.txt` rispettato; se il sito non risponde vale la copia letta nelle ultime 24 ore, come permette lo standard (RFC 9309); senza copia non si legge | `robots.mjs` | Il dubbio vale come un no |
| Testo degli articoli solo per raggruppare, mai pubblicato; non si legge se c'è il segnale `tdm-reservation` | `lettura.mjs` | [Art. 70-quater](https://www.brocardi.it/legge-diritto-autore/titolo-i/capo-v/sezione-i/art70quater.html): analisi permessa se il titolare non se la riserva |
| Nessun blocco aggirato; il programma si chiama AprilialiveBot e rimanda alla pagina Fonti | `robots.mjs` | Trasparenza |
| Siti con condizioni che vietano la raccolta: spenti (ANSA, [punto 10.3](https://www.ansa.it/sito/static/condizioni_generali_di_servizio.html)) | `siti.json` | Contratto d'uso |

**Avviso legale (29/12, richiesta di Simone):** testo unico in `AVVISO` (`pagine-info.js`), nel piè di pagina del computer e in Fonti e Contatti.
- Dice che Aprilia Live non è una testata: la [legge 62/2001, art. 1, comma 3-bis](https://www.normattiva.it/eli/id/2001/03/21/001G0116/CONSOLIDATED) esclude dai quotidiani online chi è solo un aggregatore. Vale finché non scriviamo articoli nostri.
- **Da non usare** la formula "aggiornato senza alcuna periodicità": noi aggiorniamo ogni 15 minuti, sarebbe falsa.
- L'avviso informa, non toglie ogni responsabilità. L'art. 43-bis riguarda collegamenti ed estratti, non le foto.

**Se scrive un giornale:** toglierlo = `"attivo": false`; senza foto = `"senzaFoto": true` in `dati/config/siti.json`. Il cambio vale dal giro dopo.

**Prova sui siti veri (24/12, "Controlla foto" su GitHub):** `robots.txt` va bene per tutti i siti accesi; La Voce di Aprilia non risponde, ma il suo indirizzo non esisteva già prima. Le foto provate si caricano tutte. In Libera Uscita al posto della foto manda un'immagine segnaposto: vale come un no, quindi è `senzaFoto`.

**Controllo prima del lancio (31/12):**
- **Foto copiate nelle anteprime condivise: restano (scelta di Simone, 31/12).** Dalla 0.31.0 (29/12) `sito/condivise.mjs` scarica la foto del giornale, la ritaglia, ci mette sopra le etichette e la pubblica su `aprilialive.it/n/`, per circa 30 giorni. Per la Corte UE ([C-161/17, Renckhoff](https://curia.europa.eu/jcms/upload/docs/application/pdf/2018-08/cp180123it.pdf)) ripubblicare su un altro sito una foto già online richiede un nuovo permesso: finché manca, un giornale o un fotografo può contestarla. La pagina Fonti lo dice dalla 0.41.1. Se un giornale dice no: `senzaFoto`, e l'anteprima usa il titolo in grande.
- **Icone dei giornali:** salvate anche quelle, servono solo a dire di chi è l'articolo. Rischio basso; il permesso è chiesto nel messaggio.
- **Google Notizie:** nell'archivio non c'è nessuna notizia presa da lì. Resta la ricerca automatica del 1° del mese (`scopri-siti.yml`), che le [sue regole](https://www.google.com/intl/en_ie/terms_google_news.html) non permettono ai programmi. Proposta: spegnerla.
- **Condizioni di Aprilia News** ([lette il 31/12](https://www.aprilianews.it/disclaimer-note-legali)): contenuti e immagini si usano "previa autorizzazione, solo per uso personale e non commerciale". Il suo sì è il più importante, anche per i necrologi.

## 2. Registro dei trattamenti

Titolare: Simone Tedeschi, info@aprilialive.it.

| Dato | Scopo | Base (GDPR, art. 6) | Durata | Chi lo riceve |
|---|---|---|---|---|
| Indirizzo di rete | Far arrivare l'app, sicurezza | Legittimo interesse | Tempi dei fornitori | Cloudflare, GitHub, OpenStreetMap, siti delle foto |
| Posizione | Fermate, distributori e farmacie vicini | Permesso | Mai ricevuta | Nessuno |
| Email ricevute | Rispondere | Legittimo interesse | Al massimo 12 mesi | Aruba |
| Persone nelle notizie e nei necrologi | Informare la città | Legittimo interesse, art. 85 | Notizie 7 giorni in vista e 30 in archivio, necrologi 30 | Pubblico |
| Statistiche | Capire quanto si usa l'app | Legittimo interesse | Solo totali anonimi | Cloudflare |

**Perché basta il legittimo interesse per notizie e necrologi:** sono dati già pubblici, usati per lo stesso scopo (informare), in forma più breve, per poco tempo, e chi è coinvolto può farli togliere con un'email.

**Statistiche senza banner:** le [linee guida del Garante del 10/6/2021](https://www.garanteprivacy.it/home/docweb/-/docweb-display/print/9677876) (7.2) trattano come tecnici gli strumenti che danno solo totali, per un solo sito o app e senza riconoscere la persona. Per restare in regola: nessun codice per persona o dispositivo (il telefono dice solo il giorno dell'apertura precedente e, mentre è aperto, un segnale al minuto con l'ora di quello prima), mai il testo scritto da chi usa l'app, nessun servizio esterno, interruttore sempre disponibile.

## 3. Come rispondere alle richieste

1. **Togliere una notizia o un necrologio:** farlo subito, anche solo per prudenza, poi rispondere. Le notizie si nascondono dal pannello.
2. **Dati personali:** risposta entro un mese (art. 12). Non chiedere documenti se non c'è un dubbio vero su chi scrive.
3. **Giornale che chiede la rimozione:** spegnerlo lo stesso giorno, poi rispondere.
4. **Dati persi o rubati:** se c'è un rischio per le persone, avvisare il Garante entro 72 ore (art. 33).
5. Una volta al mese cancellare i messaggi più vecchi di 12 mesi.

## 4. Messaggio per chiedere il permesso ai giornali

È la protezione più forte: un sì scritto supera ogni dubbio. Il testo pronto è in [MESSAGGIO-GIORNALI.md](MESSAGGIO-GIORNALI.md). Conservare le risposte.

## 5. Punti aperti, da chiedere a un avvocato

Una consulenza unica è consigliata **prima di promuovere l'app**.

- **Foto:** nessun giornale ha ancora dato il permesso scritto. È il punto più debole.
- **Condizioni d'uso degli altri giornali:** lette solo quelle di ANSA e Aprilia News. Per Il Messaggero e Repubblica (3 notizie su 454 in archivio il 31/12) conviene spegnerli.
- **Cronaca giudiziaria** (art. 10 GDPR) e minori: conferma che un titolo con collegamento basta.
- **Indirizzo del titolare:** l'art. 7 del d.lgs. 70/2003 chiede nome, indirizzo ed email a chi offre un servizio online. Va capito se vale per un progetto gratuito di un privato.
- **Se arrivano pubblicità o pagamenti** cambiano molte risposte: rivedere tutto prima.
- **Avviso legale:** far leggere il testo (sezione 1), soprattutto la parte sulle foto.
