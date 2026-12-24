import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bundle } from '../scripts/build.mjs';

test('il file unico è JavaScript valido, senza dipendenze esterne', () => {
  const html = bundle();
  const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script));
  assert.doesNotMatch(html, /https?:\/\//);
});

test('dist/ è aggiornato rispetto ai sorgenti', () => {
  const built = readFileSync(new URL('../dist/arcipelago.html', import.meta.url), 'utf8');
  assert.equal(built.replace(/\r\n/g, '\n'), bundle());
});
