# Aprilia Live

App gratuita per i cittadini di Aprilia (LT): notizie dai siti locali, meteo, farmacie e altri servizi utili con menù iniziale a schede e calendario della raccolta differenziata per zona e annunci dei necrologi con le esequie e numeri utili di Aprilia e trasporti (bus urbani, bus Cotral e treni): si dice dove si va, l'app parte da dove si è e mostra i passi da fare con una mini mappa, più le fermate vicine e i loro orari.
Si installa da aprilialive.it/app: Android (un tasto solo) e iPhone (app web). Italiano, senza pubblicità.

Documento principale con tutto il progetto: [docs/PROGETTO.md](docs/PROGETTO.md). Piano dell'app multifunzione: [docs/APP-MULTIFUNZIONE.md](docs/APP-MULTIFUNZIONE.md). Piano di pannello admin, versione desktop e hosting: [docs/PANNELLO-E-DESKTOP.md](docs/PANNELLO-E-DESKTOP.md). App Android e installazione: [docs/APP-ANDROID.md](docs/APP-ANDROID.md)

## Cartelle

| Cartella | Contenuto |
|---|---|
| `raccoglitore/` | Programma che legge i siti ogni 15 minuti, toglie i doppioni, assegna categorie e punteggio, sceglie la Top (`strumenti/`: controlli a mano) |
| `dati/` | File generati (`notizie.json`, `archivio.json`, `stato.json`, `giudizi.json`, `meteo.json`, `farmacie.json`, `turno.json`, `calendario-turni.json`, `rifiuti.json`, `necrologi.json`, `carburanti.json`: prezzi dei distributori, `bus.json`: orari dei bus urbani (Astral), `cotral.json` e `treni.json`: bus Cotral e treni che passano da Aprilia, `numeri.json`: scritto a mano con fonte e data di ogni numero, `elezioni.json`: candidati scritti a mano, `elezioni-notizie.json`: notizie sul voto, `messaggi.json` e `messaggi/`: i messaggi all'apertura scritti dal pannello, con le immagini) e impostazioni modificabili (`config/`) |
| `docs/` | Documenti del progetto (regole su giornali e privacy in [NORME-E-PRIVACY.md](docs/NORME-E-PRIVACY.md)) |
| `.github/workflows/` | Operazioni automatiche di GitHub |
| `app/` | L'app (web, installabile su iPhone; è la stessa che si vede nell'app Android) |
| `android/` | L'app Android: mostra aprilialive.it in una finestra sua, senza Chrome. La costruisce `android.yml`; `prova/` la apre su un telefono finto. Il file firmato sta in `app/app/` |
| `sito/` | Prepara il sito per aprilialive.it: `node sito/genera.mjs` scrive in `_sito/` una pagina vera per ogni servizio, già disegnata per il computer (`computer.mjs`) e leggibile da Google; `anteprime.mjs` decide immagine e testi dei link condivisi, `condivise.mjs` fa le pagine `/n/...` delle notizie condivise, `vecchi.mjs` e `rimedi.js` traducono l'app per i browser vecchi delle TV |
| `admin/` | Il pannello admin (`pubblico/`: pagine, `server/`: accesso, salvataggi e conteggi anonimi). Online su `admin.aprilialive.it` con `pubblica-pannello.yml` |
| `sicurezza/` | Copia di sicurezza del progetto fuori da GitHub e lettura delle scadenze di chiavi e dominio, controllo che le statistiche arrivino, una volta al giorno (`proteggi.yml`). Come si riprende una copia: [docs/SICUREZZA.md](docs/SICUREZZA.md) |

## Provare il raccoglitore

```
cd raccoglitore
npm test                 # prove automatiche, senza internet
node src/raccogli.mjs    # legge i siti veri e scrive dati/
node strumenti/confronta-top.mjs   # Top di ieri e oggi: prima e dopo le regole di varietà
node strumenti/controlla-categorie.mjs   # categorie, categorie dubbie (controllo prima della pubblicazione), raggruppamenti e possibili doppioni di tutto l'archivio, con il perché
node strumenti/misura-raggruppamento.mjs  # raggruppamento sul banco di prova (storie giuste decise a mano): fatti diversi uniti e fatti spezzati, anche nel tempo (--senza-toppe: prova di resistenza)
node strumenti/giudica-banco.mjs          # chiede al giudice (Claude) i casi dubbi del banco di prova (serve ANTHROPIC_API_KEY)
node strumenti/controlla-foto.mjs        # foto per fonte: quante mancano, se si caricano, quanto pesano e perché, pubblicità al posto delle foto (legge i siti veri)
```
Serve Node 20 o più recente. Una sola libreria, il pacchetto ufficiale di Claude per il giudice dei casi dubbi (`npm ci` nella cartella `raccoglitore`); senza, il raccoglitore funziona lo stesso con il giudice spento.

## Provare l'app sul computer

```
cd app && npm test       # prove della logica
# per vederla: servire la cartella app/ con dati/ accanto, es. `python3 -m http.server`
```

## Provare il pannello admin

```
cd admin && npm test            # accesso, salvataggi, conteggi
npm run prova -- --esempio      # lo apre su http://localhost:8787 con i dati del progetto (non li tocca) e conteggi inventati
```
Serve Node 22.

## Impostazioni (senza toccare il codice)

- `dati/config/siti.json`: siti letti, con `feed` e `soloAprilia` (per i giornali di provincia)
- `dati/config/categorie.json`: categorie, parole chiave (forti e deboli), sezioni dei siti e pesi degli indizi
- `dati/config/filtro-aprilia.json`: parole e testate (`fontiMoto`) per scartare l'Aprilia moto e le omonimie, e le notizie fuori tema senza legame con la città (`fuoriTema`: temi religiosi o generici, notizie nazionali)
- `dati/config/rilevanza.json`: parole, frasi e pesi per capire quali notizie sono importanti (e quali futili)
- `dati/config/siti-ignorati.json`: siti scartati dai suggerimenti mensili
- `dati/config/ranking.json`: pesi del punteggio, raggruppamento delle notizie (sezione `raggruppamento`: prima di cambiare un numero, misurare con `strumenti/misura-raggruppamento.mjs`), regole dell'ultim'ora e varietà della Top (sezione `top`)
- `dati/giudizi.json`: risposte del giudice (Claude) sui casi dubbi del raggruppamento, si possono correggere a mano. Il giudice si accende con il segreto `ANTHROPIC_API_KEY` in GitHub (Settings → Secrets and variables → Actions)
- `dati/config/linee-bus.json`: colore, nome breve e percorso in parole delle linee dei bus (gli orari arrivano da soli da Astral, Cotral e Trenitalia)
- `dati/config/correzioni.json`: correzioni manuali delle notizie (le scrive il pannello admin): categoria, in evidenza, nascosta, separata, unita
- `dati/config/pagine-google.json`: titoli e descrizioni per Google scritti dal pannello
- `dati/config/carburanti.json`: distributori nascosti o corretti (nome, via, posizione), scritti dal pannello
- `dati/suggerimenti-categorie.json`: proposte per migliorare le categorie (sezioni dei siti, correzioni dell'admin), da approvare
