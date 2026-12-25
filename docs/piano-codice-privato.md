# Piano: codice privato, dati pubblici

> Scelta di Simone del 16 dicembre 2026 ("l'importante è che il codice rimanga privato e che sia facilmente aggiornabile"), via libera il 25 dicembre ("sì ok procediamo").
> Piano aggiornato il 25/12 per il sito su Cloudflare (`aprilialive.it`), il pannello (`admin.aprilialive.it`), le statistiche (`conta.aprilialive.it`) e la copia di sicurezza.
> **Stato: file pronti (questa modifica). Mancano i clic di Simone (sezione 5).**
> Collegato a: [PROGETTO.md](PROGETTO.md) sezione 7.1 passo 2, [SICUREZZA.md](SICUREZZA.md), [PANNELLO-E-DESKTOP.md](PANNELLO-E-DESKTOP.md).

## 1. Com'era (controllo del 16/12)

- Repository `esniom98/aprilia-live` **pubblico**: chiunque poteva leggere e copiare il codice; modificarlo solo Simone (amministratore) e Claude. Copie (fork) 0, stelle 0, nessuna password nel codice.
- Da controllare a mano da Simone (Claude non li può leggere): Collaborators (solo Simone), Deploy keys e Webhooks (vuoti), applicazioni dell'account (solo Claude).

## 2. Perché non basta "rendere privato"

