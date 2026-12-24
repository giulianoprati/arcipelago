import { makeRng } from '../rng.js';
import { TERRAINS, MAP } from '../world.js';

const INK = '#16324a';
const MAGENTA = '#a81d68';

// La forma delle coste ha un suo generatore: disegnare non deve cambiare la storia.
function coastline(seed, index) {
  const rng = makeRng(seed * 31 + index);
  const a = rng() * 6.28;
  const b = rng() * 6.28;
  return Array.from({ length: 36 }, (_, i) => {
    const t = (i / 36) * Math.PI * 2;
    const r = 1 + 0.16 * Math.sin(3 * t + a) + 0.09 * Math.sin(5 * t + b) + 0.08 * (rng() - 0.5);
    return [Math.cos(t) * r * 1.2, Math.sin(t) * r];
  });
}

function trace(ctx, site, shape, radius) {
  ctx.beginPath();
  const pt = (i) => shape[i % shape.length].map((v, k) => (k ? site.y : site.x) + v * radius);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  ctx.moveTo(...mid(pt(0), pt(1)));
  for (let i = 1; i <= shape.length; i++) ctx.quadraticCurveTo(...pt(i), ...mid(pt(i), pt(i + 1)));
  ctx.closePath();
}

// Le parole che si contendono «acqua» sull'isola madre: più grande, più parlanti.
function drawBirth(ctx, world) {
  const island = world.islands[0];
  const count = new Map();
  for (const speaker of island.speakers) {
    for (const id of speaker.get('acqua') ?? []) count.set(id, (count.get(id) ?? 0) + 1);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = "26px 'Gill Sans', 'Gill Sans MT', 'Trebuchet MS', sans-serif";
  ctx.fillText(count.size === 0 ? 'Nessuno sa ancora come dire «acqua».'
    : count.size === 1 ? 'Adesso «acqua» si dice in un modo solo.'
    : `Anno ${world.year}: per dire «acqua» ci sono ${count.size} parole.`, MAP.width / 2, 46);
  [...count].forEach(([id, n], k) => {
    const t = (k / count.size) * Math.PI * 2 - Math.PI / 2;
    ctx.font = `italic ${20 + n * 2.5}px 'Palatino Linotype', 'Book Antiqua', serif`;
    ctx.fillStyle = MAGENTA;
    ctx.fillText(world.forms[id].text, island.x + Math.cos(t) * 165, island.y + Math.sin(t) * 130 + 10);
  });
}

export function makeChart(canvas) {
  const ctx = canvas.getContext('2d');
  let shapes = [];
  let boats = [];
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = MAP.width * ratio;
  canvas.height = MAP.height * ratio;

  return {
    reset(world) {
      shapes = world.sites.map((_, i) => coastline(world.seed, i));
      boats = [];
    },

    launch(world, voyage, now) {
      if (boats.length >= 7) return;
      boats.push({ ...voyage, text: world.forms[voyage.form].text, start: now, bend: (boats.length % 2 ? 1 : -1) * 40 });
    },

    islandAt(world, event) {
      const box = canvas.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * MAP.width;
      const y = ((event.clientY - box.top) / box.height) * MAP.height;
      return world.islands.find((i) => Math.hypot((i.x - x) / 1.2, i.y - y) < 75) ?? null;
    },

    draw(world, selected, now) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = '#a9cbd9';
      ctx.fillRect(0, 0, MAP.width, MAP.height);

      // reticolo della carta
      ctx.strokeStyle = 'rgba(22,50,74,.12)';
      ctx.lineWidth = 1;
      for (let x = 100; x < MAP.width; x += 100) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, MAP.height); ctx.stroke(); }
      for (let y = 110; y < MAP.height; y += 110) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(MAP.width, y); ctx.stroke(); }

      // fondali bassi intorno a ogni approdo
      world.sites.forEach((site, i) => {
        for (const [r, color] of [[74, '#bddae4'], [60, '#d4e7ee']]) {
          trace(ctx, site, shapes[i], r);
          ctx.fillStyle = color;
          ctx.fill();
        }
      });

      ctx.strokeStyle = MAGENTA;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 7]);
      for (const island of world.islands) {
        if (island.parent === null) continue;
        const from = world.islands[island.parent];
        ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(island.x, island.y); ctx.stroke();
      }
      ctx.setLineDash([]);

      world.sites.forEach((site, i) => {
        const island = world.islands.find((o) => o.x === site.x && o.y === site.y);
        trace(ctx, site, shapes[i], 44);
        if (!island) {
          ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(22,50,74,.5)'; ctx.stroke(); ctx.setLineDash([]);
          return;
        }
        ctx.fillStyle = '#ead9a2';
        ctx.fill();
        ctx.strokeStyle = island === selected ? MAGENTA : INK;
        ctx.lineWidth = island === selected ? 4 : 1.4;
        ctx.stroke();
        trace(ctx, site, shapes[i], 24);
        ctx.fillStyle = TERRAINS[island.terrain].color;
        ctx.fill();

        // gli abitanti: pieni se conoscono almeno metà delle parole
        island.speakers.forEach((speaker, k) => {
          const t = (k / island.speakers.length) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(site.x + Math.cos(t) * 39, site.y + Math.sin(t) * 31, 3, 0, Math.PI * 2);
          ctx.fillStyle = speaker.size > island.concepts.length / 2 ? INK : '#f7fafb';
          ctx.fill();
          ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.stroke();
        });

        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#d4e7ee'; ctx.fillStyle = INK;
        const name = island.name ?? 'isola senza nome';
        ctx.font = "28px 'Palatino Linotype', 'Book Antiqua', Palatino, serif";
        ctx.strokeText(name, site.x, site.y + 72);
        ctx.fillText(name, site.x, site.y + 72);
        if (island.isolated) {
          ctx.font = "italic 22px 'Palatino Linotype', serif";
          ctx.fillStyle = MAGENTA;
          ctx.fillText('in tempesta', site.x, site.y - 54);
        }
      });

      if (world.year < 25) drawBirth(ctx, world);

      // parole in viaggio
      boats = boats.filter((b) => now - b.start < 2600);
      for (const boat of boats) {
        const t = (now - boat.start) / 2600;
        const from = world.islands[boat.from];
        const to = world.islands[boat.to];
        const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const arc = Math.sin(t * Math.PI) * boat.bend;
        const x = from.x + (to.x - from.x) * t - ((to.y - from.y) / len) * arc;
        const y = from.y + (to.y - from.y) * t + ((to.x - from.x) / len) * arc;
        ctx.globalAlpha = Math.min(1, 4 * t, 4 * (1 - t));
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.lineTo(x + 6, y + 6); ctx.lineTo(x - 6, y + 6); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 9, y - 2); ctx.lineTo(x, y - 2); ctx.fillStyle = MAGENTA; ctx.fill();
        ctx.font = "italic 27px 'Palatino Linotype', 'Book Antiqua', serif";
        ctx.textAlign = 'center';
        ctx.fillText(boat.text, x, y - 20);
        ctx.globalAlpha = 1;
      }
    },
  };
}
