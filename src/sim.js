import { makeRng, randInt, pick, chance, sample } from './rng.js';
import { SOUND_LAWS, makeInventory, inventWord, joinWords } from './phonology.js';
import { COMMON_CONCEPTS, TERRAINS, conceptById, makeSites, distance } from './world.js';
import { dominant, lineage } from './analysis.js';

export const DEFAULTS = {
  speakers: 12,
  talksPerYear: 80,
  contact: 0.012, // quota di conversazioni con un forestiero
  turnover: 0.12, // probabilità annua di un ricambio generazionale per isola
  lawEvery: 170, // anni medi fra due leggi fonetiche su un'isola
  firstColony: 80,
  colonyEvery: 110,
  maxIslands: 7,
};

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function createWorld(seed, options = {}) {
  const rng = makeRng(seed);
  const opts = { ...DEFAULTS, ...options };
  const world = {
    seed, rng, options: opts, year: 0,
    sites: makeSites(rng),
    inventory: makeInventory(rng),
    islands: [], forms: [], events: [], voyages: [],
    nextColony: opts.firstColony,
    seen: new Set(),
  };
  const speakers = Array.from({ length: opts.speakers }, () => new Map());
  world.islands.push(newIsland(world, world.sites[0], speakers, null, pick(rng, ['SOV', 'SVO', 'VSO'])));
  note(world, 'inizio', 0, `Un piccolo popolo vive su un'isola e non ha ancora parole.`);
  return world;
}

function newIsland(world, site, speakers, parent, order) {
  return {
    id: world.islands.length,
    x: site.x, y: site.y, terrain: site.terrain,
    parent, founded: world.year, speakers, order,
    concepts: [...COMMON_CONCEPTS, ...TERRAINS[site.terrain].concepts].map((c) => c.id),
    laws: [], isolated: false, name: null,
  };
}

function note(world, type, island, text) {
  world.events.push({ year: world.year, type, island, text });
}

function addForm(world, form) {
  const id = world.forms.length;
  world.forms.push({ id, year: world.year, parent: null, parts: null, law: null, ...form });
  return id;
}

// Un bambino impara da più adulti, non sempre dallo stesso, e qualcosa gli sfugge.
export function raiseChild(world, island) {
  const child = new Map();
  for (const concept of island.concepts) {
    const words = pick(world.rng, island.speakers).get(concept);
    if (words && chance(world.rng, 0.95)) child.set(concept, [pick(world.rng, words)]);
  }
  return child;
}

// Chi non ha una parola la compone da parole note, oppure la inventa.
function coin(world, island, speaker, conceptId) {
  const { rng } = world;
  const concept = conceptById(conceptId);
  if (concept.parts && concept.parts.every((p) => speaker.has(p)) && chance(rng, 0.8)) {
    const parts = concept.parts.map((p) => speaker.get(p)[0]);
    const text = joinWords(world.forms[parts[0]].text, world.forms[parts[1]].text);
    return addForm(world, { text, concept: conceptId, origin: 'compound', island: island.id, parts });
  }
  return addForm(world, { text: inventWord(rng, world.inventory), concept: conceptId, origin: 'invented', island: island.id });
}

// Naming game minimale: se chi ascolta conosce la parola, entrambi scartano
// le alternative; altrimenti la impara.
export function talk(world, island, speaker, hearer, conceptId) {
  let words = speaker.get(conceptId);
  if (!words) speaker.set(conceptId, (words = [coin(world, island, speaker, conceptId)]));
  const said = pick(world.rng, words);
  const known = hearer.get(conceptId);
  if (!known) hearer.set(conceptId, [said]);
  else if (known.includes(said)) {
    hearer.set(conceptId, [said]);
    speaker.set(conceptId, [said]);
  } else known.push(said);
  return said;
}

// Le barche vanno più spesso dove si arriva prima.
function neighbour(world, island) {
  const others = world.islands.filter((o) => o !== island && !o.isolated);
  if (!others.length) return null;
  const weights = others.map((o) => 1 / distance(o, island) ** 2);
  let r = world.rng() * weights.reduce((a, b) => a + b, 0);
  return others.find((_, i) => (r -= weights[i]) <= 0) ?? others.at(-1);
}

