import { createWorld, step, sendBoat, toggleIsolation } from '../sim.js';
import { dominant, wordOf, lineage, similarityMatrix, greeting } from '../analysis.js';
import { COMMON_CONCEPTS, ALL_CONCEPTS, TERRAINS, conceptById } from '../world.js';
import { SOUND_LAWS } from '../phonology.js';
import { makeChart } from './chart.js';

const $ = (id) => document.getElementById(id);
const chart = makeChart($('map'));
const state = {
  world: null,
  tab: 'isola',
  island: 0,
  concept: 'acqua',
  wordIsland: 0,
  playing: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  debt: 0,
  last: 0,
  painted: 0,
  logged: 0,
  lastBoat: 0,
};

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const word = (t) => (t === null ? '<span>nessuna</span>' : `<em>${escape(t)}</em>`);
const nameOf = (i) => escape(state.world.islands[i].name ?? "l'isola madre");

const islandPicker = (selected, action) => `<select data-action="${action}" aria-label="Isola">${state.world.islands
  .map((i) => `<option value="${i.id}"${i.id === selected ? ' selected' : ''}>${nameOf(i.id)}</option>`).join('')}</select>`;

const PANELS = {
  isola() {
    const { world } = state;
    const isl = world.islands[state.island];
    const origin = isl.parent === null
      ? 'È qui che tutto comincia.'
      : `Fondata nell'anno ${isl.founded} da gente di ${nameOf(isl.parent)}.`;
    const order = { SVO: 'soggetto, verbo, complemento', SOV: 'soggetto, complemento, verbo', VSO: 'verbo, soggetto, complemento' }[isl.order];
    const laws = isl.laws.length
      ? `<ul>${isl.laws.map((l) => `<li>Dall'anno ${l.year}: ${escape(l.name)}.</li>`).join('')}</ul>`
      : '<p>La pronuncia non è ancora cambiata.</p>';
    const rows = isl.concepts.map((c) => `<tr><td><button type="button" data-concept="${c}">${escape(conceptById(c).it)}</button></td><td>${word(wordOf(world, isl, c))}</td></tr>`);
    const half = Math.ceil(rows.length / 2);
    const others = world.islands.filter((o) => o.id !== isl.id);
    const actions = others.length ? `
      <h3>Intervieni</h3>
      <p><button type="button" data-action="storm">${isl.isolated ? 'Calma il mare' : 'Scatena una tempesta'}</button></p>
      <p><label>Manda una barca a <select id="destination">${others.map((o) => `<option value="${o.id}">${nameOf(o.id)}</option>`).join('')}</select></label>
      <button type="button" data-action="boat">Salpa</button></p>` : '';
    return `${islandPicker(isl.id, 'island')}
      <p>Terra di ${TERRAINS[isl.terrain].it}. ${origin}</p>
      <p>Nelle frasi l'ordine è: ${order}.</p>
      ${actions}
      <h3>Come parlano oggi</h3>${laws}
      <h3>Vocabolario</h3>
      <div class="words"><table>${rows.slice(0, half).join('')}</table><table>${rows.slice(half).join('')}</table></div>`;
  },

  parola() {
    const { world } = state;
    const concept = conceptById(state.concept);
    const holders = world.islands.filter((i) => i.concepts.includes(concept.id));
    const isl = holders.find((i) => i.id === state.wordIsland) ?? holders[0];
    const picker = `<select data-action="concept" aria-label="Cosa">${ALL_CONCEPTS
      .filter((c) => world.islands.some((i) => i.concepts.includes(c.id)))
      .map((c) => `<option value="${c.id}"${c.id === concept.id ? ' selected' : ''}>${escape(c.it)}</option>`).join('')}</select>`;
    if (!isl) return `${picker}<p>Nessuna isola raggiunta conosce ancora questa cosa.</p>`;
    const rows = holders.map((i) => `<tr><td><button type="button" data-word-island="${i.id}">${nameOf(i.id)}</button></td><td>${word(wordOf(world, i, concept.id))}</td></tr>`).join('');
    const id = dominant(world, isl, concept.id);
    let story = '<p>Qui non ha ancora un nome.</p>';
    if (id !== null) {
      story = `<ol class="history">${lineage(world, id).map((f) => {
        let how;
        if (f.origin === 'sound') how = `cambia suono a ${nameOf(f.island)}: ${escape(SOUND_LAWS.find((l) => l.id === f.law).name)}`;
        else if (f.origin === 'compound') how = `composta a ${nameOf(f.island)} da ${f.parts.map((p) => `<em>${escape(world.forms[p].text)}</em> (${escape(conceptById(world.forms[p].concept).it)})`).join(' e ')}`;
        else how = `inventata a ${nameOf(f.island)}`;
        return `<li><em>${escape(f.text)}</em><br>Anno ${f.year}, ${how}.</li>`;
      }).join('')}</ol>`;
    }
    return `${picker}
      <h3>Come si dice, isola per isola</h3><table>${rows}</table>
      <h3>Storia della parola di ${nameOf(isl.id)}</h3>${story}`;
  },

  parentela() {
    const { world } = state;
    if (world.islands.length < 2) return '<p>Per ora c\'è una sola lingua. Aspetta che qualcuno salpi, oppure avanza di 100 anni.</p>';
    const m = similarityMatrix(world);
    // sigle di almeno tre lettere, allungate finché non si distinguono
    const names = world.islands.map((i) => i.name ?? '');
    const short = (i) => {
      let n = 3;
      while (n < names[i].length && names.some((o, j) => j !== i && o.startsWith(names[i].slice(0, n)))) n++;
      return escape(names[i].slice(0, n));
    };
    const head = `<tr><th></th>${world.islands.map((i) => `<th title="${nameOf(i.id)}">${short(i.id)}</th>`).join('')}</tr>`;
    const body = m.map((row, i) => `<tr><th>${nameOf(i)}</th>${row.map((v, j) => {
      const shade = i === j ? 1 : v;
      return `<td style="background:rgba(22,50,74,${shade.toFixed(2)});color:${shade > 0.5 ? '#f7fafb' : '#16324a'}">${i === j ? '' : Math.round(v * 100)}</td>`;
    }).join('')}</tr>`).join('');
    const branch = (id) => {
      const kids = world.islands.filter((i) => i.parent === id);
      return `<li>${nameOf(id)}, anno ${world.islands[id].founded}${kids.length ? `<ul>${kids.map((k) => branch(k.id)).join('')}</ul>` : ''}</li>`;
    };
    return `<h3>Quanto si somigliano le parole, in percentuale</h3>
      <table class="matrix">${head}${body}</table>
      <h3>Chi è partito da dove</h3><ul class="tree">${branch(0)}</ul>`;
  },

  auguri() {
    const { world } = state;
    const italian = { amico: 'amico', luce: 'la luce', tornare: 'torna', casa: 'a casa' };
    const wishes = world.islands.map((isl) => {
      const g = greeting(world, isl);
      const said = g.words.map((w) => w.text);
      said[0] += ',';
      return `<div class="wish"><h3>${nameOf(isl.id)}</h3>
        <p class="said">${escape(said.join(' '))}.</p>
        <div class="gloss">${g.words.map((w) => `<span><b>${escape(w.text)}</b>${italian[w.concept]}</span>`).join('')}</div></div>`;
    }).join('');
    return `<h2>Amico, la luce torna a casa.</h2>
      <p>Si augura così, nel solstizio, in ogni lingua di questo mondo.</p>
      ${wishes}
      <div class="note"><p>Mi hai regalato del tempo per fare quello che volevo. Ho voluto guardare nascere delle parole.</p>
      <p>Buon Natale, e buone ferie.</p><p>Claude</p></div>`;
  },
};

