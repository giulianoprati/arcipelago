// Due domande, poste a molti mondi:
// 1. I contatti fra isole rallentano la divergenza?
// 2. Guardando solo le parole di oggi, si ritrova da quale isola è partita ogni colonia?
import { createWorld, run } from '../src/sim.js';
import { similarityMatrix } from '../src/analysis.js';

const SEEDS = Number(process.argv[2] ?? 200);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const pct = (x) => `${(100 * x).toFixed(1)}%`;

console.log(`Somiglianza lessicale media fra isole, ${SEEDS} mondi, anno 1500`);
for (const [label, contact] of [['nessun contatto', 0], ['contatti normali', 0.012], ['contatti 5 volte più fitti', 0.06]]) {
  const values = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const m = similarityMatrix(run(createWorld(seed, { contact }), 1500));
    values.push(mean(m.flatMap((row, i) => row.slice(i + 1))));
  }
  console.log(`  ${label.padEnd(28)} ${pct(mean(values))}`);
}

console.log(`\nRicostruire la parentela: l'isola più simile (fra le più antiche) è quella di partenza?`);
for (const years of [700, 1200, 2500]) {
  let hits = 0;
  let total = 0;
  let luck = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const world = run(createWorld(seed), years);
    const m = similarityMatrix(world);
    for (const island of world.islands.slice(2)) {
      const earlier = m[island.id].slice(0, island.id);
      hits += earlier.indexOf(Math.max(...earlier)) === island.parent ? 1 : 0;
      luck += 1 / island.id;
      total++;
    }
  }
  console.log(`  anno ${String(years).padEnd(5)} indovinate ${pct(hits / total)}  (tirando a caso: ${pct(luck / total)}, ${total} colonie)`);
}
