# Aprilia Live diventa un'app multifunzione

> Piano del 21 dicembre 2026 (richiesta di Simone: "renderla un'app multifunzione vera e propria, con un menù iniziale a schede"). Aggiornato lo stesso giorno: Simone sceglie la bozza C senza notizie in evidenza e con un "Oggi ad Aprilia" più ricco (sezione 2 bis), consiglio su da dove partire (sezione 5 bis), necrologi (3.3).
> Stato (21/12, ore 18:30): **menù iniziale e schede Notizie, Meteo, Farmacie, Rifiuti, Necrologi e Numeri utili costruite, versione 0.8.0** (le altre si aggiungono quando esistono). Bus e le altre idee restano da fare; Numeri utili costruiti (3.4). Dettagli in `docs/PROGETTO.md`, sezione 13; schermate in `app-prove/menu-iniziale/versione-0.2.0/`.
> Proposta del 21/12: **riquadro della farmacia di turno** nella pagina Farmacie, 3 bozze in `app-prove/farmacie/riquadro-turno/`, **scelta A, costruita nella 0.9.3** (dettagli in `docs/PROGETTO.md`, sezione 5.11).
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
- **Dove vai** (si apre qui): la prima volta "Da quale fermata parti?"; poi "Parti da ... Cambia" e le mete a grandi tasti (stazione di Aprilia, stazione di Campoleone, centro, uffici comunali, cimitero, Campo di Carne, Campoverde, Tor San Lorenzo), ognuna con quando parte il prossimo bus, più "Un'altra fermata…". Le mete sono scritte in `app/js/bus.js` (`METE`), ognuna con le sue fermate.
- **Risposta**: "Il bus parte tra 7 min", "Prendi AP4", dove e quando si sale e si scende, "Se lo perdi" con le corse dopo, "Vedi tutto il percorso". Se a piedi si fa prima lo dice; se dalla propria fermata non c'è un bus diretto propone una fermata entro 700 metri; altrimenti lo scrive chiaro. **Solo bus diretti, senza cambi.**
- **Linee**: la linea è un percorso dall'alto in basso, una corsa alla volta (si sceglie l'orario di partenza), "Cambia direzione", la propria fermata evidenziata; toccando una fermata diventa quella di partenza.
- Il resto come nella 0.10.0: card nel menù, pagina Fermata, avvisi dalle notizie, orari programmati e mai in tempo reale.

### 3.3 Necrologi

**Costruito nella 0.4.0 (21/12).** Simone ha chiesto la lettura automatica. Fonte: l'elenco pubblico di **Aprilia News** (aprilianews.it/servizi/necrologi/): robots.txt permette la lettura, gli annunci li pubblicano le agenzie funebri (autorizzati dalle famiglie). Si prendono solo nome, età, data e luogo del decesso, le **Esequie** (giorno, ora, luogo, lette dalla frase dell'annuncio solo se tutto torna, altrimenti si mostra solo il link) e il link all'annuncio originale. Niente foto, niente testi copiati, niente Condividi, Mappa, filtri o ricerca (scelte di Simone); 30 giorni; il menù mostra solo quante esequie ci sono. Controllo delle agenzie (21/12): tutti gli annunci recenti di Aprilia News vengono dall'agenzia Fantini Zanettini; Funer24 ha una verifica anti-robot (non si legge, solo link); Necrologi Italia permette la lettura ed è una possibile seconda fonte. Dalla 0.6.0: lista riempita dall'archivio di Aprilia News (30 giorni, al massimo 150 annunci, un solo file riscritto a ogni giro), esequie in prima posizione fino a 2 ore dopo l'ora scritta, dati riletti ogni ora. Dalla 0.5.1 la pagina mostra i primi 10 annunci e "Mostra altri". Ottavari, mensili e annuali: Aprilia News li pubblica in una sezione "Ricorrenze" (solo nome e link, senza giorno e ora); provati e poi tolti per scelta di Simone (21/12), si possono riprendere. Dalla 0.4.3 le schede degli annunci sono più basse (link "Annuncio ↗" accanto al nome). Dalla 0.4.2 in cima alla pagina, su una riga, ci sono la ricerca per nome e i tasti "Esequie / Decesso" per ordinare (richieste di Simone). Da fare con l'APK: tasto "Chiedi la rimozione", che manda un messaggio all'admin e si gestisce nel pannello admin (scelta di Simone, 21/12). Il testo qui sotto è l'analisi iniziale.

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

