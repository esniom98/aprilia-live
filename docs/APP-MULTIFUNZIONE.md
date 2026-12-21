# Aprilia Live diventa un'app multifunzione

> Piano del 21 dicembre 2026 (richiesta di Simone: "renderla un'app multifunzione vera e propria, con un menù iniziale a schede").
> Stato: **solo proposta, nessun codice dell'app è cambiato**. Si parte dopo le scelte di Simone (in fondo).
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

## 2. Tre bozze grafiche (cartella `app-prove/menu-iniziale/`)

`confronto.png` le mette affiancate, scure sopra e chiare sotto. Dati di esempio.

| Bozza | Com'è | Pro | Contro |
|---|---|---|---|
| **A · Griglia di schede** (`A-griglia-*.png`) | Scheda larga Notizie in alto, poi riquadri 2 per riga con icona, nome e informazione viva | Molto chiara, tante informazioni a colpo d'occhio, stile vicino all'app di oggi | Con molte sezioni serve scorrere |
| **B · Elenco grande** (`B-elenco-*.png`) | Meteo grande colorato in alto, poi una riga larga per sezione con freccia › | La più facile per chi vede poco o usa testo grande; si allunga bene con nuove sezioni | Meno "da app moderna", una sola informazione per riga |
| **C · Icone + notizie** (`C-icone-e-notizie-*.png`) | 8 icone tonde come sul telefono, riquadro "Oggi ad Aprilia", sotto le 3 notizie in evidenza | Le notizie restano subito visibili; tutte le sezioni in un colpo | Più piena; le icone da sole dicono meno delle schede |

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

**Come si caricano i dati.** I calendari sono PDF, quindi si trascrivono **una volta a semestre** in `dati/config/rifiuti.json`, con una prova automatica che confronta giorni e zone; Simone li controlla prima di pubblicare. Prima conviene **scrivere a Progetto Ambiente / Comune** per avere il permesso e, se possibile, l'elenco delle vie in un file. Se i dati del semestre nuovo non ci sono ancora, la scheda manda solo al sito ufficiale (mai un giorno sbagliato).

### 3.2 Trasporto pubblico urbano (bus)

**Cosa c'è (controllato il 21/12/2026).** I bus urbani di Aprilia fanno parte dell'**Unità di Rete 10 Litorale Sud**, coordinata da **Astral** per la Regione Lazio ([pagina del Comune](https://www.comune.aprilia.lt.it/trasporto-pubblico-locale), [avviso del servizio invernale](https://www.comune.aprilia.lt.it/novita/avviso-trasporto-pubblico-urbano-e-interurbano-unita-di-rete-10-litorale-sud-comunicazione)). Linee con sigla **AP** (es. AP4, che va anche alla stazione). Programma invernale **dal 14 settembre 2026 all'8 giugno 2027**. Orari e mappe sul portale [udr.astralspa.it](https://udr.astralspa.it/) ("Trova il tuo orario"), numero verde Astral 800 936 373. Le corse verso Roma, Latina e i paesi vicini sono **Cotral** ([programma per Comune](https://servizi.cotralspa.it/UDR2026)); Cotral pubblica anche i dati in formato GTFS (il formato standard degli orari) nella sua sezione open data.
**Non abbiamo trovato** dati aperti (GTFS) per le linee urbane delle Unità di Rete, né il tempo reale. App come Moovit hanno gli orari ma non si possono copiare.

**Come strutturarla.**
- Elenco linee (AP1, AP2...) con colore, capolinea e percorso in parole.
- Tocco su una linea: fermate in ordine e orari, divisi per **feriali / sabato / festivi**, con la prossima corsa evidenziata.
- "Le mie fermate": si salva la fermata sotto casa, e la scheda del menù dice "AP4 per la stazione: 10:42".
- In alto sempre "Orari validi fino all'8 giugno 2027 · fonte Astral", e il link alla fonte. Niente "tempo reale" finto.

**Dati, in tre passi.** (1) Trascrivere gli orari urbani da Astral in `dati/config/bus.json` (sono poche linee), con le date di validità; quando scade il programma la sezione avvisa e manda al sito. (2) Chiedere ad Astral il file GTFS delle linee di Aprilia (così si aggiorna da solo). (3) Più avanti le corse Cotral da Aprilia con il loro GTFS, se la licenza lo permette, e il link ai treni dalla stazione di Aprilia e di Campoleone.

### 3.3 Necrologi

**Cosa c'è.** Gli annunci li pubblicano le agenzie funebri, su siti come [Funer24 - Aprilia](https://www.funer24.com/necrologi/aprilia/) (oltre 2.200 annunci per Aprilia, "tutti i diritti riservati", nessun feed) o [Necrologi Italia](https://www.necrologi-italia.it/manifesti-funebri/5868/Aprilia), e con i manifesti in città. **Non si possono copiare** senza permesso.

**Sensibilità e privacy.** Sono notizie di dolore e di famiglie vere: le regole devono essere severe.
- Solo annunci **mandati o autorizzati** da chi ne ha il diritto (agenzia funebre con il consenso della famiglia). Per la legge italiana i dati di una persona scomparsa li tutelano i familiari.
- Si mostra solo: nome, età, data, luogo e ora del funerale, agenzia. Foto solo se la manda l'agenzia.
- Nessun commento, nessuna notifica, niente classifiche, niente nella Top delle notizie. Grafica sobria (grigio).
- L'annuncio sparisce da solo dopo **30 giorni**. Tasto "Chiedi la rimozione" sempre visibile: si toglie subito, senza domande.

**Come partire.** Fase 1: la scheda apre la pagina dei necrologi di Aprilia su un sito delle agenzie (solo un link, come per le farmacie all'inizio). Fase 2: accordo con 2-3 agenzie funebri di Aprilia, che mandano gli annunci con un modulo semplice (poi Simone approva) o con un loro feed. Bozza della lettera da preparare dopo la scelta.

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

**Consiglio di ordine dei lavori:** menù a schede → Numeri utili → Raccolta differenziata → Bus urbani → Uffici e avvisi del Comune → Eventi → Necrologi (dopo l'accordo con le agenzie) → il resto.

## 5. Nome e descrizione

Il nome **Aprilia Live** va bene anche per un'app di servizi. Si toglie solo "News" dal nome completo ("Aprilia Live News" → "Aprilia Live") e il sottotitolo diventa per esempio "La tua città in tasca" o "Notizie e servizi di Aprilia". Il nuovo nome e la nuova descrizione del progetto su Claude li cambia Simone (o la chat del progetto).

## 6. Scelte per Simone

1. Quale bozza del menù: A, B o C (o un misto).
2. Quali sezioni subito e in che ordine (consiglio sopra).
3. Il sottotitolo nuovo dell'app.
4. Se va bene scrivere a Progetto Ambiente, Astral e alle agenzie funebri per chiedere dati e permessi.
5. Necrologi: partire con il solo link o aspettare l'accordo con le agenzie.
