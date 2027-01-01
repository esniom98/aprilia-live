// Aggiorna dati/turno.json (farmacia di turno di oggi). Se il sito non risponde o non dice chi è di turno,
// in fondo si completa con il calendario (completaConCalendario); se manca anche lì l'app non mostra il turno. Non blocca il giro delle notizie.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { scaricaTurno, scaricaCalendario, unisciCalendario, completaConCalendario, serveAggiornare, dataItalia } from './turni.mjs';
import { meseDaCercare, serveFoglio, scaricaFoglio, aggiungiFoglio } from './turni-foglio.mjs';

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

// Foglio del mese pubblicato da Aprilia News (turni-foglio.mjs): si cerca ogni 3 ore, solo finché mancano giorni. Se va storto resta quello che c'è.
try {
  const calendario = JSON.parse(await readFile(CALENDARIO, 'utf8'));
  const mese = meseDaCercare(calendario, dataItalia());
  if (mese && serveFoglio(calendario)) {
    const salva = async (c) => { await writeFile(`${CALENDARIO}.tmp`, JSON.stringify({ ...c, foglioCercato: new Date().toISOString() }) + '\n'); await rename(`${CALENDARIO}.tmp`, CALENDARIO); };
    try {
      const foglio = await scaricaFoglio(mese);
      await salva(foglio ? aggiungiFoglio(calendario, foglio) : calendario);
      console.log(foglio ? `Foglio dei turni di ${mese} aggiunto.` : `Foglio dei turni di ${mese} non ancora uscito.`);
    } catch (e) {
      await salva(calendario);
      console.log(`::warning::Foglio dei turni di ${mese} non aggiunto: ${e.message}`);
    }
  }
} catch (e) {
  console.log(`Foglio dei turni non cercato: ${e.message}`);
}

// Il sito non dice chi è di turno oggi o domani? Si completa con il calendario, a ogni giro (non scarica niente).
try {
  const turno = await readFile(FILE, 'utf8').then(JSON.parse).catch(() => null);
  const completo = completaConCalendario(turno, JSON.parse(await readFile(CALENDARIO, 'utf8')));
  if (JSON.stringify(completo) !== JSON.stringify(turno)) {
    await writeFile(`${FILE}.tmp`, JSON.stringify(completo) + '\n');
    await rename(`${FILE}.tmp`, FILE);
    console.log(`Turno completato dal calendario: ${completo.turni.map((t) => `${t.nome} ${t.turno}`).join(', ')}.`);
  }
} catch (e) {
  console.log(`Turno non completato dal calendario: ${e.message}`);
}
