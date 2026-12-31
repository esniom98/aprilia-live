# Aprilia Live sui social: presentazione e testi

> Richiesta di Simone del 31 dicembre 2026. Le immagini stanno nella cartella del progetto, `social/`. Pubblica sempre Simone, mai in automatico.

## Il carosello

Sette immagini da 1080 x 1350 (vanno bene per Facebook e Instagram): copertina, farmacie, rifiuti, trasporti, carburanti, notizie, dove si scarica.

**Primo giro (31/12, `social/carosello/`).** Tre stili: domanda e telefono, oggetti realistici, domande in chat. Simone scarta la chat e chiede un ibrido degli altri due, con le foto delle notizie visibili e le fonti citate.

**Ibridi, in scelta (31/12, `social/ibridi/`, `tutte.png` in ogni cartella le mostra insieme).**

| Proposta | Idea |
|---|---|
| `1-telefono-e-oggetto-in-scena` (consigliata) | Telefono e oggetto nella stessa scena 3D, con luci e ombre vere |
| `2-telefono-grande-oggetto-davanti` | Telefono grande e tagliato, oggetto più piccolo nell'angolo |
| `3-oggetto-sopra-telefono-sotto` | Oggetto in alto, domanda al centro, in basso solo la risposta ingrandita |

## Fonti, citate in ogni immagine

| Immagine | Scritta |
|---|---|
| Farmacie | Asl Latina, Federfarma Latina, farmaciediturno.org, Aprilia News |
| Rifiuti | Progetto Ambiente |
| Trasporti | Astral, Cotral, Trenitalia (orari previsti) |
| Carburanti | Ministero delle Imprese e del Made in Italy |
| Notizie | Aprilia News, Studio 93, Il Caffè, LatinaNews, LatinaTu, LatinaToday, Sfera Magazine e altri giornali locali, più il nome di chi ha fatto le foto |
| Finale | Tutte, con Open-Meteo per il meteo |

## Regole per ogni immagine e post

- Schermate vere dell'app, senza nomi di defunti, volti o cronaca nera.
- Le foto delle notizie si vedono (richiesta di Simone), con il nome del giornale scritto nell'immagine. Sono del giornale: prima di pubblicare si chiede il suo permesso. Oggi sono tutte di Aprilia News.
- Nell'ultima immagine o nel testo: gratis, senza pubblicità, non è l'app del Comune, le notizie restano dei giornali.
- Si scrive "di turno", non "aperta stanotte": di notte la farmacia di turno può rispondere solo a chiamata.
- Niente icona nelle immagini, solo la scritta "Aprilia LIVE": così la scelta dell'icona non le cambia.
- Le schermate portano la data: si rifanno il giorno prima di pubblicare.
- Il codice da inquadrare serve sulla locandina, non nei post: chi guarda è già sul telefono.

## Testi dei post

### 1. Lancio, gruppi Facebook (con il carosello)

> Che farmacia è di turno? Domani passa la plastica o il vetro? A che ora c'è il Cotral?
>
> Ho messo le risposte in un posto solo: si chiama Aprilia Live, è gratis, non ha pubblicità e non chiede di registrarsi.
>
> Dentro trovate farmacie di turno, calendario dei rifiuti per zona, bus e treni, prezzi della benzina, meteo, numeri utili e i titoli dei giornali locali. Per leggere una notizia si apre il sito del giornale.
>
> Si installa su Android e iPhone da qui: aprilialive.it/app
>
> È un progetto indipendente, non è l'app del Comune. Se qualcosa non funziona o manca, scrivetemelo nei commenti.
>
> Da dove vengono i dati: Asl e Federfarma Latina, farmaciediturno.org, Progetto Ambiente, Astral, Cotral, Trenitalia, Ministero delle Imprese, Open-Meteo. Le notizie sono di Aprilia News, Studio 93, Il Caffè, LatinaNews, LatinaTu, LatinaToday, Sfera Magazine e altri giornali locali. Foto nelle immagini: Aprilia News.

### 2. Lancio, Instagram (con il carosello)

> Tutta Aprilia in un'app: farmacie di turno, rifiuti, bus e treni, benzina, meteo e notizie.
>
> Gratis, senza pubblicità, senza registrazione. Android e iPhone.
> Il link è nel profilo: aprilialive.it/app
>
> Progetto indipendente, non è l'app del Comune.
> Fonti: Asl e Federfarma Latina, farmaciediturno.org, Progetto Ambiente, Astral, Cotral, Trenitalia, Ministero delle Imprese, Open-Meteo e i giornali locali. Foto: Aprilia News.
>
> #aprilia #aprilialatina #aprilialive

### 3. Messaggio per WhatsApp

> Ciao! Ho fatto un'app gratuita per Aprilia: farmacie di turno, rifiuti zona per zona, bus e treni, benzina e notizie. Si installa da qui: aprilialive.it/app
> Se la provi, mi dici cosa non ti è chiaro?

### 4. Un servizio a settimana (una sola immagine del carosello)

> **Rifiuti.** Domani cosa ritirano? Su Aprilia Live scegli la tua zona una volta e vedi oggi, domani e tutto il mese. C'è anche "Cosa butto?" per i dubbi. Gratis: aprilialive.it/app
> Fonte: Progetto Ambiente

> **Farmacie.** La farmacia di turno di oggi, con indirizzo e tasto per chiamare. Di notte telefonate prima di andare. Gratis: aprilialive.it/app
> Fonti: Asl Latina, Federfarma Latina, farmaciediturno.org, Aprilia News

> **Trasporti.** Bus urbani, Cotral e treni nella stessa pagina: dici dove vuoi andare e vedi a che ora parti. Gratis: aprilialive.it/app
> Fonti: Astral, Cotral, Trenitalia

> **Carburanti.** I distributori di Aprilia dal prezzo più basso, con i dati comunicati al Ministero. Gratis: aprilialive.it/app
> Fonte: Ministero delle Imprese e del Made in Italy

## Come si rifanno le immagini

In `social/sorgenti/`, copiati in una cartella di lavoro: `w/` con `app/` e dentro `dati/`, `manrope.woff2` (da `app/font/`) e `ogg/` (da `app-prove/anteprime-link/sorgenti/D-oggetti-senza-scritte/`).

1. Copiare `w/dati/notizie.json` in `w/dati/notizie-vere.json`, poi `python3 filtra.py`: nella copia lascia solo le notizie scelte a mano (elenco `ok`), con le foto già scaricate in `foto/`.
2. `cd w && python3 -m http.server 8123`, poi `node cattura.cjs`: fa le schermate in `shot/`. Rifiuti e trasporti usano un martedì normale (12 gennaio 2027).
3. Scene 3D (serve `pip install bpy`): prima `D-scritte-sugli-oggetti.cjs` dentro `/tmp/b`, poi `python oggetti3d.py <D-oggetti-3d.py> palco <nome> r/p-<nome>.png 28 100` per ogni servizio, `copertina` e `finale`. Con `ritaglio` al posto di `palco` esce l'oggetto da solo, senza sfondo (`r/r-<nome>.png`, da ritagliare ai bordi).
4. `node genera.cjs` (oppure `P`, `D` o `S` per una sola proposta): scrive le immagini in `out/`.
