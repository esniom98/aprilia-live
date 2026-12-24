-- Accessi aperti e tentativi di entrare: solo impronte, mai la password, il codice del cookie o l'indirizzo di rete.
-- scade: millisecondi dal 1970.
CREATE TABLE IF NOT EXISTS accessi (
  impronta TEXT PRIMARY KEY,
  scade INTEGER NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS tentativi (
  chi TEXT PRIMARY KEY,
  numero INTEGER NOT NULL,
  scade INTEGER NOT NULL
) WITHOUT ROWID;
