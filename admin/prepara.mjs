// Prepara le pagine del pannello in _admin/: quelle di admin/pubblico più i pezzi presi dall'app, così non ci sono doppioni.
import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const RADICE = new URL('..', import.meta.url);
export async function prepara() {
  const qui = (via) => fileURLToPath(new URL(via, RADICE));
  await rm(qui('_admin'), { recursive: true, force: true });
  await cp(qui('admin/pubblico'), qui('_admin'), { recursive: true });
  await mkdir(qui('_admin/js/app'), { recursive: true });
  for (const f of ['dom', 'logica', 'indirizzi', 'messaggi']) await cp(qui(`app/js/${f}.js`), qui(`_admin/js/app/${f}.js`));
  await cp(qui('app/font/manrope.woff2'), qui('_admin/manrope.woff2'));
  await cp(qui('app/icone/icona-192.png'), qui('_admin/icona.png'));
  return qui('_admin');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Pannello pronto in ${await prepara()}`);
