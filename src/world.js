import { randInt, pick } from './rng.js';

const c = (id, it, parts = null) => ({ id, it, parts });

export const COMMON_CONCEPTS = [
  c('acqua', 'acqua'), c('fuoco', 'fuoco'), c('sole', 'sole'), c('luna', 'luna'),
  c('mare', 'mare'), c('pesce', 'pesce'), c('cibo', 'cibo'), c('madre', 'madre'),
  c('padre', 'padre'), c('bimbo', 'bambino'), c('casa', 'casa'), c('barca', 'barca'),
  c('vento', 'vento'), c('pioggia', 'pioggia'), c('pietra', 'pietra'), c('albero', 'albero'),
  c('uccello', 'uccello'), c('notte', 'notte'), c('luce', 'luce'), c('mano', 'mano'),
  c('occhio', 'occhio'), c('amico', 'amico'), c('tornare', 'tornare'), c('vedere', 'vedere'),
  c('dare', 'dare'), c('grande', 'grande'), c('nuovo', 'nuovo'), c('terra', 'terra'),
];

// Cose che esistono solo su certe isole, con i due concetti da cui si possono descrivere.
export const TERRAINS = {
  prato: { it: 'prato', color: '#8fae6b', concepts: [] },
  vulcano: { it: 'vulcano', color: '#a4604f', concepts: [c('fumo', 'fumo', ['fuoco', 'vento']), c('lava', 'lava', ['fuoco', 'acqua']), c('cenere', 'cenere', ['fuoco', 'terra'])] },
  bosco: { it: 'bosco', color: '#4f7a5a', concepts: [c('cervo', 'cervo', ['grande', 'occhio']), c('fungo', 'fungo', ['pioggia', 'cibo']), c('ombra', 'ombra', ['albero', 'notte'])] },
  scogliera: { it: 'scogliera', color: '#b59a72', concepts: [c('corallo', 'corallo', ['mare', 'albero']), c('conchiglia', 'conchiglia', ['mare', 'casa']), c('perla', 'perla', ['mare', 'luna'])] },
  palude: { it: 'palude', color: '#6f8f86', concepts: [c('rana', 'rana', ['pioggia', 'bimbo']), c('nebbia', 'nebbia', ['acqua', 'vento']), c('canna', 'canna', ['acqua', 'albero'])] },
  ghiaccio: { it: 'ghiaccio', color: '#c4d6de', concepts: [c('neve', 'neve', ['pioggia', 'luce']), c('gelo', 'ghiaccio', ['acqua', 'pietra']), c('foca', 'foca', ['mare', 'bimbo'])] },
  dune: { it: 'dune', color: '#d9bd78', concepts: [c('sabbia', 'sabbia', ['pietra', 'vento']), c('sale', 'sale', ['mare', 'pietra']), c('tartaruga', 'tartaruga', ['pietra', 'pesce'])] },
};

export const ALL_CONCEPTS = [...COMMON_CONCEPTS, ...Object.values(TERRAINS).flatMap((t) => t.concepts)];
export const conceptById = (id) => ALL_CONCEPTS.find((x) => x.id === id);

export const MAP = { width: 1000, height: 660 };

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Sette approdi: l'isola madre al centro, le altre sparse senza toccarsi.
export function makeSites(rng) {
  const sites = [{ x: 480 + randInt(rng, 40), y: 310 + randInt(rng, 40), terrain: 'prato' }];
  const terrains = Object.keys(TERRAINS).filter((t) => t !== 'prato');
  let gap = 230;
  let tries = 0;
  while (sites.length < 7) {
    const p = { x: 90 + randInt(rng, MAP.width - 180), y: 90 + randInt(rng, MAP.height - 180) };
    if (sites.every((s) => distance(s, p) > gap)) {
      p.terrain = terrains.splice(terrains.indexOf(pick(rng, terrains)), 1)[0];
      sites.push(p);
    }
    if (++tries % 200 === 0) gap -= 10;
  }
  return sites;
}
