-- Solo totali: nessun codice della persona o del dispositivo, nessun indirizzo di rete.
-- giorno: il giorno; per persone_settimana il lunedì, per persone_mese il primo del mese. dove: 'app' o 'sito'.
-- voce 'ultima': quanti dispositivi hanno aperto l'ultima volta quel giorno. voce 'in_uso': quanti usavano l'app, segnato ogni sera.
-- voce 'arrivo': da quale sito arriva una visita, solo il nome. voce 'condivisa': aperture dei link mandati con Condividi. Si tengono 90 giorni.
CREATE TABLE IF NOT EXISTS totali (
  giorno TEXT NOT NULL,
  voce TEXT NOT NULL,
  chiave TEXT NOT NULL,
  dove TEXT NOT NULL,
  numero INTEGER NOT NULL,
  PRIMARY KEY (giorno, voce, chiave, dove)
) WITHOUT ROWID;
-- Quanti hanno l'app aperta, minuto per minuto. Si tiene un giorno.
CREATE TABLE IF NOT EXISTS adesso (
  minuto INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  numero INTEGER NOT NULL,
  PRIMARY KEY (minuto, tipo)
) WITHOUT ROWID;