function converse(world, island) {
  const { rng, options } = world;
  const hearer = pick(rng, island.speakers);
  if (!island.isolated && chance(rng, options.contact)) {
    const other = neighbour(world, island);
    if (other) {
      const stranger = pick(rng, other.speakers);
      const known = [...stranger.keys()].filter((c) => island.concepts.includes(c));
      if (known.length) {
        const said = talk(world, other, stranger, hearer, pick(rng, known));
        world.voyages.push({ from: other.id, to: island.id, form: said });
        if (world.voyages.length > 40) world.voyages.shift();
      }
      return;
    }
  }
  let speaker = pick(rng, island.speakers);
  while (speaker === hearer) speaker = pick(rng, island.speakers);
  talk(world, island, speaker, hearer, pick(rng, island.concepts));
}

function applyLaw(world, island) {
  const current = island.concepts.map((c) => dominant(world, island, c)).filter((id) => id !== null);
  const options = SOUND_LAWS.filter((l) => !island.laws.some((x) => x.id === l.id))
    .map((l) => ({ law: l, hits: current.filter((id) => l.apply(world.forms[id].text) !== world.forms[id].text) }))
    .filter((o) => o.hits.length >= 3);
  if (!options.length) return;
  const { law, hits } = pick(world.rng, options);
  const derived = new Map();
  const shift = (id) => {
    if (!derived.has(id)) {
      const old = world.forms[id];
      const text = law.apply(old.text);
      derived.set(id, text === old.text ? id
        : addForm(world, { text, concept: old.concept, origin: 'sound', island: island.id, parent: id, law: law.id }));
    }
    return derived.get(id);
  };
  for (const s of island.speakers) {
    for (const [concept, ids] of s) s.set(concept, [...new Set(ids.map(shift))]);
  }
  island.laws.push({ id: law.id, name: law.name, year: world.year });
  const renamed = capital(law.apply(island.name.toLowerCase()));
  if (!taken(world, island, renamed)) island.name = renamed;
  const example = pick(world.rng, hits);
  const before = world.forms[example].text;
  note(world, 'legge', island.id,
    `A ${island.name} la pronuncia cambia: ${law.name}. «${before}» (${conceptById(world.forms[example].concept).it}) ora si dice «${law.apply(before)}».`);
}

function nameFrom(world, island, first, second) {
  const a = dominant(world, island, first);
  const b = dominant(world, island, second);
  if (a === null || b === null) return capital(inventWord(world.rng, world.inventory));
  return capital(joinWords(world.forms[a].text, world.forms[b].text));
}

const taken = (world, island, name) => world.islands.some((o) => o !== island && o.name === name);

// Due isole non possono chiamarsi allo stesso modo: si cerca un'altra immagine.
function christen(world, island) {
  const { rng } = world;
  for (let attempt = 0; attempt < 20; attempt++) {
    const name = nameFrom(world, island, pick(rng, ['nuovo', 'sole', 'mare', 'vento', 'uccello', 'luna', 'pietra']), pick(rng, ['casa', 'terra']));
    if (!taken(world, island, name)) return name;
  }
  let name;
  do name = capital(inventWord(rng, world.inventory));
  while (taken(world, island, name));
  return name;
}

function colonize(world) {
  const { rng } = world;
  const index = world.islands.length;
  const free = world.sites.filter((s) => !world.islands.some((i) => i.x === s.x && i.y === s.y));
  // si salpa dall'isola più vicina a un approdo libero
  let best = null;
  for (const site of free) {
    for (const from of world.islands) {
      const d = distance(site, from) * (0.7 + rng() * 0.6);
      if (!best || d < best.d) best = { site, from, d };
    }
  }
  const { site, from } = best;
  const founders = sample(rng, from.speakers, Math.ceil(world.options.speakers * 0.6))
    .map((s) => new Map([...s].map(([c, ids]) => [c, [...ids]])));
  while (founders.length < world.options.speakers) founders.push(raiseChild(world, from));
  const order = chance(rng, 0.15) ? pick(rng, ['SOV', 'SVO', 'VSO']) : from.order;
  const island = newIsland(world, site, founders, from.id, order);
  island.id = index;
  world.islands.push(island);
  island.name = christen(world, island);
  note(world, 'colonia', island.id,
    `Alcune barche lasciano ${from.name} e approdano su un'isola con ${TERRAINS[site.terrain].it}. La chiamano ${island.name}.`);
}

