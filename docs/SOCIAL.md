# Aprilia Live sui social: presentazione e testi

> Richiesta di Simone del 31 dicembre 2026. Le immagini stanno nella cartella del progetto, `social/`. Pubblica sempre Simone, mai in automatico.

## Il carosello: tre stili, in scelta

Sette immagini da 1080 x 1350 (vanno bene per Facebook e Instagram): copertina, farmacie, rifiuti, trasporti, carburanti, notizie, dove si scarica.

| Stile | Cartella | Idea |
|---|---|---|
| A | `social/carosello/A-domanda-e-telefono/` | Domanda grande sul colore della sezione e telefono con la schermata vera |
| B | `social/carosello/B-oggetti-3d/` | Gli oggetti realistici già usati nelle anteprime dei link |
| C (consigliato) | `social/carosello/C-in-chat/` | Le domande che si leggono nei gruppi di Aprilia, con la risposta presa dall'app |

`tutte.png` in ogni cartella le mostra insieme.

## Regole per ogni immagine e post

- Schermate vere dell'app, senza nomi di defunti, volti, politica o cronaca, e senza le foto dei giornali (sono loro).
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

### 2. Lancio, Instagram (con il carosello)

> Tutta Aprilia in un'app: farmacie di turno, rifiuti, bus e treni, benzina, meteo e notizie.
>
> Gratis, senza pubblicità, senza registrazione. Android e iPhone.
> Il link è nel profilo: aprilialive.it/app
>
> Progetto indipendente, non è l'app del Comune.
>
> #aprilia #aprilialatina #aprilialive

### 3. Messaggio per WhatsApp

> Ciao! Ho fatto un'app gratuita per Aprilia: farmacie di turno, rifiuti zona per zona, bus e treni, benzina e notizie. Si installa da qui: aprilialive.it/app
> Se la provi, mi dici cosa non ti è chiaro?

### 4. Un servizio a settimana (una sola immagine del carosello)

> **Rifiuti.** Domani cosa ritirano? Su Aprilia Live scegli la tua zona una volta e vedi oggi, domani e tutto il mese. C'è anche "Cosa butto?" per i dubbi. Gratis: aprilialive.it/app

> **Farmacie.** La farmacia di turno di oggi, con indirizzo e tasto per chiamare. Di notte telefonate prima di andare. Gratis: aprilialive.it/app

> **Trasporti.** Bus urbani, Cotral e treni nella stessa pagina: dici dove vuoi andare e vedi a che ora parti. Gratis: aprilialive.it/app

> **Carburanti.** I distributori di Aprilia dal prezzo più basso, con i dati comunicati al Ministero. Gratis: aprilialive.it/app

## Come si rifanno le immagini

In `social/sorgenti/`, copiati in una cartella di lavoro: `w/` con `app/` e dentro `dati/`, `manrope.woff2` (da `app/font/`) e `ogg/` (da `app-prove/anteprime-link/sorgenti/D-oggetti-senza-scritte/`).

1. `python3 filtra.py`: nella copia lascia solo notizie neutre, senza foto (aggiornare l'elenco `ok`).
2. `cd w && python3 -m http.server 8123`, poi `node cattura.cjs`: fa le schermate. Rifiuti e trasporti usano un martedì normale (12 gennaio 2027).
3. `node genera.cjs` (oppure `node genera.cjs C`): disegna le immagini in `out/`.
