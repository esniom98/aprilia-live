# App notizie di Aprilia: documento di progetto

> Documento principale del progetto: linee guida, architettura e passi di implementazione.
> Va aggiornato **ogni volta** che cambia un file del progetto (regola 1).
> Ultimo aggiornamento: 15 dicembre 2026 (6 nuove fonti lette direttamente: Mondoreale, LatinaNews, Latina Corriere, La Provincia di Latina, Il Clandestino Giornale, Telegolfo; titoli "APRILIA | ..." ripuliti; raggruppamento più intelligente: stesso comunicato e stesso fatto riscritto con parole diverse ora uniti, elenco dei possibili doppioni; nuova fonte Sfera Magazine, sferamagazine.it; versione 0.1.28: 10 stili dell'app che l'utente sceglie nelle Impostazioni, cioè le proposte grafiche iniziali più tre nuovi; Impostazioni semplificate).
> Repository: https://github.com/esniom98/aprilia-live

---

## 1. Cosa facciamo, in breve

Un'app gratuita che raccoglie in un solo posto le notizie su Aprilia (LT) prese dai siti locali scelti dall'admin (Simone).

- **Android**: file APK scaricabile da un sito gratuito (niente Play Store).
- **iPhone/iPad**: versione web installabile ("Aggiungi a schermata Home"), detta PWA. Si usa come un'app, con la sua icona.
- **Tutto gratuito**, senza dominio proprio, senza pubblicità.
- **Lingua**: italiano.

## 2. Decisioni già prese

