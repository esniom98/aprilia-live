# Aprilia Live

App gratuita con le notizie della città di Aprilia (LT), raccolte dai siti locali.
Android (APK) e iPhone (app web installabile). Italiano, senza pubblicità.

Documento principale con tutto il progetto: [docs/PROGETTO.md](docs/PROGETTO.md)

## Cartelle

| Cartella | Contenuto |
|---|---|
| `raccoglitore/` | Programma che legge i siti ogni 15 minuti, toglie i doppioni, assegna categorie e punteggio |
| `dati/` | File generati (`notizie.json`, `archivio.json`, `stato.json`) e impostazioni modificabili (`config/`) |
| `docs/` | Documenti del progetto |
| `.github/workflows/` | Operazioni automatiche di GitHub |
| `app/` | L'app (web, installabile su iPhone; da qui nasce anche l'APK Android) |
| `admin/`, `sito/` | (in arrivo) pannello admin, pagina di download |

## Provare il raccoglitore

```
cd raccoglitore
npm test                 # prove automatiche, senza internet
node src/raccogli.mjs    # legge i siti veri e scrive dati/
```
Serve Node 20 o più recente. Nessuna libreria da installare.

## Provare l'app sul computer

```
cd app && npm test       # prove della logica
# per vederla: servire la cartella app/ con dati/ accanto, es. `python3 -m http.server`
```

## Impostazioni (senza toccare il codice)

- `dati/config/siti.json`: siti letti, con `feed` e `soloAprilia` (per i giornali di provincia)
- `dati/config/categorie.json`: categorie e parole chiave
- `dati/config/filtro-aprilia.json`: parole per scartare l'Aprilia moto e le omonimie
- `dati/config/rilevanza.json`: parole, frasi e pesi per capire quali notizie sono importanti (e quali futili)
- `dati/config/siti-ignorati.json`: siti scartati dai suggerimenti mensili
- `dati/config/ranking.json`: pesi del punteggio e regole dell'ultim'ora
- `dati/config/correzioni.json`: correzioni manuali (il pannello admin scriverà qui)
