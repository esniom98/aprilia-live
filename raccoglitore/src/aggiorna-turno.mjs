// Aggiorna dati/turno.json (farmacia di turno di oggi). Se qualcosa va storto NON tocca il file: l'app mostra il turno
// solo se la data è di oggi, quindi un file vecchio sparisce da solo. Non blocca il giro delle notizie.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { scaricaTurno, serveAggiornare, dataItalia } from './turni.mjs';

const FILE = fileURLToPath(new URL('../../dati/turno.json', import.meta.url));

try {
  const attuale = await readFile(FILE, 'utf8').then(JSON.parse).catch(() => null);
  const oggi = dataItalia();
  if (!serveAggiornare(attuale, oggi)) {
    console.log('Turno già controllato da poco: non rileggo la pagina.');
  } else {
    const turno = await scaricaTurno({ oggi });
    await writeFile(`${FILE}.tmp`, JSON.stringify(turno) + '\n');
    await rename(`${FILE}.tmp`, FILE);
    console.log(`Turno salvato: ${turno.turni.map((t) => t.nome).join(', ') || 'nessuno'} (${turno.data}).`);
  }
} catch (e) {
  console.log(`Turno non aggiornato: ${e.message}`);
}
