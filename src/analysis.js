import { similarity } from './phonology.js';
import { COMMON_CONCEPTS } from './world.js';

// La parola più diffusa sull'isola per un concetto (null se non ne ha).
export function dominant(world, island, conceptId) {
  const count = new Map();
  for (const s of island.speakers) {
    for (const id of s.get(conceptId) ?? []) count.set(id, (count.get(id) ?? 0) + 1);
  }
  let best = null;
  for (const [id, n] of count) {
    if (best === null || n > count.get(best) || (n === count.get(best) && id < best)) best = id;
  }
  return best;
}

export const wordOf = (world, island, conceptId) => {
  const id = dominant(world, island, conceptId);
  return id === null ? null : world.forms[id].text;
};

// Dalla radice fino alla forma data.
export function lineage(world, formId) {
  const chain = [];
  for (let id = formId; id !== null; id = world.forms[id].parent) chain.unshift(world.forms[id]);
  return chain;
}

// Quanti parlanti usano la parola dominante, in media sui concetti dell'isola.
export function agreement(world, island) {
  let sum = 0;
  for (const c of island.concepts) {
    const id = dominant(world, island, c);
    if (id !== null) sum += island.speakers.filter((s) => s.get(c)?.includes(id)).length / island.speakers.length;
  }
  return sum / island.concepts.length;
}

export function lexicalSimilarity(world, a, b) {
  let sum = 0;
  let n = 0;
  for (const { id } of COMMON_CONCEPTS) {
    const x = wordOf(world, a, id);
    const y = wordOf(world, b, id);
    if (x === null || y === null) continue;
    sum += similarity(x, y);
    n++;
  }
  return n ? sum / n : 0;
}

export function similarityMatrix(world) {
  const islands = world.islands;
  const m = islands.map(() => islands.map(() => 1));
  for (let i = 0; i < islands.length; i++) {
    for (let j = i + 1; j < islands.length; j++) m[i][j] = m[j][i] = lexicalSimilarity(world, islands[i], islands[j]);
  }
  return m;
}

// «Amico, la luce torna a casa», nell'ordine delle parole dell'isola.
export function greeting(world, island) {
  const w = (concept, role) => ({ concept, role, text: wordOf(world, island, concept) ?? '…' });
  const parts = { S: w('luce', 'S'), V: w('tornare', 'V'), O: w('casa', 'O') };
  return { words: [w('amico', 'voc'), ...[...island.order].map((r) => parts[r])], order: island.order };
}
