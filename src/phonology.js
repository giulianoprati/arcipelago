import { randInt, pick, chance, sample } from './rng.js';

const V = '[aeiou]';
const between = (from, to) => (w) =>
  w.replace(new RegExp(`(?<=${V})[${from}](?=${V})`, 'g'), (c) => to[from.indexOf(c)]);

// Ogni legge vale per tutte le parole in cui si presenta il contesto:
// è questa regolarità che rende riconoscibili le parole imparentate.
export const SOUND_LAWS = [
  { id: 'lenizione', name: 'p, t, k si addolciscono in b, d, g fra vocali', apply: between('ptk', 'bdg') },
  { id: 'spiranti', name: 'b, d, g diventano v, z, h fra vocali', apply: between('bdg', 'vzh') },
  { id: 'apocope', name: "cade la vocale finale delle parole lunghe", apply: (w) => (w.length > 3 ? w.replace(/(?<=[aeiou].*[^aeiou])[aeiou]$/, '') : w) },
  { id: 'palatale', name: 'k diventa č (la c di "cena") davanti a e, i', apply: (w) => w.replace(/k(?=[ei])/g, 'č') },
  { id: 'rotacismo', name: 's diventa r fra vocali', apply: between('s', 'r') },
  { id: 'monottongo', name: 'ai diventa e, au diventa o', apply: (w) => (w.length > 2 ? w.replace(/ai/g, 'e').replace(/au/g, 'o') : w) },
  { id: 'sorde-finali', name: 'le consonanti finali si induriscono', apply: (w) => w.replace(/[bdgvz]$/, (c) => 'ptkfs'['bdgvz'.indexOf(c)]) },
  { id: 'oscuramento', name: 'a diventa o davanti a m, n', apply: (w) => w.replace(/a(?=[mn])/g, 'o') },
  { id: 'chiusura', name: 'e, o finali si chiudono in i, u', apply: (w) => w.replace(/e$/, 'i').replace(/o$/, 'u') },
  { id: 'afaresi', name: "l'h iniziale non si pronuncia più", apply: (w) => (w.length > 2 ? w.replace(/^h/, '') : w) },
  { id: 'prostesi', name: 'una e nasce davanti a s + consonante', apply: (w) => w.replace(/^s(?=[^aeiou])/, 'es') },
  { id: 'assimila', name: 'n diventa m davanti a p, b', apply: (w) => w.replace(/n(?=[pb])/g, 'm') },
  { id: 'fricativa', name: 'p iniziale diventa f', apply: (w) => w.replace(/^p/, 'f') },
  { id: 'betacismo', name: 'v e b si confondono in b', apply: (w) => w.replace(/v/g, 'b') },
];

export function makeInventory(rng) {
  return {
    consonants: sample(rng, [...'ptkbdgmnlrsfvh'], 7 + randInt(rng, 3)),
    vowels: ['a', 'i', 'u', ...sample(rng, ['e', 'o'], 1 + randInt(rng, 2))],
  };
}

export function inventWord(rng, inv) {
  const syllables = chance(rng, 0.2) ? 3 : 2;
  const codas = inv.consonants.filter((c) => 'nlrskt'.includes(c));
  let word = '';
  for (let i = 0; i < syllables; i++) {
    if (i > 0 || chance(rng, 0.85)) word += pick(rng, inv.consonants);
    word += pick(rng, inv.vowels);
    if (i === syllables - 1 && codas.length && chance(rng, 0.2)) word += pick(rng, codas);
  }
  return word.length < 2 ? word + pick(rng, inv.consonants) : word;
}

export function joinWords(a, b) {
  const head = a.length > 4 ? a.slice(0, 4) : a;
  const tail = b.length > 4 ? b.slice(-4) : b;
  // due vocali o due lettere uguali al confine si fondono
  const clash = head.at(-1) === tail[0] || (/[aeiou]$/.test(head) && /^[aeiou]/.test(tail));
  return head + (clash ? tail.slice(1) : tail);
}

export function similarity(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length, 1);
}
