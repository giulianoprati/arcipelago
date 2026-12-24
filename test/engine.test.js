import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/rng.js';
import { SOUND_LAWS, similarity, makeInventory, inventWord, joinWords } from '../src/phonology.js';
import { createWorld, raiseChild, step, run, sendBoat, toggleIsolation } from '../src/sim.js';
import { dominant, lineage, similarityMatrix, greeting, agreement } from '../src/analysis.js';

const law = (id) => SOUND_LAWS.find((l) => l.id === id);

test('rng: stesso seme, stessa sequenza', () => {
  const a = makeRng(7);
  const b = makeRng(7);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('le leggi fonetiche sono regolari e fanno quello che dicono', () => {
  assert.equal(law('lenizione').apply('pato'), 'pado');
  assert.equal(law('apocope').apply('kamu'), 'kam');
  assert.equal(law('apocope').apply('ka'), 'ka');
  assert.equal(law('palatale').apply('kiku'), 'čiku');
  assert.equal(law('rotacismo').apply('masa'), 'mara');
  assert.equal(law('monottongo').apply('kaina'), 'kena');
  assert.equal(law('sorde-finali').apply('lud'), 'lut');
});

test('nessuna legge fa sparire una parola', () => {
  const rng = makeRng(1);
  for (let i = 0; i < 2000; i++) {
    let w = inventWord(rng, makeInventory(rng));
    for (const l of SOUND_LAWS) {
      w = l.apply(w);
      assert.ok(w.length >= 2, `${l.id} -> "${w}"`);
      assert.match(w, /[aeiou]/);
    }
  }
});

test('similarity e composizione', () => {
  assert.equal(similarity('mare', 'mare'), 1);
  assert.equal(similarity('ab', 'cd'), 0);
  assert.equal(joinWords('kama', 'ati'), 'kamati');
});

test('il mondo è deterministico', () => {
  const snap = (w) => JSON.stringify([w.forms, w.events, w.islands.map((i) => i.name)]);
  assert.equal(snap(run(createWorld(11), 400)), snap(run(createWorld(11), 400)));
  assert.notEqual(snap(run(createWorld(11), 400)), snap(run(createWorld(12), 400)));
});

test("sull'isola madre i parlanti si mettono d'accordo", () => {
  const w = run(createWorld(3, { firstColony: 10000 }), 200);
  assert.equal(w.islands.length, 1);
  assert.ok(agreement(w, w.islands[0]) > 0.9);
});

test('le prime parole si contendono il posto', () => {
  const w = run(createWorld(3), 6);
  const words = new Set(w.islands[0].speakers.flatMap((s) => [...s.values()].flat()));
  assert.ok(words.size > w.islands[0].concepts.length);
});

test('i bambini imparano dagli adulti, non ripartono da zero', () => {
  const w = run(createWorld(3, { firstColony: 10000 }), 200);
  const child = raiseChild(w, w.islands[0]);
  assert.ok(child.size > w.islands[0].concepts.length * 0.8);
});

test('si colonizzano altre isole, fino al massimo', () => {
  const w = run(createWorld(5), 1500);
  assert.equal(w.islands.length, w.options.maxIslands);
  for (const isl of w.islands.slice(1)) assert.ok(isl.parent < isl.id);
});

test('nessuna isola ha il nome di un altra', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const names = run(createWorld(seed), 1500).islands.map((i) => i.name);
    assert.equal(new Set(names).size, names.length, `mondo ${seed}: ${names}`);
  }
});

test('ogni parola risale a una invenzione o a un composto', () => {
  const w = run(createWorld(9), 1200);
  for (const isl of w.islands) {
    for (const c of isl.concepts) {
      const id = dominant(w, isl, c);
      if (id === null) continue;
      const chain = lineage(w, id);
      assert.ok(['invented', 'compound'].includes(chain[0].origin), chain[0].origin);
      for (let k = 1; k < chain.length; k++) assert.equal(chain[k].parent, chain[k - 1].id);
    }
  }
});

test('isole nuove, cose nuove: nascono composti', () => {
  const w = run(createWorld(5), 1500);
  assert.ok(w.forms.some((f) => f.origin === 'compound' && f.parts.length === 2));
});

test('matrice di somiglianza simmetrica con 1 sulla diagonale', () => {
  const w = run(createWorld(2), 900);
  const m = similarityMatrix(w);
  m.forEach((row, i) => {
    assert.equal(row[i], 1);
    row.forEach((v, j) => assert.ok(Math.abs(v - m[j][i]) < 1e-9 && v >= 0 && v <= 1));
  });
});

test('ogni isola sa fare gli auguri', () => {
  const w = run(createWorld(4), 1200);
  for (const isl of w.islands) {
    const g = greeting(w, isl);
    assert.equal(g.words.length, 4);
    assert.ok(g.words.every((x) => x.text.length >= 2));
  }
});

test('barche e tempeste', () => {
  const w = run(createWorld(6), 700);
  const before = similarityMatrix(w)[0][1];
  for (let i = 0; i < 20; i++) sendBoat(w, 0, 1);
  assert.ok(similarityMatrix(w)[0][1] >= before);
  toggleIsolation(w, 1);
  assert.equal(w.islands[1].isolated, true);
  step(w);
});
