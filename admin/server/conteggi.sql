-- Solo totali: nessun codice della persona o del dispositivo, nessun indirizzo di rete.
-- giorno: il giorno; per persone_settimana il lunedì, per persone_mese il primo del mese. dove: 'app' o 'sito'.
CREATE TABLE IF NOT EXISTS totali (
  giorno TEXT NOT NULL,
  voce TEXT NOT NULL,
  chiave TEXT NOT NULL,
  dove TEXT NOT NULL,
  numero INTEGER NOT NULL,
  PRIMARY KEY (giorno, voce, chiave, dove)
) WITHOUT ROWID;
