-- Solo totali: nessun codice della persona o del dispositivo, nessun indirizzo di rete.
-- giorno: il giorno. dove: 'app' o 'sito'. Le voci sui dispositivi sono spiegate in totali.mjs.
-- Fino al 29/12/2026 si contava in un altro modo (persone, persone_settimana, persone_mese, nuove, versione, ultima, in_uso): il pannello non le legge più.
CREATE TABLE IF NOT EXISTS totali (
  giorno TEXT NOT NULL,
  voce TEXT NOT NULL,
  chiave TEXT NOT NULL,
  dove TEXT NOT NULL,
  numero INTEGER NOT NULL,
  PRIMARY KEY (giorno, voce, chiave, dove)
) WITHOUT ROWID;
-- Il minuto dell'ultimo segnale di chi ha l'app o il sito aperto. Si tiene un giorno.
CREATE TABLE IF NOT EXISTS adesso (
  minuto INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  numero INTEGER NOT NULL,
  PRIMARY KEY (minuto, tipo)
) WITHOUT ROWID;
-- Sondaggi dei messaggi: solo quanti voti ha ogni risposta. messaggio: l'id in dati/messaggi.json.
CREATE TABLE IF NOT EXISTS voti (
  messaggio TEXT NOT NULL,
  risposta INTEGER NOT NULL,
  numero INTEGER NOT NULL,
  PRIMARY KEY (messaggio, risposta)
) WITHOUT ROWID;
-- Messaggi: su quanti dispositivi sono stati letti. Solo il totale.
CREATE TABLE IF NOT EXISTS letture (
  messaggio TEXT PRIMARY KEY,
  numero INTEGER NOT NULL
) WITHOUT ROWID;
