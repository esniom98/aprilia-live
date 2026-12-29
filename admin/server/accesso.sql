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
-- La password scelta dal pannello ("Password dimenticata?"): una sola riga. Vale finché non cambia il segreto ADMIN_PASSWORD (base).
CREATE TABLE IF NOT EXISTS password (
  uno INTEGER PRIMARY KEY CHECK (uno = 1),
  sale TEXT NOT NULL,
  impronta TEXT NOT NULL,
  base TEXT NOT NULL
);
-- I link mandati per email per scegliere una password nuova: solo l'impronta del codice.
CREATE TABLE IF NOT EXISTS recuperi (
  impronta TEXT PRIMARY KEY,
  scade INTEGER NOT NULL
) WITHOUT ROWID;
