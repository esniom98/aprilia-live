# Aprilia Live diventa un'app multifunzione

> Piano del 21 dicembre 2026 (richiesta di Simone: "renderla un'app multifunzione vera e propria, con un menù iniziale a schede"). Aggiornato lo stesso giorno: Simone sceglie la bozza C senza notizie in evidenza e con un "Oggi ad Aprilia" più ricco (sezione 2 bis), consiglio su da dove partire (sezione 5 bis), necrologi (3.3).
> Stato (21/12, ore 18:30): **menù iniziale e schede Notizie, Meteo, Farmacie, Rifiuti, Necrologi e Numeri utili costruite, versione 0.8.0** (le altre si aggiungono quando esistono). Bus e le altre idee restano da fare; Numeri utili costruiti (3.4). Dettagli in `docs/PROGETTO.md`, sezione 13; schermate in `app-prove/menu-iniziale/versione-0.2.0/`.
> Proposta del 21/12: **riquadro della farmacia di turno** nella pagina Farmacie, 3 bozze in `app-prove/farmacie/riquadro-turno/`, **scelta A, costruita nella 0.9.3** e corretta il 22/12 nella 0.11.1: sempre una sola riga sotto, il prossimo cambio (dettagli in `docs/PROGETTO.md`, sezione 5.11).
> Proposta del 23/12: **menù più moderno**, a Simone piacciono soprattutto Cielo e colori e Riquadri con foto; scelti i **Simboli grandi**; pubblicata la versione 0.16.0 (in fondo al documento). Nessun cambio all'app.
> Proposta del 23/12: **sezione Elezioni comunali 2027**, bozze colorate in `app-prove/elezioni/` candidati con foto in `candidati/` e ultime bozze in `colori-titoli/`, da scegliere (sezione 3.5). Nessun cambio all'app.
> 23/12: **scheda Necrologi rifatta nella 0.14.0** ("Ci hanno lasciato di recente" e funerali per giorno, scelte di Simone): sezione 3.3, `app-prove/necrologi/versione-0.14.0/`; unita e pubblicata.
> 23/12 sera: **scheda Trasporti, versione 0.17.0** (bus urbani, Cotral e treni, mini mappa; scelta di Simone "Passi con mini mappa"; approvata): fine della sezione 3.2, schermate in `app-prove/trasporti/versione-0.17.0/`. Poi 0.18.0 (itinerari più chiari, approvata) e 0.19.0 (apertura con la mappa e posti utili, approvata).
>
> 23/12: **scheda Bus rifatta nella 0.13.0**, una domanda alla volta (scelta di Simone), con viaggi a piedi e con un cambio, e pagina Orari: sezione 3.2, `app-prove/bus/versione-0.13.0/`; da approvare.
>
> 21/12 sera: **scheda Bus rifatta nella 0.11.0** ("Dove vuoi andare?", scelta di Simone, più la linea disegnata come percorso; sezione 3.2, schermate in `app-prove/bus/versione-0.11.0/`; da approvare). Prima: **scheda Bus costruita nella 0.10.0** (scelta di Simone A + B: La mia fermata e Linee e orari, card nel menù, orari letti in automatico dal GTFS di Astral; sezione 3.2, schermate in `app-prove/bus/versione-0.10.0/`; approvata e unita il 21/12, PR 104). Prima, proposta del 21/12 sera: **trasporto pubblico (bus)**: i dati ci sono (GTFS pubblico di Astral per le linee AP, GTFS Cotral), 3 funzioni proposte (A La mia fermata, B Linee e orari, C Stazione e treni) e card nel menù, bozze in `app-prove/bus/`, consigliate A + B poi C (sezione 3.2), da scegliere.
> Proposta del 21/12: **barra in basso e menù**, 3 bozze in `app-prove/barra-navigazione/`, consigliata A (sezione 1 bis), da scegliere.
> Collegato a: `docs/PROGETTO.md`, sezione 13. Bozze grafiche: `app-prove/menu-iniziale/` nella cartella del progetto.

## 1. Il menù iniziale a schede: come si inserisce nell'app di oggi

**Com'è oggi.** L'app si apre sulle notizie (Top). Sotto il titolo c'è la riga con il tasto Meteo e il tasto Farmacie, che aprono le loro pagine (`vistaOggi` e `vistaFarmacie`). In basso la barra Home, Cerca, Salvate, Impostazioni. Le pagine si cambiano in `app/js/main.js` con `ctx.vista` (`home`, `cerca`, `salvate`, `impostazioni`, `oggi`, `farmacie`).

**Come diventa.**
1. **Nuova pagina `menu`** (`app/js/viste-menu.js`): è la prima pagina che si vede aprendo l'app e quella del tasto **Home** in basso. Mostra le schede delle sezioni.
2. **Le notizie diventano una sezione** (`ctx.vista = 'notizie'`, la `vistaHome` di oggi con un altro nome). In alto la freccia ‹ per tornare al menù, come già nelle Farmacie e nel Meteo. Ultim'ora, schede delle categorie e "tira per aggiornare" restano solo qui.
3. **La riga Meteo + Farmacie sotto il titolo sparisce**: il menù fa già quel lavoro.
4. **Ogni scheda mostra un'informazione viva**, presa dai dati che l'app ha già: gradi e cielo (`meteo.json`), farmacia di turno (`turno.json`), quante notizie nuove (`notizie.json`). Le sezioni nuove avranno i loro file in `dati/` (`rifiuti.json`, `bus.json`, `necrologi.json`, `numeri.json`). Se un dato manca o è vecchio la scheda mostra solo il titolo (stessa regola del meteo: mai un dato sbagliato).
5. **Tasto Indietro del telefono**: da una sezione torna al menù; dal menù esce dall'app (oggi esce dalle notizie). Collegamenti diretti: `#notizie`, `#meteo`, `#farmacie`, `#rifiuti`, `#bus`...
6. **"Scegli e ordina le schede"** in fondo al menù e nelle Impostazioni: ognuno nasconde le schede che non usa e le mette in ordine (salvato sul telefono, `memoria.js`). Nelle Impostazioni anche **"Apri l'app su: Menù / Notizie"**, per chi vuole le notizie subito.
7. **Una sezione nuova compare nel menù solo quando è pronta e controllata.** Per qualche settimana porta l'etichetta NUOVO.
8. Testo grande, tasti grandi, contrasto alto e lettore di schermo valgono anche nel menù (frasi complete: "Farmacie. Di turno oggi: Farmacia Asole").
9. Versione dell'app: **0.2.0** (cambio grande). Nessun cambio al raccoglitore delle notizie.

## 1 bis. Barra in basso e menù (21/12, richiesta di Simone): scelta la bozza A, costruita nella 0.9.0

> **Dalla 0.25.0 (28/12, richiesta di Simone: "Menù B")** la barra è **uguale in tutta l'app**: Home · tre sezioni scelte (di base Notizie, Farmacie, Rifiuti) · Sezioni. Gli "strumenti della scheda" non ci sono più: le viste di Trasporti, Carburanti ed Elezioni sono linguette in alto nella pagina, e nei Necrologi c'è il tasto "Cerca un nome". Quanto scritto sotto sugli strumenti è storia.

Richiesta di Simone: "migliorare il menù in basso (quello della navigazione) mentre si è nelle varie schede, compreso il menù dell'app: attualmente non è molto funzionale". **Simone sceglie la bozza A e chiede di non far sovrapporre la pagina alla barra mentre si tira giù per aggiornare (versione 0.9.0).** Schermate in `app-prove/barra-navigazione/` (scuro, chiaro, testo molto grande; `confronto.png` mette la pagina Farmacie di oggi accanto alle 3 bozze).

**Com'è oggi (`app-prove/barra-navigazione/com-e-ora/`).** La barra ha 4 tasti, Home, Cerca, Salvate, Impostazioni, uguali in tutte le pagine (`index.html`, `.barra`; accensione in `main.js`).
1. **Cerca e Salvate valgono solo per le notizie**: da Farmacie, Rifiuti o Numeri utili il tasto Cerca porta a "Cerca nelle notizie", e ogni sezione ha già la sua casella di ricerca in alto. Due tasti su quattro non servono a chi non è nelle notizie.
2. **Non si capisce dove si è**: in tutte le sezioni è acceso Home, anche nelle Notizie.
3. **Per passare da una sezione all'altra** (es. da Farmacie a Rifiuti) bisogna tornare al menù: due tocchi e una pagina in mezzo.
4. **Tre modi per la stessa cosa**: la freccia ‹, il logo e il tasto Home riportano tutti al menù.
5. **Impostazioni** occupa un posto fisso anche se si usa di rado; i simboli sono piccoli e grigi e il tasto acceso si riconosce solo dal colore della scritta.
6. Nel **menù** le Impostazioni si raggiungono solo dalla barra.

**Bozza A, "Sezioni e Altro" (consigliata, `A-sezioni-e-altro/`).** Cinque tasti: **Home · Notizie · Meteo · Rifiuti · Altro**. Ogni tasto ha il simbolo e il colore della sua card del menù (blu, giallo, viola) e quello acceso ha una pastiglia colorata dietro il simbolo, così si vede subito dove si è. **Altro** apre un foglio dal basso con le 6 sezioni a tessere colorate (Notizie, Meteo, Farmacie, Rifiuti, Necrologi, Numeri utili) e tre righe: Cerca nelle notizie, Notizie salvate, Impostazioni. Quando si è in una sezione di "Altro" (es. Farmacie) il quinto tasto prende il nome e il simbolo di quella sezione. **Cerca e Salvate delle notizie passano nella testata delle Notizie** (lente e segnalibro in alto a destra); **Impostazioni** con il simbolo in alto a destra nel menù (con il testo molto grande al posto della data). I tre tasti in mezzo si potranno scegliere in Impostazioni ("Barra in basso"), di base Notizie, Meteo, Rifiuti, le sezioni che si guardano ogni giorno. Scritte dei tasti fino a 15 punti con il testo molto grande: tutte le parole entrano.
- Pro: un tocco per le sezioni di ogni giorno, si vede dove si è, colori uguali al menù, tutte le sezioni a due tocchi, posto per le sezioni future (Bus, Eventi) dentro Altro. Contro: Farmacie e Numeri utili a due tocchi (a meno di sceglierle nella barra); Cerca e Salvate si spostano in alto nelle Notizie.

**Bozza B, "Sezioni e Cerca ovunque" (`B-sezioni-e-cerca-ovunque/`).** Quattro tasti: **Home · Sezioni · Cerca · Salvate**. Sezioni apre lo stesso foglio di A (con Impostazioni in fondo). **Cerca diventa una ricerca in tutta l'app**: una parola trova numeri utili, farmacie, necrologi e notizie, divisi per gruppo con il colore della sezione e i filtri Tutto / Notizie / Farmacie / Numeri / Necrologi (nella bozza: "polizia" trova la Polizia Locale e una notizia, con i dati veri). Pro: barra quasi uguale a oggi, ricerca molto utile. Contro: ogni cambio di sezione costa due tocchi; il tasto Sezioni acceso non dice in quale sezione si è; la ricerca in tutta l'app è il lavoro più lungo.

**Bozza C, "Barra della sezione" (`C-barra-della-sezione/`).** Home sempre a sinistra e, accanto, gli strumenti della pagina in cui si è: Notizie = In primo piano, Cerca, Salvate; Farmacie = Di turno, Vicino a me, Cerca; Rifiuti = Calendario, Zona, Cosa butto?; Meteo = Ore, Giorni, Allerte. Pro: tasti sempre utili per la pagina. Contro: la barra cambia a ogni pagina e confonde chi è meno pratico; per cambiare sezione si torna sempre al menù; alcuni tasti ripetono quelli già in alto nella pagina.

**Consiglio: A.** Risolve tutti e sei i punti, è il modo più usato dalle app di servizi (tasti fissi con le sezioni principali + "Altro") e tiene insieme menù e barra con gli stessi colori. Dalla B si può aggiungere più avanti la **ricerca in tutta l'app**, come prima riga del foglio Altro. Cosa cambia quando Simone sceglie: `index.html` (tasti della barra), `main.js` (tasto acceso per sezione, foglio Altro che si chiude anche con Indietro), `viste.js` (lente e segnalibro nella testata delle Notizie, scelta dei tasti nelle Impostazioni), `stile.css` (pastiglia colorata con `--c-<sezione>`), `memoria.js` (tasti scelti). Le bozze sono disegnate sopra l'app vera (stessi dati e stili), quindi sono fedeli.

### Pannello "Sezioni" più bello (1 gennaio 2027, versione 0.45.0, approvata l'1/1, PR 191)

Richiesta di Simone: via il 112, "Cerca nelle notizie" e "Notizie salvate"; "Condividi l'app" più visibile; pannello più accattivante. Schermate in `app-prove/pannello-sezioni/` (`confronto.png`, scuro e chiaro; `com-e-ora.png`).

- **Cosa resta raggiungibile:** Cerca e Salvate sono in alto a destra nella pagina Notizie; il 112 è in cima a Numeri utili (un tocco in più di prima). Le Impostazioni si aprono **solo** da questo pannello: restano, come tasto in alto a destra.
- **1 · Oggetti realistici** (**scelta**): due colonne con gli oggetti 3D delle anteprime dei link, fascia arancione "Condividi l'app" in fondo. Le immagini vanno ritagliate e alleggerite; manca l'oggetto per le Elezioni. Con il testo molto grande alcuni nomi toccano l'oggetto: da sistemare nello sviluppo.
- **2 · Con i dati di oggi**: ogni scheda ha una riga viva (farmacia di turno, raccolta, prezzo); il codice da inquadrare è già nel pannello. Ripete in parte il menù; con il testo molto grande bisogna scorrere.
- **3 · Tutto a colori**: tre colonne, "Condividi l'app" riempie il nono posto. La più bassa e leggera; quando si accendono le Elezioni il nono posto si perde.

**Scelta di Simone: la 1, "ma più compatta e le impostazioni con il simbolo dell'ingranaggio".** Costruita nella 0.45.0 (`viste-barra.js` `apriAltro`, stili `.sez-*`), schermate in `app-prove/pannello-sezioni/versione-0.45.0/`:
- schede alte 58 punti (nella proposta 92): nome a sinistra, oggetto a destra; il pannello scende da 570 a 415 punti e non si scorre;
- oggetti in `app/icone/sezioni/` (8 immagini, circa 37 KB in tutto, in copia anche senza rete), ritagliati con `app-prove/pannello-sezioni/sorgenti/ritaglia.py`; il colore di ogni scheda è quello del bordo dell'immagine;
- testo grande: schede un po' più alte; testo molto grande: una colonna sola. Sezione aperta: contorno del colore dell'app;
- con le Elezioni accese le schede sono nove: l'ultima prende tutta la riga, con il simbolo dell'urna;
- "Condividi l'app" apre il pannello di sempre, con il codice e "Manda a qualcuno".

