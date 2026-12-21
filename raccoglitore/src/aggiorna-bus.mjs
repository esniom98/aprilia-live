// Aggiorna dati/bus.json (orari delle linee AP dei bus urbani di Aprilia, dal GTFS di Astral). Vedi bus.mjs.
// Se qualcosa va storto gli orari già salvati NON si toccano (l'app li usa finché coprono il giorno, poi mostra solo i link ad Astral);
// si scrive solo l'errore in "controllo", così si vede. Non blocca il giro delle notizie.
// Prova dal computer con gli zip già scaricati: node src/aggiorna-bus.mjs --cartella percorso/della/cartella
import { readFile, writeFile, rename, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { elencoZip, scaricaZip, dataCaricamento, testiGtfs, periodoGtfs, scegliZip, orarioAprilia, unisci, serveControllare } from './bus.mjs';
import { dataItalia } from './turni.mjs';

const FILE = fileURLToPath(new URL('../../dati/bus.json', import.meta.url));
const CONFIG = fileURLToPath(new URL('../../dati/config/linee-bus.json', import.meta.url));
const forza = process.argv.includes('--forza');
const iCartella = process.argv.indexOf('--cartella');
const cartella = iCartella > 0 ? process.argv[iCartella + 1] : null;

const attuale = await readFile(FILE, 'utf8').then(JSON.parse).catch(() => null);
const config = await readFile(CONFIG, 'utf8').then(JSON.parse).catch(() => ({}));
const oggi = dataItalia();

if (!forza && !cartella && !serveControllare(attuale)) {
  console.log('Orari dei bus già controllati da poco.');
} else {
  const conosciuti = { ...(attuale?.controllo?.zip ?? {}) };
  let nuovi = [], errore = null;
  try {
    // 1. elenco degli zip (dal repository di Astral, o da una cartella per le prove)
    let elenco;
    const buffer = new Map();
    if (cartella) {
      elenco = [];
      for (const nome of (await readdir(cartella)).filter((n) => /\.zip$/i.test(n))) {
        const b = await readFile(join(cartella, nome));
        const sha = createHash('sha1').update(b).digest('hex');
        buffer.set(sha, b); elenco.push({ nome, sha });
      }
    } else elenco = await elencoZip();
    const prendi = async (z) => { if (!buffer.has(z.sha)) buffer.set(z.sha, await scaricaZip(z.url)); return buffer.get(z.sha); };
    // 2. data di avvio e di fine di ogni zip (si scarica solo quello mai visto)
    for (const k of Object.keys(conosciuti)) if (!elenco.some((z) => z.sha === k)) delete conosciuti[k]; // zip tolti da Astral
    for (const z of elenco) {
      if (conosciuti[z.sha]) continue;
      try { conosciuti[z.sha] = { nome: z.nome, ...periodoGtfs(testiGtfs(await prendi(z))) }; }
      catch (e) { conosciuti[z.sha] = { nome: z.nome, inizio: null, fine: null, errore: e.message }; }
    }
    // a pari data di avvio vale lo zip caricato per ultimo: serve la data di caricamento
    const zip = elenco.map((z) => ({ ...z, ...conosciuti[z.sha] }));
    for (const z of zip) {
      if (!zip.some((y) => y !== z && y.inizio && y.inizio === z.inizio)) continue;
      if (!conosciuti[z.sha].caricato && !cartella) conosciuti[z.sha].caricato = await dataCaricamento(z.nome).catch(() => null);
      z.caricato = conosciuti[z.sha].caricato;
    }
    // 3. gli zip che valgono da ieri a 60 giorni avanti, letti e controllati
    const scelti = scegliZip(zip, oggi);
    if (!scelti.length) throw new Error('nessun orario di Astral copre i prossimi giorni');
    for (const z of scelti) nuovi.push(orarioAprilia(testiGtfs(await prendi(z)), { da: z.da, a: z.a, config, nomeZip: z.nome }));
  } catch (e) {
    errore = e.message;
    nuovi = [];
  }
  const file = unisci(attuale, nuovi, { oggi, errore, conosciuti });
  await writeFile(`${FILE}.tmp`, JSON.stringify(file) + '\n');
  await rename(`${FILE}.tmp`, FILE);
  const corse = file.orari.reduce((s, o) => s + o.corse.length, 0);
  console.log(`Bus: ${file.orari.map((o) => `${o.da}→${o.a} (${o.zip})`).join(', ') || 'nessun orario'}; ${corse} corse${errore ? `. Problema: ${errore}` : '.'}`);
  if (errore) process.exitCode = 1;
}