| Cosa | Se il repository diventa privato e basta (piano gratuito) |
|---|---|
| Dati per l'app | L'indirizzo `raw.githubusercontent.com/esniom98/aprilia-live/main/dati/...` non risponde più: le app restano senza notizie, meteo, turni nuovi |
| Raccoglitore e pubblicazione oraria del sito | Sui privati ci sono 2.000 minuti gratis al mese; il raccoglitore ne usa più di 1.000 al giorno (resta acceso tra un giro e l'altro), la pubblicazione oraria circa 800 al mese: finiscono il primo giorno |
| `esniom98.github.io/aprilia-live` | GitHub Pages si spegne (sui privati serve GitHub Pro) |

## 3. Come sarà

| Repository | Visibilità | Cosa contiene |
|---|---|---|
| `aprilia-live-codice` (quello di oggi, rinominato) | **privato** | tutto il codice (app, raccoglitore, sito, pannello, sicurezza), le impostazioni `dati/config/`, `dati/suggerimenti-siti.json`, i file di dati scritti a mano (elenco in `.github/actions/dati-pubblici/a-mano.txt`), documenti, storia e PR |
| `aprilia-live` (nuovo, **stesso nome di oggi**) | pubblico | solo `dati/` (tutto quello che l'app scarica) e le tre operazioni automatiche che girano spesso: raccoglitore, pubblicazione su `aprilialive.it`, pubblicazione su `esniom98.github.io/aprilia-live` |

- **Le app già installate non si accorgono di nulla**: gli indirizzi dei dati (`raw.githubusercontent.com/esniom98/aprilia-live/main/dati/...`), di `aprilialive.it` e di `esniom98.github.io/aprilia-live` restano identici.
- **Dove gira cosa**
  - Nel pubblico (minuti gratis e senza limite): `raccogli.yml`, `pubblica-dominio.yml`, `pubblica-sito.yml`. Scaricano il codice dal privato con la chiave `CHIAVE_PONTE` e i dati dal pubblico, e salvano i dati nel pubblico. Si scrivono nel codice, in `repo-pubblico/`.
  - Nel privato (pochi minuti al mese): `pubblica-pannello.yml`, `proteggi.yml` (copia di sicurezza, 30 secondi al giorno), i controlli a mano e i suggerimenti settimanali/mensili (con le loro segnalazioni, ora private), `avvisa-pubblico.yml` e `collega-pubblico.yml`. Quelli che leggono i dati del raccoglitore li prendono dal pubblico con `.github/actions/dati-pubblici`.
- **Aggiornare resta facile come oggi**: Simone chiede, Claude modifica il codice nel privato, Simone approva. A ogni modifica approvata `avvisa-pubblico.yml` (meno di un minuto) copia nel pubblico i file scritti a mano e le operazioni automatiche, e se è cambiata l'app fa ripartire le pubblicazioni.
- **Pannello**: salva le impostazioni (`dati/config/`, `suggerimenti-siti.json`) nel privato e legge i dati dal pubblico (`PRIVATI` in `admin/server/archivio.mjs`; il repository del codice glielo dice `pubblica-pannello.yml`). La chiave del pannello di oggi resta valida: GitHub la lega al repository, che resta lo stesso anche con il nome nuovo. Scade il 23/01/2027 (vedi SICUREZZA.md).
- **Segreti**: restano tutti nel privato. Quelli che servono anche nel pubblico (`CHIAVE_PONTE`, `ANTHROPIC_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) li copia `collega-pubblico.yml`: quando si rinnova una chiave la si incolla solo nel privato e si rilancia quel programma.
- **Limiti onesti**
  - I file dell'app (pagine e programmi che girano sul telefono) arrivano a chi la usa, come per ogni sito o APK: si possono leggere da `aprilialive.it`. Restano davvero privati raccoglitore, regole delle categorie e del ranking, pannello, impostazioni, documenti, storia e PR.
  - I registri delle operazioni del pubblico sono visibili: mostrano i nomi dei siti letti e i controlli, non il codice.
  - Quello che è stato pubblico fino a oggi può essere già stato visto o copiato: non si può ritirare.
  - Sul privato gratuito GitHub non applica il blocco della cronologia: lì la difesa è la copia giornaliera (SICUREZZA.md). Il blocco si mette sul nuovo pubblico (passo 7).

## 4. Prima e dopo la modifica

Tutte le operazioni nuove partono solo nel repository giusto (controllano il proprio nome), quindi la modifica si può approvare prima dei clic: finché il repository si chiama `aprilia-live` tutto funziona come oggi. Appena si chiama `aprilia-live-codice`, le vecchie operazioni ricorrenti si fermano da sole e lavorano quelle del pubblico.

## 5. Cosa fa Simone (circa 15 minuti, meglio di sera)

0. Approvare e unire la modifica di Claude ("Codice privato: file per la divisione").
1. Rinominare: [impostazioni del repository](https://github.com/esniom98/aprilia-live/settings) → General → Repository name: `aprilia-live-codice` → Rename.
2. Nella stessa pagina, in fondo (Danger Zone) → Change repository visibility → Private → confermare. Da qui alle fine del passo 6 le notizie restano ferme: l'app mostra l'ultima copia pubblicata su `aprilialive.it`.
3. Creare il repository nuovo: [github.com/new](https://github.com/new) → nome `aprilia-live`, **Public**, senza README né altro → Create repository.
4. Accesso di Claude: [applicazioni installate](https://github.com/settings/installations) → Claude → Configure. Se c'è "Only select repositories", aggiungere `aprilia-live` (il nuovo) → Save. Poi nelle Impostazioni del progetto → Risorse aggiungere `esniom98/aprilia-live-codice`.
5. Chiave ponte: [nuova chiave](https://github.com/settings/personal-access-tokens/new) → nome `aprilia-live-ponte`, scadenza **366 giorni**, Repository access "Only select repositories": `aprilia-live-codice` e `aprilia-live`. Permissions → Repository: **Actions, Contents, Pages, Secrets, Workflows** su "Read and write" → Generate token → copiare. È una chiave nuova e diversa da quella del pannello (`PANNELLO_GITHUB_TOKEN`), che non si tocca e va rinnovata a parte entro il 23/01/2027. Poi nei [segreti del codice](https://github.com/esniom98/aprilia-live-codice/settings/secrets/actions/new): Name `CHIAVE_PONTE`, incollare → Add secret.
6. Aprire [Collega il repository pubblico](https://github.com/esniom98/aprilia-live-codice/actions/workflows/collega-pubblico.yml) → Run workflow → Run. Dopo 2-3 minuti deve essere verde. Scrivere "fatto" a Claude.
7. Blocco della cronologia sul nuovo pubblico: [regole](https://github.com/esniom98/aprilia-live/settings/rules) → New ruleset → New branch ruleset. Nome "Proteggi main", Enforcement "Active", Add target → Include default branch, spuntare solo "Restrict deletions" e "Block force pushes" → Create.

## 6. Cosa fa Claude

**Prima (fatto il 25/12, in questa modifica)**: operazioni del pubblico in `repo-pubblico/`, `avvisa-pubblico.yml`, `collega-pubblico.yml`, `.github/actions/dati-pubblici/`, pannello con due repository, chiave ponte nelle scadenze (`sicurezza/scadenze.mjs`, pannello › Sicurezza), documenti. Controllati con `actionlint`, prove automatiche di app, pannello e sicurezza, prova della copia dei dati su una copia locale.

**Dopo il passo 6 (prove, risultati a Simone)**
1. tutti i file di dati rispondono all'indirizzo di sempre (lo controlla già `collega-pubblico.yml`) e `notizie.json` ha meno di 20 minuti;
2. `aprilialive.it` e `esniom98.github.io/aprilia-live` si aprono e mostrano notizie fresche (prova nel browser, anche con l'app già installata);
3. il pannello legge le notizie e salva una prova (poi annullata);
4. `github.com/esniom98/aprilia-live-codice` non si vede senza accesso;
5. il raccoglitore gira ogni 15 minuti per un giorno; `proteggi.yml` fa un giro riuscito nel privato (le copie sono divise per nome del repository: con il nome nuovo ripartono da zero, le vecchie restano finché non si tolgono a mano).

**Pulizia dopo le prove** (una modifica piccola da approvare): togliere dal privato le vecchie operazioni ricorrenti (ferme) e i file di dati scritti dal raccoglitore (ormai solo nel pubblico, con un comando per scaricarli quando servono alle prove).

## 7. Se qualcosa va storto

Si torna indietro in pochi minuti: si cancella il repository pubblico nuovo, si rinomina `aprilia-live-codice` in `aprilia-live` e lo si rende di nuovo pubblico. Le vecchie operazioni ripartono da sole. Non si perde niente: codice, storia e PR sono nel privato, e c'è la copia di sicurezza giornaliera.
