-- Quando scadono chiavi e dominio e l'ultima copia di sicurezza: le scrive ogni giorno sicurezza/scadenze.mjs. Mai le chiavi, solo le date.
-- esito: 'data' (vale data), 'mai' (non scade), 'rifiutata' (non funziona più). controllato: millisecondi dal 1970.
CREATE TABLE IF NOT EXISTS sicurezza (
  cosa TEXT PRIMARY KEY,
  esito TEXT NOT NULL,
  data TEXT,
  controllato INTEGER NOT NULL
) WITHOUT ROWID;
