# Aprilia Live

App gratuita con le notizie della città di Aprilia (LT), raccolte dai siti locali.
Android (APK) e iPhone (app web installabile). Italiano, senza pubblicità.

Documento principale con tutto il progetto: [docs/PROGETTO.md](docs/PROGETTO.md)

## Cartelle

| Cartella | Contenuto |
|---|---|
| `raccoglitore/` | Programma che legge i siti ogni 15 minuti, toglie i doppioni, assegna categorie e punteggio, sceglie la Top (`strumenti/`: controlli a mano) |
| `dati/` | File generati (`notizie.json`, `archivio.json`, `stato.json`, `meteo.json`, `farmacie.json`, `turno.json`) e impostazioni modificabili (`config/`) |
| `docs/` | Documenti del progetto |
| `.github/workflows/` | Operazioni automatiche di GitHub |
| `app/` | L'app (web, installabile su iPhone; da qui nasce anche l'APK Android) |
| `admin/`, `sito/` | (in arrivo) pannello admin, pagina di download |

## Provare il raccoglitore

```
cd raccoglitore
npm test                 # prove automatiche, senza internet
node src/raccogli.mjs    # legge i siti veri e scrive dati/
node strumenti/confronta-top.mjs   # Top di ieri e oggi: prima e dopo le regole di varietà
node strumenti/controlla-categorie.mjs   # categorie, categorie dubbie (controllo prima della pubblicazione), raggruppamenti e possibili doppioni di tutto l'archivio, con il perché
node strumenti/misura-raggruppamento.mjs  # raggruppamento sul banco di prova (storie giuste decise a mano): fatti diversi uniti e fatti spezzati, anche nel tempo
node strumenti/controlla-foto.mjs        # foto per fonte: quante mancano, se si caricano, quanto pesano e perché (legge i siti veri)
```
Serve Node 20 o più recente. Nessuna libreria da installare.

## Provare l'app sul computer

```
cd app && npm test       # prove della logica
# per vederla: servire la cartella app/ con dati/ accanto, es. `python3 -m http.server`
```

## Impostazioni (senza toccare il codice)

- `dati/config/siti.json`: siti letti, con `feed` e `soloAprilia` (per i giornali di provincia)
- `dati/config/categorie.json`: categorie, parole chiave (forti e deboli), sezioni dei siti e pesi degli indizi
- `dati/config/filtro-aprilia.json`: parole e testate (`fontiMoto`) per scartare l'Aprilia moto e le omonimie
- `dati/config/rilevanza.json`: parole, frasi e pesi per capire quali notizie sono importanti (e quali futili)
- `dati/config/siti-ignorati.json`: siti scartati dai suggerimenti mensili
- `dati/config/ranking.json`: pesi del punteggio, raggruppamento delle notizie (sezione `raggruppamento`: prima di cambiare un numero, misurare con `strumenti/misura-raggruppamento.mjs`), regole dell'ultim'ora e varietà della Top (sezione `top`)
- `dati/config/correzioni.json`: correzioni manuali (il pannello admin scriverà qui)
- `dati/suggerimenti-categorie.json`: proposte per migliorare le categorie (sezioni dei siti, correzioni dell'admin), da approvare