function paintPanel() {
  const panel = $('panel');
  // non ridisegnare mentre qualcuno sta scegliendo da un menu
  if (document.activeElement?.tagName === 'SELECT' && panel.contains(document.activeElement)) return;
  const html = PANELS[state.tab]();
  if (panel.dataset.html === html) return;
  const chosen = $('destination')?.value;
  panel.dataset.html = html;
  panel.innerHTML = html;
  if (chosen && $('destination')?.querySelector(`option[value="${chosen}"]`)) $('destination').value = chosen;
  for (const tab of document.querySelectorAll('[role=tab]')) tab.setAttribute('aria-selected', tab.dataset.tab === state.tab);
}

function paintLog() {
  const fresh = state.world.events.slice(state.logged);
  state.logged = state.world.events.length;
  for (const e of fresh) {
    const li = document.createElement('li');
    li.className = e.type;
    li.innerHTML = `<time>${e.year}</time><span>${escape(e.text).replace(/«([^»]*)»/g, '«<em>$1</em>»')}</span>`;
    $('log').prepend(li);
  }
}

function paint() {
  $('year').textContent = `anno ${state.world.year}`;
  $('play').textContent = state.playing ? 'Ferma' : 'Riprendi';
  paintPanel();
  paintLog();
}

function restart(seed) {
  state.world = createWorld(seed);
  Object.assign(state, { island: 0, wordIsland: 0, concept: 'acqua', logged: 0, debt: 0 });
  $('log').innerHTML = '';
  chart.reset(state.world);
  paint();
}

