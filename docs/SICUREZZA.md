# Sicurezza: copia, blocco e scadenze

> Richiesta di Simone del 25 dicembre 2026. Collegato a `docs/PROGETTO.md` (sezione 8) e `docs/PANNELLO-E-DESKTOP.md` (sezione 3).

Tutto parte da `.github/workflows/proteggi.yml`, una volta al giorno verso le 4:30 (5:30 con l'ora legale), più ogni volta che si tocca "Run workflow".

## 1. Copia di sicurezza

- **Cosa si copia:** tutto il progetto con la cronologia e i rami, in un file "bundle" di git (5,4 MB il 25/12).
- **Dove:** archivio privato `aprilia-live-copie` su Cloudflare (D1, gratuito, senza carta), separato da quello del pannello.
- **Controllo:** dopo il salvataggio la copia si rilegge tutta e si confronta con l'originale. Solo se è uguale si tolgono le vecchie.
- **Quante:** l'ultima di ognuno degli ultimi 7 giorni, 4 settimane e 6 mesi. Se si superano 400 MB si tolgono le più vecchie, ma ne restano sempre almeno 3.
- **Cosa non c'è dentro:** le chiavi (GitHub non le fa leggere: si ricreano con i passi del pannello), le statistiche anonime (stanno solo su Cloudflare) e i testi degli articoli nella cache.
- **Chiave dell'app Android:** non è nel repository. Sta nella cartella privata del progetto, `play-store/chiave/`; Simone ne tiene una seconda copia (`docs/APP-ANDROID.md`, sezione 5).
- **Limite:** il token di Cloudflare sta nei segreti di GitHub. Chi entra nell'account GitHub potrebbe usarlo anche contro le copie. Per questo la verifica in due passaggi resta la difesa più importante, e conviene tenere ogni tanto una copia sul computer.

### Riprendere una copia

Servono Node 22 e i due valori `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.

```
node sicurezza/copia.mjs elenco                          # numero, data e grandezza di ogni copia
node sicurezza/copia.mjs riprendi NUMERO progetto.bundle # la scarica e controlla che sia intera
git clone -b main progetto.bundle aprilia-live           # torna una cartella normale, con la cronologia
```

Se manca anche la cartella `sicurezza/`, bastano `copia.mjs` e `cloudflare.mjs` presi da una copia qualsiasi del progetto.

## 2. Blocco della cronologia

Regola di GitHub su `main`: vietato cancellare il ramo e riscrivere la cronologia. I salvataggi normali del pannello e del raccoglitore continuano: nessuno dei due riscrive la cronologia.

**Stato: da attivare.** Claude non può creare questa regola, serve Simone. GitHub la applica gratis solo sui repository pubblici, quindi si attiva una volta sola, sul repository pubblico che nasce quando il codice diventa privato. Sul repository privato la difesa è la copia giornaliera.

Passi, nel repository pubblico: Settings > Rules > Rulesets > New ruleset > New branch ruleset. Nome "Proteggi main", Enforcement "Active", Add target > Include default branch, spuntare solo "Restrict deletions" e "Block force pushes", Create. Le altre voci restano spente: fermerebbero i salvataggi automatici.

## 3. Scadenze

| Cosa | Come si legge la data | Se scade |
|---|---|---|
| Chiave GitHub del pannello (`PANNELLO_GITHUB_TOKEN`) | la dice GitHub quando si usa la chiave | il pannello non legge e non salva |
| Token di Cloudflare (`CLOUDFLARE_API_TOKEN`) | la dice Cloudflare | si fermano pubblicazione e copie |
| Dominio `aprilialive.it` | registro dei domini .it | si spengono sito, pannello ed email |

- **Senza scadenza:** `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`, per leggere Search Console (`docs/PANNELLO-E-DESKTOP.md` 3.4). Se il permesso cade, il pannello lo dice nella pagina Google e link. Si toglie da lì con "Scollega" o dall'[account Google](https://myaccount.google.com/connections).
- Le date vanno nell'archivio del pannello (tabella `sicurezza`), mai le chiavi. Se una lettura fallisce resta la data di prima.
- **Dove si vedono:** pannello, pagina Sicurezza, con i passi per rinnovare. Da 30 giorni prima anche in "Da fare", nella pagina Oggi.
- **Avviso fuori dal pannello:** a 30, 14, 7, 3, 1 e 0 giorni, e ogni giorno se una chiave non funziona più, `proteggi.yml` diventa rosso. GitHub di solito manda un'email per le operazioni fallite, se le notifiche sono accese.
- **Non si legge da qui:** la scadenza della casella email su Aruba. Va controllata insieme al dominio.

### Aggiungere una chiave

1. `sicurezza/scadenze.mjs`: una riga nell'elenco in fondo, e il segreto in `proteggi.yml`.
2. `admin/pubblico/js/conti.js`: il nome in `ACCESSI`.
3. `admin/pubblico/js/sicurezza.js`: i passi in `PASSI`.
