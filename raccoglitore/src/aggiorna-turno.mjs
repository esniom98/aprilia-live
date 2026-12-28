// Aggiorna dati/turno.json (farmacia di turno di oggi). Se qualcosa va storto NON tocca il file: l'app mostra il turno
// solo se la data è di oggi, quindi un file vecchio sparisce da solo. Non blocca il giro delle notizie.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { scaricaTurno, scaricaCalendario, unisciCalendario, serveAggiornare, dataItalia } from './turni.mjs';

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

// Calendario dei turni (dati/calendario-turni.json): una volta al giorno. Se va storto resta quello che c'è.
const CALENDARIO = fileURLToPath(new URL('../../dati/calendario-turni.json', import.meta.url));
const FARMACIE = fileURLToPath(new URL('../../dati/farmacie.json', import.meta.url));
try {
  const oggi = dataItalia();
  const calendario = JSON.parse(await readFile(CALENDARIO, 'utf8'));
  if (calendario.letto === oggi) console.log('Calendario dei turni già letto oggi.');
  else {
    const soloId = JSON.parse(await readFile(FARMACIE, 'utf8')).farmacie.filter((f) => f.zona === 'citta').map((f) => f.id);
    const turni = await scaricaCalendario({ soloId });
    await writeFile(`${CALENDARIO}.tmp`, JSON.stringify({ ...unisciCalendario(calendario, turni), letto: oggi }) + '\n');
    await rename(`${CALENDARIO}.tmp`, CALENDARIO);
    console.log(`Calendario dei turni aggiornato (${Object.values(turni).flat().length} turni letti).`);
  }
} catch (e) {
  console.log(`Calendario dei turni non aggiornato: ${e.message}`);
}