**Ritocchi (1/1): scelta la 2, "Condividi bianco, Impostazioni azzurro".** Simone: "il colore del pulsante condividi no. Impostazioni deve essere ben visibile". Tre versioni in `app-prove/pannello-sezioni/condividi-e-impostazioni/`: 1 affiancati in fondo, Condividi nel colore dell'app e Impostazioni bianco; 2 Condividi bianco in fondo, Impostazioni in alto nel colore principale dello stile (azzurro in Cielo, lime in Aprilia Live scuro); 3 due fasce larghe una sotto l'altra.

## 2. Tre bozze grafiche (cartella `app-prove/menu-iniziale/`)

`confronto.png` le mette affiancate, scure sopra e chiare sotto. Dati di esempio.

| Bozza | Com'è | Pro | Contro |
|---|---|---|---|
| **A · Griglia di schede** (`A-griglia-*.png`) | Scheda larga Notizie in alto, poi riquadri 2 per riga con icona, nome e informazione viva | Molto chiara, tante informazioni a colpo d'occhio, stile vicino all'app di oggi | Con molte sezioni serve scorrere |
| **B · Elenco grande** (`B-elenco-*.png`) | Meteo grande colorato in alto, poi una riga larga per sezione con freccia › | La più facile per chi vede poco o usa testo grande; si allunga bene con nuove sezioni | Meno "da app moderna", una sola informazione per riga |
| **C · Icone + notizie** (`C-icone-e-notizie-*.png`) | 8 icone tonde come sul telefono, riquadro "Oggi ad Aprilia", sotto le 3 notizie in evidenza | Le notizie restano subito visibili; tutte le sezioni in un colpo | Più piena; le icone da sole dicono meno delle schede |

## 2 bis. Scelta di Simone: bozza C, con "Oggi ad Aprilia" più ricco (21/12)

Simone: "La C mi piace, senza le notizie in evidenza e mettendo più cose in Oggi ad Aprilia. Rimani fedele alla sobrietà dell'app", e "approfondisci di più ogni scheda". Cinque soluzioni in `app-prove/menu-iniziale/bozza-C-oggi/` (`confronto.png`, scure sopra e chiare sotto; dati di esempio). In tutte le icone sono **sobrie**: riquadro del colore delle schede e colore solo nel simbolo (prima erano quadrati pieni colorati).
- **C1 · Elenco a righe**: 8 icone, sotto "Oggi ad Aprilia" con 7 righe (meteo, allerte, farmacia di turno, rifiuti di stasera, bus dalla tua fermata, oggi in città, notizie nuove), ognuna con freccia › verso la sezione. Anche con testo grande (`C1-elenco-testo-grande.png`).
- **C2 · Riquadri**: le stesse informazioni in 6 riquadri, 2 per riga, con un valore grande ("Asole", "10:42").
- **C3 · Adesso, stasera, domani**: le informazioni messe in ordine di tempo.
- **C4 · Oggi in alto**: "Oggi ad Aprilia" per primo, le icone piccole in una riga sotto.
- **C5 · Schede approfondite** (la più vicina a "approfondisci ogni scheda"): sotto le icone una scheda per servizio, da scorrere: meteo con le prossime ore, farmacia di turno con Chiama / Mappa / Tutte, rifiuti di stasera con i prossimi giorni e i cambi per le feste, prossime 4 corse del bus, appuntamenti di oggi, notizie nuove per sezione, numeri utili con tasto chiama. Anche con testo grande. Ogni scheda si può nascondere.

## 2 ter. Scelta di Simone: C1, senza bus per ora (21/12, ore 9)

Simone sceglie **C1 · Elenco a righe**. **I bus urbani si tolgono per ora** (troppo complessi, poche linee): niente riga Bus in "Oggi ad Aprilia", niente sezione Bus nel menù; la sezione 3.2 resta come idea per più avanti. Le righe di C1 per la prima versione sono quindi: Meteo, Allerte (solo con dati veri), Farmacia di turno, Rifiuti di stasera, Oggi in città (solo con dati veri), Notizie nuove. Risposte di Simone (21/12): allerte e "Oggi in città" nascoste finché non hanno dati veri; l'app si apre sul menù (cambiabile dalle Impostazioni); zona dei rifiuti: zona diretta oppure via (vedi 3.1); numeri utili da approfondire (3.4).

## 3. Nuove sezioni

### 3.1 Raccolta differenziata (rifiuti)

> **Dalla 0.27.0 (28/12):** la pagina ha due linguette, **Calendario** (Oggi, Domani e i prossimi giorni; il "Domani in grande" della 0.27.0 è stato tolto nella 0.27.1 perché confondeva) e **Cosa butto?** (ricerca sugli oggetti di `dati/cosa-butto.json`, "Si cercano spesso", Ecocentro con aperto/chiuso). Indietro dalla seconda torna al calendario. L'orario ufficiale per esporre i sacchi non l'abbiamo trovato, quindi l'app non lo scrive. Da valutare più avanti: promemoria nel calendario del telefono.

> **Dalla 0.55.0 (2/1, richiesta di Simone: la zona era "troppo piccola"):** Oggi e Domani stanno in un solo riquadro che ha per titolo la zona in grande ("Zona 4", con le località e il tasto Cambia) su una **fascia viola tenue**. Il riquadro del PDF si chiama **"Calendario Zona 4"** (prima "Calendario del mese"), anche su computer, e l'anteprima ha per titolo "Zona 4 · gennaio 2027"; il file scaricato aveva già la zona nel nome.
> - Proposte viste: A fascia viola con il numero, B tasti da 1 a 6, C tutto in un riquadro (scelta, ma "un po' troppo"); poi C più leggera con fascia tenue (**scelta**) o solo con il titolo grande. Schermate in `app-prove/rifiuti/zona-evidente-02-01/`.

> **Dalla 0.39.0 (31/12, richiesta di Simone: "una cosa simile" alle farmacie):** riquadro **Calendario del mese** (dalla 0.55.0 "Calendario Zona 4") sotto Oggi e Domani, con un tasto per mese. Apre l'anteprima a tutto schermo per la zona scelta (una riga per giorno, con il colore del rifiuto, le feste e i giorni cambiati) e da lì si scarica il **PDF**: un foglio A4 a elenco, una riga per giorno con colore e simbolo del rifiuto, zona e località in alto, codice da inquadrare e numero verde. Su computer i tasti del PDF sono sotto il calendario.
> - Codice: `app/js/pdf-rifiuti.js` (foglio, mesi da proporre, nome del file), `apriMese` in `viste-rifiuti.js`; anteprima e scaricamento sono quelli delle farmacie (`anteprima.js`, `consegna.js`). Per l'app Android `sito/genera.mjs` prepara i fogli di tutte le zone in `/pdf`.
> - Si propongono questo mese e il prossimo, **solo se di quel mese si conoscono tutti i giorni**. Per questo il raccoglitore ora tiene tutto il mese in corso, non solo gli ultimi 14 giorni.
> - Proposte del foglio (A calendario a colori, B elenco: **Simone sceglie B**) in `app-prove/rifiuti/pdf-mese-31-12/`.

**Cosa c'è (controllato il 21/12/2026 su [progettoambientespa.it/zone](https://www.progettoambientespa.it/zone/)).** Il servizio è di Progetto Ambiente. Aprilia ha **6 zone**:
- Zona 1: Bellavista, Campoleone, Casalazzara, Colli del Sole, Poggio, Sassi Rossi, Torre Bruna, Tre Colli, Tufello, Vallelata, via Apriliana.
- Zona 2: Acqua Solfa, Campo del Fico, Casello 45, Fossignano, La Cogna, Pontoni, Salzare, Valle Carniera, via Riserva Nuova.
- Zona 3: Agip, Campo di Carne, Cinque Archi, Le Ferriere, Montarelli, Pantanelle, Selciatella, via dei Giardini.
- Zona 4: Campoverde, Carano, Colli del Cavaliere, Frassineto, Gattone, Guardapasso, Isole, Spaccasassi, Torre del Padiglione.
- Zone 5 e 6: centro urbano (porta a porta). L'elenco delle vie di ogni zona è nel menù "Seleziona la tua via" del sito.
- Calendari: un PDF per zona, validi dal 1/9/2026 a fine febbraio 2027 (poi ne escono di nuovi), con cambi nei giorni di festa.
- Eco sportello in piazza dei Bersaglieri (lun-ven 8:30-13:30, mar e gio anche 15:00-17:30; serve la tessera sanitaria), EcoGlossario "dove lo butto", app ufficiale Junker, raccolta in più per le persone stomizzate.

**Dati che servono.** (1) Elenco vie → zona. (2) Per ogni zona e giorno: cosa si espone e in che fascia oraria. (3) Eccezioni dei giorni di festa. (4) Eco sportello e centri di raccolta.

**Come si sceglie la zona.** La prima volta l'app chiede "Dove abiti?": si scrive la via (con suggerimenti mentre si scrive) oppure si tocca la propria località (Campoverde, Campoleone...). L'app ricorda la zona sul telefono e la si cambia quando si vuole. **Niente GPS obbligatorio** (la posizione non serve e non esce dal telefono).

**Cosa mostra.** "Stasera esponi: Plastica e metalli" (e domani mattina), la settimana con i colori dei bidoni, l'eco sportello con orari e tasto chiama, sempre il link al PDF ufficiale e la scritta "Calendario valido fino al ...". Più avanti: promemoria la sera (serve l'APK per le notifiche) e la ricerca "Dove lo butto?".

**Novità importante (controllo del 21/12 sul calendario della Zona 4).** Il PDF è **testo leggibile, giorno per giorno**: una riga per data con i codici (PM plastica e metalli, V vetro, O organico, C carta, SR secco residuo, P pannolini su richiesta, "- -" nessuna raccolta), con già dentro i cambi per le feste (es. Zona 4: mercoledì 23/12 secco al posto del vetro, 25/12 e 1/1 nessuna raccolta). Gli orari non ci sono. Settimana tipo della Zona 4: lun organico, mar plastica e metalli, mer vetro, gio secco, ven organico, sab carta, dom niente. Quindi un piccolo programma può **leggere i 6 PDF da solo** e scrivere `rifiuti.json`, con prove che controllano ogni data; quando escono i calendari nuovi (marzo 2027) basta rilanciarlo.

**Scelta della zona (decisione di Simone, 21/12: niente richieste a nessuno, niente elenco vie).** L'utente **sceglie la sua zona a mano**, una volta sola; la zona resta solo sul telefono e si cambia con "Cambia". Due proposte grafiche (cartella `app-prove/rifiuti/`): **Z1** elenco delle 6 zone con le località di ognuna, **Z2** ricerca della località con la zona accanto e i tasti delle 6 zone. Le località vengono dalla pagina pubblica delle zone ([progettoambientespa.it/zone](https://www.progettoambientespa.it/zone/)); per il centro (zone 5 e 6) c'è solo "centro urbano". Non c'è la ricerca per via: nessun elenco di vie nell'app, e quello letto il 21/12 per capire se era possibile è stato cancellato. **Trovato nei calendari:** le zone 1 e 2, 3 e 4, 5 e 6 hanno **giorni identici** in tutto il semestre, quindi chi sbaglia nella coppia vede comunque i giorni giusti (la scheda lo dice a chi non è sicuro).

**Corretto nella 0.19.2 (24/12, approvata e unita):** nell'elenco delle zone i riquadri si schiacciavano e i nomi delle località uscivano dai bordi; ora ogni riquadro è alto quanto il suo testo.

