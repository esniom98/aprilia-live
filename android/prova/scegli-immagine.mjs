// Per telefono-finto.sh: nel pannello aperto nell'app mette un tasto "scegli un'immagine" come quello dei messaggi (per arrivare al vero servirebbe la password).
// node scegli-immagine.mjs tocca   lo tocca;   node scegli-immagine.mjs leggi   dice se l'immagine è arrivata e quanto è grande.
// Parla con la pagina dalla porta 9333, che sul telefono finto è aperta da sola.
const pagine = await (await fetch('http://localhost:9333/json', { signal: AbortSignal.timeout(15000) })).json(), pannello = pagine.find((p) => p.url.startsWith('https://admin.aprilialive.it'));
if (!pannello) throw new Error(`il pannello non è aperto: ${pagine.map((p) => p.url)}`);
const TOCCA = `(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; window.esito = 'niente';
  i.onchange = async () => { try { const b = await createImageBitmap(i.files[0]); window.esito = 'immagine ' + b.width + 'x' + b.height; } catch (e) { window.esito = 'errore ' + e; } };
  document.body.append(i); i.click(); return 'toccato'; })()`;
const filo = new WebSocket(pannello.webSocketDebuggerUrl);
filo.onopen = () => filo.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2] === 'tocca' ? TOCCA : 'window.esito', userGesture: true } }));
filo.onmessage = (m) => { console.log(JSON.parse(m.data).result?.result?.value ?? m.data); process.exit(0); };
filo.onerror = () => { console.log('la pagina non risponde'); process.exit(1); };
setTimeout(() => { console.log('la pagina non risponde'); process.exit(1); }, 15000);
