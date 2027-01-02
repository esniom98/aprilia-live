// Il sito per i browser vecchi (Smart TV, computer non aggiornati). Le TV non aggiornano il browser: una Samsung del 2021 ha un Chrome del 2019, che si ferma
// alla prima riga moderna e lascia in vista solo il testo per Google. Qui si traducono gli stessi file dell'app (app/js e app/css) in _sito/vecchi/ e ogni pagina,
// appena si apre, guarda se il browser è vecchio: solo in quel caso usa i file tradotti. Per tutti gli altri non cambia niente e non si scarica niente in più.
// Uso, dopo genera.mjs: node sito/vecchi.mjs (servono le librerie: npm ci --prefix sito). Se non riesce, le pagine restano com'erano.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = fileURLToPath(new URL('..', import.meta.url));
const BROWSER = 'chrome 56'; // il più vecchio per cui si traduce il programma

// ---------- fogli di stile ----------

// Correzioni a mano per difetti dei browser vecchi, in fondo al foglio tradotto
const RITOCCHI = { 'stile.css': '.imp-mini { min-width: 86px; } /* in un tasto, "larga 100%" diventava una striscia */' };

const SCHERMI = { 'stile.css': [[390, 844]], 'pc.css': [[1280, 720], [1920, 1080]] }; // dove si usa ogni foglio
const SOLITI = { '--scala-testo': '1', '--tocco': '44px', '--bordo': '60px', '--pagina': '1760px' };

/** Divide gli argomenti di una funzione CSS: le virgole dentro altre parentesi non contano. */
export function argomenti(testo) {
  const pezzi = [''];
  let dentro = 0;
  for (const c of testo) { if (c === '(') dentro++; if (c === ')') dentro--; if (c === ',' && !dentro) pezzi.push(''); else pezzi[pezzi.length - 1] += c; }
  return pezzi.map((x) => x.trim());
}

/** Cambia ogni funzione CSS con quel nome, dalla più interna. fai(argomenti) dà il testo nuovo. */
export function cambiaFunzione(valore, nomi, fai) {
  const cerca = new RegExp(`(?<![\\w-])(${nomi.join('|')})\\(`, 'g');
  for (;;) {
    const ultima = [...valore.matchAll(cerca)].at(-1);
    if (!ultima) return valore;
    const inizio = ultima.index + ultima[0].length;
    let fine = inizio;
    for (let dentro = 1; dentro; fine++) { if (fine >= valore.length) throw new Error(`parentesi aperta in ${valore}`); if (valore[fine] === '(') dentro++; if (valore[fine] === ')') dentro--; }
    valore = valore.slice(0, ultima.index) + fai(argomenti(valore.slice(inizio, fine - 1)), ultima[1]) + valore.slice(fine);
  }
}

/** Quanti punti vale una misura su uno schermo. 100% vale tanto: di solito è il riquadro intero, più largo del limite scritto accanto. */
function punti(misura, [largo, alto]) {
  const conto = misura.replace(/var\((--[\w-]+)\)/g, (_, v) => SOLITI[v] ?? '(NaN)').replace(/calc/g, '')
    .replace(/([\d.]+)(px|rem|vw|vh|%)?/g, (_, n, u) => `(${n * { px: 1, rem: 16, vw: largo / 100, vh: alto / 100, '%': 20 }[u ?? 'px']})`);
  if (!/^[\d.()+\-*/\s]+$/.test(conto)) throw new Error(`misura che non so calcolare: ${misura}`);
  return Function(`return ${conto}`)();
}

