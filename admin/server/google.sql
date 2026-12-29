-- Il collegamento con Google Search Console, in sola lettura. cosa: 'chiave' (permesso dato dall'admin: da solo non basta, servono anche
-- i due segreti del pannello), 'richiesta' (impronta del codice di un collegamento in corso), 'dati' (l'ultimo riepilogo), 'errore'.
-- quando: millisecondi dal 1970; per 'richiesta' è quando scade.
CREATE TABLE IF NOT EXISTS google (
  cosa TEXT PRIMARY KEY,
  valore TEXT NOT NULL,
  quando INTEGER NOT NULL
) WITHOUT ROWID;
