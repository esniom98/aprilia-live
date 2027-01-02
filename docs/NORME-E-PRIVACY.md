# Norme e privacy: le regole che Aprilia Live segue

> Scritto il 24/12/2026. Non è un parere legale: raccoglie le regole scelte, perché, e cosa resta da chiedere a un avvocato.
> I testi pubblici sono in `app/js/pagine-info.js`. Se cambia una regola qui, si cambia anche lì, **prima** di pubblicare.

## 1. Articoli e foto dei giornali

| Regola | Dove | Perché |
|---|---|---|
| Titolo, nome del giornale, collegamento ed estratto di 140 caratteri al massimo | `MASSIMO_ESTRATTO` in `raccogli.mjs` | [Art. 43-bis, legge 633/1941](https://www.brocardi.it/legge-diritto-autore/titolo-i/capo-iv/sezione-ii/art43bis.html), commi 6 e 7: collegamenti ed estratti molto brevi sono liberi se non sostituiscono la lettura |
| L'articolo si legge sul sito del giornale | app | Come sopra |
| Foto mai copiate, chieste dicendo che arriviamo da aprilialive.it; con 401 o 403 si tolgono | `immagini.mjs`, `viste.js` | Corte UE, C-392/19: se il sito blocca l'uso su altre pagine serve il permesso |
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

## 2. Registro dei trattamenti

Titolare: Simone Tedeschi, info@aprilialive.it.

| Dato | Scopo | Base (GDPR, art. 6) | Durata | Chi lo riceve |
|---|---|---|---|---|
| Indirizzo di rete | Far arrivare l'app, sicurezza | Legittimo interesse | Tempi dei fornitori | Cloudflare, GitHub, OpenStreetMap, siti delle foto |
| Posizione | Fermate, distributori e farmacie vicini | Permesso | Mai ricevuta | Nessuno |
| Email ricevute | Rispondere | Legittimo interesse | Al massimo 12 mesi | Aruba |
| Persone nelle notizie e nei necrologi | Informare la città | Legittimo interesse, art. 85 | Notizie 7 giorni in vista e 30 in archivio, necrologi 30 | Pubblico |
| Sondaggi: impronta della connessione (indirizzo di rete e tipo di browser), senza la risposta | Fermare i voti ripetuti | Legittimo interesse | Fino a un giorno dopo la chiusura del sondaggio | Cloudflare |
| Statistiche, comprese le letture dei nostri messaggi e le aperture dei link condivisi | Capire quanto si usa l'app | Legittimo interesse | Solo totali anonimi | Cloudflare |

**Perché basta il legittimo interesse per notizie e necrologi:** sono dati già pubblici, usati per lo stesso scopo (informare), in forma più breve, per poco tempo, e chi è coinvolto può farli togliere con un'email.

**Statistiche senza banner:** le [linee guida del Garante del 10/6/2021](https://www.garanteprivacy.it/home/docweb/-/docweb-display/print/9677876) (7.2) trattano come tecnici gli strumenti che danno solo totali, per un solo sito o app e senza riconoscere la persona. Per restare in regola: nessun codice per persona o dispositivo (il telefono dice solo il giorno dell'apertura precedente e, mentre è aperto, un segnale al minuto con l'ora di quello prima), mai il testo scritto da chi usa l'app, nessun servizio esterno, interruttore sempre disponibile.

## 3. Come rispondere alle richieste

1. **Togliere una notizia o un necrologio:** farlo subito, anche solo per prudenza, poi rispondere. Le notizie si nascondono dal pannello.
2. **Dati personali:** risposta entro un mese (art. 12). Non chiedere documenti se non c'è un dubbio vero su chi scrive.
3. **Giornale che chiede la rimozione:** spegnerlo lo stesso giorno, poi rispondere.
4. **Dati persi o rubati:** se c'è un rischio per le persone, avvisare il Garante entro 72 ore (art. 33).
5. Una volta al mese cancellare i messaggi più vecchi di 12 mesi.

## 4. Email per chiedere il permesso ai giornali

È la protezione più forte: un sì scritto supera ogni dubbio. Conservare le risposte.

> **Oggetto:** Aprilia Live: possiamo mostrare i vostri titoli?
>
> Buongiorno, sono Simone Tedeschi e gestisco Aprilia Live (aprilialive.it), un'app gratuita e senza pubblicità per chi vive ad Aprilia.
>
> Nella sezione Notizie mostriamo il titolo dei vostri articoli su Aprilia, al massimo 140 caratteri di presentazione, la foto caricata dal vostro sito e il nome del giornale. Chi tocca la notizia legge l'articolo da voi. Non copiamo articoli né foto.
>
> Vi chiedo conferma che per voi va bene. Se preferite comparire senza foto, o non comparire, basta rispondere a questa email e provvedo subito.
>
> Grazie, Simone Tedeschi, info@aprilialive.it

## 5. Punti aperti, da chiedere a un avvocato

Una consulenza unica è consigliata **prima di promuovere l'app**.

- **Foto:** nessun giornale ha ancora dato il permesso scritto. È il punto più debole.
- **Condizioni d'uso degli altri giornali:** è stata letta solo quella di ANSA.
- **Cronaca giudiziaria** (art. 10 GDPR) e minori: conferma che un titolo con collegamento basta.
- **Indirizzo del titolare:** l'art. 7 del d.lgs. 70/2003 chiede nome, indirizzo ed email a chi offre un servizio online. Va capito se vale per un progetto gratuito di un privato.
- **Se arrivano pubblicità o pagamenti** cambiano molte risposte: rivedere tutto prima.
- **Avviso legale:** far leggere il testo (sezione 1), soprattutto la parte sulle foto.