**Scelta di Simone (21/12): calendario A (oggi, domani e la settimana) e zona Z1 (elenco delle 6 zone).** Versione con colori e simboli migliorati in `app-prove/rifiuti/confronto.png` (le altre proposte B mese, C per rifiuto e Z2 per località sono in `app-prove/rifiuti/proposte-1/`).
- **Colori e simboli** (tessere piene, riconoscibili anche da lontano, con il nome sempre scritto accanto): **Organico** marrone con mela; **Carta e cartone** blu con foglio; **Plastica e metalli** giallo con bottiglia; **Vetro** verde con barattolo; **Secco residuo** grigio con bidone; **Nessuna raccolta** cerchio barrato, tenue. Sono i colori che gli italiani associano ai bidoni, così si capiscono senza leggere. Legenda "Cosa significano i colori" in fondo alla scheda.
- **Testi più semplici** (non sappiamo l'orario di ritiro, quindi niente "esponi stasera"): due riquadri grandi **"OGGI, lunedì 21: Organico"** e **"DOMANI, martedì 22: Plastica e metalli"**, poi "I prossimi giorni" (8 giorni, il giorno cambiato per le feste ha il segno FESTE), un avviso per i giorni senza raccolta, eco sportello, link al PDF ufficiale. Nel menù la riga dice **"Rifiuti · Zona 4: Oggi Organico · domani Plastica e metalli"**. Quando sapremo come funziona l'esposizione (sera prima o mattina), si può aggiungere una riga di consiglio.

**Come si caricano i dati (fatto il 21/12, nessuna manutenzione).** Un programma (`raccoglitore/src/rifiuti.mjs`) gira da solo dentro il giro delle notizie: ogni giorno guarda la pagina delle zone di Progetto Ambiente, ritrova i link ai 6 PDF (anche quelli nuovi, quando ne escono), li legge e controlla ogni riga. Se è tutto giusto scrive `dati/rifiuti.json`; se qualcosa non torna **non cambia nulla** per quella zona e scrive l'errore. L'app legge il file come il meteo. **Cosa succede nei casi strani:** il PDF cambia forma → restano i giorni vecchi finché durano, poi la scheda si nasconde e manda al sito; il sito è fuori uso → si riprova a ogni giro; calendario che sta per finire (meno di 30 giorni) → controllo ogni 3 ore, e appena esce il nuovo si aggiorna. **Non copre** gli avvisi dell'ultimo momento (sciopero, maltempo, giorno spostato) che il sito pubblica come notizie: per questo c'è sempre il link al sito. Simone non deve fare niente; se i calendari non si possono leggere per un po', gli errori si vedono in `dati/rifiuti.json` (e un domani nel pannello admin).

### 3.2 Trasporto pubblico (bus): ricerca e proposta del 21/12 sera

Richiesta di Simone (21/12, sera): "Proseguiamo con la card e la scheda del trasporto pubblico. Cosa si può fare? Come intendiamo procedere?". Al mattino i bus erano stati messi da parte perché sembravano senza dati: **ora i dati ci sono**. Solo proposta, nessuna nuova versione dell'app. Bozze in `app-prove/bus/` (scuro, chiaro, testo molto grande; `confronto.png` e `confronto-chiaro-e-testo-grande.png`), disegnate sopra l'app vera con la barra P1 (Home · 3 strumenti · Sezioni) e con orari veri del GTFS.

**Chi gestisce i bus (controllato il 21/12/2026).**
- **Bus urbani (linee AP)**: dal 2026 fanno parte dell'**Unità di Rete 10 Litorale Sud** (17 comuni, da Anzio a Sezze), coordinata da **Astral** per la Regione Lazio e gestita da un gruppo di aziende con capofila **Autolinee Troiani** (dentro c'è anche la Nuova Tesei Bus di Aprilia) ([Odissea Quotidiana](https://www.odisseaquotidiana.com/2026/02/aggiudicazione-udr-litorale-sud.html), [Il Caffè](https://ilcaffe.tv/articolo/260548/aprilia-cambia-il-trasporto-pubblico-i-percorsi-gli-orari-i-prezzi-la-polemica-dimenticati-studenti-e-lavoratori)). Biglietto "Semplice 100" 1,10 €, abbonamento mensile 30 €.
- **Linee di Aprilia nel GTFS di oggi**: AP1 circolare (stazione, cimitero, Montarelli), AP2 (cimitero, centro, stazione di Campoleone), AP3 circolare delle frazioni (Carano, Campoverde, Campo di Carne), AP4 (Villa Silvana / via Inghilterra, centro, stazione FS: 36 corse nei feriali, coincidenze con i treni per Roma dall'agosto 2026), AP6 (Grattacieli, Campo di Carne, La Cogna, Tor San Lorenzo), AP7A (cimitero, Vallelata, Fossignano, Nuova Florida), AP7B (Villa Silvana, centro, Campoleone). **La domenica e nei festivi passa solo l'AP4** (12 corse); 25 e 26 dicembre, 1° e 6 gennaio niente bus. 108 fermate con nomi diversi ad Aprilia.
- **Bus extraurbani (Roma, Latina, paesi vicini)**: **Cotral**, che pubblica il GTFS di tutta la rete nella pagina [Open Data](https://cotralspa.it/open-data/) (file `GTFS_COTRAL.zip`, senza licenza scritta).
- **Treni**: stazioni di Aprilia e Campoleone (Trenitalia); orari non pubblicati come dati aperti: solo link.

**Dati che esistono.**
1. **Orari dei bus urbani in formato GTFS** (il formato standard degli orari, quello di Google Maps): Astral li pubblica nel suo repository pubblico [github.com/astral-spa/UDR10](https://github.com/astral-spa/UDR10), da cui costruisce il sito [udr10.astralspa.it](https://udr10.astralspa.it/) (mappa, quadri orari, "Vicino a me"). Il GTFS cambia spesso: 10 versioni da ottobre, l'ultima caricata il 21/12 vale dal 22/12/2026 al 31/01/2027. Le linee di Aprilia, ridotte all'essenziale, pesano **circa 33 KB (6 KB compressi)**: 516 corse, 14 percorsi, 200 fermate. Difetti: alcune fermate doppie (es. "APRILIA/stazione FS" e "Stazione FS Aprilia"), nessun colore delle linee, capolinea scritti in modi diversi.
2. **Tempo reale**: esiste sul sito di Astral (ritardo e prossima fermata, da novembre 2026, [Studio 93](https://www.studio93.it/tpl-astral-spa-nuove-funzionalita-in-tempo-reale-per-le-udr)) e nell'app "Astral Infomobilità", ma passa da un servizio privato su Cloudflare senza documentazione né permesso d'uso: **non si usa senza un accordo scritto con Astral**. Nell'app solo il link "Dove sono i bus adesso".
3. **GTFS Cotral**: tutta la regione, si filtra sulle fermate di Aprilia.
4. **Avvisi** (scioperi, deviazioni): non c'è un elenco ufficiale da leggere; li riportano già le nostre notizie (categoria Viabilità) e il [calendario scioperi del Ministero](https://www.mit.gov.it/calendario-scioperi).

**È lecito e senza manutenzione?** I file sono pubblici e messi a disposizione da società pubbliche della Regione (Astral e Cotral); in Italia i dati pubblicati da enti pubblici senza licenza si considerano riutilizzabili (Codice dell'amministrazione digitale, art. 52). **Deciso da Simone il 21/12: nessuna mail ad Astral**, sono semplici orari di bus, dati pubblici. Il tempo reale resta solo come link al sito di Astral. La lettura è automatica: un programma nel giro dei dati (come per i rifiuti) prende ogni giorno lo zip più recente dal repository di Astral, controlla che le linee AP ci siano e che il calendario copra oggi, e scrive `dati/bus.json`; se qualcosa non torna **non cambia nulla** e la scheda, finiti i giorni validi, mostra solo i link ad Astral (mai orari sbagliati). Rischio: Astral può spostare o chiudere il repository; in quel caso la scheda resta con i link e si riprende dal GTFS ufficiale quando lo pubblicano.

**Tre funzioni proposte** (barra in basso della scheda: Home · **Fermata · Linee · Stazione** · Sezioni; colore turchese `--c-bus`, simbolo del bus).

| | Cosa fa | Pro | Contro e rischi | Difficoltà |
|---|---|---|---|---|
| **A · La mia fermata** (`A-la-mia-fermata-*.png`) | Si sceglie la fermata (ricerca, "Vicino a me", o una salvata) e si vedono i prossimi bus di tutte le linee: linea colorata, direzione, ora e "tra 7 min". In alto gli avvisi di sciopero presi dalle notizie | La domanda di ogni giorno ("quando passa?"); la card del menù mostra il prossimo bus | Orari programmati, non in tempo reale (scritto chiaro, con link ad Astral); nomi delle fermate da ripulire | Media |
| **B · Linee e orari** (`B-linee-*.png`, `B-linea-AP4-*.png`) | Le 7 linee con percorso in parole e corse del giorno (feriale, sabato, domenica); toccando una linea, le fermate principali con la prossima corsa e le due dopo, per verso | Completa, come il sito ufficiale ma leggibile sul telefono | Tabelle fitte con testo molto grande; serve scegliere le fermate principali | Media |
| **C · Stazione e treni** (`C-stazione-*.png`) | Aprilia FS e Campoleone: il bus dalla tua fermata per arrivare in stazione e i bus che partono dalla stazione; link agli orari Trenitalia | Utile ai pendolari per Roma (l'AP4 è fatto per i treni) | Gli orari dei treni non sono dati aperti: solo link, niente coincidenze calcolate | Facile (usa gli stessi dati di A) |

**Card nel menù** (`0-menu-*.png`): "Bus · Via Matteotti" con il prossimo bus ("AP4 Stazione FS 08:02, tra 7 min"); senza fermata salvata dice "Scegli la tua fermata". Con le 7 card il menù a 844 punti scorre di 64 punti (con testo molto grande scorre comunque): si potrà nascondere la card da "Scegli e ordina le schede", oppure affiancarla a un'altra.

**Più avanti**: corse Cotral per Roma e Latina dalle fermate di Aprilia (stesso metodo, GTFS Cotral); tempo reale solo con accordo di Astral; notifica "il tuo bus passa tra 10 minuti" con l'APK.

**Costruito nella versione 0.10.0 (21/12 sera, scelta di Simone "A + B, poi C").** Schermate vere in `app-prove/bus/versione-0.10.0/` (`confronto.png`, `confronto-chiaro-e-testo-grande.png`; orari veri del GTFS di Astral, ora finta martedì 22/12 alle 7:55).
- **Dati** (`raccoglitore/src/bus.mjs`, `aggiorna-bus.mjs`, 9 prove in `raccoglitore/test/bus.test.mjs`): nel giro delle notizie, una volta all'ora, il programma chiede a GitHub l'elenco degli zip di Astral (astral-spa/UDR10), scarica solo quelli mai visti (si ricorda data di avvio e fine di ognuno in `controllo.zip`), sceglie per ogni giorno lo zip giusto (data di avvio più recente; a pari data quello caricato per ultimo), tiene le linee AP da ieri a 60 giorni avanti e scrive `dati/bus.json` (circa 40 KB). Unisce le fermate dello stesso posto (i due lati della strada; il capolinea "Stazione FS Aprilia" con "APRILIA/stazione FS"), rende leggibili i nomi ("Via Taormina (Ardea)"), toglie le corse doppie. Se qualcosa non torna non cambia nulla e scrive l'errore in `controllo`. Colori, nomi brevi e percorso in parole delle linee sono scritti a mano in `dati/config/linee-bus.json` (una linea nuova compare lo stesso, grigia). Prova dal computer senza rete: `node raccoglitore/src/aggiorna-bus.mjs --cartella <cartella con gli zip>`.
- **App** (`app/js/bus.js` logica, 10 prove in `app/test/bus.test.mjs`; `app/js/viste-bus.js` pagina): barra in basso **Home · Fermata · Linee · Vicino a me · Sezioni**. **Fermata**: la prima volta "Qual è la tua fermata?" con ricerca per nome, Vicino a me (posizione del telefono, usata solo in quel momento e mai salvata) e le fermate più servite; poi la fermata scelta con le linee che ci passano, fino a 3 fermate salvate come tasti, avvisi di sciopero o deviazione presi dalle notizie degli ultimi 3 giorni (solo se ci sono), i **prossimi 6 bus** con linea colorata, capolinea, ora, "tra 7 min" e ora di arrivo al capolinea (dopo l'ultima corsa compaiono quelli di domani; "Mostra altri bus" arriva a 20). **Linee**: Oggi, Sabato e Domenica con il nome dell'orario (feriale scolastico, festivo...), le 7 linee con quante corse fanno; toccando una linea il quadro orario per verso, con le fermate principali (capolinea, nodi con 4 o più linee, almeno una ogni 5 minuti) o tutte, 3 corse alla volta partendo dalla prossima, frecce per le altre; toccando una fermata diventa la propria. Sempre la frase "Orari programmati da Astral, validi fino al ..., non in tempo reale" e il link "Dove sono i bus adesso" al sito di Astral. Senza orari validi la pagina manda al sito di Astral. Indietro del telefono chiude la scelta della fermata o torna all'elenco delle linee.
- **Card nel menù**: "Bus · Via Giacomo Matteotti" e il prossimo bus (linea, capolinea, ora, "tra 1 min"); senza fermata "Scegli la tua fermata". Colore turchese `--c-bus` (#3FD0C9 scuro, #0B7F78 chiaro), simbolo dell'autobus. Anche nel foglio Sezioni/Altro e sceglibile in Impostazioni > Barra in basso. **Da sapere:** con la settima card il menù a 844 punti scorre di circa 40 punti (prima entrava intero); se Simone vuole si può affiancare la card Bus a un'altra o farla più bassa.
- Da fare dopo (quando Simone vuole): C · Stazione e treni, poi Cotral. Nessuna mail ad Astral (scelta di Simone, 21/12).

**Percorso consigliato, a passi** (passi 1 e 2 fatti nella 0.10.0).
1. **Dati**: programma `raccoglitore/src/bus.mjs` che legge il GTFS di Astral e scrive `dati/bus.json` (solo linee AP, giorni validi, fermate unite per nome e distanza), con prove. Nessun cambio all'app.
2. **Scheda con A + B** e card nel menù (versione 0.10.0), con avvisi dalle notizie e link "Dove sono i bus adesso".
3. **C · Stazione** (piccola, usa gli stessi dati).
4. **Cotral** extraurbano.

**Scheda Bus più intuitiva (21/12, ore 21:47).** Simone, dopo aver provato la 0.10.0: "Non si capisce molto bene, non è molto intuitiva. Bisogna migliorarla". Cosa confonde: bisogna conoscere fermate e linee; le direzioni sono nomi di capolinea poco noti; le corse dei due versi sono mescolate; "Vicino a me" è ripetuto; il quadro orario a colonne ("Prossima, 5ª corsa") è difficile. **Proposte** in `app-prove/bus/intuitiva/` (scuro, chiaro, testo molto grande; `confronto.png`), da scegliere, l'app non cambia:
- **A · Dove vuoi andare?** (consigliata): grandi tasti con i posti (stazioni, Comune, cimitero, frazioni, altra fermata), poi una sola risposta: "parte tra 7 min, prendi l'AP4, sali qui, scendi lì", e le corse dopo. Barra Home · Dove vai · Linee · Fermata · Sezioni. Nella prima versione solo bus diretti (senza cambi): quando non ce ne sono, lo dice.
- **B · Per direzione:** dalla propria fermata un riquadro per ogni destinazione con le prossime 3 corse. Più semplice da costruire, ma serve ancora capire dove va ogni linea.
- **In entrambe:** la linea come percorso dall'alto in basso, una corsa alla volta, con la propria fermata evidenziata, al posto del quadro a colonne.

**Scelta di Simone (21/12): A, "Dove vuoi andare?". Costruita nella versione 0.11.0** (schermate vere in `app-prove/bus/versione-0.11.0/`: `confronto.png`, `confronto-chiaro-e-testo-grande.png`, `altre-schermate.png`; ora finta martedì 22/12 alle 7:55). Sostituisce barra, pagina di partenza e quadro orario della 0.10.0.
- **Barra**: Home · **Dove vai · Linee · Fermata** · Sezioni ("Vicino a me" resta dentro la scelta della fermata e nella pagina Fermata).
- **Dove vai** (si apre qui): la prima volta "Da quale fermata parti?"; poi "Parti da ... Cambia", "Cerca tra tutte le fermate" (elenco completo, in ordine alfabetico) e 39 mete divise in gruppi, ognuna con quando parte il prossimo bus: I posti più cercati (a tasti grandi: stazioni, centro, uffici comunali, Casa di cura Villa Silvana, cimitero, Campo di Carne, Tor San Lorenzo), Scuole, Quartieri e vie, Frazioni e campagna, Mare e Ardea, Zone di lavoro (a elenco). Simone, 21/12: "Dammi più opzioni possibili dove poter andare". Le mete sono scritte in `app/js/bus.js` (`METE`, `GRUPPI_METE`), solo con nomi che compaiono nelle fermate; una prova controlla che le fermate scritte esistano.
- **Risposta**: "Il bus parte tra 7 min", "Prendi AP4", dove e quando si sale e si scende, "Se lo perdi" con le corse dopo, "Vedi tutto il percorso". Se a piedi si fa prima lo dice; se dalla propria fermata non c'è un bus diretto propone una fermata entro 700 metri; altrimenti lo scrive chiaro. **Solo bus diretti, senza cambi.**
- **Linee**: la linea è un percorso dall'alto in basso, una corsa alla volta (si sceglie l'orario di partenza), "Cambia direzione", la propria fermata evidenziata; toccando una fermata diventa quella di partenza.
- Il resto come nella 0.10.0: card nel menù, pagina Fermata, avvisi dalle notizie, orari programmati e mai in tempo reale.

**Scheda Bus più comprensibile (23/12, bozze; scelta A, costruita nella 0.13.0).** Simone: "Renderla più comprensibile all'utente medio. Progettala bene, deve capirsi". Bozze disegnate sull'app vera con gli orari veri di mercoledì 23/12 alle 7:55 (la posizione del telefono è di esempio) in `app-prove/bus/piu-chiara/`: `confronto.png` (A e B), `in-tutte-e-due.png`, `confronto-chiaro-e-testo-grande.png`.
- **Cosa confonde nella 0.11.0**: la prima cosa che chiede è il nome di una fermata, che quasi nessuno sa; tra gli 8 posti più cercati **27 viaggi su 56** dicono "nessun bus diretto" anche quando basta camminare 5 minuti o cambiare bus; "Linee" e "Fermata" sono due modi diversi di dire la stessa cosa; parole da addetti ("feriale scolastico", "capolinea", "corsa 4 di 18").
- **A · Una domanda alla volta** (consigliata): "Dove vuoi andare?", poi "Da dove parti?" (tasto grande "Da dove sono ora"), poi la risposta. In fondo l'ultimo viaggio, da rifare con un tocco.
- **B · Tutto in una pagina**: riquadro Da / A in alto, come nelle mappe, e la risposta sotto. Un tocco in meno, ma più cose da guardare insieme.
- **In tutte e due**: si parte da un posto, non da una fermata; la risposta è una lista di cose da fare (cammina, sali, scendi) con l'ora di ognuna e "Portami alla fermata" (apre Google Maps a piedi); viaggi **con un cambio** e fermate fino a 600 metri a piedi (così tutti i 56 viaggi hanno una risposta); altri orari di oggi; ultimo bus per tornare; avviso dei giorni senza bus ("Il 25 e il 26 dicembre niente bus"). Barra Home · **Viaggio · Orari** · Sezioni (due strumenti invece di tre). **Orari**: si sceglie il bus, la direzione e la fermata, e si vedono tutti gli orari del giorno divisi in mattina, pomeriggio e sera, come il foglio alla fermata.

**Costruita nella versione 0.13.0 (23/12, scelta di Simone: A "Una domanda alla volta"; approvata e pubblicata; sostituita dalla 0.17.0, qui sotto).** Schermate vere in `app-prove/bus/versione-0.13.0/` (`viaggio.png`, `orari-e-menu.png`, `chiaro-e-testo-grande.png`; ora finta mercoledì 23/12 alle 7:55, posizione di esempio). Sostituisce le pagine Dove vai, Linee e Fermata della 0.11.0.
- **Viaggio**: "Dove vuoi andare?" (ricerca, 8 posti a tasti grandi, "Altri posti" con tutti gli altri a gruppi), "Da dove parti?" ("Da dove sono ora", ricerca o posto), risposta con le istruzioni. L'ultimo viaggio compare in alto, sopra la ricerca, e si rifà con un tocco. Se oggi non ci sono più bus mostra il primo giorno che ne ha, detto chiaro. Se a piedi ci vogliono al massimo 15 minuti lo dice.
- **Ricerca del viaggio** (`app/js/viaggio.js`): fermate fino a 600 metri a piedi (fino a 1500 se la più vicina è più lontana), al massimo un cambio (almeno 4 minuti per cambiare, al massimo un'ora di attesa); un cambio "pesa" 12 minuti; i viaggi più lenti che andare a piedi non si propongono. I minuti a piedi sono una stima (linea d'aria + 25%).
- **Orari**: bus con nomi semplici (`dati/config/linee-bus.json`), direzione, fermata (scelta sul percorso, l'app la ricorda), Oggi / Sabato / Domenica, tutti gli orari divisi in mattina, pomeriggio e sera.
- **Card nel menù**: "Bus · Stazione di Aprilia" con il prossimo bus dell'ultimo viaggio; la prima volta "Dove vuoi andare?".
- **Sul telefono** restano solo l'ultimo viaggio (se si è partiti dalla posizione si ricorda la fermata, mai la posizione) e l'ultima fermata scelta in Orari. Le fermate salvate della 0.10.0 non servono più.
- **Da che lato della strada aspettare** (chiesto da Simone, 23/12): "Aspetta dal lato dove le auto vanno verso Via De Gasperi", con un piccolo disegno della strada, nelle istruzioni e in Orari. Vale sempre perché il bus si ferma alla destra della sua marcia; il nome è la prima strada diversa lungo il percorso. Al capolinea dice "Il bus parte da qui"; se c'è un palo solo per i due sensi non dice niente. Il raccoglitore ora salva in `dati/bus.json` la posizione esatta di ogni palo (`pali`, `paliPercorsi`): "Portami alla fermata" porta al lato giusto e, quando si cambia bus, l'app dice quanto è lontana l'altra fermata (in via Matteotti sono due, a 190 metri). Le posizioni sono quelle di Astral e possono sbagliare di qualche metro. Finché il file non ha i pali l'app funziona come prima, senza il lato.
- **Limiti**: la ricerca trova solo vie e posti con una fermata; gli orari non sono in tempo reale.

**Scheda Trasporti, versione 0.17.0 (23/12, scelta di Simone: "Passi con mini mappa"; approvata e unita il 23/12).** Simone: "Immagina un utente medio, magari anche anziano che deve prendere il bus", scambio facile tra partenza e arrivo, fermate, collegamenti fuori Aprilia, posizione e mini mappa, e orari che si aggiornano senza interventi. Bozze in `app-prove/trasporti/`, schermate vere in `app-prove/trasporti/versione-0.17.0/`. Barra Home · **Viaggio · Fermate** · Sezioni.
- **Viaggio**: "Dove vuoi andare?" con 4 posti ad Aprilia, 4 fuori Aprilia (i comuni più serviti, scelti dai dati), ricerca e "Altri posti". Toccato il posto, l'app parte da dove si è; senza posizione chiede "Da dove parti?". In alto restano "Parto da" e "Vado a", ognuno con "Cambia", e il tasto grande **Inverti**.
- **Risposta**: "Esci alle 08:42, tra 47 min", mini mappa con la propria posizione e "Aspetta qui", passi numerati (cammina, sali e da che lato aspettare, cambia, scendi), "Portami alla fermata" (Google Maps a piedi), "Altri orari" per i prossimi 7 giorni, ultimo viaggio per tornare, link ai ritardi di chi gestisce i mezzi usati.
- **Fuori Aprilia**: per un comune con più arrivi (Roma: Termini, Laurentina, Anagnina) si vede un riquadro per ognuno con ora, arrivo, mezzi e cambi.
- **Fermate**: le 6 più vicine su mappa ed elenco; per ognuna prossimo e poi, per linea e direzione, e "Tutti gli orari" per giorno. Solo fermate di Aprilia: fuori si conoscono solo le corse che passano da qui.
- **Mappa** (`app/js/mappa.js`, senza librerie): strade di OpenStreetMap, chieste a tile.openstreetmap.org solo quando la mappa si vede, con la scritta obbligatoria "© OpenStreetMap". Toccandola diventa grande, si sposta e si ingrandisce; Indietro la chiude. Quel sito vede quale zona si guarda; l'app non gli manda la posizione. Se un giorno le visite fossero moltissime servirà un fornitore di mappe dedicato.
- **Orari che si aggiornano da soli** (`raccoglitore/src/extraurbani.mjs`, `aggiorna-extraurbani.mjs`): ogni 6 ore il raccoglitore controlla gli orari ufficiali di **Cotral** (GTFS, rifatto ogni giorno, circa 5 settimane avanti; se il sito non risponde c'è una fonte di riserva, BusOne) e dei **treni** (Trenitalia, dal punto nazionale dei dati sui trasporti cciss.it). Scrive in `dati/cotral.json` e `dati/treni.json` solo le corse che passano da Aprilia. I bus urbani restano in `dati/bus.json` (Astral, ogni ora). Corse, fermate, linee e comuni nuovi entrano da soli.
- **Se qualcosa va storto**: un file rotto o quasi vuoto non sostituisce quello buono; un orario dimezzato si accetta solo se resta così per 2 giorni; dopo un errore si riprova ogni ora. Se una rete manca o il suo orario è scaduto, l'app non la propone e va avanti con le altre: meglio niente che un orario sbagliato.
- **Ricerca** (`app/js/viaggio.js`, `app/js/bus.js`): le tre reti diventano una sola per ogni giorno; al massimo un cambio, anche tra bus e treno; stazioni fino a 1500 metri a piedi.
- **Sul telefono** resta solo l'ultimo viaggio, mai la posizione.
- **Limiti**: orari previsti, non in tempo reale; al massimo un cambio; niente prezzi dei biglietti; il percorso a piedi sulla mappa è una linea dritta.

**Itinerari più comprensibili, versione 0.18.0 (23/12, approvata e unita).** Simone: "gli itinerari devono essere più comprensibili". Schermate vere in `app-prove/trasporti/versione-0.18.0/`.
- **Elenco dei passi**: l'ora sta a sinistra di ogni passo, il verbo in grande (Esci e cammina, Sali, Cambia, Scendi, Sei arrivato) e il nome della fermata in colore. In alto i mezzi da prendere e se c'è un cambio.
- **Guida "un passo alla volta"**: un passo per schermata, scritto grande, con "Passo 2 di 4", quanto manca, mappa e "Fatto, avanti". Solo qui ci sono i consigli per chi non è pratico: alza la mano, di' all'autista dove scendi, qual è la fermata prima della tua. Resta sul viaggio scelto anche dopo la partenza del bus.
- **Nomi chiari** (`nomeChiaro` in `app/js/bus.js`): "Via Toscanini Via Cagliari" diventa "Via Toscanini, angolo Via Cagliari"; "Stazione FS" e "Stazione Aprilia" diventano "Stazione di Aprilia".

**Apertura con la mappa e posti utili, versione 0.19.0 (23/12, approvata e unita).** Simone: "non avevo capito che la prima selezione è dove vuoi andare"; tra tre aperture ha scelto quella con la mappa. Bozze in `app-prove/trasporti/apertura/`, schermate vere in `app-prove/trasporti/versione-0.19.0/`.
- **Prima pagina**: mappa con "Tu sei qui" e le tre fermate più vicine (una fermata toccata diventa la partenza), poi le caselle "Parto da" (già "Dove sono ora") e "Vado a" (accesa), poi otto tasti.
- **Senza posizione** (permesso negato o telefono che non la trova): si accende "Parto da" e si sceglie a mano, scrivendo la via, toccando un tasto o un posto sulla mappa; "Usa la mia posizione" permette di riprovare.
- **Posti** (`METE` in `app/js/bus.js`): Stazione, Centro, Ospedale, ASL e guardia medica, Uffici comunali, Cimitero, Roma, Latina. In "Altri posti": Villa Silvana e gli ospedali dei Castelli, di Latina e di Anzio; posta, mercato del sabato, Aprilia2, Aprilia1, piscina; le altre stazioni; scuole, quartieri, frazioni, mare, zone di lavoro. `punto` è il posto vero, quando la fermata non è davanti (così i minuti a piedi sono giusti); `raggio` allarga la ricerca delle fermate.
- **Da confermare**: dove si trova di preciso il poliambulatorio in Via Giustiniano. Per ora vale la fermata Via Aldo Moro.
- **Risposta più corta**: quando uscire, una frase con cosa prendere, la mappa e "Inizia: guidami passo passo"; l'elenco completo è in "Tutti i passi".

### 3.3 Necrologi

**Terza fonte: Fantini Zanettini (0.43.1, 01/01/2027, richiesta di Simone; approvata e unita, PR 187).** Sito: fantinizanettini.it/perdite-recenti. Codice: `raccoglitore/src/necrologi-fantini.mjs`; l'unione di tutte le fonti è in `necrologi-unione.mjs` (per aggiungerne una basta un file suo e una riga in `ALTRE_FONTI`). Schermate in `app-prove/necrologi/versione-0.43.1/`.
- **A cosa serve**: l'agenzia pubblica quasi tutti i suoi annunci anche su Aprilia News. Da qui arrivano quelli che là mancano o non ci sono ancora, e i dati mancanti (per esempio la chiesa).
- **Doppioni**: una persona si vede una volta sola. Vale l'annuncio della prima fonte che ce l'ha, in quest'ordine: Aprilia News, Fantini Zanettini, Carosi. Dalle altre si prendono solo i dati che gli mancano (funerale, età, chiesa se giorno e ora sono gli stessi). Se gli orari sono diversi resta quello della prima fonte.
- **Come si legge**: l'elenco (di solito una pagina per giro) e la pagina dell'annuncio solo per chi manca altrove o non ha ancora funerale o chiesa. robots.txt lo permette. Si prendono nome, età, data e luogo del decesso, funerale e link; niente foto e niente testi.
- **Anno sbagliato**: a gennaio il sito scrive a volte ancora l'anno vecchio. Il decesso prende l'anno dal link, il funerale lo ricava dal decesso e il giorno della settimana deve coincidere, altrimenti resta "da confermare".
- **Prova sui siti veri (01/01)**: dei 37 annunci degli ultimi 30 giorni dell'agenzia, nessuno manca su Aprilia News, quindi oggi non si aggiungono nomi. Per uno (del giorno stesso) si aggiunge la chiesa, che non si leggeva da Aprilia News. Nessun doppione. Se Aprilia News non risponde, l'annuncio nuovo arriva lo stesso da qui.

**Seconda fonte: Carosi Funeral Service (0.19.1, 23/12, richiesta di Simone; approvata e unita).** Sito: carosifuneralservices.it/blogs/necrologi. Codice: `raccoglitore/src/necrologi-carosi.mjs`; schermate in `app-prove/necrologi/versione-0.19.1/`.
- **Come si legge**: dal feed pubblico del sito (`/blogs/necrologi.atom`), una richiesta per giro, ultimi 30 annunci; robots.txt lo permette.
- **Cosa si prende**: nome (da maiuscolo a leggibile), giorno, ora e luogo del funerale (solo se giorno della settimana e data coincidono) e link. Niente foto e niente testi, come per Aprilia News.
- **Cosa manca**: il testo degli annunci non dice data del decesso ed età. L'app usa il giorno dell'annuncio e lo scrive ("Annuncio di oggi, 23 dicembre"), senza chiamarlo decesso; anche i 30 giorni partono da lì.
- **Doppioni**: se la stessa persona è su entrambi i siti (stesse parole nel nome, annunci entro 10 giorni) resta l'annuncio di Aprilia News, con il funerale di Carosi se manca.
- **Se un sito non risponde** restano i suoi annunci già salvati e l'altro si aggiorna lo stesso.
- **Prova sui siti veri (23/12)**: da 34 a 46 annunci, 12 di Carosi, tutti con il funerale letto; nessuna persona in comune. In fondo alla pagina c'è anche il link "Tutti gli annunci di Carosi".

**Costruito nella 0.4.0 (21/12).** Simone ha chiesto la lettura automatica. Fonte: l'elenco pubblico di **Aprilia News** (aprilianews.it/servizi/necrologi/): robots.txt permette la lettura, gli annunci li pubblicano le agenzie funebri (autorizzati dalle famiglie). Si prendono solo nome, età, data e luogo del decesso, le **Esequie** (giorno, ora, luogo, lette dalla frase dell'annuncio solo se tutto torna, altrimenti si mostra solo il link) e il link all'annuncio originale. Niente foto, niente testi copiati, niente Condividi, Mappa, filtri o ricerca (scelte di Simone); 30 giorni; il menù mostra solo quante esequie ci sono. Controllo delle agenzie (21/12): tutti gli annunci recenti di Aprilia News vengono dall'agenzia Fantini Zanettini; Funer24 ha una verifica anti-robot (non si legge, solo link); Necrologi Italia permette la lettura ed è una possibile seconda fonte. Dalla 0.6.0: lista riempita dall'archivio di Aprilia News (30 giorni, al massimo 150 annunci, un solo file riscritto a ogni giro), esequie in prima posizione fino a 2 ore dopo l'ora scritta, dati riletti ogni ora. Dalla 0.5.1 la pagina mostra i primi 10 annunci e "Mostra altri". Ottavari, mensili e annuali: Aprilia News li pubblica in una sezione "Ricorrenze" (solo nome e link, senza giorno e ora); provati e poi tolti per scelta di Simone (21/12), si possono riprendere. Dalla 0.4.3 le schede degli annunci sono più basse (link "Annuncio ↗" accanto al nome). Dalla 0.4.2 in cima alla pagina, su una riga, ci sono la ricerca per nome e i tasti "Esequie / Decesso" per ordinare (richieste di Simone). Da fare con l'APK: tasto "Chiedi la rimozione", che manda un messaggio all'admin e si gestisce nel pannello admin (scelta di Simone, 21/12). Il testo qui sotto è l'analisi iniziale.

**Com'era nella 0.12.1 (22/12; dalla 0.14.0 vale il paragrafo sotto).** Simone ha scelto la bozza **A "Elenco per giorno"** (nella 0.12.0 era stata costruita per errore la D): Nuovi annunci, funerali per giorno, Funerali già svolti; barra Home · Funerali · Già svolti · Cerca · Sezioni. Sostituisce i tasti "Esequie / Decesso" e le schede descritte sopra. Schermate vere in `app-prove/necrologi/versione-0.12.1/`.

**Scelta del giorno dei funerali (23/12, scelta di Simone: A con tasti più piccoli; aggiunta alla 0.14.0).** Simone vuole vedere anche i funerali dei giorni successivi e pensa a qualcosa da selezionare (oggi, domani, dopodomani). La 0.14.0 li mostra già giorno per giorno; la mattina del 23/12 c'erano solo annunci per oggi. Bozze in `app-prove/necrologi/scelta-giorno/` (i nomi "Esempio" sono finti): Nell'app: titolo "Prossimi funerali" e una riga di piccoli tasti; con il testo grande vanno a capo, con un solo giorno non compaiono (schermate `app-prove/necrologi/versione-0.14.0/tasti-giorni.png`). Le bozze erano: **A · Tasti dei giorni** (consigliata: Tutti / Oggi / Domani / ..., con il numero; compaiono solo i giorni che hanno funerali) e **B · Caselle da spuntare** (più giorni insieme, ma occupano più spazio).

**Necrologi ancora più chiari (23/12, scelte di Simone: A "Due elenchi in una pagina" e titolo "Ci hanno lasciato di recente", ritoccato da lui rispetto al consiglio; costruita nella 0.14.0, unita e pubblicata il 23/12).** Schermate vere in `app-prove/necrologi/versione-0.14.0/`. Simone: al posto di "Nuovi annunci" qualcosa come "Scomparse più recenti", e una scheda più comprensibile e funzionale. Bozze sull'app vera in `app-prove/necrologi/scomparse-recenti/` (`confronto.png`, `confronto-chiaro.png`, `confronto-testo-grande.png`).
- **Correzione 0.15.1 (23/12, segnalazione di Simone)**: "Funerali già svolti" mostrava solo i decessi di oltre 3 giorni fa, quindi un funerale appena finito spariva dai prossimi e non compariva lì. Ora ci sono tutti i funerali svolti, dal più recente; chi è mancato da poco resta anche in "Ci hanno lasciato di recente". Schermata in `app-prove/necrologi/versione-0.15.1/`.
- **Cosa confonde nella 0.12.1**: "Nuovi annunci" conta solo ieri e oggi (il 23/12 mostrava 1 persona su 4 mancate negli ultimi 3 giorni); chiesa e zona sono un testo unico; dei funerali svolti manca il giorno.
- **A · Due elenchi in una pagina** (consigliata): "Ci hanno lasciato" con gli ultimi 3 giorni divisi per giorno del decesso, poi i funerali con l'ora in un riquadro e la zona della chiesa su una riga sua ("iniziato" se è già cominciato), poi quelli già svolti con il giorno del funerale. Barra Home · Recenti · Funerali · Cerca · Sezioni.
- **B · Un riquadro per persona**: nome, età, decesso e sotto il funerale con la chiesa; i funerali in ordine di orario stanno in una pagina a parte, dalla barra.
- **Nome consigliato**: "Ci hanno lasciato". "Scomparse" da solo può far pensare a persone di cui si sono perse le tracce; "Ultimi decessi" è chiaro ma freddo.

**Necrologi più chiari (22/12, scelta di Simone: A "Elenco per giorno", costruita nella 0.12.1).** Simone: "mi sembra poco intuitivo e brutto da vedere". Com'è ora: `app-prove/necrologi/com-e-ora/`. Cosa confonde: i tasti "Esequie / Decesso" cambiano solo l'ordine ma sembrano due sezioni, e sono ripetuti in alto e nella barra; giorno e ora stanno in piccolo in un riquadro dentro il riquadro; "ESEQUIE Oggi" e "Annuncio ↗" si ripetono in ogni scheda; il titolo "Esequie già svolte o non indicate" è burocratico. Tre bozze sull'app vera in `app-prove/necrologi/piu-chiari/` (scuro, chiaro, testo molto grande; `confronto.png`, `confronto-chiaro-e-testo-grande.png`):
- **D · Ultimi scomparsi** (consigliata, aggiunta dopo che Simone ha detto che con l'ordine per funerale non si capiscono le ultime scomparse): elenco per giorno del decesso, dal più recente (Ieri, Domenica, Sabato...), ogni riga con nome, età, quando e dove è il funerale; in cima il tasto "Oggi ci sono N funerali". Barra Home · Scomparsi · Funerali · Cerca · Sezioni.
- **A · Elenco per giorno**: "Funerali di oggi", "Domani", "Funerali già svolti"; ora grande a sinistra, poi nome, età e chiesa. Barra Home · Funerali · Già svolti · Cerca · Sezioni.
  Dopo le osservazioni di Simone (22/12: la gente deve sapere per tempo di un decesso; "non si sappia degli ultimi scomparsi") la bozza A ha in cima il blocco **Nuovi annunci** (decessi di ieri e oggi, con quando è il funerale, o "Funerale da confermare"). Controllo del 22/12: l'elenco di Aprilia News non ha annunci recenti che mancano nell'app; il problema è che oggi l'ordine per funerale li mette più in basso.
- **B · Manifesto**: ogni annuncio come un manifesto funebre, nome grande al centro e cornice sottile. Più solenne, ma la pagina è più lunga.
- **C · Calendario**: striscia di giorni in alto con il numero di funerali, si tocca un giorno e si vede l'elenco; sotto gli ultimi annunci. Barra Home · Funerali · Annunci · Cerca · Sezioni.
- **In tutte**: "Funerali" al posto di "Esequie"; si tocca tutta la riga per aprire l'annuncio; via i tasti Esequie / Decesso; la ricerca si apre dalla barra; restano in fondo i link ad Aprilia News e Funer24 e la nota (nelle bozze non sono disegnati).

**Cosa c'è.** Gli annunci li pubblicano le agenzie funebri, su siti come [Funer24 - Aprilia](https://www.funer24.com/necrologi/aprilia/) (oltre 2.200 annunci per Aprilia, "tutti i diritti riservati", nessun feed) o [Necrologi Italia](https://www.necrologi-italia.it/manifesti-funebri/5868/Aprilia), e con i manifesti in città. **Non si possono copiare** senza permesso.

**Sensibilità e privacy.** Sono notizie di dolore e di famiglie vere: le regole devono essere severe.
- Solo annunci **mandati o autorizzati** da chi ne ha il diritto (agenzia funebre con il consenso della famiglia). Per la legge italiana i dati di una persona scomparsa li tutelano i familiari.
- Si mostra solo: nome, età, data, luogo e ora del funerale, agenzia. Foto solo se la manda l'agenzia.
- Nessun commento, nessuna notifica, niente classifiche, niente nella Top delle notizie. Grafica sobria (grigio).
- L'annuncio sparisce da solo dopo **30 giorni**. Tasto "Chiedi la rimozione" sempre visibile: si toglie subito, senza domande.

**Si possono prendere le foto e gli annunci che si trovano in giro? No, ed è meglio così.** Foto e manifesti sui siti delle agenzie (Funer24 e simili) sono "tutti i diritti riservati", e soprattutto le famiglie li hanno dati a quel sito, non alla nostra app: ripubblicarli senza chiedere rischia di ferire qualcuno e di ricevere contestazioni. Non c'è un feed né un permesso di riuso.

**Cosa si può fare subito, senza problemi.** (1) Costruire tutta la **struttura** della sezione (elenco, scheda dell'annuncio, regole dei 30 giorni e della rimozione) e provarla con **annunci finti di esempio**, senza persone vere. (2) Nell'app, finché non c'è un accordo, la scheda Necrologi apre la pagina di Aprilia di un sito delle agenzie (solo un link, come all'inizio per le farmacie). (3) Preparare la lettera per le agenzie funebri di Aprilia: quando una accetta, gli annunci arrivano già con il consenso della famiglia e la struttura è pronta.

**Come partire.** Fase 1: la scheda apre la pagina dei necrologi di Aprilia su un sito delle agenzie (solo un link, come per le farmacie all'inizio). Fase 2: accordo con 2-3 agenzie funebri di Aprilia, che mandano gli annunci con un modulo semplice (poi Simone approva) o con un loro feed. Bozza della lettera da preparare dopo la scelta.

### 3.4 Numeri utili (controllo del 21/12, costruiti nella 0.8.0)

**Costruito nella versione 0.8.0 (21/12):** bozza A migliorata, card M3, dati in `dati/numeri.json`, pagina in `app/js/viste-numeri.js`, logica in `app/js/numeri.js` (stato Aperto/Chiuso, ricerca, collegamenti), prove in `app/test/numeri.test.mjs`; schermate vere in `app-prove/numeri-utili/versione-0.8.0/`. Restano da fare: ricerca con più parole di tutti i giorni, fonte e data visibili per ogni numero, orari del Comune se verranno pubblicati.

**Numeri controllati il 21/12** (elenco completo con le fonti in `app-prove/numeri-utili/numeri-controllati.md` nella cartella del progetto). Sicuri: **112** (NUE, unico numero di emergenza: Simone toglie 118, 115, 113 e gli altri nazionali, l'elenco riguarda solo Aprilia); **116117** guardia medica (attivo in tutto il Lazio dal 24/08/2026, [Regione Lazio](https://regione.lazio.it/notizie/salute-attivo-in-tutta-la-regione-il-numero-116117)); pronto soccorso dell'Ospedale Città di Aprilia (via delle Palme 25, 24 ore su 24, solo tasto Mappa); Comune **06 92018201**; Progetto Ambiente numero verde **800 066 006**, uffici **06 9272 7971**, Ecocentro di via Portogallo **06 9285 9041** ([sito di Progetto Ambiente](https://www.progettoambientespa.it/)); luce **803 500** (e-distribuzione); gas **800 900 999** (Italgas, che gestisce la rete di Aprilia). **Da confermare:** Polizia Locale 06 92018400 (guasto dall'11/12, numero provvisorio 06 92018407, [Studio 93](https://www.studio93.it/aprilia-centralino-della-polizia-locale-ko-ecco-il-numero-alternativo-per-le-emergenze)); acqua Acqualatina (800 626 083 o 800 085 850, fonti in contrasto); centralino dell'ospedale. L'eco sportello non ha un telefono pubblico. Regola: ogni numero ha la data dell'ultimo controllo e il link alla fonte; i numeri non verificati restano fuori.

**Colore e simbolo:** corallo (`--c-numeri`, #FF7A66 scuro, #C8432E chiaro), diverso da blu, giallo, verde, viola e grigio azzurro delle altre 5 card; simbolo della cornetta del telefono. Il tasto Chiama resta verde come nelle Farmacie.

**Regole di Simone (21/12):** (1) il tasto chiama come nelle Farmacie (`tel:`): si apre il telefono con il numero composto ma la chiamata parte solo quando la fa l'utente; (2) solo numeri che riguardano Aprilia, niente 118/115/113; (3) **casella di ricerca** in tutte le bozze.

**4 bozze della pagina** (schermate in `app-prove/numeri-utili/`, ognuna scura, chiara e con testo molto grande, più `confronto-A.png` ... `confronto-D.png`):
- **A · Gruppi con i 4 tasti di emergenza**: in alto la ricerca e il riquadro grande del 112 (NUE); sotto i gruppi Salute, Comune, Rifiuti, Guasti, una riga per numero con nome, numero grande, spiegazione e tasto Chiama tondo.
- **B · Solo tasti grandi**: ogni numero è un tasto a tutta larghezza (numero e nome), un tocco chiama; le emergenze in corallo. La più semplice per chi vede poco.
- **C · Ricerca, filtri e preferiti**: ricerca, filtri per gruppo, tasto 112 e "I tuoi numeri" con la stella in cima.
- **D · Striscia SOS e gruppi a fisarmonica**: ricerca, fascia del 112 in alto, poi i gruppi chiusi (con quanti numeri e i nomi), si apre quello che serve.

**Scelta di Simone (21/12): bozza A.** Migliorie chieste (prime 3 e la 6 dell'elenco) in `app-prove/numeri-utili/A-migliorata/` (`confronto.png`: scuro, chiaro, testo molto grande e copia del numero): (1) **farmacia di turno** dentro Salute, presa da `turno.json` (nome, indirizzo, "di turno adesso, fino a domani"), con **Mappa** ma senza Chiama finché il telefono non è confermato (regola delle Farmacie); (2) **tasto Mappa** su Comune, Polizia Locale, Ecocentro, Pronto soccorso e farmacia; (3) **stato "Aperto ora / Chiuso, riapre..."** solo dove l'orario è ufficiale: Polizia Locale (lunedì, mercoledì, venerdì e sabato 9-12; martedì e giovedì 9-12 e 15:30-18:30, sito del Comune, 11/02/2025), Guardia medica e Pronto soccorso 24 ore su 24; per Comune ed Ecocentro nessuno stato finché non si trova l'orario; (6) **tieni premuto un numero per copiarlo** (messaggio "Numero copiato"). Restano da fare (5 e 7): ricerca con parole di tutti i giorni, data e fonte di ogni numero.

**Tasto Mappa (0.9.1, 21/12, richiesta di Simone).** Il tasto Mappa di ogni voce (e della farmacia di turno) apre Google Maps cercando il **nome del posto** insieme all'indirizzo (es. "Comune di Aprilia, Piazza Roma 1, Aprilia LT", "Farmacia Dr Max, Via dei Lauri 110, Aprilia LT"), così si apre la scheda del posto e non solo la via. Il nome da cercare è `cercaMaps` in `dati/numeri.json` (se manca, il nome della voce).

**Card nel menù, come inserirla (21/12, richiesta di Simone).** Con 5 card il menù entra senza scorrere su un telefono alto 844 punti; una sesta card intera lo fa scorrere (sotto 800 punti già con le 5 si scorre un poco). Tre soluzioni provate sul menù vero, a 844 e 740 punti, chiaro e testo molto grande, in `app-prove/numeri-utili/menu-card/` (`confronto-M1.png` ... `confronto-M3.png`): **M1** sesta card intera con i tasti 112 e Guardia medica (il menù scorre); **M2** sesta card bassa con il solo tasto 112 e una riga di nomi (scorre di poco); **M3** (consigliata) Necrologi e Numeri utili **affiancate** nell'ultima riga, così a 844 entrano tutte e sei senza scorrere. Codice: `schedeMenu()` in `app/js/viste-menu.js` restituisce una sesta scheda `numeri` (colore `--c-numeri` in `stile.css`, simbolo cornetta in `ICONE_MENU`), `SEZIONI` in `main.js` con la nuova vista `numeri`, file `viste-numeri.js` (pagina) e `numeri.js` (logica: stato Aperto/Chiuso, copia numero), dati in `dati/numeri.json` con data del controllo e fonte; con testo molto grande le due card affiancate vanno una sotto l'altra.

**Scelta di Simone (21/12): M3.** Deve entrare tutta nello schermo senza scorrere. Misure sul menù vero: con Necrologi e Numeri utili affiancate entra a 844 punti di altezza, ma a 800 e 740 scorre (di 33 e 25 punti). Sono tre piccoli tagli (`app-prove/numeri-utili/menu-card/altezza/`): (1) **Farmacie: via la riga "Domani di turno"** (resta nella pagina Farmacie); (2) **Meteo: massima e minima nella riga dei gradi** ("13° · Parzialmente nuvoloso ↑14° ↓9°"); (3) **Notizie: i pallini sulla stessa riga della fonte**. Con questi il menù entra a 844, 800 e 740 punti. Provata e scartata: Oggi e Domani dei Rifiuti affiancati (risparmia 36 punti in più, ma l'allineamento è brutto). Con testo grande o molto grande il menù scorre come ora.

**Idea di Simone (21/12): simbolo e titolo a sinistra, testo a destra** per Meteo, Farmacie e Rifiuti, e **tolta la farmacia di turno di domani** dal menù. Provata sul menù vero (`app-prove/numeri-utili/menu-card/testo-a-destra/`): il menù con Numeri utili affiancata a Necrologi entra senza scorrere a 844, 740 e anche 680 punti di altezza, senza gli altri tagli (massima e minima e pallini restano com'erano). Costo: la riga della farmacia con indirizzo e orario si accorcia ("Via Ponchielli 40/44 · Dalle 8:30,…"); con testo molto grande il menù scorre. Notizie resta con il titolo in alto perché il titolo della notizia è lungo.

**Scelta finale del menù (21/12, Simone):** titolo in alto come ora (non il testo a destra), card Numeri utili affiancata a Necrologi e i tre tagli (niente "Domani di turno" nelle Farmacie, massima e minima nella riga dei gradi del Meteo, pallini delle Notizie sulla riga della fonte). Richiesta in più: **più respiro tra Oggi e Domani nei Rifiuti** (spazio tra le due righe da 1 a 10 punti, tessere un po' più grandi). Misurato: entra senza scorrere a 844, 800 e 740 punti; a 700 scorre di 29 punti. **Altra richiesta (21/12):** nei Rifiuti i simboli (tessere) di Oggi e Domani **a destra, in colonna allineata**, con "Oggi/Domani" e il nome del rifiuto a sinistra che si adattano a dimensione e lunghezza (vanno a capo se lunghi). Schermate in `app-prove/numeri-utili/menu-card/scelta/` (`confronto-simboli-a-destra.png`). Nota per la costruzione: con testo molto grande i pallini delle Notizie sulla riga della fonte vanno gestiti (nella prova si sovrappongono al testo: con testo grande tornano sotto).

**Card nel menù, prima bozza** (`confronto-menu-card.png`): sesta card "Numeri utili" in fondo, con la riga "Emergenze, guardia medica, Comune, guasti" e due tasti che aprono il telefono con il numero già scritto: **112** e **Guardia medica**.

**Consiglio:** A, con la card del menù. Le emergenze si vedono subito senza toccare niente, il resto è ordinato e leggibile anche col testo molto grande, e non servono ricerca o preferiti per una lista di 15 numeri. Dati in un file scritto a mano (`dati/numeri.json`, con data del controllo e fonte per ogni numero), controllato ogni 3 mesi.

**Più comoda e più ricca: 3 proposte (2/1/2027, richiesta di Simone; scelta la A, versione 0.52.0).** Schermate sulla pagina vera in `app-prove/numeri-utili/piu-comoda/` (chiaro, scuro, testo molto grande; `confronto.png` in ogni cartella; per rifarle: `sorgenti/`). In tutte: 112 in una fascia bassa, righe compatte, dettagli (orari della settimana, indirizzo, email, fonte) toccando la riga, ricerca con parole di tutti i giorni (`tutte/`).
- **A · Tasti "Cosa ti serve?" (consigliata):** 8 tasti grandi con simbolo, ognuno apre il numero giusto con Chiama; sotto, tutti i numeri per gruppo.
- **B · Elenco con filtri:** la pagina di oggi, più compatta, con i filtri Salute, Comune, Rifiuti, Guasti...; la riga si apre sul posto.
- **C · Frasi di tutti i giorni:** "Non esce l'acqua", "C'è un lampione spento", divise per situazione.

**Numeri nuovi del 2/1/2027 (nella 0.52.0):** acqua 800 626 083, lampioni 800 894 520, carta d'identità 06 92018257, cambio di residenza 06 92018217, stato civile 06 92018203, scuola 06 92018600, biblioteca 06 92018501, centro antiviolenza 328 7774577, prenotazione visite 06 9939 (orari da ricontrollare). **Ancora da confermare:** Casa della Comunità, servizi sociali (uffici spostati), cani randagi, Carabinieri, tributi. Fonti in `app-prove/numeri-utili/numeri-controllati.md`. Per dopo: stella per i propri numeri e "Numero sbagliato? Segnalalo".

**Data del controllo non più mostrata (0.54.0, 2/1, richiesta di Simone):** né nella scheda del numero sul telefono né in fondo alla pagina per computer. Nella scheda resta il link "Da dove viene questo numero". Il campo `controllato` resta obbligatorio in `dati/numeri.json`, ma serve solo a chi aggiorna i numeri.

**Servizi aggiunti nella 0.54.0 (2/1, Simone: "Unisci solo i numeri confermati, lascia perdere quelli incerti"; PR 203):** TARI 800 828 782, IMU e tributi 06 92018812, Segretariato sociale 376 2992516, Centro per l'impiego 06 51682510, Casa della Comunità 06 928634092, Croce Rossa 06 92062142, AVIS 06 92011002, Cotral 800 174 471 e i 6 centri anziani. Gruppi nuovi: "Centri anziani" e "Trasporti"; "Aiuto" diventa "Aiuto e lavoro". I giorni dell'AVIS sono scritti nella descrizione e non in `orari`, perché si dona anche di domenica e l'app la domenica non dice mai Aperto o Chiuso. La ricerca ora guarda l'inizio delle parole, così "tari" non trova più "sanitari". Lasciati fuori perché incerti: Carabinieri, cimitero, buche nelle strade, cani randagi, consultorio e vaccinazioni. Fonti in `app-prove/numeri-utili/numeri-controllati.md`.

**Scelta di Simone (2/1/2027): A, tasti "Cosa ti serve?". Costruita nella 0.52.0 (approvata il 2/1, PR 201).** I tasti sono `BISOGNI` in `app/js/numeri.js` (nome e voci da aprire), la pagina è in `app/js/viste-numeri.js`. Un tasto o una riga apre il foglio dal basso (`apriFoglio`) con Chiama, orari della settimana (giorni uguali insieme), Mappa, Prenota online, Scrivi, Copia numero, data del controllo e fonte. In `dati/numeri.json` ci sono due campi nuovi, `email` e `prenota`. "Copia numero" prende il posto del tenere premuto. Sul computer ci sono i 9 numeri nuovi, la pagina resta com'era. La scuola non ha l'indirizzo, perché gli uffici sono spostati per un periodo. Schermate in `app-prove/numeri-utili/versione-0.52.0/`.

### 3.5 Elezioni comunali 2027 (0.15.0, pubblicata il 23/12 e poi spenta)

**Sezione spenta il 23/12** (Simone: "leviamo le elezioni, troppo presto. Togliamo proprio la scheda"). `attiva: false` in `dati/elezioni.json`: card, sezione e voce in "Altro" non si vedono; codice, dati e raccolta delle notizie restano. Controllo giornaliero dei nuovi candidati in pausa. **Per riaccenderla:** `attiva: true` e data nuova in `aggiornato`, ricontrollare candidati e frasi, riattivare il controllo.

**Versione 0.15.0 (23/12, "Si procedi").** Approvata da Simone, unita (PR 113) e pubblicata. Schermate in `app-prove/elezioni/versione-0.15.0/`.
- Card speciale in cima al menù (urna animata e frasi che si alternano: "1 candidato sindaco", "Candidati e proposte" al posto di "Scopri cosa propone" che a Simone non piaceva, "Data da fissare"; ferma con "meno animazioni"), elenco "I candidati sindaco", scheda del candidato, notizie sul voto; barra Home · Candidati · Notizie · Sezioni; anche in "Altro".
- File: `app/js/elezioni.js`, `app/js/viste-elezioni.js`; dati a mano `dati/elezioni.json`; notizie automatiche `dati/elezioni-notizie.json` (`raccoglitore/src/elezioni.mjs`, passo in `raccogli.yml`); prove in `app/test/elezioni.test.mjs` e `raccoglitore/test/elezioni.test.mjs`.
- **Possibili nuovi candidati:** finiscono in `segnalazioni` dentro `elezioni-notizie.json`, mai nell'app. Un controllo giornaliero (dal 23/12, verso le 13:17) li scrive a Simone in chat; si aggiungono solo dopo il suo sì. Chi ha dato solo una disponibilità sta in `nonCandidati`.
- **Foto:** nessuna (scelta di Simone del 23/12: "lasciamo perdere le foto dei candidati"). Si vedono le iniziali del nome; non si chiedono permessi.
- **Da fare:** guida "Come si vota" (solo dopo controllo sulle istruzioni ufficiali del Ministero); programma e data del voto quando escono; dopo il voto `attiva: false`.

#### Proposta e scelte (23/12)

Richiesta di Simone (23/12): una sezione dedicata alle elezioni del sindaco del 2027, con candidati, partiti, programmi e notizie. **Solo proposta: l'app non cambia finché Simone non sceglie.**

**Situazione controllata il 23/12/2026.**
- **Data: non fissata.** Il commissariamento è stato prorogato di sei mesi a luglio 2026; i giornali indicano la primavera 2027 e non escludono un altro rinvio ([Il Caffè](https://ilcaffe.tv/articolo/261835/condizionamenti-mafiosi-ad-aprilia-il-governo-ha-deciso-le-elezioni-slittano-al-2027)). Il turno di primavera 2027 è tra il 15 aprile e il 15 giugno; nell'elenco provvisorio di [Tuttitalia](https://www.tuttitalia.it/elezioni-italiane/elezioni-comunali-2027/) Aprilia non c'è ancora.
- **Candidati annunciati: uno trovato**, Davide Zingaretti (12 ottobre 2026, coalizione "Aprilia Coraggiosa": Alleanza Verdi e Sinistra, Aprilia Domani-Progetto Civico Italia, Italia Viva, Movimento 5 Stelle, Partito Democratico; [Studio 93](https://www.studio93.it/amministrative-2027-aprilia-ha-il-suo-primo-candidato-sindaco-davide-zingaretti)). Matteo Ferrera a maggio 2026 ha dato solo una disponibilità ([Latina News](https://www.latinanews.eu/aprilia-ferrera-pronto-a-candidarsi-a-sindaco/)): non si mostra come candidato.
- **Programmi:** nessun documento completo trovato.

**Da dove arrivano i dati.**

| Cosa | Come | Quando |
|---|---|---|
| Notizie sulle elezioni | Automatico, dalle notizie già raccolte; serve un archivio proprio, perché quello generale tiene circa due settimane | Subito |
| Candidati, coalizioni, partiti | A mano in `dati/elezioni.json`, con fonte e data del controllo, approvati da Simone | Subito |
| Data del voto | A mano, solo dopo l'atto ufficiale | Quando esce |
| Programmi | A mano: link al documento originale, nessun riassunto | Quando escono |
| Liste ufficiali | Dal Comune: si depositano circa un mese prima. Curriculum e certificati penali sono nella pagina "Elezioni trasparenti" del Comune entro 7 giorni dal voto: solo link | Un mese prima |
| Risultati | Da fonte ufficiale (Comune o Ministero dell'Interno), da studiare | Giorno del voto |

**Regole di imparzialità.** (1) Stesso spazio, stessa grafica e stessi campi per tutti, in ordine alfabetico (anche i partiti). (2) Etichetta "Annunciato" per chi si è presentato in pubblico, "Ufficiale" solo dopo l'ammissione della candidatura; niente voci o nomi ipotizzati. (3) Ogni dato ha fonte e data; se manca si scrive "Non ancora pubblicato". (4) Foto nello stesso formato per tutti e autorizzate (sagoma se manca), nessun simbolo di partito aggiunto da noi. (5) Niente sondaggi, voti degli utenti, commenti, pubblicità elettorale o notifiche a favore di qualcuno. La diffusione di sondaggi è vietata nei 15 giorni prima del voto (legge 28/2000, art. 8; AGCOM ha sanzionato anche una testata online locale, delibera 192/26/CONS). (6) Nel silenzio elettorale (giorno prima e giorni del voto) la sezione mostra solo informazioni pratiche. (7) Un candidato che chiede una correzione va ascoltato e la modifica registrata. (8) Prima della pubblicazione la guida "Come si vota" va ricontrollata sulle istruzioni ufficiali del Ministero.

**Prime bozze scartate (23/12, `app-prove/elezioni/proposte-1/`).** Tutto in una pagina, Cinque domande, Le tappe, in color sabbia. Simone: "Troppo spenta come grafica, più vivace, moderna. Che sia facilmente comprensibile".

**Seconde bozze, da scegliere (`app-prove/elezioni/`, scuro, chiaro, testo molto grande; `confronto.png`, `confronto-chiaro-e-testo-grande.png`, `pagine-comuni.png`).** Fascia viola e fucsia con il disegno dell'urna, colori pieni con scritte scure, simboli grandi, poche parole. Ogni argomento ha il suo colore (blu candidati, verde programmi, giallo come si vota, corallo notizie, viola data): i colori indicano l'argomento, mai un candidato o un partito. Colore della sezione `--c-elezioni` #FF6FB5 scuro, #C2257A chiaro.
- **1 · Tasti colorati** (consigliata): quattro tasti grandi e l'ultima notizia. Pro: si capisce subito, sta in una schermata, resta uguale con tanti candidati. Contro: per il nome del candidato serve un tocco.
- **2 · Candidati in primo piano**: una scheda per candidato con i tasti Partiti, Programma, Notizie. Pro: nomi subito visibili. Contro: si allunga con ogni candidato.
- **3 · Percorso a colori**: le tappe fino ai risultati con "Siamo qui". Pro: spiega a che punto siamo. Contro: le notizie restano in basso, programmi senza un tasto proprio.
- **Uguali per tutte**: guida "Come si vota" in 5 passi, card nel menù affiancata al Bus (il menù resta alto come oggi; da provare il Bus stretto con un viaggio salvato). Barra: Home, Candidati, Notizie, Guida, Sezioni.

**Candidati più chiari e con la foto (23/12, richiesta di Simone, `app-prove/elezioni/candidati/`).** "I candidati devono essere più comprensibili, servirebbe anche una foto". La pagina unisce la fascia colorata, i candidati e i tasti Come si vota e Notizie. Per ogni candidato le stesse tre risposte: **Chi è, Chi lo sostiene, Cosa propone**, poi "Scopri di più" con partiti uno per riga, frase tra virgolette con fonte e notizie. **A** foto grande con il nome sopra; **B** (consigliata) foto e nome accanto, sta quasi tutta in una schermata. Con più candidati: una riga uguale per ognuno.
- **Regola delle foto (superata il 23/12: niente foto, solo iniziali)**: stesso formato per tutti, solo ritaglio, nessun ritocco; chi non l'ha data ha la sagoma. La foto delle bozze è presa da Aprilia News (articolo del 9/12/2026) **solo per la prova**: per l'app pubblicata serve una foto data o autorizzata dal candidato, da chiedere a tutti allo stesso modo.

**Colori più tranquilli, titolo e più candidati (23/12, `app-prove/elezioni/colori-titoli/`).** Simone: "Colori troppo sgargianti. Titolo Chi si candida non mi piace. Fammi esempi alternativi e fammi vedere come compare con altri candidati di esempio". Via la fascia viola e i tasti a colori pieni: un solo colore tenue per la sezione. Da scegliere:
- **Colore** (`colori.png`): 1 blu (consigliato), 2 verde acqua, 3 sabbia.
- **Titolo** (`titoli.png`): 1 "I candidati sindaco" (consigliato), 2 "In corsa per il Comune", 3 "Conosci i candidati", 4 "Per la guida della città".
- **Più candidati** (`piu-candidati.png`): elenco (consigliato, entra in una schermata con 4 candidati e regge il testo molto grande) o riquadri a due colonne (foto grandi, ma con il testo molto grande diventa molto lungo).
- Con un solo candidato resta la scheda con Chi è, Chi lo sostiene, Cosa propone. I candidati di esempio sono inventati, con sagoma e scritta ESEMPIO: non entrano mai nell'app.

**Elenco compatto dei candidati (23/12, `app-prove/elezioni/compatti/`).** Simone: "Fai in modo che ogni candidato occupi meno spazio, falli entrare tutti". Ogni candidato è una riga bassa (foto tonda piccola, nome, coalizione), senza età né lavoro, che stanno nella sua pagina. Misurato: a 844 punti di altezza entrano tutti fino a 8 candidati senza scorrere (a 740 fino a 6; con 8 si scorre di poco); con il testo molto grande fino a 6, con 8 si scorre. Vale da due candidati in su; con uno solo resta la scheda con le tre risposte. Simone ha fatto togliere la banda colorata a sinistra del riquadro "Elezioni 2027" e la scritta sotto l'elenco (ordine alfabetico e nomi di esempio): l'ordine alfabetico resta la regola. Bozze con colore 1 (blu) e titolo "I candidati sindaco", ancora da confermare.

**Scelta di Simone (23/12, "Ok"):** elenco compatto, colore blu (`--n-a` #9DB7F5 scuro, #2F4E9E chiaro), titolo "I candidati sindaco".

**Pagina del candidato (23/12, da scegliere, `app-prove/elezioni/pagina-candidato/`).** Toccando un candidato: foto, nome, coalizione, una riga su chi è; poi Chi lo sostiene, Cosa propone, Notizie, con la fonte in fondo. **A** tutto in vista, una sezione sotto l'altra (si scorre). **B** (consigliata) tre voci chiuse che si aprono con un tocco: entra in una schermata. Chi non ha dati mostra "Non ancora comunicato" o "Ancora nessuna".

**Scelta di Simone (23/12): pagina "Tutto in vista", da migliorare. Versione migliorata (da approvare).** Foto, nome, coalizione e due righe su chi è; tre tasti Partiti / Proposte / Notizie che restano in alto e saltano alla parte giusta; partiti come targhette; frase del candidato con "Leggi l'articolo" e la scritta "Programma non ancora uscito"; due notizie e "Tutte le sue notizie"; in fondo Condividi e Candidato successivo; fonte dei dati. Idee per dopo (servono dati): programma originale quando esce, incontri pubblici in calendario, sito o pagina ufficiale del candidato, confronto per temi solo con programmi di tutti.

**"Cosa propone" da scorrere (23/12, richiesta di Simone, `app-prove/elezioni/pagina-candidato/proposte/`, da scegliere).** Più proposte visibili: A schede da scorrere di lato con i pallini (consigliata); B cerchi per argomento, un tocco cambia la frase. Ogni scheda ha solo un argomento, una frase tra virgolette del candidato, fonte e data, con il link all'articolo; nessun riassunto nostro. Prima di pubblicare le frasi vanno ricontrollate sugli articoli originali (quelle di Studio 93 lette tramite uno strumento che riassume le pagine).

**Scheda semplificata (23/12, "non si vede su quale candidato sono", `app-prove/elezioni/pagina-candidato/semplice/`, approvata il 23/12).** Foto e nome restano sempre in alto; partiti in una riga; proposte con i pallini; una sola notizia e "Tutte le sue notizie". Tolti i tre tasti Partiti / Proposte / Notizie, Condividi, Candidato successivo e la riga della fonte (la fonte dei partiti va rimessa in un punto discreto prima di pubblicare). Con testo normale sta tutta in una schermata.

**Card speciale nel menù (23/12, `app-prove/elezioni/card-menu/`, scelta la A, in cima).** Striscia azzurra piena e bassa, "Elezioni 2027 · 1 candidato sindaco", senza foto (per non favorire un candidato). A in cima (consigliata), B sotto le Notizie, C in fondo. Per farla stare senza scorrere su schermo da 844 punti le altre card si stringono un poco; a 740 punti, con la zona rifiuti scelta, si scorre di circa 60 punti.

**Movimento della card (23/12, `card-menu/movimenti.gif`, scelta la 4: urna e scritte insieme).** Richiesta: stessa dimensione, ma deve muoversi. 1 la scheda entra nell'urna; 2 le scritte si alternano; 3 un lampo di luce; 4 1 e 2 insieme (consigliato). Con "meno animazioni" attivo sul telefono la card resta ferma.

**Come si aggiorna la sezione (spiegato il 23/12, da costruire).** Da sola: le notizie sui candidati e sulle elezioni, prese dai siti che l'app già legge, e il numero dei candidati nella card (contato dall'elenco). A mano dopo conferma di Simone: nuovi candidati, partiti, foto, programma, frasi, data del voto. Il raccoglitore segnala i possibili nuovi candidati, ma non li pubblica: un nome "disponibile" non è un candidato. I dati stanno in `dati/elezioni.json`, quindi cambiano senza installare una nuova versione.

**Passi dopo la scelta.** 1) `dati/elezioni.json` e controlli; 2) pagina e card; 3) notizie sulle elezioni con archivio proprio; 4) aggiornamenti a ogni tappa. Dopo il voto la sezione resta con i risultati e poi si toglie dal menù.

### 3.6 Carburanti (28/12): scelte card C e pagina 1

**Dati:** file aperti del Ministero delle Imprese (MIMIT, licenza IODL 2.0): prezzi e anagrafica dei distributori, separatore `|`, prezzi delle 8 del giorno prima. Il 27/12 ad Aprilia: 42 distributori, 34 con un prezzo. Vanno scartati i prezzi oltre 8 giorni e quelli impossibili, e controllate le posizioni. Piano completo (carburanti, poi cinema): documento "Piano: carburanti e cinema in Aprilia Live" nel progetto.

Schermate con dati veri in `app-prove/carburanti/` (`confronto-card.png`, `confronto-pagina.png`).

**Card nel menù** (colore arancione):

| | Dove | Pro | Contro |
|---|---|---|---|
| A | Striscia intera sopra Rifiuti | Prezzo e distributore ben leggibili | Il menù si allunga: con la zona rifiuti scelta bisogna scorrere |
| B | Metà riga accanto a Rifiuti | Card grande | Con la zona scelta il testo dei rifiuti si taglia e il menù scorre |
| **C (consigliata)** | Terza card in basso con Necrologi e Numeri utili | Il menù resta alto uguale e nulla si sposta | Card piccola: solo il prezzo più basso |

**Pagina:** 1 Classifica (consigliata: riquadro del più economico e poi l'elenco), 2 Mappa con i prezzi, 3 Tabella con benzina, gasolio e GPL insieme. In basso in tutte: Home, Prezzi, Vicino a me, Mappa, Sezioni. La mappa della 2 si può aggiungere alla 1 con il tasto "Mappa".

**Scelta di Simone (28/12): card C e pagina 1, con la mappa migliorata.** Costruita nella **0.23.0** e unita il 28/12.

**Cosa c'è**
- **Menù:** terza card arancione accanto a Necrologi e Numeri utili, con il prezzo più basso del carburante scelto.
- **Classifica:** riquadro "Il più economico", poi l'elenco con via, data del prezzo, self o servito e tasto per il navigatore. "Vicino a me" ordina per distanza in linea d'aria.
- **Mappa:** a tutta pagina, cartellini con prezzo e marchio colorati per fascia (basso, medio, alto); dove si affollano restano pallini. In basso i tre più economici entro 3 km; toccando un distributore: distanza, data, risparmio su 50 litri (non per il metano), "Portami lì", "Tutti i prezzi".
- **Computer:** elenco a sinistra e mappa a destra. **Google:** `/carburanti` con la classifica già scritta.
- **Posizione:** si chiede solo con "Vicino a me" o ◎, resta sul dispositivo. Senza posizione le distanze si misurano dal centro.

**Dati** (`raccoglitore/src/carburanti.mjs`, `dati/carburanti.json`)
- **Tempo reale (0.30.1, scelta di Simone, 28/12):** ai file si aggiunge la ricerca dell'Osservaprezzi del Ministero (`carburanti.mise.gov.it/ospzApi/search/zone`), riletta ogni ora; per ogni distributore e carburante vince il dato più recente. Se non risponde restano i file. Per questa ricerca non ci sono regole di riuso scritte (non trovate il 28/12): se il Ministero la chiude o lo chiede, si toglie.
- I file si scaricano insieme alla ricerca (prima si controlla il `robots.txt`); si usano solo i carburanti normali, il self se c'è.
- Si scartano i prezzi più vecchi di 8 giorni e quelli lontani dalla media (sotto 0,75 o sopra 1,3 volte). Se il file del Ministero è rotto restano i dati di prima.
- Se l'ultima lettura ha più di 3 giorni, app e sito non mostrano i prezzi.
- **Correzioni** (`dati/config/carburanti.json`, dal pannello): nascondere un distributore, cambiare nome, via o posizione. Due distributori sulla Pontina (km 42,236 e km 38+405) hanno nei dati quasi le stesse coordinate: uno è da correggere.

**Altre fonti, valutate il 28/12:** Prezzibenzina vieta di copiare i prezzi senza permesso scritto (info@prezzibenzina.it); i dati di Google sono a pagamento e non si possono mostrare con una mappa non di Google; gli altri siti ripubblicano il Ministero. Il distributore deve comunicare il prezzo a ogni cambio e almeno ogni settimana, anche se non cambia.

Schermate dell'app finita: `app-prove/carburanti/versione-0.23.0/`.

## 4. Altre funzioni utili, in ordine

Utilità per i cittadini e fatica per farle (dati da verificare prima di ogni sezione).

| # | Funzione | Utilità | Difficoltà | Note |
|---|---|---|---|---|
| 1 | **Numeri utili ed emergenze** | Molto alta | Facile | 112, guardia medica, Comune 06 92018201, Polizia locale, Asl, eco sportello; tasto chiama. Era già nei prossimi passi |
| 2 | **Uffici comunali** | Alta | Facile | Indirizzi, orari, telefoni, link per prenotare (carta d'identità, anagrafe, tributi) |
| 3 | **Avvisi del Comune** | Alta | Media | Ordinanze, chiusura scuole, strade chiuse, scadenze: dalle pagine "Novità" del Comune |
| 4 | **Allerte meteo automatiche** | Alta | Media | Già in programma (5.11): striscia solo con allerta vera |
| 5 | **Eventi del weekend** | Alta | Media | Agenda presa dalle notizie di "Eventi e cultura" e dal Comune, con data e luogo |
| 6 | **Prezzi dei carburanti** | Media-alta | Media | Il Ministero (MIMIT) pubblica ogni giorno i prezzi di tutti i distributori come dati aperti: i più economici di Aprilia |
| 7 | **Mercati e fiere** | Media | Facile | Giorni e luoghi dei mercati settimanali, scritti a mano |
| 8 | **Scuole** | Media | Facile | Calendario scolastico del Lazio, vacanze, iscrizioni, link mensa |
| 9 | **Treni** | Media | Media | Stazioni di Aprilia e Campoleone, link agli orari ufficiali e agli scioperi (dalla sezione Viabilità) |
| 10 | **Cinema e teatro** | Media | Media | Programmazione delle sale vicine, solo con permesso |
| 11 | **Defibrillatori (DAE)** | Media | Media | Mappa dei defibrillatori, se esiste un elenco ufficiale |
| 12 | **Segnalazioni** (buche, lampioni, rifiuti abbandonati) | Media | Impegnativa | Serve qualcuno che le legga e le giri al Comune (guida 2.9) |
| 13 | **Notifiche importanti** | Alta | Media | Solo allerte, chiusure scuole, rifiuti di domani; serve l'APK |

**Consiglio di ordine dei lavori:** menù a schede → Numeri utili → Raccolta differenziata → Bus urbani (dati Astral trovati il 21/12 sera, sezione 3.2) → Uffici e avvisi del Comune → Eventi → Necrologi (dopo l'accordo con le agenzie) → il resto.

## 5. Nome e descrizione

Il nome **Aprilia Live** va bene anche per un'app di servizi. Si toglie solo "News" dal nome completo ("Aprilia Live News" → "Aprilia Live") e il sottotitolo diventa per esempio "La tua città in tasca" o "Notizie e servizi di Aprilia". Il nuovo nome e la nuova descrizione del progetto su Claude li cambia Simone (o la chat del progetto).

## 5 bis. Da dove partire: prima i dati o prima le schermate? (21/12)

**Consiglio: tutte e due insieme, a piccoli passi, partendo da quello che è già pronto.**
1. **Menù C con le sezioni che hanno già i dati** (Notizie, Meteo, Farmacie) più **Numeri utili** (lista corta scritta a mano). Si vede e si usa subito, versione 0.2.0. Le schede Rifiuti, Bus, Eventi e Necrologi non compaiono finché i loro dati non sono pronti.
2. **Intanto i dati dei rifiuti**: il programma che legge i 6 PDF, con le prove su ogni data e l'elenco delle località per zona. È il dato più utile ogni giorno e ora sappiamo che si legge bene. Poi la sezione Rifiuti e la riga "Stasera esponi" nel menù.
3. **Dati dei bus**: GTFS delle linee AP letto in automatico dal repository pubblico di Astral (sezione 3.2), poi la sezione Bus.
4. Eventi (dalle notizie di Eventi e cultura) e Necrologi (dopo l'accordo con le agenzie).

| Strada | Pro | Contro |
|---|---|---|
| **Prima tutti i dati, poi le schermate** | Quando esce, il menù è già completo e senza buchi | Per settimane non si vede niente di nuovo; i dati si controllano peggio senza vederli nell'app; i calendari dei rifiuti cambiano a marzo |
| **Prima tutte le schermate, poi i dati** | Si vede subito com'è | Schede vuote o con dati finti: si rischia di mostrare informazioni sbagliate (regola del progetto: mai un dato sbagliato) |
| **Insieme a piccoli passi (consigliata)** | Ogni passo si usa subito ed è controllato; i dati difficili si preparano mentre il menù è già in uso | Il menù si riempie un po' alla volta |

## 6. Scelte per Simone

1. ✅ Bozza C (21/12), senza notizie in evidenza. Ora: quale soluzione per "Oggi ad Aprilia" (C1-C5, o un misto).
2. Quali sezioni subito e in che ordine (consiglio sopra).
3. Il sottotitolo nuovo dell'app.
4. ✅ Nessuna richiesta a nessuno (Simone, 21/12): zona scelta a mano.
5. Necrologi: partire con il solo link o aspettare l'accordo con le agenzie.
6. Numeri utili: quale bozza (A, B, C o D, consiglio A) e se tenere la card nel menù con i tasti 112 e Guardia medica (3.4).
7. Barra in basso: quale bozza (A, B o C, consiglio A) e, con A, quali tre sezioni fisse nella barra (1 bis).

**Costruito nella 0.9.0 (21/12).** Logica in `app/js/barra.js` (provata in `test/barra.test.mjs`: tasti, tasto acceso, scelte), pagine in `app/js/viste-barra.js` (barra, foglio Altro con il **112** in alto, tasti lente/segnalibro nelle Notizie e Impostazioni nel menù; dalla 0.36.0 lì c'è Condividi l'app e le Impostazioni si aprono dal foglio), scelta dei tre tasti in Impostazioni > Barra in basso (`barra` in `memoria.js`, di base Notizie, Meteo, Rifiuti). Il tasto Indietro chiude prima il foglio Altro. **Correzione richiesta da Simone:** tirando giù per aggiornare (o scorrendo tra le categorie) la pagina ora scivola *sotto* la barra, che resta ferma (`.barra` con `z-index` sopra la pagina). Schermate in `app-prove/barra-navigazione/versione-0.9.0/`. Ricerca unica in tutta l'app (idea della bozza B) e Cerca/Salvate: ancora da fare in un secondo passo.

**Barra utile alla scheda aperta (21/12, seconda richiesta di Simone: "il menù in basso funzionale alla scheda aperta").** Scelta la direzione "strumenti della scheda + Sezioni" (nel menù resta la barra della 0.9.0). Tre varianti in `app-prove/barra-navigazione/strumenti-della-scheda/` (scuro, chiaro, testo molto grande; `confronto.png`, `P1/P2/P3-tutte-le-schede.png`). Strumenti per scheda: **Notizie** Top, Categorie, Cerca, Salvate; **Farmacie** Di turno, Aperte ora, Vicino a me, Cerca; **Meteo** Ore, Giorni, Aria, Allerte; **Rifiuti** Oggi, Calendario, Cosa butto?, Zona; **Necrologi** Esequie, Decesso, Cerca nome; **Numeri utili** 112, Salute, Comune, Cerca.
- **P1 (consigliata)**: Home · 3 strumenti · Sezioni. Home sempre a sinistra e Sezioni sempre a destra nello stesso posto (il foglio con tutte le schede e il 112), i tre strumenti in mezzo.
- **P2**: 4 strumenti · Sezioni, senza Home in basso (resta la freccia ‹ in alto): più strumenti ma Home meno a portata.
- **P3**: Home · Sezioni · 2 strumenti · azione principale evidenziata a pillola (Vicino a me, Cosa butto?): molto chiara ma i tasti cambiano posto da una scheda all'altra.
**Scelta di Simone: P1. Costruita nella 0.9.0** (stessa PR): in ogni scheda la barra è Home · 3 strumenti · Sezioni (strumenti in `barra.js` `STRUMENTI`, azioni in `viste-barra.js` `usaStrumento`: scorrono al punto giusto della pagina o usano il comando che c'è già; il tasto acceso segue l'ultimo toccato, in Notizie la categoria, in Necrologi la parte della pagina). Notizie: Top, Categorie (foglio con tutte le categorie), Cerca. Farmacie: Di turno, Aperte ora, Vicino a me. Meteo: Ore, Giorni, Aria. Rifiuti: Oggi, Calendario, Cosa butto?. Necrologi: Funerali, Già svolti, Cerca (dalla 0.12.1; prima Esequie, Decesso, Cerca) nome. Numeri utili: 112, Salute, Comune. Il foglio Sezioni (112, tutte le schede, Cerca, Salvate, Impostazioni) è uguale al foglio Altro del menù. Con il testo grande le scritte dei tasti vanno a capo. Schermate in `app-prove/barra-navigazione/versione-0.9.0/`.

## Menù più moderno: tre bozze (23 dicembre 2026, da scegliere)

Simone: il menù è funzionale ma "un po' datato", serve un ammodernamento "senza esagerare". Bozze in `app-prove/menu-iniziale/ammodernamento/` (`confronto.png` scuro, `confronto-chiaro.png`, `confronto-testo-grande.png`, e le schermate singole anche a 844 punti di altezza).

**Cosa lo fa sembrare datato:** il contorno colorato su ogni card; il nome della sezione più grande dell'informazione; sette quadrati a colore pieno e sette frecce con lo stesso peso; nessuna foto nella card Notizie; il carattere Manrope indicato in `stile.css` ma mai incluso nell'app, quindi si vede quello del telefono.

**In comune alle tre bozze:** niente contorni, nome piccolo e informazione grande, più spazio, carattere Manrope incluso (file di circa 25 KB), foto della notizia, card Elezioni invariata. A 844 e 915 punti entrano intere nello schermo; con il testo molto grande si scorre, come oggi.

- **1 · Ritocco pulito:** stesso ordine di oggi, simboli dai colori tenui, foto piccola nelle Notizie.
- **2 · Riquadri con foto (consigliata):** foto grande della notizia in alto, Meteo e Farmacie affiancati, poi Rifiuti, Bus, Necrologi e Numeri utili. L'indirizzo della farmacia resta nella pagina Farmacie.
- **3 · Cielo e colori:** meteo in testa su sfondo color cielo, card sfumate nel colore della sezione. La più vivace e la più lontana dallo stile di oggi.

Da curare nella costruzione: notizia senza foto (segnaposto della categoria), contrasto alto, tasti grandi e gli altri stili dell'app.

### Secondo giro (23 dicembre)

Simone: "2 e soprattutto la 3 mi intrigano molto. Fai altri esempi su questa linea. Nel caso mescola, deve essere bella da vedere." Quattro varianti in `giro-2/`:

- **4 · Cielo e foto:** meteo sul cielo, foto grande della notizia, card sfumate tenui.
- **5 · Foto in testa:** la foto occupa tutta la parte alta, il meteo diventa un riquadro, card a colori pieni.
- **6 · Colori pieni (consigliata):** come la 4, con card a colori pieni e scritte bianche.
- **7 · Vetro colorato:** sfondo sfumato a più colori e card trasparenti.

Da curare nella costruzione: colore del cielo secondo ora e tempo, notizie con foto mancante, poco chiara o verticale, contrasto alto e gli altri stili.

### Terzo giro (23 dicembre)

Simone: "Ok C ma leviamo le elezioni, troppo presto. Togliamo proprio la scheda. Dammi altre alternative a questa C." La C è **Colori pieni**. La scheda Elezioni si spegne con `attiva: false` in `dati/elezioni.json` (lavoro separato). Quattro alternative in `giro-3/`:

- **C1 · Come la C:** la stessa, senza Elezioni.
- **C2 · Simboli grandi (consigliata):** un simbolo grande e trasparente nell'angolo di ogni card.
- **C3 · Mosaico:** Farmacia alta a sinistra, Bus e Necrologi a destra, Numeri utili a tutta larghezza.
- **C4 · Tinte chiare:** colori chiari e vivaci con scritte scure.

### Scelta e costruzione (23 dicembre, versione 0.16.0, approvata il 23/12)

Simone: "Ok ai simboli grandi ma stai attento alle sovrapposizioni con le scritte e che si adattino alle dimensioni degli schermi."

- **Menù:** meteo in alto sul cielo, foto grande della notizia (scorre da sola o col dito), Farmacie e Bus affiancati, Rifiuti, Necrologi e Numeri utili (`app/js/viste-menu.js`, fine di `app/css/stile.css`). Carattere Manrope incluso (`app/font/`).
- **Niente sovrapposizioni:** il simbolo ha uno spazio suo (sotto le scritte nelle card alte, accanto in quelle larghe) e si rimpicciolisce con quello spazio.
- **Schermi:** sotto gli 800 punti di altezza tutto si stringe. Controllate nel browser 27 combinazioni (da 320×568 a 600×960, tre misure di testo, chiaro, scuro, contrasto alto): nessuna scritta sotto un simbolo. Con testo normale entra intero da 360×740 in su; sugli schermi più piccoli o con testo grande si scorre.
- **Non più nel menù:** tramonto (resta nel Meteo), indirizzo della farmacia (resta in Farmacie).
- La card Elezioni è spenta; se si riaccende compare sopra la foto.

### Aprire le Notizie più comodamente (23 dicembre, da scegliere)

Simone: la home piace, ma per aprire le Notizie bisogna toccare la parola "Notizie"; serve qualcosa di più fruibile. Tre proposte in `app-prove/menu-iniziale/notizie-piu-comode/`:

- **Barra sotto la foto (consigliata):** "Tutte le notizie ›" a tutta larghezza.
- **Titoli e tasto:** altri due titoli sotto la foto, poi il tasto.
- **Tasto grande sulla foto:** in alto a destra.

**Scelta e costruzione (versione 0.16.1, approvata il 23/12):** dopo le proposte Simone scrive "Ok bene. Il meteo però occupa troppo spazio e c'è del vuoto tra la temperatura e il simbolo". Inteso come sì alla barra consigliata.

- **Barra "Tutte le notizie"** sotto la foto, al posto della parola "Notizie" sulla foto; i pallini passano in alto a sinistra.
- **Meteo in una fascia sola:** simbolo, gradi e subito accanto tempo, massima e minima, pioggia e vento. Lo spazio guadagnato va alla foto.
- Ricontrollate le 27 combinazioni di schermo: nessuna sovrapposizione.
- **Foto più bassa** (poi Simone: "Forse le notizie occupano troppo spazio, soprattutto la foto"): circa un quinto dello schermo, lo spazio che resta va alle altre schede.

**Titoli delle card (versione 0.16.2, approvata e pubblicata).** Simone: "I titoli delle cards devono essere un po' più grandi o comunque più visibili." Titoli da 13 a 17 punti, in grassetto pieno (15 sugli schermi bassi). Con testo grande o schermi stretti, in Necrologi e Numeri utili il simbolo va sotto la scritta (come in Farmacia e Bus): il titolo non si spezza e il simbolo resta grande.

**Notizie più alte nella Home (versione 0.39.1, 31/12, richiesta di Simone).** "Voglio che le notizie occupino un po' più di spazio in altezza [...] un 20% in più se possibile", "sposta la data nello spazio vuoto in alto", "un po' alle cards si può togliere, un pochino". Prima e dopo in `app-prove/menu-iniziale/versione-0.39.1/`.

- **Data** su due righe (giorno, poi data) tra il nome e il tasto Condividi: la riga sotto il nome non c'è più.
- **Notizie** (foto e barra) da 229 a 276 punti su un telefono come quello di Simone (433×865): +20%. Le altre card perdono circa un decimo (Farmacia e Trasporti da 175 a 155, Rifiuti da 110 a 100, le tre in basso da 127 a 117); scritte uguali, simboli di Farmacia e Trasporti un po' più piccoli.
- **Come funziona** (`.menu-foto` in `app/css/stile.css`): le notizie prendono per prime lo spazio libero fino a `--alta-notizie` (276 punti; 206 sotto gli 800 di altezza), il resto va alle altre card. Dove non c'è posto restano come prima, quindi non fanno mai scorrere il menù.
- **Schermi provati:** 360×740 +14%, 412×822 +16%, 390×844 e 412×915 +20%, tutti senza scorrere. Su 360×640, 320×568 e con testo grande o molto grande l'altezza delle notizie non cambia e si scorre un po' meno di prima. Nessuna scritta sotto un simbolo; la data più lunga ("Mercoledì 30 settembre 2026") entra anche a 320 punti con testo molto grande.