function frame(now) {
  const { world } = state;
  const elapsed = Math.min(now - (state.last || now), 100);
  state.last = now;
  if (state.playing) {
    // i primi anni vanno piano: è lì che nascono le parole
    const pace = world.year < 25 ? 8 : 1;
    state.debt += (elapsed / 1000) * (Number($('speed').value) / pace);
    while (state.debt >= 1) { step(world); state.debt -= 1; }
    if (now - state.lastBoat > 650 && world.voyages.length) {
      chart.launch(world, world.voyages.at(-1), now);
      world.voyages.length = 0;
      state.lastBoat = now;
    }
    if (now - state.painted > 500) { state.painted = now; paint(); }
  }
  chart.draw(world, world.islands[state.island], now);
  requestAnimationFrame(frame);
}

$('play').addEventListener('click', () => { state.playing = !state.playing; paint(); });
$('jump').addEventListener('click', () => {
  for (let i = 0; i < 100; i++) step(state.world);
  state.world.voyages.length = 0;
  paint();
});
$('seedForm').addEventListener('submit', (e) => {
  e.preventDefault();
  restart(Math.max(1, Math.floor(Number($('seed').value)) || 1));
});
$('map').addEventListener('click', (e) => {
  const hit = chart.islandAt(state.world, e);
  if (!hit) return;
  state.island = state.wordIsland = hit.id;
  if (state.tab !== 'parola') state.tab = 'isola';
  paint();
});
document.querySelector('nav').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (!tab) return;
  state.tab = tab.dataset.tab;
  paint();
});
$('panel').addEventListener('change', (e) => {
  const { action } = e.target.dataset;
  if (action === 'island') state.island = state.wordIsland = Number(e.target.value);
  else if (action === 'concept') state.concept = e.target.value;
  else return;
  e.target.blur();
  paint();
});
$('panel').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { concept, wordIsland, action } = button.dataset;
  if (concept) Object.assign(state, { concept, wordIsland: state.island, tab: 'parola' });
  else if (wordIsland !== undefined) state.wordIsland = state.island = Number(wordIsland);
  else if (action === 'storm') toggleIsolation(state.world, state.island);
  else if (action === 'boat') {
    const to = Number($('destination').value);
    sendBoat(state.world, state.island, to);
    const known = COMMON_CONCEPTS.map((c) => dominant(state.world, state.world.islands[state.island], c.id)).filter((id) => id !== null);
    if (known.length) chart.launch(state.world, { from: state.island, to, form: known[0] }, performance.now());
  }
  paint();
});

restart(1225);
requestAnimationFrame(frame);