**Costruito nella 0.9.0 (21/12).** Logica in `app/js/barra.js` (provata in `test/barra.test.mjs`: tasti, tasto acceso, scelte), pagine in `app/js/viste-barra.js` (barra, foglio Altro con il **112** in alto, tasti lente/segnalibro nelle Notizie e Impostazioni nel menù), scelta dei tre tasti in Impostazioni > Barra in basso (`barra` in `memoria.js`, di base Notizie, Meteo, Rifiuti). Il tasto Indietro chiude prima il foglio Altro. **Correzione richiesta da Simone:** tirando giù per aggiornare (o scorrendo tra le categorie) la pagina ora scivola *sotto* la barra, che resta ferma (`.barra` con `z-index` sopra la pagina). Schermate in `app-prove/barra-navigazione/versione-0.9.0/`. Ricerca unica in tutta l'app (idea della bozza B) e Cerca/Salvate: ancora da fare in un secondo passo.

**Barra utile alla scheda aperta (21/12, seconda richiesta di Simone: "il menù in basso funzionale alla scheda aperta").** Scelta la direzione "strumenti della scheda + Sezioni" (nel menù resta la barra della 0.9.0). Tre varianti in `app-prove/barra-navigazione/strumenti-della-scheda/` (scuro, chiaro, testo molto grande; `confronto.png`, `P1/P2/P3-tutte-le-schede.png`). Strumenti per scheda: **Notizie** Top, Categorie, Cerca, Salvate; **Farmacie** Di turno, Aperte ora, Vicino a me, Cerca; **Meteo** Ore, Giorni, Aria, Allerte; **Rifiuti** Oggi, Calendario, Cosa butto?, Zona; **Necrologi** Esequie, Decesso, Cerca nome; **Numeri utili** 112, Salute, Comune, Cerca.
- **P1 (consigliata)**: Home · 3 strumenti · Sezioni. Home sempre a sinistra e Sezioni sempre a destra nello stesso posto (il foglio con tutte le schede e il 112), i tre strumenti in mezzo.
- **P2**: 4 strumenti · Sezioni, senza Home in basso (resta la freccia ‹ in alto): più strumenti ma Home meno a portata.
- **P3**: Home · Sezioni · 2 strumenti · azione principale evidenziata a pillola (Vicino a me, Cosa butto?): molto chiara ma i tasti cambiano posto da una scheda all'altra.
**Scelta di Simone: P1. Costruita nella 0.9.0** (stessa PR): in ogni scheda la barra è Home · 3 strumenti · Sezioni (strumenti in `barra.js` `STRUMENTI`, azioni in `viste-barra.js` `usaStrumento`: scorrono al punto giusto della pagina o usano il comando che c'è già; il tasto acceso segue l'ultimo toccato, in Notizie la categoria, in Necrologi l'ordine). Notizie: Top, Categorie (foglio con tutte le categorie), Cerca. Farmacie: Di turno, Aperte ora, Vicino a me. Meteo: Ore, Giorni, Aria. Rifiuti: Oggi, Calendario, Cosa butto?. Necrologi: Esequie, Decesso, Cerca nome. Numeri utili: 112, Salute, Comune. Il foglio Sezioni (112, tutte le schede, Cerca, Salvate, Impostazioni) è uguale al foglio Altro del menù. Con il testo grande le scritte dei tasti vanno a capo. Schermate in `app-prove/barra-navigazione/versione-0.9.0/`.