/** min(), max() e clamp() non ci sono prima di Chrome 79: resta l'argomento che vince su quello schermo. */
export const scegliMisura = (valore, schermo) => cambiaFunzione(valore, ['min', 'max', 'clamp'], (voci, nome) => {
  const ordine = [...voci].sort((a, b) => punti(a, schermo) - punti(b, schermo));
  const scelto = nome === 'min' ? ordine[0] : nome === 'max' ? ordine.at(-1) : ordine[1];
  return /[+\-*/] /.test(scelto) && !/^calc\(/.test(scelto) ? `calc(${scelto})` : scelto;
});

/** color-mix() non c'è prima di Chrome 111: diventa un colore calcolato da rimedi.js, scritto una volta sola in mescole. */
const locali = /var\(--col\)/;
export const scegliColore = (valore, mescole) => cambiaFunzione(valore, ['color-mix'], ([, a, b]) => {
  const [, colore, parte] = a.match(/^(.*) ([\d.]+)%$/);
  if (locali.test(colore)) return b === 'transparent' ? `rgba(128,150,190,${parte / 100})` : b; // un colore che cambia da elemento a elemento non si può calcolare una volta sola
  const voce = [colore, parte / 100, b], uguale = mescole.find((m) => m.slice(1).join() === voce.join());
  if (uguale) return `var(${uguale[0]})`;
  const nome = `--mescola-${mescole.length + 1}`;
  mescole.push([nome, ...voce]);
  return `var(${nome})`;
});

const SCATOLE = { inset: ['top', 'right', 'bottom', 'left'], 'inset-block': ['top', 'bottom'], 'inset-inline': ['left', 'right'], 'padding-block': ['padding-top', 'padding-bottom'], 'padding-inline': ['padding-left', 'padding-right'], 'margin-block': ['margin-top', 'margin-bottom'], 'margin-inline': ['margin-left', 'margin-right'], 'border-block': ['border-top', 'border-bottom'], 'border-inline': ['border-left', 'border-right'] };
const SPAZI = { gap: 'grid-gap', 'row-gap': 'grid-row-gap', 'column-gap': 'grid-column-gap' };
const dividi = (valore) => { const pezzi = ['']; let dentro = 0; for (const c of valore.trim()) { if (c === '(') dentro++; if (c === ')') dentro--; if (/\s/.test(c) && !dentro) pezzi.push(''); else pezzi[pezzi.length - 1] += c; } return pezzi.filter(Boolean); };

// Il carattere dell'app è un file solo con tutti gli spessori: alcuni browser vecchi lo mostrano con le lettere distanziate. Lì si usano i due file a spessore fisso dei PDF.
const conCarattereFisso = (css) => {
  const facce = [[400, 'medio'], [500, 'medio'], [700, 'forte'], [800, 'forte']].map(([peso, file]) => `@font-face { font-family: "Manrope fisso"; src: url("../font/manrope-${file}.ttf") format("truetype"); font-weight: ${peso}; font-display: swap; }`);
  const senza = css.replace(/@font-face \{ font-family: "Manrope";[^}]*\}/, '');
  if (senza === css || !senza.includes('"Manrope"')) throw new Error('stile.css è cambiato: non trovo il carattere');
  return `${facce.join('\n')}\n${senza.replace(/"Manrope"/g, '"Manrope fisso"')}`;
};