| Tema | Decisione |
|---|---|
| Distribuzione Android | APK scaricabile da una pagina su GitHub Pages (gratis, indirizzo tipo `nomeutente.github.io/nome-app`) |
| Distribuzione iOS | PWA aggiungibile alla Home dal sito |
| Contenuto mostrato | Solo immagine (se c'è), titolo, sottotitolo e link all'articolo originale |
| Apertura articolo | Dentro l'app, con barra in alto: "chiudi" e "apri nel browser" |
| Aggiornamento notizie | Ogni 15 minuti (:00, :15, :30, :45) da un raccoglitore gratuito (GitHub Actions) |
| Categorie e ranking | Automatici, stile Google News (una notizia ripresa da più siti sale); correzione manuale dall'admin |
| Ultim'ora | Striscia sottile scorrevole con le 6 notizie più recenti su Aprilia (punto 5.6) |
| Accesso | Facoltativo con Google, solo per salvare preferenze e notizie |
| Statistiche | Conteggio anonimo degli utenti attivi |
| Funzioni extra | Ricerca, modalità scura, 10 stili a scelta dell'utente, categorie preferite, notizie salvate |
| Pubblicità | Nessuna |
| Aggiornamenti app | Finestra obbligatoria con messaggio personalizzabile dall'admin |
| Pannello admin | Pagina web semplice: siti, correzione categorie, messaggio di aggiornamento, ultim'ora manuale |

Scelte di Simone (14 dicembre): nome **"Aprilia Live"** (sottotitolo "News" nel logo, nome completo "Aprilia Live News" dentro l'app) e stile **ibrido C + D** (blu notte e schede di D, verde lime e numeri di C, modalità scura principale e chiara). Bozza nella pagina delle proposte (sezione 12). Da confermare: logo definitivo, categorie in più, siti.

Icona dell'app (14 dicembre): **scelta fatta**. Dopo cinque giri di proposte Simone ha scelto la **Foglio**: sfondo azzurro (#1E9BE6), foglio di giornale bianco con l'angolo piegato, sopra la piazza di Aprilia stilizzata (statua di San Michele azzurro chiaro, chiesa e campanile azzurri), sotto la scritta APRILIA blu scuro (#0E3E66) e l'etichetta LIVE arancione (#FF8A1F). È nell'app dalla versione 0.1.22 (`app/icone/`). Storia delle proposte in `app-prove/icone/` (sezione 12).

## 3. Categorie

Categorie base: **Homepage** (le più importanti), **Cronaca**, **Politica**, **Sport**, **Ambiente**, **Eventi**.

Categorie in più, **approvate da Simone** (le potrà modificare dal pannello admin: aggiungere, togliere, rinominare):

- **Viabilità e trasporti** (strade chiuse, lavori, treni, bus)
- **Scuola**
- **Cultura** (libri, teatro, mostre)
- **Economia e lavoro** (negozi, aziende, offerte di lavoro)
- **Salute** (ospedale, Asl, medici)
- **Annunci utili** (avvisi del Comune, scadenze, servizi; dal 15/12 anche consigli, rubriche, dieta, ricette, oroscopo, cerimonie). È anche la categoria "di riserva" per le notizie senza nessun indizio: prima la riserva era Cronaca.

## 4. Come funziona, dall'esterno

```
 Siti locali (RSS o pagine web)
          │   ogni 15 minuti
          ▼
 Raccoglitore (GitHub Actions, gratis)
   - legge le notizie nuove
   - toglie i doppioni
   - assegna la categoria
   - calcola il punteggio per la homepage
   - riconosce l'ultim'ora
          │   scrive file JSON
          ▼
 Sito gratuito (GitHub Pages)
   - notizie.json, categorie, versione app
   - pagina di download APK
   - versione PWA per iPhone
   - pannello admin
          │
          ▼
 App Android (APK) e PWA iPhone
   - leggono i file JSON
   - mostrano lista, categorie, ricerca
   - aprono l'articolo originale

 Firebase (piano gratuito "Spark")
   - accesso con Google (facoltativo)
   - preferenze e notizie salvate
   - conteggio anonimo utenti attivi
```

## 5. Architettura tecnica

### 5.1 Un solo codice per Android e iPhone
L'app si scrive **una volta sola** come app web (HTML, CSS, JavaScript, con un framework leggero come Svelte o Vue).

- Per **iPhone** si pubblica così com'è come PWA su GitHub Pages.
- Per **Android** la stessa app viene "impacchettata" in un APK con **Capacitor** (strumento gratuito).

Vantaggio: ogni modifica vale per entrambe le versioni.

### 5.1 bis Com'è fatta la prima versione dell'app (`app/`)
App web senza librerie né compilazione: `index.html` (con la schermata di avvio `#avvio`), `css/stile.css`, `js/` (`main.js` avvio, `viste.js` schermate, `logica.js` regole provate con `npm test`, `memoria.js` preferiti e salvate sul telefono, `aggiornamento.js` finestra di aggiornamento, `installa.js` guida e tasto per mettere l'app nella Home, `tira.js` tira per aggiornare, `indietro.js` tasto Indietro, `scorri.js` scorrimento tra le categorie, con la pagina che segue il dito, `stili.js` colori degli stili che l'utente sceglie), `sw.js` per l'uso senza rete, `manifest.webmanifest` e icone per "Aggiungi a Home". Legge `notizie.json` da GitHub (con copia di riserva, usata solo se non è più vecchia delle notizie già sul telefono) e mostra subito le ultime notizie viste, anche senza internet. Il testo delle notizie viene inserito solo come testo semplice (mai come HTML) e si aprono solo link https. L'indirizzo pubblico si attiva con `.github/workflows/pubblica-sito.yml` (GitHub Pages) solo dopo il via di Simone.

### 5.2 Apertura dell'articolo dentro l'app
- **Android**: si usa il plugin Capacitor "Browser", che apre la pagina in una finestra di Chrome dentro l'app, con una barra in alto già pronta: **X** per chiudere e menu per aprire nel browser.
- **iPhone (PWA)**: l'articolo si apre nella finestra Safari interna, con il tasto **Fine** per tornare all'app.

Non si usa un `iframe` perché molti siti lo bloccano.

### 5.3 Raccoglitore delle notizie (GitHub Actions)
- Un programma (Node.js) gira ogni 15 minuti con un'operazione pianificata (il giro si rilancia da solo: a fine lavoro mette in coda il successivo e aspetta ~13 minuti di giorno e ~55 di notte, ore 0-6 italiane; due serie di `cron` sfalsate, minuti 7,22,37,52 e 14,29,44,59, restano come riserva e fanno ripartire la catena se si interrompe).
- Per ogni sito: prova prima il feed RSS (quasi tutti i siti WordPress lo hanno, di solito su `/feed/`); se manca, legge la pagina e prende titolo, sottotitolo e immagine con regole scritte per quel sito.
- Salva solo: titolo, sottotitolo breve, link, link dell'immagine, fonte, data, categoria, punteggio.
- Tiene in archivio le notizie degli ultimi 30 giorni (per la ricerca); le più vecchie si cancellano.
- Il risultato va in file JSON pubblicati su GitHub Pages.

**Nota importante:** GitHub non garantisce l'orario esatto delle operazioni pianificate. Nelle ore di traffico possono partire con qualche minuto di ritardo. Per un'app di notizie locali va bene.

### 5.4 Categorizzazione automatica
**Versione 15/12 (dopo la segnalazione di Simone: il concerto di Antonino era finito in Cronaca).** La categoria non si decide più con un solo indizio, ma sommando i punti di più indizi (`raccoglitore/src/categorie.mjs`, regole in `dati/config/categorie.json`, spiegazione nel campo `_aiuto`):
1. **Sezione del sito nel feed** (es. `<category>Eventi</category>`): 6 punti. Le sezioni generiche ("attualità", "primo piano") non contano.
2. **Sezione nell'indirizzo dell'articolo** (es. `aprilianews.it/eventi/...`): 6 punti. Gli indirizzi di Google Notizie non hanno sezione.
3. **Parole chiave** di due tipi: **forti**, quasi sicure (concerto, tour, in scena, sul palco, arrestato, consiglio comunale, meteo...), valgono 3; **normali**, indizi deboli (teatro, natale, controlli, parco...), valgono 1. Nel titolo valgono il doppio. Una parola vale se una parola del testo inizia così; con `$` deve essere la parola intera (`tour$`, `pd$`).
4. **Contesto**: se gli indizi sono deboli (meno di 3 punti) o assenti, si guardano le notizie degli stessi giorni (±3) sullo **stesso argomento**, cioè con titolo simile o con lo **stesso nome proprio raro** (es. "Antonino", che compare in pochi titoli), e che hanno una categoria sicura. Ognuna vale 4 punti.
5. Solo se non c'è **nessun** indizio vale la categoria predefinita, che dal 15/12 pomeriggio è **Annunci utili** (prima era Cronaca, vedi sotto). Prima succedeva per tutte le notizie senza parole note, soprattutto quelle di Google Notizie (senza sottotitolo né sezione): così il concerto di Antonino da latestata.it finiva in Cronaca, e prendeva pure la spinta in classifica della cronaca (base 1,1 invece di 0,75 degli eventi).
6. **Correzione manuale** dal pannello admin (`correzioni.json`): vince sempre.

Ogni articolo in `archivio.json` ha ora anche `categoriaCertezza` (sezione, parole, contesto, debole, predefinita) e `categoriaMotivo` (perché, in parole). Un articolo già in archivio che a un giro non trova indizi tiene la categoria sicura che aveva.

**Consigli e benessere fuori dalla Cronaca (15/12 pomeriggio, segnalazione di Simone).** La rubrica del cardiologo "Come ripresentarsi l'8 gennaio senza troppi chili in eccesso?" (Aprilia News, sezione "attualità") era in Cronaca. Causa: nessuna parola nota (né "chili", né "cardiologo", né "dottor") e la sezione "attualità" non dice niente, quindi valeva la categoria di riserva, che era Cronaca. Correzioni:
- **Annunci utili** raccoglie ora anche consigli e benessere (scelta di Simone): forti chili in eccesso/di troppo/in più, dieta, dimagrire, perdere peso, peso forma, benessere, nutrizionista, dietologo, rubrica, oroscopo, ricette, cruciverba, onorificenze; normali consigli, curiosità, lifestyle, trucchi, segreti, quiz, alimentazione, stile di vita. La notizia dei chili ora va in Annunci utili con 9 punti. **Salute** resta per la salute vera (ospedale, Asl...) con in più cardiologo, dottore, pediatra, dermatologo, psicologo, influenza.
- **Annunci utili è la nuova categoria di riserva**: una notizia senza indizi non finisce più in Cronaca. Per qualche minuto c'era una categoria "Varie" (PR 13): Simone ha scelto di unirla ad Annunci utili, così c'è una scheda in meno. Un articolo in archivio con una categoria che non esiste più prende quella calcolata di nuovo.
- **Top**: nel gruppo "svago" (−4) entrano anche chili in eccesso/di troppo/in più, perdere peso, dimagrire, rubrica, consigli per. Così una rubrica di consigli non sale in Top.
- **Contesto senza nomi di città**: nel controllo è uscito un secondo errore. Il "contesto" scambiava il nome di un comune per lo stesso argomento: "Superlega - Cisterna torna a vincere in casa" finiva in Cronaca perché c'era anche "Aprilia e Cisterna, fabbrica clandestina di sigarette"; lo stesso per Terracina, Nettuno, Castelli. Ora i nomi di città e paesi (elenchi `luogo.citta` e `luogo.altriComuni` di `rilevanza.json`, nessun doppione) non contano come "stesso nome" (`paroleDiLuogo` in `categorie.mjs`).
- Parole aggiunte per altri casi veri trovati nel controllo: superlega (sport), tangenziale e autovelox (viabilità), agricoltori, agricoltura, competitività, sistema produttivo, economia (economia), braccialetto elettronico, detenuti, minacce, botte, carcere (cronaca), infiorata, concorso fotografico, premiazione (eventi), aree protette (ambiente).

Controllo su tutte le 96 notizie passate dall'archivio dall'11/12: 4 notizie erano in Cronaca "per difetto" (chili, agricoltori a Bruxelles, Albero di Falcone, concorso fotografico Obiettivo Terra) e 5 avevano preso la categoria di un'altra notizia solo perché nominavano lo stesso comune (2 in Cronaca: Superlega di Cisterna, economia dei Castelli Romani); ora sono nella categoria giusta. Restano poche notizie "deboli" da guardare (es. "Nettuno, meno soldi dalle multe" in Cronaca per la parola "controlli"). Dettagli: `app-prove/categorie/controllo-15-dicembre-benessere.md` nella cartella del progetto. Prove automatiche con i casi veri in `raccoglitore/test/categorie.test.mjs`. Nessuna nuova versione dell'app: cambiano solo le regole e `notizie.json`.

**Categoria della storia** (più articoli sullo stesso fatto): voto delle fonti pesato su quanto è sicura ognuna (sezione 3, parole 2, contesto 1,5, debole 1, predefinita 0,25). Prima vinceva la più frequente e a parità la notizia principale: così il concerto di Antonino era in **Cultura** il 14/12 (Studio 93 diceva "teatro" → cultura, Aprilia News lo aveva nella sezione eventi: parità, vinceva Studio 93).

**Controllo:** `node raccoglitore/strumenti/controlla-categorie.mjs [archivio.json] [file.md]` rifà le categorie di tutto l'archivio e mostra quelle cambiate, quelle poco sicure (da guardare), le storie con più articoli e gli articoli assorbiti. Prove automatiche con i casi veri: `raccoglitore/test/categorie.test.mjs`. Risultato del controllo del 15/12: vedi `app-prove/categorie/controllo-15-dicembre.md` nella cartella del progetto.

### 5.4 bis File prodotti dal raccoglitore (cartella `dati/`)
- `notizie.json`: quello che legge l'app. Elenco di storie (ultimi 7 giorni) in ordine di punteggio, con categoria, immagine, `altreFoto` (foto di riserva prese dagli altri articoli del gruppo, solo se ce ne sono), titolo, sottotitolo, link, `altreFonti` (gli altri siti che ne parlano) e l'eventuale `ultimora`.
- `archivio.json`: tutte le notizie degli ultimi 30 giorni (serve per la ricerca e per non perdere nulla tra un giro e l'altro). Per le foto tiene anche: `immagineProvata`/`immagineTentativi` (pagina dell'articolo già letta), `immagineVerificata` (true, false o "incerta"), `immagineRotta` e `immagineMotivo` (foto tolta e perché); per Google Notizie `fonteUrl` (sito del giornale), `linkGoogle` e `originaleTentativi`.
- `stato.json`: per ogni sito, ultimo controllo riuscito ed eventuale errore (lo mostrerà il pannello admin).
- `suggerimenti-siti.json`: siti nuovi proposti dal controllo mensile (5.10), da approvare a mano.
- `config/`: impostazioni modificabili senza toccare il codice: `siti.json`, `siti-ignorati.json`, `categorie.json`, `filtro-aprilia.json`, `rilevanza.json`, `ranking.json`, `correzioni.json`.

Due titoli sono considerati la stessa storia se hanno abbastanza parole in comune (almeno metà delle parole, o almeno 3 parole in comune su un titolo più corto) e sono usciti a meno di 48 ore di distanza. **Dal 15/12:** (1) se i due titoli nominano persone, scuole o posti diversi e nessuno in comune (es. open day alla "Orzini", alla "Pascoli" e alla "Matteotti") restano notizie separate, salvo titoli quasi uguali (`sogliaNomiDiversi` 0,75). Prima finivano nella stessa storia e, con la regola "un articolo per testata", due open day di Studio 93 sparivano dall'app. (2) Per **eventi e cultura** basta anche lo stesso nome proprio raro (es. i tre articoli su Antonino: concerto al Teatro Europa e tour «Christmas» diventano una storia sola con 3 fonti). I nomi dei luoghi (Teatro "Europa", Parco "dei Mille") non contano come nomi: due spettacoli diversi nello stesso teatro restano separati. Un "nome proprio" è una parola con la maiuscola che nei testi non compare mai in minuscolo. Numeri in `ranking.json` (`sogliaNomiDiversi`, `raggruppaPerNome`, `testoUguale`, `contenuto`, spiegazione in `_aiuto_raggruppa`). (3) **Stesso comunicato, titoli diversi (15/12, segnalazione di Simone).** I controlli dei Carabinieri del 15/12 erano in due notizie separate in Cronaca: LatinaTu "Controlli straordinari ad Aprilia: fermati 107 soggetti e 91 veicoli" e Aprilia News "Controlli a tappeto dei carabinieri, 24 multe e 2 patenti ritirate". Causa: i titoli avevano in comune solo la parola "controlli", ma i due giornali avevano copiato lo stesso comunicato (sottotitolo "Servizio ad alto impatto dei Carabinieri sul territorio pontino. Controlli e sanzioni al Codice..."). Ora due articoli sono la stessa storia anche se i **sottotitoli hanno almeno 8 parole di fila identiche** (`testoUguale.paroleDiFila` in `ranking.json`, 0 = regola spenta) **e i titoli almeno una parola in comune**, sempre entro 48 ore e senza nomi diversi nei titoli. Le frasi fisse di un sito (es. "News di Aprilia in tempo reale" di Sfera Magazine, presente in 3 o più articoli della stessa testata) e la coda "L'articolo ... proviene da" non contano. Controllo su tutto l'archivio dei giorni scorsi: l'unico gruppo nuovo è quello dei controlli dei Carabinieri (3 fonti: LatinaTu, Aprilia News, Studio 93); con 5-7 parole di fila si sarebbero unite per errore notizie diverse di Sfera Magazine, con 8 no. Prove automatiche in `raccoglitore/test/categorie.test.mjs`. (4) **Stesso fatto riscritto con parole diverse (15/12, richiesta di Simone: "il sistema deve essere intelligente").** Oltre ai titoli e al testo copiato, ora si guarda anche il **contenuto**: titolo + sottotitolo, con un peso per ogni parola (una parola rara come "elicottero" o "pneumatici" conta molto, una comune come "carabinieri" poco: il peso si calcola su tutte le notizie dell'archivio). Due articoli si uniscono per contenuto solo se valgono **tutte** queste condizioni: somiglianza pesata almeno `contenuto.soglia` (0,4), stessa categoria, tutti e due con sottotitolo, almeno una parola in comune nei titoli, almeno un **dettaglio** in comune (nome proprio, via, quartiere o numero come "107" o "46enne", esclusi anni, date e orari) e **nessun dettaglio che si contraddice**: un nome del titolo che nell'altro articolo non c'è (es. "Trastevere" e "Cynthialbalonga": partite diverse; "Pontina" e "via Nettunense": incidenti diversi) oppure numeri tutti diversi (es. "35enne" e "42enne": due persone diverse). La prima parola di ogni frase non conta come nome (ha sempre la maiuscola). Così si uniscono per esempio "Incendio in un capannone a Campoverde" e "Rogo a Campoverde, a fuoco deposito di gomme" (stessa via e stesso deposito nel sottotitolo), ma restano separati due arresti, due partite, due incidenti o due controlli in quartieri diversi. Sulle 80 notizie vere del 14-15/12 la regola non cambia nessun raggruppamento. Prove automatiche in `raccoglitore/test/categorie.test.mjs` (sfondo: le notizie vere in `raccoglitore/test/fixture/archivio-15-dicembre.json`). **Rete di sicurezza:** `node strumenti/controlla-categorie.mjs` ora ha in fondo la sezione "Possibili doppioni": le coppie di articoli un po' simili rimaste in storie diverse (con i due punteggi, titoli e contenuto), da guardare a mano per scoprire subito un doppione sfuggito e correggere le regole.

Il punteggio della homepage è spiegato in 5.5.

### 5.9 Solo la città di Aprilia (niente moto, niente omonimie)
"Aprilia" è anche una casa di moto (MotoGP, Superbike, RS 660...) e c'è un'Aprilia Marittima in Friuli. Le regole stanno in `dati/config/filtro-aprilia.json` e le applica `raccoglitore/src/omonimie.mjs`:
- si scarta la notizia se il titolo o il testo hanno parole da moto (MotoGP, Aprilia Racing, Tuono, Tuareg, Piaggio...) o da altro luogo (Aprilia Marittima, Lignano, Udine, Friuli);
- **giornali locali/di provincia** (`"soloAprilia": true`): basta che nominino Aprilia;
- **testate nazionali** (`"soloAprilia": "nazionale"`): serve anche una conferma del luogo (Latina, Lazio, Pontina, Campoverde, "sindaco di Aprilia"...);
- nel dubbio si scarta: meglio perdere una notizia che mostrarne una sbagliata. L'admin può cambiare le liste dal pannello.

**Luogo principale (regola rigorosa dalla versione 0.1.20).** Una notizia entra solo se il suo luogo principale è Aprilia (`luogoPrincipale` in `rilevanza.mjs`, `ammessa` in `omonimie.mjs`). Ordine delle regole: (1) il titolo INIZIA con un altro comune ("Nettuno, ...", "Latina - ...", "Roma: ...") = altro comune, anche se poi cita Aprilia; (2) Aprilia o un suo quartiere nel titolo = Aprilia; (3) altro comune nel titolo e Aprilia solo nel sottotitolo = altro comune; (4) Aprilia nel sottotitolo o nell'indirizzo (URL) = Aprilia; (5) solo altri comuni = scartata. Ogni sito ha un `ambito` in `dati/config/siti.json`: **"aprilia"** (giornali dedicati alla città: Aprilia News, La Voce di Aprilia: passano anche le notizie senza luogo, ma non quelle di altri comuni) oppure **"provincia"** (Il Caffè, Studio 93, LatinaToday... e i nazionali: devono citare Aprilia). Le notizie di altri comuni non vengono più tenute nei dati (il filtro vale anche per l'archivio già presente, che si ripulisce da solo; il 14/12 l'archivio è passato da 64 a 24 articoli). L'elenco dei comuni vicini sta in `dati/config/rilevanza.json` (`altriComuni`, `comuniInizioTitolo`). Prove automatiche sui casi reali (Latina, Cisterna, Nettuno, Asl Latina, autovelox del Lazio...). I link perdono i parametri di tracciamento (utm_...).

**Fonte aggregatrice: Google Notizie (versione 0.1.21 del raccoglitore, 14/12).** Per avere più notizie su Aprilia, oltre ai siti letti direttamente il raccoglitore fa ogni giro 5 ricerche su Google Notizie (feed pubblico, ultimi 2 giorni: "Aprilia Latina", "Aprilia carabinieri polizia", "Aprilia sindaco comune", "Aprilia Campoverde", "Aprilia scuola ospedale"). Sono voci `tipo: "googlenews"` in `dati/config/siti.json`. Si scartano le testate che leggiamo già direttamente (hanno immagini e sottotitoli migliori); le altre entrano con il nome della loro testata, ma senza immagine né sottotitolo, e solo se il titolo parla di Aprilia (stesso filtro rigoroso, ambito "provincia"). Se Google non risponde, le altre fonti funzionano lo stesso. Attenzione: il link di queste notizie passa da Google Notizie, che poi porta all'articolo originale. Se Simone non vuole questa fonte basta mettere `"attivo": false`.

**Foto delle notizie** (rivisto il 15/12 dopo il controllo sulle notizie vere, vedi 12). Regola dei gruppi: nella stessa storia **vince l'articolo con la foto** (a parità il più vecchio); le foto degli altri articoli del gruppo vanno in `altreFoto` e l'app le prova una dopo l'altra se la prima non si carica, e solo alla fine mette il segnaposto con l'icona della categoria. Il raccoglitore, a ogni giro e con poche richieste (sempre rispettando robots.txt):
1. **Feed letti meglio** (`rss.mjs`): oltre a `media:content`, `enclosure` e alla prima `<img>`, si guardano tutte le immagini del testo, anche quelle "pigre" (`data-src`, `data-lazy-src`, dove in `src` c'è solo un segnaposto); si saltano faccine e pixel di conteggio; gli indirizzi `http` diventano `https` (l'app mostra solo `https`) e quelli relativi diventano completi.
2. **Notizie di Google Notizie** (`originali-google.mjs`): il feed di Google non ha foto e il link porta a Google. Si cerca l'**articolo vero** nel feed pubblico del giornale che l'ha scritto (titolo simile almeno 0,7) e, se non c'è più (i feed hanno solo le ultime 10 notizie), con la **ricerca del sito in forma di feed** (`/?s=parole&feed=rss2`, funzione standard di WordPress, una richiesta per notizia, al massimo 8 per giro). Trovato l'articolo, il link diventa quello vero (si apre direttamente il giornale, il link di Google resta in `linkGoogle`) e si prende la foto. Niente interfacce interne di Google. Al massimo 5 giornali per giro, 3 tentativi per notizia. Il sito del giornale si salva in `fonteUrl`.
3. **Controllo delle foto nuove** (`controllaFoto` in `immagini.mjs`): per le notizie degli ultimi 2 giorni si chiede al sito solo l'intestazione della foto (richiesta HEAD, senza scaricarla e senza referrer, come l'app), al massimo 15 per giro. Se risponde "non esiste" (404/410) o manda una pagina invece di una foto, la foto si toglie (resta in `immagineRotta`) e si cerca quella della pagina. Un "vietato" (403) non toglie la foto: può essere un blocco solo per i programmi automatici; si riprova 3 volte, poi resta "incerta".
4. **Foto dalla pagina dell'articolo** (`trovaFotoMancanti`): per le notizie degli ultimi 3 giorni ancora senza foto si legge l'immagine di anteprima (`og:image`, quella di WhatsApp e Facebook), al massimo 8 pagine per giro. Se la pagina ha la stessa foto in misure più piccole (`srcset` di WordPress) si prende quella larga circa 800 punti invece dell'originale da 2.000-2.500 punti (es. La Spunta: 56 KB invece di 230 KB). Se il sito non risponde si riprova nei giri dopo, al massimo 3 volte.

Non usiamo un servizio esterno che ridimensiona o copia le foto: le foto restano caricate dai siti originali (vedi 8, Immagini), e i pesi misurati (in media 100-370 KB) vanno bene con il caricamento "pigro" dell'app (le foto si scaricano solo quando arrivano sullo schermo). Controllo a mano: `node raccoglitore/strumenti/controlla-foto.mjs` oppure su GitHub Actions → **Controlla foto** → Run workflow (risultato nel riepilogo del giro).

### 5.10 Controllo mensile di nuovi siti
Il 1° di ogni mese (`.github/workflows/scopri-siti.yml`, `raccoglitore/src/scopri-siti.mjs`) il raccoglitore cerca su Google News (5 ricerche tipo "Aprilia Latina", "Aprilia carabinieri") le testate che hanno parlato di Aprilia e non sono ancora in `dati/config/siti.json`. Tiene solo quelle con almeno 2 notizie diverse sulla città (stesso filtro anti-moto di 5.9), prova a trovare il loro feed e scrive `dati/suggerimenti-siti.json`. Poi apre una segnalazione su GitHub ("Nuovi siti da valutare"), così Simone riceve un avviso con l'elenco.
**Non aggiunge mai nulla da solo**: decide l'admin. Un sito scartato si mette in `dati/config/siti-ignorati.json` e non viene più proposto. Si può lanciare anche a mano da GitHub ("Run workflow").

### 5.5 Ranking della homepage (stile Google News)
Ogni storia (una o più notizie dello stesso fatto) ha un punteggio:

**punteggio = copertura × freschezza × rilevanza** (+ evidenza dell'admin)

La **rilevanza** (quanto la notizia conta per chi vive ad Aprilia) è il fattore più forte, da 0,1 a 6. Si calcola da parole e radici di parola nel titolo (valgono il doppio) e nel sottotitolo, con questi gruppi (versione 14/12, rifatta dopo la segnalazione di Simone: nella Top c'era un barbiere e non una notizia di 'ndrangheta):
- **Sale molto**: criminalità organizzata (ndrangheta, mafia, camorra, antimafia, clan, narcotraffico, estorsione, riciclaggio... peso 5); operazioni delle forze dell'ordine (blitz, operazione, controlli ad alto impatto, carabinieri, polizia, guardia di finanza, perquisizioni, arrest*, sequestr*, indagin*, inchiest*, denunciat*... peso 3); emergenze (allerta, incendio, crollo...) e gravità per le persone (morto, feriti, grave incidente...) peso 4.
- **Politica importante** (peso 4): dimissioni, sfiducia, crisi di maggioranza, elezioni, ministro, governo, dissesto... **Eventi grandi** (peso 1,5): festival, fiera, carnevale, concertone, internazionale, campionato, derby, migliaia di persone, titolo italiano/europeo/mondiale... Le forze dell'ordine comprendono anche questura, vigili del fuoco, squadra mobile, polizia locale/stradale, ricerche di scomparsi.
- **Sale**: sicurezza e reati (rapina, truffa, spaccio, violenza, furti, stalking...), Comune e amministrazione (sindaco, giunta, consiglio comunale, bilancio...), sanità, scuola (chiusure, mensa...), lavoro ed economia, viabilità e servizi.
- **Scende**: attività commerciali e pubblicità (barber, negozio, sconti, regali, offerte, ristorante, academy, trionfa, podi... peso −4), gossip e curiosità, svago (oroscopo, ricette, lotto, dieta, chili in eccesso, rubriche di consigli), eventi leggeri, sport minore.
- **Luogo**: Aprilia nel titolo +2 punti, nel sottotitolo o nell'indirizzo +1. Ogni categoria ha una base (politica e viabilità 1,2; sport 0,8; eventi 0,75...). Di ogni gruppo contano al massimo 2 parole (senza doppioni).
- I punti diventano un moltiplicatore con `2^(punti/3)`: 3 punti raddoppiano, 6 punti fanno ×4, ecc.

La **copertura** (1 + 1,5 per ogni sito in più che ne parla) **non può superare la rilevanza** della notizia: una notizia futile ripresa da 3 siti resta bassa.

La **freschezza** non domina più l'importanza: nelle prime 24 ore scende piano da 1 a 0,65, quindi nello stesso giorno decide l'importanza; dopo 24 ore si dimezza ogni 8 ore (×1,25 per le notizie importanti, ×0,6 per le leggere). **Evidenza dell'admin**: +50, vince sempre.

**Vocabolario ampio (versione 14/12 sera).** Il file `rilevanza.json` ora ha gruppi molto più ricchi: forze dell'ordine e operazioni (carabinieri, polizia di Stato/locale/stradale/provinciale, guardia di finanza, DIA, DDA, NAS, NOE, squadra mobile, questura, Procura, GIP, blitz, operazioni, perquisizioni, arresti, fermi, misure cautelari, sequestri, confische, interdittive, Daspo, espulsioni, controlli, posti di blocco, sentenze, condanne...), fatti molto gravi (strage, omicidio, femminicidio, morti, decessi, sparatoria, accoltellato, violenza sessuale, pedofilia, annegato, overdose, suicidio, dispersi, scomparsi, incendio, esplosione, crollo, alluvione, terremoto, frana, codice rosso...), incidenti (stradali, sul lavoro, mortali, schianti, ribaltamenti, pirati della strada, ubriachi al volante), criminalità organizzata ('ndrangheta, cosche, mafia, camorra, narcotraffico, estorsioni, riciclaggio, corruzione, tangenti...) e politica importante (dimissioni, sfiducia, crisi, commissariamento, scioglimento, elezioni, ballottaggio, dissesto, Corte dei conti, TAR, prefetto, Regione Lazio, governo, ministro, Parlamento, inchieste su amministratori...). Le parole di routine del Comune (sindaco, giunta, consiglio comunale, bilancio, appalti) pesano meno delle crisi. **Regole contro i falsi positivi:** una frase vale se inizia una parola ("arrest" trova arrestato); col segno `$` solo la parola intera (`dia$`, `tar$`, `morto$`: niente "diabete", "tariffe", "mortadella"); `escludi` annulla un contesto ("operazione sconti", "incidente diplomatico", "crollo dei prezzi", "salto mortale", "esplosione di colori", "controlli gratuiti", "maggioranza dei...", "operazione al ginocchio"); parole della stessa radice contano una volta sola. Il testo di aiuto è nel file stesso (`_aiuto_vocabolario`). Prove automatiche: 13+11+11 frasi positive e 14 negative.

**Esempio reale (14/12/2026).** Prima: Top 10 guidata da "Aprilia presente a Fiano Romano" e "Contatori dell'acqua"; la notizia di 'ndrangheta (kartodromi) era al 7° posto e i "Controlli ad alto impatto" all'11°, perché la rilevanza si fermava a 3 e la freschezza (dimezzata ogni 12 ore) pesava troppo; il barbiere era in lista senza penalità. Dopo: 1° 'ndrangheta/kartodromi, 2° controlli ad alto impatto, e i due articoli commerciali (barbiere, academy) sono in fondo. Prove automatiche in `rilevanza.test.mjs` con questi casi.

Tutte le liste e i pesi stanno in **`dati/config/rilevanza.json`** (parole, pesi, luoghi, tetti) e in `dati/config/ranking.json` (copertura, freschezza, varietà della Top): si modificano senza toccare il codice, e il pannello admin li gestirà.

**Notizie simili (raggruppamento).** Due giornali che scrivono lo stesso fatto con parole diverse (es. "Scuola Da Vinci al freddo, i genitori diffidano il Comune" e "Lezioni al freddo anche alla Da Vinci, inviata diffida al Comune") ora si fondono in una sola storia: le parole lunghe si confrontano sulle prime 6 lettere (diffida/diffidano, genitori/genitore) e bastano 3 parole in comune. Una storia ha una sola categoria: la più frequente tra le fonti, a parità quella della notizia principale. Le categorie si ricalcolano a ogni giro; le parole chiave devono iniziare una parola ("asl" non vale più dentro un'altra parola) e la categoria Scuola ha più parole (lezioni, insegnanti, aule, alunni, open day...). **Stessa testata due volte (15/12).** Se un giornale pubblica due articoli sullo stesso fatto (es. Il Clandestino Giornale, arrivato da Google Notizie, con "Evade dai domiciliari ed effettua prelievi con carta rubata" il 13/12 e di nuovo il 14/12 sera con un titolo un po' diverso), i due articoli finivano già nella stessa storia, ma la testata compariva due volte nell'elenco delle fonti ("+3 fonti" invece di "+2") e la ripubblicazione faceva sembrare la notizia appena uscita. Ora in ogni storia resta **un solo articolo per testata** (`unoPerFonte` in `classifica.mjs`): quello con foto e sottotitolo, a parità il primo pubblicato. Le correzioni dell'admin (categoria, evidenza) valgono anche se scritte sull'articolo scartato. Prova automatica con il caso reale in `raccoglitore/test/rilevanza.test.mjs`.

### 5.5c Varietà nella Top (15/12, piano approvato da Simone)
Il punteggio decide quanto vale ogni storia; poi `raccoglitore/src/top.mjs` (`scegliTop`) sceglie **quali** storie entrano nella Top, una alla volta, prendendo ogni volta quella con il valore più alto **dopo le penalità**. Così la Top non è più fatta quasi solo di cronaca o di un solo giornale. Regole:
1. **Penalità progressiva per categoria** (non un limite fisso): ogni notizia in più della stessa categoria vale ×0,7 (la seconda −30%, la terza −51%...). Se le altre categorie hanno solo notizie deboli, la cronaca può comunque prendere più posti.
2. **Gravità sempre prima**: le notizie gravi non hanno la penalità di categoria, non la fanno pesare sulle altre notizie della stessa categoria e possono superare il limite per testata. Grave = gruppi `gravitaPersone`, `criminalitaOrganizzata`, `emergenza` di `rilevanza.json` (con rilevanza almeno 3) oppure una frase di `top.gravi.frasi` nel titolo (blitz, maxi operazione, arresti, omicidio, strage, dimissioni, sfiducia, crisi di maggioranza, commissariamento, scioglimento del consiglio, rimpasto...).
3. **Stesso fatto = un solo posto**: se due storie hanno titoli molto simili (somiglianza almeno 0,45) entra solo la prima.
4. **Stesso argomento, stesso quartiere o stesso protagonista** (somiglianza almeno 0,25, oppure lo stesso quartiere/zona di `top.quartieri`, es. Toscanini, Campoverde, Parco dei Mille, oppure dal 15/12 lo stesso nome proprio raro, es. lo stesso artista o la stessa scuola): la seconda vale la metà.
5. **Testate**: ogni notizia in più dello stesso giornale vale ×0,85 e nessun giornale supera **4 posti** (le gravi sì). Il limite non giudica l'affidabilità del giornale: serve solo a non avere una Top quasi tutta dello stesso sito (Aprilia News pubblica molto più degli altri). Era 3, portato a 4 su richiesta di Simone (15/12).
6. **Posti riservati**: uno per la **politica** (punteggio almeno 0,8) e uno per **eventi e sport** (punteggio almeno 0,6), solo se c'è una notizia abbastanza buona; altrimenti il posto va a un'altra notizia.
7. **Meglio meno di 10**: sotto punteggio 0,3 una notizia non entra in Top. Se le notizie buone sono pochissime la Top ne mostra comunque almeno 3 (la homepage non resta vuota).

Come arriva all'app, **senza nuova versione**: il raccoglitore mette le storie della Top in testa all'elenco di `notizie.json` e scrive in `limiti.top` quante sono (anche meno di 10). L'app già mostra le prime `limiti.top` storie, quindi la novità va online da sola al giro successivo. Le altre schede (le più recenti per categoria) non cambiano. Da fare alla prossima versione dell'app: nelle Impostazioni la frase "Top: le 10 notizie più importanti del momento" diventerà "fino a 10 notizie importanti, di temi e giornali diversi".

Tutti i numeri sono in `dati/config/ranking.json`, sezione `top` (spiegazione in `_aiuto_top`). Prove automatiche: `raccoglitore/test/top.test.mjs` (una prova per ogni regola). **Confronto prima/dopo** sui giorni passati: `node raccoglitore/strumenti/confronta-top.mjs [file.md]` rifà la Top alle 9 e alle 20 di ogni giorno dell'archivio, col vecchio metodo e col nuovo, e spiega perché ogni notizia è entrata o uscita. Risultato del 15/12 (archivio dall'11/12, 6 momenti): categorie diverse in Top in media da 3,3 a 4,2; la sera del 14/12 da 3 a 5 (prima 6 notizie su 10 erano di cronaca); tolto il barbiere che entrava di notte quando c'erano poche notizie. File: `app-prove/top-varieta/confronto-prima-dopo.md` nella cartella del progetto.

### 5.5b Quante notizie si vedono e quando si cancellano
- **Scheda Top**: fino a 10 notizie, le più importanti con un po' di varietà (vedi 5.5c; possono essere meno di 10 se mancano notizie buone). **Altre schede** (Cronaca, Politica, Sport...): le 20 più recenti, dalla più nuova.
- **7 giorni**: le notizie più vecchie escono dalle schede (restano nel feed `notizie.json` solo quelle degli ultimi 7 giorni; `giorniInFeed`).
- **30 giorni**: l'archivio (`archivio.json`) tiene un mese, a ogni giro (ogni 15 minuti di giorno) si cancellano le più vecchie (`giorniArchivio`). La ricerca cerca nelle notizie degli ultimi 7 giorni; l'archivio serve a riconoscere le notizie già viste e a raggruppare.
- I numeri si cambiano in `dati/config/ranking.json` (`limiti`, `giorniInFeed`, `giorniArchivio`, sezione `top`).

### 5.6 Ultim'ora
Striscia sottile e discreta sopra le schede (colore della scheda, non più il giallo acceso), con fino a **6 notizie su Aprilia** che scorrono. Criteri (modificabili in `dati/config/ranking.json`, sezione `ultimora`):
Criterio (scelto da Simone, semplice): mostra le **6 notizie più recenti su Aprilia**, di qualsiasi categoria, in ordine cronologico (la più nuova per prima). A ogni aggiornamento si ricalcolano; se non ne arrivano di nuove la lista resta uguale e man mano le più vecchie "scalano" fuori. Le storie che parlano solo di altri comuni (campo `localita` = altro, es. Nettuno) sono escluse. La vecchia logica a urgenze (3 siti in un'ora, parole come incendio) è stata tolta. Il numero si cambia in `dati/config/ranking.json` (`ultimora.massimo`). Prima di ogni titolo compaiono categoria e orario (ora italiana). La striscia scorre continua, senza buchi. L'admin può ancora mettere un'Ultim'ora a mano (scavalca tutto). Prova automatica sul caso reale di Nettuno. **Ripresa di una notizia già uscita (15/12, richiesta di Simone).** Conta l'ora in cui la storia è uscita **la prima volta** (`primaUscita` in `notizie.json`), non l'ultimo articolo arrivato: se un altro giornale riprende il giorno dopo una notizia già uscita (es. il tour di Antonino da latestata.it, il 15/12, sul concerto uscito il 13/12), l'articolo si aggiunge alle fonti della storia ("+2 fonti") ma non la riporta in Ultim'ora. Le storie uscite da più di 24 ore non entrano (`ultimora.oreMassime`). Sui dati del 15/12 alle 10:30 escono dall'Ultim'ora 4 riprese (Antonino, incontro sull'acqua del PD, Progetto Civico Italia, Da Vinci al freddo) ed entrano notizie davvero nuove (open day Matteotti, presepi, meteo, concerti). Prove automatiche in `raccoglitore/test/rilevanza.test.mjs`. Nelle altre schede (Cronaca, Eventi...) l'ordine resta per ultimo articolo arrivato: cambiarlo richiede una nuova versione dell'app.

Nel file `notizie.json` il campo `ultimora` contiene il primo titolo e l'elenco completo (`elenco`). L'app non ridisegna la striscia quando si cambia scheda (non riparte da capo), solo quando le notizie cambiano. Spiegazione per gli utenti nelle Impostazioni ("Come funziona l'Ultim'ora"). Una storia non più recente delle ore indicate esce da sola.

### 5.7 Accesso, preferenze e statistiche (Firebase gratuito)
- **Senza accesso** l'app funziona tutta: preferenze e notizie salvate restano sul telefono.
- **Con accesso Google** (facoltativo): preferenze e notizie salvate si ritrovano anche cambiando telefono.
- **Utenti attivi**: ogni app genera un codice casuale anonimo e, una volta al giorno, segnala "sono attiva". Nessun nome, nessuna email. L'admin vede quanti utenti attivi ci sono al giorno, alla settimana e al mese.

### 5.8 Pannello admin
Una pagina web su GitHub Pages, accessibile solo a Simone (accesso con il suo account GitHub). Permette di:
- aggiungere, togliere o mettere in pausa un sito;
- correggere la categoria di una notizia, metterla in evidenza o nasconderla;
- aggiungere, togliere o rinominare le categorie e modificarne le parole chiave;
- attivare o togliere un'ultim'ora manuale;
- scrivere il messaggio della finestra di aggiornamento e decidere se è obbligatoria;
- vedere gli utenti attivi e lo stato di ogni sito (ultimo controllo riuscito o errore);
- approvare o scartare i siti suggeriti ogni mese (5.10) e modificare parole e pesi della rilevanza (5.5).

Ogni modifica viene salvata come file nel repository, così resta lo storico e si può tornare indietro.

## 6. Aggiornamenti dell'app: cosa succede in concreto

### 6.1 Su Android (APK)
1. Simone pubblica una nuova versione: il nuovo APK va sulla pagina di download e il file `versione.json` viene aggiornato con numero di versione e messaggio (dal pannello admin).
2. Quando l'utente apre l'app, l'app controlla `versione.json`.
3. Se la sua versione è vecchia, compare una **finestra che copre l'app**, con il messaggio scritto dall'admin (es. "Nuova versione 1.3: ricerca più veloce") e il tasto **Aggiorna ora**.
4. Il tocco su **Aggiorna ora** scarica il nuovo APK dentro l'app (si vede una barra di avanzamento).
5. Android mostra la sua schermata "Vuoi aggiornare questa app?": l'utente tocca **Aggiorna**.
6. Solo **la prima volta**, Android chiede di consentire all'app di "installare app sconosciute": l'app spiega come fare con un messaggio semplice e porta direttamente all'interruttore giusto.
7. Fatto: l'app si riapre aggiornata. **Preferenze e notizie salvate restano.**

Se l'aggiornamento è **obbligatorio**, la finestra non si può chiudere: per continuare serve aggiornare. Se è **facoltativo**, c'è anche il tasto "Più tardi".

Regola fondamentale per lo sviluppo: tutte le versioni dell'APK vanno firmate con **la stessa chiave** (un file segreto). Se la chiave si perde, gli utenti dovranno disinstallare e reinstallare l'app. La chiave va conservata in due posti sicuri.

### 6.2 Su iPhone (PWA)
Non serve fare nulla: la PWA si aggiorna da sola. Quando c'è una nuova versione, compare la finestra con il messaggio dell'admin e il tasto **Aggiorna ora**, che ricarica l'app in un secondo.

### 6.3 Aggiornamenti delle notizie
Le notizie **non** richiedono aggiornamenti dell'app: arrivano da sole ogni 15 minuti. L'aggiornamento dell'app serve solo per nuove funzioni o correzioni di errori.

## 7. Sito di download gratuito

- **GitHub Pages**: gratis, nessun dominio da comprare. Indirizzo tipo `simone.github.io/aprilia-oggi`.
- Pagina semplice con: logo, due righe di presentazione, tasto **Scarica per Android**, istruzioni con immagini per installare l'APK, istruzioni per iPhone ("Condividi → Aggiungi a schermata Home"), informativa privacy.
- Per avere GitHub Pages gratis e le operazioni ogni 15 minuti senza limiti, il repository deve essere **pubblico**. Il codice sarà visibile a tutti; le chiavi segrete (firma APK, accessi) restano nascoste nei "Secrets" di GitHub.

## 8. Rischi e come li gestiamo

| Rischio | Cosa vuol dire | Come lo gestiamo |
|---|---|---|
| **Diritto d'autore** | Gli articoli appartengono ai siti. La legge italiana (diritto degli editori, art. 43-bis legge 633/1941) tutela anche gli estratti oltre i "brevissimi". | Mostriamo solo titolo, sottotitolo breve e immagine di anteprima con il nome del sito, e mandiamo sempre l'utente al sito originale (che così riceve le visite). Consigliato: **scrivere ai siti** per avvisarli e chiedere il permesso. Se un sito chiede di essere tolto, si toglie subito dal pannello admin. |
| **Immagini** | Anche le foto hanno diritti. | Non le copiamo: le mostriamo caricandole dal sito originale. Se un sito non vuole, si mostra solo il testo. |
| **Siti senza feed RSS** | Bisogna leggere la pagina, e se il sito cambia grafica la lettura si rompe. | Regole separate per ogni sito; il pannello admin segnala in rosso il sito che non dà notizie da più di un giorno. |
| **Siti che bloccano la lettura** | Alcuni siti bloccano i programmi automatici o lo vietano nel file `robots.txt`. | Rispettiamo `robots.txt` e leggiamo con calma (una volta ogni 15 minuti). Se un sito blocca, lo si contatta o lo si toglie. |
| **Orari non precisi** | GitHub può ritardare il raccoglitore di qualche minuto. | Accettabile. In caso serva più precisione, si può usare Cloudflare Workers (anch'esso gratis). |
| **GitHub salta i giri automatici** | Il 14/12 i giri pianificati ai minuti tondi non sono mai partiti e le notizie sono rimaste ferme. | Il giro si rilancia da solo (catena) con il cron come riserva; di notte meno spesso; l'app mostra pallino grigio e "Dati fermi dalle…" se i dati hanno più di 45 minuti (versione 0.1.6). |
| **Storico GitHub che cresce** | Il raccoglitore salva i dati con un salvataggio (commit) ogni volta che c'è una novità: circa 50-90 al giorno. Il repository pesa poco ma la cronologia diventa lunga. | Si può passare più avanti a un ramo `dati` ripulito periodicamente. Non è urgente. |
| **Raccoglitore fermo** | GitHub ferma le operazioni pianificate di un repository pubblico dopo 60 giorni senza attività. | Il raccoglitore salva i dati nel repository a ogni giro, quindi c'è sempre attività. Il pannello admin mostra l'ora dell'ultimo aggiornamento. |
| **Installazione APK** | Android avvisa che l'app "non viene dal Play Store" e alcuni utenti si spaventano. | Istruzioni chiare con immagini sul sito di download. |
| **Perdita della chiave di firma** | Senza chiave non si possono pubblicare aggiornamenti installabili sopra. | Copia di sicurezza in due posti. |
| **Nome "Aprilia"** | "Aprilia" è anche un marchio registrato di moto. Usarlo per il nome della città è normale, ma il logo non deve ricordare quello delle moto. | Logo con elementi della città (es. stemma stilizzato, colori propri), mai simile al marchio delle moto. Prima della scelta finale: controllo veloce che il nome non sia già usato da un'altra app o sito. |
| **Privacy (GDPR)** | Accesso Google e statistiche toccano dati personali. | Statistiche anonime, nessun dato venduto, informativa privacy semplice sul sito e nell'app, tasto per cancellare il proprio account. |
| **Limiti gratuiti di Firebase** | Il piano gratuito ha dei limiti giornalieri. | Per una città di circa 75.000 abitanti i limiti bastano largamente; le notizie non passano da Firebase ma dai file su GitHub Pages. |

## 9. Passi di implementazione

**Fase 0: scelte (in corso)**
1. Simone sceglie lo stile grafico tra le 3 proposte.
2. Simone sceglie il nome e il logo tra le 5 proposte.
3. Simone conferma l'elenco dei siti e le categorie in più.

**Fase 1: preparazione**
4. Creare il repository pubblico su GitHub (Simone dà l'accesso).
5. Attivare GitHub Pages.
6. Creare il progetto Firebase gratuito.

**Fase 2: raccoglitore notizie** (fatta in prova, da verificare con i siti veri)
7. ✅ Lettura di feed RSS e Atom (`raccoglitore/src/rss.mjs`); rispetto di `robots.txt`; un sito che non risponde non blocca gli altri.
8. ✅ Raggruppamento dei doppioni, categorie, punteggio homepage, ultim'ora (`categorie.mjs`, `raggruppa.mjs`, `classifica.mjs`).
9. ✅ Operazione ogni 15 minuti scritta (`.github/workflows/raccogli.yml`), da attivare dopo il caricamento su GitHub.
10. ✅ Primo giro vero su GitHub (14 dicembre): 5 siti su 10 letti subito. Per gli altri 5 il raccoglitore ora prova da solo più indirizzi (quello scritto, quelli dichiarati nella home, quelli comuni) e scrive in `dati/stato.json` la causa esatta di ogni errore.
10b. Stato dei siti dopo il secondo giro (14 dicembre, 11:26):
   - ✅ Leggibili: Aprilia News, Il Caffè, Studio 93, LatinaToday (feed `/rss`, trovato dalla home), LatinaTu, h24 notizie, La Spunta, ANSA Lazio, Il Messaggero, Repubblica Roma (gli ultimi sono vuoti perché per ora non hanno notizie sulla città di Aprilia).
   - ❌ **La Voce di Aprilia**: il sito non risponde ai server di GitHub (tempo scaduto in connessione, da tutti gli indirizzi). Probabile blocco del sito verso i server di GitHub. Soluzioni: chiedere al sito di sbloccarci o di darci un feed, oppure leggerlo da un altro posto (es. dal computer di Simone). Non si aggira.
   - ❌ **Il Corriere di Latina**: non ha un feed RSS (l'indirizzo `/feed/` mostra una pagina normale). Per leggerlo serve leggere la pagina HTML.
   - ❌ **Latina Oggi**: nessun feed RSS trovato (404 su tutti gli indirizzi comuni e nessun link nella home). Come sopra.
   - I siti che ci bloccano (403) o vietano in `robots.txt` NON si aggirano: si chiede il permesso o si toglie il sito.
10d. ✅ Punteggio con rilevanza (parole e frasi, luogo), controllo mensile dei nuovi siti: 26 prove automatiche superate (14 dicembre).
10e. ✅ Varietà nella Top (15 dicembre): penalità progressiva per categoria e testata, gravi sempre prima, un posto per fatto, posti riservati a politica ed eventi/sport, meglio meno di 10 notizie che notizie deboli (vedi 5.5c). Nessuna nuova versione dell'app: cambia solo `notizie.json`.
10f. ✅ Categorie più intelligenti (15 dicembre): più indizi sommati (sezione del sito, sezione nell'indirizzo, parole forti e deboli, contesto delle notizie sullo stesso argomento), categoria della storia con voto pesato, raggruppamento che non fonde scuole o persone diverse e unisce gli eventi con lo stesso protagonista, Top con penalità per lo stesso protagonista (vedi 5.4 e 5.5c), Ultim'ora che non fa ricomparire le notizie già uscite (vedi 5.6). Nessuna nuova versione dell'app: cambia solo `notizie.json`.
10g. Nuove fonti (15 dicembre): Mondoreale, LatinaNews, Latina Corriere, La Provincia di Latina, Il Clandestino Giornale, Telegolfo, lette direttamente con il filtro su Aprilia (vedi sezione 11). Da verificare al primo giro su GitHub (`dati/stato.json`). Nessuna nuova versione dell'app: cambia solo `notizie.json`.
10g. ✅ Consigli e benessere fuori dalla Cronaca (15 dicembre, segnalazione di Simone): rubriche, consigli, dieta e notizie senza indizi in Annunci utili (riserva al posto di Cronaca; la categoria "Varie" provata prima è stata unita ad Annunci utili su scelta di Simone), rubriche di consigli penalizzate in Top, contesto che non usa i nomi di città (vedi 5.4). Nessuna nuova versione dell'app.
10c. ✅ Testate nazionali aggiunte (ANSA Lazio, Il Messaggero, Repubblica Roma): si tengono solo le notizie sulla città di Aprilia (vedi 5.9).

**Fase 3: app** (prima versione web fatta, 14 dicembre)
11. ✅ Schermate nello stile ibrido C+D (`app/`): Home con scheda grande e notizie numerate, categorie, ricerca, salvate, impostazioni (tema scuro/chiaro, categorie preferite), striscia ultim'ora. Prima versione, vista online da Simone ("si vede bene"). Versione 0.1.28: **stili dell'app scelti dall'utente** (Simone: "più stili che l'utente può selezionare dalle impostazioni") e **Impostazioni semplificate**. Simone: "gli stili li sceglie tra quelli che hai creato all'inizio", cioè le proposte grafiche della sezione 12. Stili: **Aprilia Live** (l'ibrido C+D di oggi, predefinito), **Giornale** (proposta A: carta, rosso, titoli con le grazie, angoli poco tondi), **Schede moderne** (B: schede bianche e blu), **Notte** (C: nero e verde lime), **Blu notte** (D: blu notte, blu elettrico e corallo), **Riquadri** (E: toni caldi e rosso acceso), **Colori** (F: ogni categoria ha il suo colore nell'etichetta, `COLORI_CATEGORIE` in `stili.js`), più tre nuovi: **Cielo** (azzurro e arancione dell'icona), **Tramonto** (arancione), **Bosco** (verde). Le proposte usavano caratteri diversi (Source Serif, Plus Jakarta Sans, Space Grotesk, Outfit, DM Sans): nell'app si usano i caratteri del telefono, per non scaricare file in più; solo Giornale ha i titoli con le grazie (Georgia). Ognuno ha versione scura e chiara: il tema Scuro / Chiaro / Auto resta una scelta a parte. I colori stanno tutti in `app/js/stili.js` (per aggiungere uno stile basta una voce lì) e diventano variabili CSS; la scelta si salva sul telefono (`stile` in `memoria.js`). Una prova automatica controlla che in ogni stile, scuro e chiaro, i testi si leggano bene (contrasto WCAG: testo 7:1, testi piccoli e scritte sui tasti 4,5:1). Impostazioni nuove: in alto **Stile** (riquadri con l'anteprima dei colori) e **Tema**, poi **Categorie preferite**, poi "Installa l'app" (solo se non è ancora installata), in fondo tre voci chiuse che si aprono con un tocco: Come funziona, Versione e aggiornamento (con la versione accanto), Informazioni. Tolta la sezione "Account" (era solo un annuncio: tornerà quando ci sarà l'accesso con Google). Anteprime in `app-prove/stili/` (sezione 12). `versione.json` portato a 0.1.28 dopo la pubblicazione del sito: un solo aggiornamento per gli utenti, che porta insieme 0.1.26, 0.1.27 e 0.1.28. Versione 0.1.27: **coppa 🏆 accanto a Top** nel menu delle categorie (scelta di Simone il 15/12 tra 5 proposte, vedi `app-prove/coppa-top/`): è l'emoji del telefono, quindi su iPhone e Android ha un disegno un po' diverso; è solo decorativa (i lettori di schermo leggono "Top"). Codice in `main.js` (menu delle schede) e `stile.css` (`.coppa-top`). `versione.json` non è passato da 0.1.27: è andato direttamente a 0.1.28. Versione 0.1.26: **scorrimento tra le schede fluido, come Google News** (Simone: "sembra che si cambi pagina piuttosto che farla scivolare"). Causa: prima l'app aspettava la fine del gesto e solo dopo cambiava categoria di colpo (con un piccolo effetto di 36 pixel). Ora (`app/js/scorri.js`): la lista **segue il dito** e accanto compare già la categoria vicina; lasciando il dito, se si è percorso almeno un terzo dello schermo o il colpo è veloce (`decidiScorrimento` in `logica.js`) la pagina **scivola fino in fondo** (0,16-0,28 s, più rapida se il dito era veloce), altrimenti torna al suo posto. La nuova pagina riusa quella già disegnata durante il gesto, così non ci sono lampi e le foto restano caricate. Alla prima e all'ultima categoria la lista si sposta poco e torna indietro (effetto elastico). Anche **toccando una scheda del menu** la pagina scivola dalla parte giusta e la scheda si accende subito. Lo scroll verticale non cambia: nei primi 10 pixel si decide se il gesto è orizzontale o verticale; restano esclusi i gesti dal bordo dello schermo (Indietro del telefono) e il tira-per-aggiornare. Con "riduci animazioni" attivo sul telefono il cambio è immediato. Provato nel browser con gesti simulati (lento a metà, corto, colpo veloce, verso destra, al bordo, scroll verticale, tocco su scheda) e prove automatiche in `app/test/logica.test.mjs`. Versione 0.1.25: **foto di riserva** (Simone: "alcuni siti non caricano la foto"). Se la foto di una notizia non si carica sul telefono, l'app prova le foto degli altri articoli dello stesso gruppo (`altreFoto`, funzione `fotoDaProvare` in `logica.js`) prima di mettere il segnaposto; le foto salvate con la stella tengono anche le riserve. Insieme, nel raccoglitore: articolo vero e foto per le notizie di Google Notizie, controllo delle foto rotte, foto più leggere, feed letti meglio (vedi 5.9, "Foto delle notizie"). Prove automatiche in `app/test/logica.test.mjs` e `raccoglitore/test/foto.test.mjs`; `versione.json` portato a 0.1.25 dopo la pubblicazione del sito. Versione 0.1.24: **niente più orario vecchio dopo il tira-per-aggiornare** (Simone: "alcune volte mi dà un orario molto vecchio"). Causa: se GitHub non rispondeva entro 8 secondi (rete lenta), l'app prendeva la copia di riserva di `notizie.json` pubblicata col sito, che si aggiorna solo quando esce una nuova versione dell'app (quindi anche di giorni prima), e la mostrava al posto di quella più nuova. Ora (`datiPiuVecchi` in `logica.js`) se le notizie scaricate sono più vecchie di quelle già sullo schermo si tengono quelle più nuove e compare "Connessione lenta: riprova tra poco". Prova automatica in `app/test/logica.test.mjs` e prova nel browser (GitHub bloccato, copia di riserva vecchia: prima mostrava "ieri 18:26", ora resta l'orario giusto); `versione.json` portato a 0.1.24 dopo la pubblicazione del sito, così compare la finestra di aggiornamento). Versione 0.1.1: stella per salvare in basso a destra di ogni card (richiesta di Simone, al posto del segnalibro laterale) e guida all'installazione (banner in Home e sezione "Installa l'app" nelle Impostazioni, con i passi per iPhone e Android). Versione 0.1.23: **apertura dell'app stabile** (Simone: "il simbolo sembra laggare dal basso verso l'alto"). Causa: tra la schermata di avvio disegnata dal telefono (simbolo al centro) e la prima schermata dell'app c'era un passaggio con il simbolo in un'altra posizione e misura, e la pagina restava vuota mentre i file dell'app arrivavano uno dopo l'altro. Ora: (1) `index.html` ha una sua schermata di avvio (`#avvio`), pronta al primo istante (stile e immagine dentro la pagina), con lo stesso colore (#0E1A33) e il simbolo fermo al centro dello schermo nella stessa misura di Android (cerchio di 160 punti); (2) appena la Home è disegnata sparisce **solo in dissolvenza** (0,25 s), senza movimenti: subito se ci sono notizie in memoria, altrimenti quando arrivano dalla rete, al massimo dopo 4 secondi (e comunque tolta dopo 6 se qualcosa va storto); (3) i file dell'app si scaricano tutti insieme (`modulepreload`) invece che uno dopo l'altro, così l'avvio è più rapido. Provato con una prova automatica del browser (prima apertura con rete lenta e apertura con notizie in memoria: simbolo sempre nella stessa posizione, poi dissolvenza). Limite: la schermata del telefono la disegna Android; su telefoni con forma dell'icona diversa dal cerchio o barre di sistema molto alte può restare una piccola differenza. Versione 0.1.22: **nuova icona dell'app** (la "Foglio" scelta da Simone, vedi sezione 2). Versione 0.1.21: **segnaposto per le notizie senza foto**: un riquadro colorato con l'icona della categoria (scudo per cronaca, palazzo per politica, palla per sport, ecc.) al posto del buco; vale anche se la foto non si carica. Le foto mancanti si cercano nella pagina dell'articolo (og:image) solo per i siti letti direttamente, rispettando robots.txt (`raccoglitore/src/immagini.mjs`). Le notizie che arrivano solo da Google Notizie restano senza foto vera: non è stato autorizzato l'uso delle interfacce interne di Google. Versione 0.1.20: filtro del luogo rigoroso (vedi 5.9), tolto l'interruttore "Nascondi notizie di altri comuni" (non serve più: le notizie di altri comuni non entrano). Versione 0.1.19: il tasto **Home** in basso porta sempre alla scheda Top in cima (come il titolo); corretto un errore per cui il menu delle categorie restava visibile (e inutile) in Cerca, Salvate e Impostazioni: ora, come la striscia Ultim'ora, compare solo nella Home; Impostazioni riordinate a sezioni (Aspetto, Le tue notizie, Installa l'app, Come funziona, Account, Versione e aggiornamento, Informazioni). In Cerca e Salvate le categorie restano solo come etichetta di testo sulle card (nessun filtro per categoria: la ricerca per parola basta). Versione 0.1.18: **aggiornamento più robusto**. Causa probabile del "Aggiorna ora che non funziona": il messaggio di versione veniva letto da GitHub subito, ma i file nuovi del sito arrivano ~1-2 minuti dopo (e la copia in rete può restare vecchia): si ricaricava l'app vecchia e la finestra tornava. Ora: (1) la versione si legge prima dalla copia pubblicata insieme all'app, poi da GitHub; (2) prima di ricaricare "Aggiorna ora" controlla che il file nuovo sia davvero online e, se non lo è, dice di riprovare tra un minuto; (3) cancella service worker e copie, riscarica tutti i file con indirizzi anti-cache e riapre con un parametro unico; (4) la finestra mostra "La tua versione: X · nuova: Y", le Impostazioni mostrano la versione e hanno il tasto "Riscarica l'app da capo"; (5) il sito si pubblica da solo quando cambia l'app o `versione.json`. **Regola di rilascio**: prima si pubblica il codice (versione.json invariato), si aspetta che il sito sia online, poi si alza `versione.json`. Provato con una simulazione vecchia→nuova (service worker già attivo) e con il caso "file nuovo non ancora online". Versione 0.1.17: l'indicatore è ora discreto, solo testo piccolo "+2 fonti" sulla stessa riga di fonte e orario, senza colore né altezza in più (su richiesta di Simone: il pulsante colorato distraeva). Versione 0.1.16: **l'indicatore delle altre fonti** è ora un tasto: apre un pannello dal basso con tutte le fonti della storia (nome del sito, quanto tempo fa, titolo); toccandone una si apre l'articolo originale. Il tocco non apre l'articolo principale; il tasto Indietro chiude il pannello. In `notizie.json` ogni fonte extra ora ha anche la data. Versione 0.1.15: **limiti per scheda** (Top = 10 più importanti, altre schede = 20 più recenti; valori in `dati/config/ranking.json`, campo `limiti`, passati all'app in `notizie.json`; spiegazione nelle Impostazioni). Versione 0.1.14: la striscia Ultim'ora parte da metà larghezza (poi giro continuo senza buchi); categoria (verde) e orario (azzurro) hanno un colore leggero, leggibile in tema chiaro e scuro. Versione 0.1.13: striscia Ultim'ora più veloce (circa 55 px al secondo), piena fin dall'inizio e continua senza vuoti (la serie è ripetuta due volte), con categoria e orario italiano prima di ogni notizia (es. "Cronaca · 14:20"). Versione 0.1.12: Ultim'ora = le 6 notizie più recenti su Aprilia (criterio semplificato su richiesta di Simone). Versione 0.1.11: Ultim'ora sempre con 6 notizie solo su Aprilia. Versione 0.1.10: **Ultim'ora rifatta** (striscia sottile e discreta, scorre senza ripartire da capo cambiando scheda, fino a 6 notizie, criteri spiegati nelle Impostazioni). Versione 0.1.9: scritta cambiata in "Aggregatore di fonti su Aprilia"; corretto il file del messaggio di aggiornamento (le virgolette lo rendevano illeggibile e la finestra non compariva: ora si usano le «caporali»). Versione 0.1.8: sotto il titolo la scritta piccola "Aggregatore di fonti di Aprilia"; aggiornamento pubblicato come **obbligatorio** per provare la finestra. Versione 0.1.7: **la ricerca si svuota** (testo e risultati) quando si lascia la scheda Cerca, anche col tasto Indietro. Versione 0.1.6: avviso "Dati fermi dalle…" (pallino grigio) se i dati hanno più di 45 minuti. Versione 0.1.5: **scorrimento laterale tra le categorie** (dito verso sinistra = categoria successiva, verso destra = precedente; il menu resta e la scheda attiva si sposta e resta visibile; non interferisce con lo scroll verticale, con il tira-per-aggiornare e con i gesti dal bordo dello schermo; ai bordi dell'elenco resta ferma; vale solo nella Home; provato con gesti simulati). Versione 0.1.4: **tasto Indietro del telefono** (da qualsiasi schermata porta alle notizie Top; dalle Top compare "Premi ancora Indietro per chiudere l'app" e un secondo Indietro entro 3 secondi chiude l'app; la finestra di aggiornamento obbligatoria non si può saltare con Indietro; provato con una prova automatica del browser). Il **tutto schermo è stato tolto** su richiesta di Simone ("era meglio prima"): manifest di nuovo in modalità normale e niente tasto nelle Impostazioni. Nell'APK Android lo stesso comportamento andrà collegato al tasto Indietro di Capacitor. Versione 0.1.3: correzione del pulsante "Aggiorna ora" (riscarica tutti i file saltando la memoria del telefono e riapre l'app; prova automatica con app vecchia → nuova superata), file dell'app sempre aggiornati dalla rete (la copia serve solo senza internet), indicatore di tiro nascosto quando non serve, spazi di sicurezza per la barra in basso, tocco su "Aprilia Live" = torna alla Home Top in cima. Versione 0.1.2: **tira per aggiornare** (trascinando il dito dall'alto verso il basso la lista ricarica le notizie, con messaggio "Notizie aggiornate") e, a destra del nome, un pallino rosso con "Ultimo aggiornamento" e l'orario (ora italiana) in cui il raccoglitore ha letto i siti l'ultima volta.
12. ✅ (da verificare su telefono vero) Apertura dell'articolo originale nel browser integrato: su Android (con Capacitor) finestra con tasto per chiudere, su iPhone la finestra di Safari dentro l'app. La barra personalizzata "chiudi / apri sito" del mockup non si può disegnare sopra pagine di altri siti in una PWA, perché molti siti vietano di essere incorniciati: si usa la barra del browser integrato.
13. Accesso Google facoltativo e conteggio anonimo utenti attivi.
14. ✅ Finestra di aggiornamento obbligatoria (scritta e vista in prova): legge `dati/versione.json`; l'installazione automatica dell'APK arriva con la fase 5.

**Fase 4: pannello admin**
15. Gestione siti, categorie, parole chiave, ultim'ora, messaggio di aggiornamento, statistiche.

**Fase 5: pubblicazione**
16. Creazione APK firmato con Capacitor e copia di sicurezza della chiave.
17. Pagina di download, istruzioni, informativa privacy.
18. Prova con pochi utenti (amici, famiglia), correzioni.
19. Uscita pubblica.

## 10. Linee guida per lo sviluppo

- Codice semplice e commentato in italiano.
- Cartelle chiare: `app/` (app), `raccoglitore/` (lettura notizie), `admin/` (pannello), `sito/` (pagina di download), `dati/` (JSON generati e `dati/config/` con le impostazioni), `docs/` (documenti), `.github/workflows/` (operazioni automatiche).
- Niente file inutili o doppioni.
- Ogni modifica ai file si accompagna all'aggiornamento di questo documento.
- Testi dell'app tutti in italiano, frasi brevi.
- Accessibilità: testo leggibile (anche grande), contrasti buoni, tasti grandi almeno 44 pixel.
- L'app deve funzionare anche con internet lento: mostra subito le ultime notizie già scaricate.

## 11. Siti di partenza

Sicuri (scelti da Simone):
- aprilianews.it
- ilcaffe.tv
- lavocediaprilia.it
- studio93.it

Aggiunti da Simone (giornali di provincia: si tengono solo le notizie su Aprilia). Gli indirizzi dei feed sono ipotesi, da verificare al primo giro:
- latinatu.it
- latinatoday.it (sezione Aprilia)
- latinaoggi.eu (sezione Aprilia)
- ilcorrieredilatina.it (sezione Aprilia)
- h24notizie.com (provincia di Latina)
- laspunta.it (sezione Aprilia)

Aggiunto da Simone il 15/12 (giornale di Aprilia che scrive anche di benessere, moda, economia, viaggi: si tengono solo le notizie su Aprilia, come per i siti di provincia):
- sferamagazine.it (Sfera Magazine, feed `https://www.sferamagazine.it/feed/`). Simone l'aveva scritto "sfermagazine.it": quel dominio non esiste, il giornale giusto è Sfera Magazine. Prima non arrivava nemmeno da Google Notizie. Il feed (WordPress, 10 notizie per volta) non ha la foto a parte: si prende la prima foto del testo, e se manca quella della pagina dell'articolo (og:image). Entrano le notizie con "Aprilia" nel titolo, nel sottotitolo o nell'indirizzo (le sezioni del sito per la città sono sotto `/aprilia/`, es. `/aprilia/cronaca/`, `/aprilia/politica/`); restano fuori quelle generali (IRPEF, Asl Latina, benessere...). Le categorie si assegnano con le regole di sempre (sezione del sito, indirizzo, parole). Il "[…]" che WordPress mette in fondo al riassunto ora si toglie dal sottotitolo (vale per tutti i siti, `rss.mjs`). **Controllo dopo il primo giro vero (15/12, 14:51):** feed letto, 10 notizie, tutte con foto e con categorie giuste, ma due problemi corretti subito: (1) il riassunto del feed inizia con il titolo e il motto del sito ("… News di Aprilia in tempo reale …"): si tolgono il titolo ripetuto (per tutti i siti, solo se dopo resta un testo vero di almeno 25 lettere) e il motto (campo `togliDalSottotitolo` della fonte in `siti.json`, funzione `pulisciSottotitolo` in `rss.mjs`). Il motto conteneva "Aprilia" e faceva entrare notizie che non parlano della città (es. "Asl Latina prima in Italia per la parità di genere"): ora restano fuori. (2) Alcune notizie hanno la codifica rotta ("paritÃ ", "Ã¨"): `riparaCodifica` in `rss.mjs` le rimette a posto ("parità", "è"), senza toccare i testi sani. Le due pulizie valgono anche per le notizie già in archivio, che si sistemano al giro successivo. In Politica è stata aggiunta la parola forte "europa verde" (il comunicato di Europa Verde sui fondi del Viminale finiva in Economia). Prova automatica con un feed che imita quello vero: `raccoglitore/test/fixture/sferamagazine.xml`, in `raccoglitore/test/raccoglitore.test.mjs`.

Aggiunti il 15/12 su richiesta di Simone ("tra i siti che parlano di Aprilia c'è anche mondoreale.it... se trovi altri siti aggiungi anche quelli"). Sono giornali della provincia di Latina e del litorale: si tengono solo le notizie su Aprilia (`soloAprilia: true`, `ambito: "provincia"`, stesso filtro rigoroso del luogo di 5.9). Scelti tra quelli arrivati da Google Notizie e dal controllo mensile (`dati/suggerimenti-siti.json`, da cui sono stati tolti), controllando a mano che il feed funzioni e che `robots.txt` non lo vieti:
- mondoreale.it (Mondoreale, feed `/feed/`; 9 notizie su Aprilia in un mese). I titoli iniziano con il luogo o l'argomento in maiuscolo e una barra ("APRILIA | Deposito di esplosivi...", "LATINA | ...", "RUNNING | ..."): ora il raccoglitore li trasforma in "Aprilia, Deposito di esplosivi..." (così il filtro del luogo riconosce "Latina, ..." come altro comune) e toglie l'argomento ("RUNNING | Runforever Aprilia..." diventa "Runforever Aprilia..."). Funzione `pulisciPrefissoTitolo` in `raccoglitore/src/testo.mjs`, vale per tutti i siti letti direttamente.
- latinanews.eu (LatinaNews, feed `/feed/`; 17 notizie su Aprilia in un mese, la testata più presente su Google Notizie).
- latinacorriere.it (Latina Corriere, feed `/feed/`; 3 notizie).
- laprovincialatina.it (La Provincia di Latina, feed `/feed/`; 3 notizie).
- ilclandestinogiornale.radioroma.it (Il Clandestino Giornale, Anzio e Nettuno, feed `/feed/`; scrive spesso anche di Aprilia).
- telegolfo.com (Telegolfo, sud pontino e Frosinone, feed `/feed/`; 5 notizie su Aprilia in un mese).
Nessuno di questi feed ha la foto a parte: si prende la prima foto del testo se c'è, altrimenti quella della pagina dell'articolo (og:image, vedi 5.9 "Foto delle notizie"). Categorie con le regole di sempre (sezioni del feed come "Cronaca", "Politica", parole del titolo). Da ora Google Notizie non porta più queste testate (le leggiamo direttamente, con foto e sottotitolo). Non aggiunti: latinaquotidiano.it ed etrurianews.it (nessun feed), teleuniverso.it e fattoalatina.it (quasi solo altri comuni, 2 notizie su Aprilia in un mese: restano tra i suggerimenti), rainews.it (nazionale). Prove automatiche in `raccoglitore/test/fonti-nuove.test.mjs`.

**Come si scelgono le fonti (risposta a Simone, 15/12).** Il raccoglitore non va "alla cieca" nel web: a ogni giro (ogni 15 minuti) legge solo i siti scritti in `dati/config/siti.json`, più 5 ricerche su Google Notizie per trovare articoli di altre testate (sezione 5.9). Il 1° di ogni mese controlla quali testate nuove hanno parlato di Aprilia e le propone (5.10): entrano solo se l'admin le approva.

Per i siti di provincia si leggono solo le notizie con "Aprilia" nel titolo o nella sezione dedicata.
La presenza e l'indirizzo dei feed RSS di ogni sito si verifica nel primo giro del raccoglitore (da qui non è stato possibile provarli). Altri siti si aggiungono dal pannello admin.

## 12. Documenti collegati

- **Stili dell'app e Impostazioni semplificate** (15 dicembre, versione 0.1.28), cartella `app-prove/stili/` nella cartella del progetto: `confronto-stili.png` (la Home in tutti e 10 gli stili, scura e chiara) e `impostazioni-nuove.png` (le Impostazioni nuove, scure e chiare). Schermate fatte dall'app vera.
- **Controllo delle foto del 15 dicembre**: `app-prove/foto/controllo-15-dicembre.md` nella cartella del progetto (per ogni fonte: notizie con e senza foto, foto che si caricano, pesi, perché mancano, risultati delle correzioni). Si rifà quando si vuole con lo strumento `raccoglitore/strumenti/controlla-foto.mjs` o su GitHub Actions → Controlla foto.
- **Controllo delle categorie del 15 dicembre**: `app-prove/categorie/controllo-15-dicembre.md` nella cartella del progetto (caso Antonino, categorie corrette, doppioni, Top prima e dopo).
- **Controllo delle categorie del 15 dicembre pomeriggio**: `app-prove/categorie/controllo-15-dicembre-benessere.md` nella cartella del progetto (caso dei chili in eccesso, notizie in Cronaca per difetto o per un nome di città, categorie ancora deboli).
- **Proposte per la nuova icona** (14 dicembre), cartella `app-prove/icone/`. Primo giro in `1-proposte/`: `confronto-icone.png` le mette affiancate all'icona attuale, in grande (forma iPhone con angoli arrotondati e forma tonda Android) e in piccolo come sulla schermata del telefono, su sfondo scuro e chiaro. Ogni proposta ha anche un PNG quadrato 512×512 a sfondo pieno, adatto anche come icona adattiva Android (il disegno sta nella zona centrale sicura). Proposte: 1 Live (A con etichetta lime "LIVE", come il logo), 2 Spilla (segnaposto mappa lime con la A), 3 Giornale (foglio di notizie con testata lime), 4 Segnale (sfondo lime, A blu notte e onde di diretta), 5 Fumetto (nuvoletta bianca con la A su blu sfumato), 6 Monogramma (A bianca e L lime). Colori presi dall'app (blu notte #0E1A33/#16264A, lime #C6F432, rosso #FF5A4E), carattere Manrope. Secondo giro in `2-live-azzurro-arancione/` (Simone sceglie la 1 Live, ma con azzurro e arancione): `confronto-icone.png` con la Live di prima e 5 varianti, ognuna anche come PNG 512×512: 1 Cielo (sfondo azzurro, A bianca, LIVE arancione), 2 Tramonto (sfondo arancione, LIVE azzurro scuro), 3 Notte (blu notte, A azzurra, LIVE arancione), 4 Sfumato (azzurro sfumato, LIVE arancione), 5 Chiara (sfondo bianco, A azzurra, LIVE arancione). Colori: azzurro #1E9BE6, arancione #FF8A1F. Simone sceglie la 1 Cielo. Terzo giro in `3-cielo-simboli-aprilia/`: `confronto-icone.png` con Cielo e 4 proposte con i simboli della città, sagome bianche disegnate a mano (stilizzate, non copiate da foto: da controllare con Simone o con una sua foto): 1 Chiesa (facciata con portale ad arco e campanile con la croce), 2 San Michele (arcangelo con ali e spada alzata, drago ai piedi), 3 A e campanile (la A bianca con chiesa e campanile azzurro chiaro dietro), 4 Piazza (statua azzurro chiaro davanti a chiesa e campanile). Tutte con l'etichetta LIVE arancione. Simone sceglie la 4 Piazza, da rendere più chiara. Quarto giro in `4-piazza-aprilia-notizie/`: `confronto-icone.png` con la Piazza e 4 versioni, ognuna anche come PNG 512×512: 1 Nome (piazza piccola, scritta APRILIA e LIVE sotto, come il nome dell'app), 2 Giornale (foglio bianco con testata arancione APRILIA, la piazza e le righe dei titoli), 3 Fumetto (piazza dentro una nuvoletta bianca, LIVE arancione), 4 Notizie (piazza con due righe di titoli ed etichetta APRILIA). Simone sceglie la 1 Nome, con in più il giornale. Quinto giro in `5-nome-giornale/`: `confronto-icone.png` con la Nome e 3 versioni, ognuna anche come PNG 512×512: 1 Foglio (piazza, APRILIA e LIVE su un foglio bianco con l'angolo piegato), 2 Prima pagina (piccolo foglio con piazza e righe dei titoli, APRILIA e LIVE sotto in bianco e arancione), 3 Testata (foglio bianco con APRILIA LIVE come testata in alto, sotto piazza e righe dei titoli). **Scelta finale: 1 Foglio** (`5-nome-giornale/01-foglio.png`). File dell'app rifatti nella versione 0.1.22: `icona.svg` (scritte trasformate in tracciati, così non serve il font), `icona-192.png` e `icona-512.png` con angoli arrotondati, `icona-maskable-512.png` per Android con il disegno ridotto all'80% dentro la zona sicura, `apple-touch-icon.png` 180×180 a sfondo pieno per iPhone. Da fare con l'APK (fase 5): usare la stessa icona come icona adattiva Android (sfondo azzurro + disegno al centro).
- **Proposte per la coppa accanto a Top** (15 dicembre), cartella `app-prove/coppa-top/`. `confronto-coppa.png` mostra la barra delle schede di oggi e 5 proposte, su tema scuro e chiaro, con la scheda Top aperta e con un'altra scheda aperta: 1 Emoji 🏆 (cambia aspetto da telefono a telefono), 2 Coppa a linee (disegnata come le altre icone dell'app, prende il colore del testo), 3 Coppa d'oro (piena, oro #FFC83D, uguale su tutti i telefoni), 4 Top + coppa dopo (coppa d'oro piccola dopo la scritta), 5 Medaglia d'oro (coppa dentro un tondino dorato). Ogni proposta ha anche la schermata intera (`01-emoji.png` … `05-medaglia.png`, tema scuro). **Scelta di Simone: 1 Emoji**, nell'app dalla versione 0.1.27 (la 0.1.26 è lo scorrimento delle schede).

- **Proposte grafiche e nomi** (pagina visiva): https://claude.ai/artifact/F8Aeh4wiHe7T2RTdXR6qU2
  - Stile A · Giornale: carta chiara, titoli con grazie, rosso.
  - Stile B · Schede moderne: schede bianche arrotondate, foto grandi, blu (vicino a Google News).
  - Stile C · Notte: fondo scuro, verde lime, elenco numerato.
  - Ogni stile mostra 4 schermate: homepage, lista di una categoria, articolo aperto, finestra di aggiornamento.
  - Secondo giro (Simone preferisce gli stili moderni B e C e il nome "Aprilia Live News"): nuovi stili D · Blu notte, E · Riquadri, F · Colori per categoria (ognuno con modalità chiara e scura) e 6 varianti del nome intorno ad "Aprilia Live News".
  - Nomi proposti nel primo giro: Aprilia Oggi, Tutta Aprilia, Aprilia Live, Aprilia in Tasca, Aprilia Flash (ognuno con logo d'esempio). Scartato "Aprilia News" perché esiste già aprilianews.it.