// Ogni tanto si guarda cosa è successo al lessico e lo si annota.
function observe(world) {
  for (const island of world.islands) {
    const family = new Set();
    for (let i = island; i; i = i.parent === null ? null : world.islands[i.parent]) family.add(i.id);
    for (const c of island.concepts) {
      const id = dominant(world, island, c);
      if (id === null || island.speakers.filter((s) => s.get(c)?.includes(id)).length < island.speakers.length * 0.75) continue;
      const form = world.forms[id];
      const chain = lineage(world, id);
      const root = chain[0];
      const concept = conceptById(c).it;
      const once = (key, fn) => { if (!world.seen.has(key)) { world.seen.add(key); fn(); } };
      if (island.id === 0 && root.island === 0 && world.year < world.options.firstColony) {
        if ([...world.seen].filter((k) => k.startsWith('prima')).length < 5) {
          once(`prima:${c}`, () => note(world, 'parola', 0, `Ora sono tutti d'accordo: «${form.text}» vuol dire ${concept}.`));
        }
      } else if (form.origin === 'compound' && form.island === island.id) {
        const [a, b] = form.parts.map((p) => world.forms[p]);
        once(`composto:${island.id}:${c}`, () => note(world, 'composto', island.id,
          `A ${island.name} serve un nome per «${concept}»: dicono «${form.text}», da ${a.text} (${conceptById(a.concept).it}) e ${b.text} (${conceptById(b.concept).it}).`));
      } else if (!family.has(root.island) && root.concept === c) {
        once(`prestito:${island.id}:${root.id}`, () => note(world, 'prestito', island.id,
          `A ${island.name} adottano una parola forestiera, arrivata da ${world.islands[root.island].name}: «${form.text}» (${concept}).`));
      }
    }
  }
}

export function step(world) {
  const { rng, options } = world;
  world.year++;
  for (const island of world.islands) {
    // nei primi anni si parla poco: le parole fanno in tempo a contendersi il posto
    const talks = world.year <= 20 ? Math.ceil(options.talksPerYear / 12) : options.talksPerYear;
    for (let i = 0; i < talks; i++) converse(world, island);
    if (chance(rng, options.turnover)) island.speakers[randInt(rng, island.speakers.length)] = raiseChild(world, island);
    if (island.name && world.year - island.founded > 40 && chance(rng, 1 / options.lawEvery)) applyLaw(world, island);
  }
  const mother = world.islands[0];
  if (!mother.name && world.year >= Math.min(60, options.firstColony)) {
    mother.name = nameFrom(world, mother, 'casa', 'grande');
    note(world, 'nome', 0, `L'isola madre riceve un nome: ${mother.name}.`);
  }
  if (world.year >= world.nextColony && world.islands.length < options.maxIslands) {
    colonize(world);
    world.nextColony = world.year + Math.round(options.colonyEvery * (0.6 + rng() * 0.8));
  }
  if (world.year % 10 === 0) observe(world);
  return world;
}

export function run(world, years) {
  for (let i = 0; i < years; i++) step(world);
  return world;
}

export function sendBoat(world, fromId, toId) {
  const from = world.islands[fromId];
  const to = world.islands[toId];
  const shared = from.concepts.filter((c) => to.concepts.includes(c));
  for (let i = 0; i < 120; i++) {
    const s = pick(world.rng, from.speakers);
    const known = shared.filter((c) => s.has(c));
    if (known.length) talk(world, from, s, pick(world.rng, to.speakers), pick(world.rng, known));
  }
  note(world, 'barca', toId, `Una grande barca parte da ${from.name} e arriva a ${to.name}, carica di parole.`);
}

export function toggleIsolation(world, id) {
  const island = world.islands[id];
  island.isolated = !island.isolated;
  note(world, 'tempesta', id, island.isolated
    ? `Le tempeste chiudono le rotte di ${island.name}.`
    : `Il mare si calma: ${island.name} riceve di nuovo le barche.`);
}
