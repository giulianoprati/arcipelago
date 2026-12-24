// Cuce i moduli in un unico file HTML, che si apre con un doppio clic.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MODULES = ['rng', 'phonology', 'world', 'analysis', 'sim', 'ui/chart', 'ui/app'];
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

export function bundle() {
  const code = MODULES.map((m) => read(`${m}.js`)
    .replace(/^import .*$\n/gm, '')
    .replace(/^export /gm, '')).join('\n');
  return read('ui/index.html')
    .replace('/*STYLE*/', () => read('ui/style.css'))
    .replace('/*SCRIPT*/', () => `'use strict';\n(() => {\n${code}\n})();`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
  writeFileSync(new URL('../dist/arcipelago.html', import.meta.url), bundle());
  console.log('dist/arcipelago.html');
}