/** Un foglio di stile scritto come lo capisce un browser vecchio. */
export async function traduciStile(testo, nome, mescole) {
  const { default: postcss } = await import('postcss');
  const { default: conIs } = await import('@csstools/postcss-is-pseudo-class');
  const schermi = SCHERMI[nome];
  const perVecchi = (foglio) => {
    foglio.walkAtRules('container', (r) => { // si guarda la finestra al posto del riquadro
      const [, misura] = r.params.match(/\(width < ([\d.]+)rem\)/) ?? [];
      if (!misura) throw r.error('@container che non so tradurre');
      r.name = 'media'; r.params = `(max-width: ${misura * 16 + 100}px)`;
    });
    foglio.walkRules((r) => {
      if (r.parent.name?.includes('keyframes')) return;
      if (/ :is\([^()]*\)$/m.test(r.selector)) r.selectors = r.selectors.map((s) => s.replace(/ :is\(([^(),]*)\)$/, ' $1')); // quelli che il traduttore lascia: uno solo, in fondo
      // una regola con un solo selettore sconosciuto si perde tutta: ognuno va per conto suo
      const strani = r.selectors.filter((s) => /:has\(|:focus-visible|::/.test(s));
      if (strani.length && r.selectors.length > 1) {
        const resto = r.selectors.filter((s) => !strani.includes(s));
        for (const s of strani) r.cloneBefore({ selectors: [s] });
        if (resto.length) r.selectors = resto; else r.remove();
      }
    });
    foglio.walkRules((r) => { if (/:focus-visible/.test(r.selector)) r.cloneBefore({ selector: r.selector.replace(/:focus-visible/g, ':focus') }); });
    foglio.walkDecls((d) => {
      if (/color-mix\(/.test(d.value)) {
        if (/var\(--f[ab]\)/.test(d.value)) d.value = cambiaFunzione(d.value, ['color-mix'], ([, , b]) => b); // il colore cambia da sezione a sezione e non si può calcolare una volta sola: si sfuma fino al secondo
        else d.value = scegliColore(d.value, mescole);
      }
      if (/(?<![\w-])(min|max|clamp)\(/.test(d.value)) {
        const valori = schermi.map((s) => scegliMisura(d.value, s));
        if (valori[1] && valori[1] !== valori[0]) {
          const largo = postcss.atRule({ name: 'media', params: '(min-width: 1600px)' });
          largo.append(postcss.rule({ selector: d.parent.selector, nodes: [d.clone({ value: valori[1] })] }));
          d.parent.after(largo);
        }
        d.value = valori[0];
      }
    });
    // prima di Chrome 83 un tasto non può essere una griglia: il simbolo al centro si fa con flex
    foglio.walkDecls('place-items', (d) => {
      const griglia = d.parent.nodes.find((x) => x.prop === 'display' && x.value === 'grid');
      if (d.value !== 'center' || !griglia || d.parent.some((x) => /^grid-/.test(x.prop ?? ''))) return;
      griglia.value = 'flex';
      d.replaceWith(Object.entries({ 'flex-direction': 'column', 'align-items': 'center', 'justify-content': 'center' }).map(([prop, value]) => d.clone({ prop, value })));
    });
    foglio.walkDecls((d) => {
      if (SCATOLE[d.prop]) {
        const lati = SCATOLE[d.prop], v = d.prop.startsWith('border') ? [d.value] : dividi(d.value);
        const valori = lati.length === 4 ? [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]] : [v[0], v[1] ?? v[0]];
        lati.forEach((lato, i) => d.cloneBefore({ prop: lato, value: valori[i] }));
        d.remove();
      } else if (SPAZI[d.prop]) d.cloneBefore({ prop: SPAZI[d.prop] });
      else if (d.prop === 'overflow' && d.value === 'clip') d.cloneBefore({ value: 'hidden' });
    });
  };
  const senzaIs = await postcss([conIs({ preserve: false })]).process(testo, { from: join(RADICE, 'app', 'css', nome) });
  const foglio = postcss.parse(senzaIs.css);
  perVecchi(foglio);
  const css = foglio.toString();
  return `${nome === 'stile.css' ? conCarattereFisso(css) : css}\n${RITOCCHI[nome] ?? ''}`;
}

// ---------- programma ----------

/** Un file unico con dentro tutto, tradotto per i browser vecchi. */
export async function traduciProgramma(ingresso) {
  const esbuild = await import('esbuild');
  const { transformAsync } = await import('@babel/core');
  const { version: coreJs } = JSON.parse(await readFile(join(RADICE, 'sito', 'node_modules', 'core-js', 'package.json'), 'utf8')); // senza, si fermerebbe alle funzioni del 2019
  const unito = await esbuild.build({ entryPoints: [ingresso], bundle: true, format: 'esm', target: 'esnext', write: false, charset: 'utf8' });
  const { code } = await transformAsync(unito.outputFiles[0].text, { configFile: false, babelrc: false, compact: false, targets: BROWSER, presets: [(await import('@babel/preset-env')).default],
    plugins: [[(await import('babel-plugin-polyfill-corejs3')).default, { method: 'usage-global', version: coreJs }]] });
  const finito = await esbuild.build({ stdin: { contents: code, resolveDir: join(RADICE, 'sito') }, bundle: true, format: 'iife', minify: true, target: BROWSER.replace(' ', ''), write: false, charset: 'utf8' });
  return finito.outputFiles[0].text;
}

// ---------- pagine ----------

/** Cosa deve saper fare un browser per usare i file normali. Scritto come nel 2015: lo legge anche il browser più vecchio. */
const CONTROLLO = "var VECCHIO = !(window.CSS && CSS.supports && Element.prototype.replaceChildren && Object.hasOwn && window.AbortSignal && AbortSignal.timeout && CSS.supports('color', 'color-mix(in srgb, red 50%, blue)'));";

/** La pagina che sceglie da sola: file normali o file tradotti. */
export function paginaPerTutti(html, versione) {
  const cambia = (testo, cerca, nuovo) => { if (testo.split(cerca).length !== 2) throw new Error(`pagina cambiata: non trovo una volta sola ${cerca}`); return testo.replace(cerca, () => nuovo); };
  const scrivi = (x) => `document.write('${x.replace(/<\/script/g, '<\\/script')}')`;
  let nuova = cambia(html, '<script>\nvar SCHERMO_LARGO', `<script>${CONTROLLO}\nif (VECCHIO) ${scrivi(`<script src="/vecchi/rimedi.js?${versione}"></script>`)};</script>\n<script>\nvar SCHERMO_LARGO`);
  const fogli = nuova.match(/<link rel="stylesheet" href="css\/stile\.css">\n<link rel="stylesheet" href="css\/pc\.css"[^>]*>/)?.[0];
  if (!fogli) throw new Error('pagina cambiata: non trovo i fogli di stile');
  // dopo quelli normali, che un browser vecchio capisce a metà: quelli tradotti li correggono
  nuova = cambia(nuova, fogli, `${fogli}\n<script>if (VECCHIO) ${scrivi(fogli.replace(/\n/g, '').replace(/css\/(\w+)\.css/g, `/vecchi/$1.css?${versione}`))};</script>`);
  return cambia(nuova, '<script type="module">import(matchMedia(SCHERMO_LARGO).matches ? \'./js/sito.js\' : \'./js/main.js\');</script>',
    `<script>if (VECCHIO) ${scrivi('<script src="/vecchi/NOME.js"></script>').replace('NOME.js', `' + (matchMedia(SCHERMO_LARGO).matches ? 'sito' : 'main') + '.js?${versione}`)};</script>\n<script type="module">if (!window.VECCHIO) import(matchMedia(SCHERMO_LARGO).matches ? './js/sito.js' : './js/main.js');</script>`);
}

async function pagineHtml(cartella) {
  const voci = await readdir(cartella, { withFileTypes: true, recursive: true });
  const file = voci.filter((v) => v.isFile() && v.name.endsWith('.html')).map((v) => join(v.parentPath, v.name));
  const testi = await Promise.all(file.map(async (f) => [f, await readFile(f, 'utf8')]));
  return testi.filter(([, t]) => t.includes('var SCHERMO_LARGO') && !t.includes('var VECCHIO'));
}

export async function prepara(uscita) {
  const esbuild = await import('esbuild');
  const { createHash } = await import('node:crypto');
  const mescole = [], file = {};
  for (const nome of Object.keys(SCHERMI)) file[nome] = (await traduciStile(await readFile(join(RADICE, 'app', 'css', nome), 'utf8'), nome, mescole)).replace(/url\("\.\.\//g, 'url("/');
  for (const nome of ['sito', 'main']) file[`${nome}.js`] = await traduciProgramma(join(RADICE, 'app', 'js', `${nome}.js`));
  const rimedi = await esbuild.transform(await readFile(join(RADICE, 'sito', 'rimedi.js'), 'utf8'), { target: BROWSER.replace(' ', ''), minify: true, format: 'iife' });
  file['rimedi.js'] = `window.MESCOLE=${JSON.stringify(mescole)};\n${rimedi.code}`;
  const versione = createHash('sha256').update(Object.values(file).join()).digest('hex').slice(0, 8); // se i file cambiano cambia l'indirizzo: nessuna copia vecchia
  const pagine = (await pagineHtml(uscita)).map(([f, t]) => [f, paginaPerTutti(t, versione)]); // prima si controlla che riesca per tutte, poi si scrive
  await mkdir(join(uscita, 'vecchi'), { recursive: true });
  for (const [nome, testo] of Object.entries(file)) await writeFile(join(uscita, 'vecchi', nome), testo);
  for (const [f, t] of pagine) await writeFile(f, t);
  return { pagine: pagine.length, file };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { pagine, file } = await prepara(join(RADICE, '_sito'));
  console.log(`Browser vecchi: ${pagine} pagine, ${Object.entries(file).map(([n, t]) => `${n} ${Math.round(Buffer.byteLength(t) / 1024)} KB`).join(', ')}`);
}
