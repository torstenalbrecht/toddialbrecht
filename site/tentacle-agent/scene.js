// Draws the mine as a cross-section: three levels, two rooms each, the shaft
// of the lift in between. Everything on the middle level hangs from the
// ceiling, because that is what the spell did to it.

import { mine } from './engine/mine.js';
import { Adventure } from './engine/adventure.js';

const NS = 'http://www.w3.org/2000/svg';
export function el(tag, attrs = {}, ...children) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v);
  }
  e.append(...children.flat(9).filter((c) => c !== null && c !== undefined && c !== false));
  return e;
}
const p = (d, fill, more) => el('path', { d, fill, ...more });
const c = (cx, cy, r, fill, more) => el('circle', { cx, cy, r, fill, ...more });
const r = (x, y, width, height, fill, more) => el('rect', { x, y, width, height, fill, ...more });
const INK = '#23163d';
const line = (d, stroke = INK, w = 4) => el('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

// Room outlines. `floor` is where things stand; on the middle level it is the
// ceiling, and everything is mirrored.
const ROOMS = {
  hall: { d: 'M26 34 452 18 458 196 20 200Z', fill: '#c9743d', wall: '#dd8a4c', floor: 196, x: 20 },
  tavern: { d: 'M546 20 976 36 982 200 540 196Z', fill: '#d9a13b', wall: '#e8b553', floor: 196, x: 540 },
  forge: { d: 'M18 262 456 256 450 436 30 424Z', fill: '#3f7f93', wall: '#4f95a8', floor: 262, x: 20, flip: true },
  station: { d: 'M542 256 984 264 970 426 548 436Z', fill: '#4d9a86', wall: '#5fb09b', floor: 262, x: 540, flip: true },
  tunnel: { d: 'M30 494 452 490 458 676 18 680Z', fill: '#7a5aa6', wall: '#8b6bb8', floor: 676, x: 20 },
  chamber: { d: 'M546 490 968 498 984 680 540 676Z', fill: '#3b6fb5', wall: '#4b82cb', floor: 676, x: 540 },
};

const splinter = (fill, light) => [p('M0-46 13-22 5 0-9-4-13-26Z', fill, { stroke: INK, 'stroke-width': 3 }), p('M0-46 3-22-9-4-13-26Z', light)];

// Pictures stand on y = 0 and grow upwards.
const ART = {
  counter: () => [r(-62, -62, 124, 62, '#7b4320', { stroke: INK, 'stroke-width': 4 }), r(-70, -72, 140, 14, '#a4602f', { rx: 4, stroke: INK, 'stroke-width': 4 }), line('M-22-56V-4M22-56V-4', '#5a2f15'), r(30, -94, 16, 22, '#e9f0d0', { rx: 3 }), r(8, -90, 14, 18, '#f0c86a', { rx: 3 })],
  lamp: () => [c(0, -18, 30, '#ffe9a3', { opacity: 0.55 }), p('M-12 0-9-28H9L12 0Z', '#ffc83d', { stroke: INK, 'stroke-width': 3 }), line('M-8-28c0-16 16-16 16 0', INK, 3), c(-4, -17, 2, INK), c(4, -17, 2, INK), p('M-7-9Q0 6 7-9Z', '#5b4a3a')],
  sign: () => [r(-46, -142, 92, 40, '#f5ecd2', { rx: 4, stroke: INK, 'stroke-width': 4 }), line('M-32-128H32M-32-118H20', '#a33f5f', 3), line('M-30-142 0-160 30-142', INK, 3)],
  merchant: () => [p('M-26 0-20-58H20L26 0Z', '#8d3d8f', { stroke: INK, 'stroke-width': 4 }), c(0, -72, 20, '#f2c19b', { stroke: INK, 'stroke-width': 4 }), p('M-30-84H30L18-92 12-112H-12L-18-92Z', '#5a2370', { stroke: INK, 'stroke-width': 3 }), line('M-14-66Q-6-58 0-66 6-58 14-66', INK, 4), c(-7, -76, 2.5, INK), c(7, -76, 2.5, INK)],
  hen: (s) => [line('M-34-104H34', '#7b4320', 8), p('M-22-108Q-26-134-6-130L6-146Q20-150 18-132L22-108Z', s.f.courage ? '#ffd34d' : '#fff7e6', { stroke: INK, 'stroke-width': 4 }), p('M8-148Q14-160 20-146Z', '#d8433b'), p('M20-138 30-134 20-131Z', '#f08a24'), c(13, -139, 2.5, INK)],
  crank: () => [r(-10, -84, 20, 84, '#6b6f7d', { stroke: INK, 'stroke-width': 4 }), c(0, -84, 20, '#a9aebd', { stroke: INK, 'stroke-width': 4 }), line('M0-84 30-104V-122', INK, 8), c(30, -124, 7, '#d8433b')],
  scales: () => [line('M0 0V-92M-42-84 42-92M-18 0H18', '#7b5a14', 7), line('M-42-84-56-50H-28ZM42-92 28-58H56Z', INK, 3), p('M-60-50H-24Q-42-30-60-50Z', '#ffd34d', { stroke: INK, 'stroke-width': 3 }), p('M24-58H60Q42-38 24-58Z', '#ffd34d', { stroke: INK, 'stroke-width': 3 })],
  bear: (s) => (s.f.asleep
    ? [p('M-66 0Q-70-52-10-56 60-58 66 0Z', '#7a4a24', { stroke: INK, 'stroke-width': 4 }), c(-46, -26, 24, '#8d5930', { stroke: INK, 'stroke-width': 4 }), c(-60, -46, 8, '#8d5930', { stroke: INK, 'stroke-width': 3 }), line('M-58-28h8M-42-28h8', INK, 3), p('M-8-56Q0-34 12-54 20-30 34-50Z', '#ffe27a'), el('text', { x: -16, y: -70, class: 'zzz' }, 'z z z')]
    : [el('g', { class: s.f.quiet ? null : 'dance' }, p('M-34 0Q-44-64 0-74 44-64 34 0H12L8-16H-8L-12 0Z', '#7a4a24', { stroke: INK, 'stroke-width': 4 }), c(-17, -112, 9, '#8d5930', { stroke: INK, 'stroke-width': 3 }), c(17, -112, 9, '#8d5930', { stroke: INK, 'stroke-width': 3 }), c(0, -92, 25, '#8d5930', { stroke: INK, 'stroke-width': 4 }), c(0, -84, 10, '#d9ab7c'), c(0, -88, 4, INK), c(-9, -98, 3, INK), c(9, -98, 3, INK), line(s.f.quiet ? 'M-34-50-46-20M34-50 46-20' : 'M-34-52-58-84M34-52 58-84', '#7a4a24', 13), line('M-22-68Q0-58 22-68', '#d8433b', 6))]),
  pipes: () => [0, 1, 2, 3].map((i) => r(-34 + i * 18, -166 + i * 10, 13, 62 - i * 8, '#e6e0ef', { rx: 5, stroke: INK, 'stroke-width': 3 })),
  Frida: () => [p('M-24 0-18-54H18L24 0Z', '#26436e', { stroke: INK, 'stroke-width': 4 }), c(0, -68, 19, '#eebf98', { stroke: INK, 'stroke-width': 4 }), p('M-22-76H22V-92H-22Z', '#d8433b', { stroke: INK, 'stroke-width': 3 }), c(-6, -68, 2.5, INK), c(6, -68, 2.5, INK), line('M-6-60H6', INK, 3), line('M-19-62Q-30-40-22-34M19-62Q30-40 22-34', '#d98b2b', 6)],
  cart: () => [line('M-80-2H80', '#5d6474', 5), p('M-52-58H52L40-14H-40Z', '#8a5a34', { stroke: INK, 'stroke-width': 4 }), c(-24, -9, 9, '#5d6474', { stroke: INK, 'stroke-width': 4 }), c(24, -9, 9, '#5d6474', { stroke: INK, 'stroke-width': 4 }), p('M-46-58-26-78-4-64 16-82 46-58Z', '#5b5470', { stroke: INK, 'stroke-width': 3 })],
  flap: (s) => [r(-28, -92, 56, 56, INK, { rx: 4 }), s.f.quiet ? [r(-26, -90, 52, 52, '#9aa3b5', { rx: 4, stroke: INK, 'stroke-width': 3 }), c(0, -64, 5, INK)] : [p('M-28-92-54-104V-52L-28-36Z', '#9aa3b5', { stroke: INK, 'stroke-width': 3 }), el('g', { class: 'wind' }, line('M-14-78H40M-6-64H52M-14-50H40', '#e8f6fa', 4))]],
  furnace: (s) => [p('M-56 0-46-104H46L56 0Z', '#6a4356', { stroke: INK, 'stroke-width': 4 }), p('M-30-6Q-34-62 0-64 34-62 30-6Z', s.f.cooled ? '#33506b' : '#ff7a2f', { stroke: INK, 'stroke-width': 4 }), s.f.cooled ? [p('M-10-10-14-34 0-48 14-34 10-10Z', '#c9f1ff', { stroke: INK, 'stroke-width': 3 }), c(-4, -28, 2, INK), c(5, -28, 2, INK), line('M-4-20Q0-16 5-20', INK, 2)] : p('M-16-8Q-22-36-4-52 0-36 8-44 22-26 14-8Z', '#ffd34d')],
  ladder: () => [line('M-16 0-12-108M16 0 12-108', '#d9a05b', 7), line('M-15-22H15M-14-46H14M-13-70H13M-12-94H12', '#d9a05b', 6)],
  chisel: () => [el('g', { transform: 'rotate(62)' }, r(-5, -44, 10, 26, '#c3cad8', { stroke: INK, 'stroke-width': 3 }), r(-8, -20, 16, 22, '#b0572c', { rx: 4, stroke: INK, 'stroke-width': 3 }))],
  Kalinka: () => [p('M-24 0-28-40-6-82 20-60 26 0Z', '#c9f1ff', { stroke: INK, 'stroke-width': 4 }), p('M-6-82 0-34-28-40Z', '#ffffff'), c(-6, -26, 3, INK), c(10, -26, 3, INK), line('M-4-14Q2-18 8-14', INK, 3), line('M-44-60v14M-51-53h14M40-84v12M34-78h12', '#e6f9ff', 3)],
  Kurt: (s) => [p('M-56 0Q-74-58-34-104 14-128 48-90 72-44 56 0Z', '#8c8798', { stroke: INK, 'stroke-width': 4 }), p('M-34-104Q14-128 48-90L10-78Z', '#a5a0b1'), c(-18, -58, 8, '#fff'), c(16, -58, 8, '#fff'), c(-16, -56, 3.5, INK), c(18, -56, 3.5, INK), line(s.f.moved ? 'M-18-34Q0-18 20-34' : 'M-16-28Q0-40 18-28', INK, 4), s.f.chip && p('M34-24 54-34 58-12 40-6Z', s.f.moved ? '#ffd34d' : '#6d687a', { stroke: INK, 'stroke-width': 3 })],
  gems: () => [['#ff6f91', -52, 44], ['#ffd34d', -16, 60], ['#7be0a3', 22, 48], ['#ff9d4d', 54, 36]].map(([f, x, h]) => [p(`M${x - 17} ${-h * 0.62} ${x} ${-h} ${x + 17} ${-h * 0.62} ${x + 9} 0H${x - 9}Z`, f, { stroke: INK, 'stroke-width': 3 }), c(x - 4, -h * 0.4, 2, INK), c(x + 5, -h * 0.4, 2, INK)]),
  glasses: () => [c(-14, -14, 11, '#dff3ff', { stroke: '#d9a13b', 'stroke-width': 4 }), c(14, -14, 11, '#dff3ff', { stroke: '#d9a13b', 'stroke-width': 4 }), line('M-3-16Q0-20 3-16', '#d9a13b', 4)],
  'purple splinter': () => splinter('#b04be0', '#dc9bff'),
  'red splinter': () => splinter('#e0364a', '#ff97a0'),
  'blue splinter': () => splinter('#2f8fe6', '#a9d8ff'),
  'lift basket': () => [],
};

// Where things are: x inside the room, y above the floor, dy for the label.
const PLACE = {
  crank: [366, 0], bear: [225, 0], 'purple splinter': [225, 58, 1], scales: [92, 0], pipes: [92, 0, -1],
  counter: [120, 0], lamp: [36, 0], sign: [120, 0, -1], merchant: [250, 0], hen: [372, 0, -1],
  furnace: [106, 0], 'red splinter': [106, 102, -1], ladder: [196, 0], flap: [310, 0],
  Frida: [130, 0], cart: [315, 0],
  Kurt: [212, 0], Kalinka: [92, 0], chisel: [330, 0], gems: [290, 0], glasses: [185, 0, 1], 'blue splinter': [118, 0],
};
// How far beside a wide thing somebody has to stand.
const ASIDE = { Kurt: 104, bear: 98, counter: 78, furnace: 84, cart: 92, gems: 98, scales: 84, Frida: 66, merchant: 60 };
const STAND = { hall: 306, tavern: 316, forge: 252, station: 214, tunnel: 390, chamber: 52 };

const DWARF = {
  Hulda: { coat: '#c43a5e', hair: '#f08a24', hat: '#f5ecd2', beard: false },
  Tibbo: { coat: '#e8b32e', hair: '#5b3417', hat: '#7a4a24', beard: 'short' },
  Grimmbart: { coat: '#4d7f43', hair: '#e9e4f2', hat: '#8c8798', beard: 'long' },
};
function dwarf(name) {
  const d = DWARF[name];
  return [
    el('ellipse', { class: 'glow', cx: 0, cy: -38, rx: 46, ry: 54 }),
    p('M-20 0-17-10H-3V0ZM3 0V-10H17L20 0Z', INK),
    p('M-24-8-17-46H17L24-8Z', d.coat, { stroke: INK, 'stroke-width': 4 }),
    line('M-20-38-32-18M20-38 32-18', d.coat, 9),
    c(0, -58, 18, '#f2c19b', { stroke: INK, 'stroke-width': 4 }),
    d.beard === 'long' && p('M-17-54Q-16-10 0-4 16-10 17-54 0-42-17-54Z', d.hair, { stroke: INK, 'stroke-width': 3 }),
    d.beard === 'short' && p('M-16-54Q-12-32 0-32 12-32 16-54 0-44-16-54Z', d.hair, { stroke: INK, 'stroke-width': 3 }),
    !d.beard && [line('M-16-62Q-30-50-24-34M16-62Q30-50 24-34', d.hair, 8), line('M-6-49Q0-44 6-49', INK, 3)],
    p('M-22-66Q-18-92 2-90 22-88 22-66Z', d.hat, { stroke: INK, 'stroke-width': 4 }),
    c(-6, -60, 2.5, INK), c(7, -60, 2.5, INK), c(0, -54, 4, '#e59a77'),
  ];
}

/**
 * @param {SVGElement} svg
 * @param {object} state      state of the adventure
 * @param {object} [o]
 * @param {string} [o.focus]  the thing the last action was about
 * @param {Function} [o.onPick] called with (kind, name) in the game to play yourself
 */
export function drawScene(svg, state, { focus = null, onPick = null } = {}) {
  const game = new Adventure(mine, state);
  const view = game.view();
  const s = state;
  const roomId = s.at[s.who];
  const clickable = (kind, name) => (onPick ? {
    class: 'pick', tabindex: 0, role: 'button', 'aria-label': name, onclick: () => onPick(kind, name),
    onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(kind, name); } },
  } : {});

  const parts = [r(0, 0, 1000, 712, '#35224f'), p('M0 214 120 226 300 216 480 232 700 218 1000 230V244L700 234 480 246 300 232 120 240 0 230Z', '#46306a'), p('M0 452 200 462 420 450 640 466 1000 452V470L640 480 420 466 200 476 0 468Z', '#46306a')];
  // the shaft
  parts.push(p('M474 14H526L530 686H470Z', '#1d1130'), line('M486 14V686M514 14V686', '#6b5a8e', 3));
  const level = mine.rooms[roomId].level;
  if (s.f.lift) {
    const y = [150, 300, 630][level];
    parts.push(el('g', { transform: `translate(0 ${y})` }, line('M500-30V-130', '#c9b9e6', 3), line('M478 0Q500-46 522 0', '#d9a05b', 4), p('M476 0H524L518 34H482Z', '#b87333', { stroke: INK, 'stroke-width': 4 }),
      s.lift.map((item, i) => c(488 + (i % 3) * 12, -4 - Math.floor(i / 3) * 10, 7, item.includes('splinter') ? { p: '#b04be0', r: '#e0364a', b: '#2f8fe6' }[item[0]] : '#ffd34d', { stroke: INK, 'stroke-width': 2 }))));
  }

  const labels = [];
  for (const [id, room] of Object.entries(ROOMS)) {
    const here = id === roomId;
    const g = el('g', { class: here ? 'room here' : 'room' }, p(room.d, room.fill, { stroke: INK, 'stroke-width': 6, 'stroke-linejoin': 'round' }));
    const mid = (room.flip ? [room.x + 24, 392, 392, 30] : [room.x + 24, room.floor - 62, 392, 44]);
    g.append(r(...mid, room.wall, { rx: 18, opacity: 0.55 }));
    // the way to the neighbour, through the wall of the shaft
    const inner = id === 'hall' || id === 'forge' || id === 'tunnel' ? room.x + 434 : room.x;
    g.append(r(inner - 8, room.flip ? room.floor : room.floor - 84, 18, 84, '#1d1130', { rx: 8 }));
    const things = Object.entries(mine.things).filter(([, t]) => t.room === id && (!t.visible || t.visible(s))).map(([n]) => n);
    // Splinters last, they sit in front of other things.
    for (const name of things.sort((a, b) => a.includes('splinter') - b.includes('splinter') || (a === 'lamp') - (b === 'lamp'))) {
      const [x0, up = 0, where = 0] = PLACE[name];
      const x = room.x + (name === 'Kurt' && s.f.moved ? 262 : x0);
      const y = room.floor + (room.flip ? up : -up);
      const small = up ? ' scale(.62)' : '';
      g.append(el('g', { ...(here ? clickable('thing', name) : {}), 'data-thing': name },
        el('g', { transform: `translate(${x} ${y})${room.flip ? ' scale(1 -1)' : ''}${small}` }, here && name === focus && el('ellipse', { class: 'glow on', cx: 0, cy: { sign: -118, hen: -122, pipes: -132 }[name] ?? -46, rx: 58, ry: 54 }), ART[name](s))));
      if (here) {
        // Labels sit in the rock under the floor, high ones beside their thing.
        const ly = room.flip ? (where === -1 ? y + 34 : room.floor - 12) : (where === -1 ? { sign: 30, pipes: 24, hen: 116 }[name] ?? y : room.floor + (where === 1 ? 34 : 19));
        labels.push(el('text', { x: where === -1 && room.flip ? x + 48 : x, y: ly, class: where === -1 ? 'label dark' : 'label' }, name));
      }
    }
    if (here && onPick) for (const to of view.exits) g.append(el('g', clickable('exit', to), r(inner - 16, room.flip ? room.floor : room.floor - 90, 34, 92, 'transparent'), el('title', {}, `To the ${to}`)));
    parts.push(g);
  }
  if (view.things.includes('lift basket') && onPick) parts.push(el('g', clickable('thing', 'lift basket'), r(466, [100, 262, 580][level], 68, 100, 'transparent')));

  // People keep their elements, so that they can walk.
  let people = svg.querySelector('.people');
  if (!people) people = el('g', { class: 'people' }, Object.keys(mine.people).map((n) => el('g', { class: 'dwarf', 'data-who': n }, el('g', {}, dwarf(n)), el('text', { class: 'label name', 'text-anchor': 'middle' }, n))));
  for (const g of people.children) {
    const n = g.dataset.who;
    const at = s.at[n];
    const room = ROOMS[at];
    const active = n === s.who;
    const near = active && focus && mine.things[focus]?.room === at && PLACE[focus];
    const x = room.x + (near ? (near[0] + (ASIDE[focus] ?? 56) > 410 ? near[0] - (ASIDE[focus] ?? 56) : near[0] + (ASIDE[focus] ?? 56)) : STAND[at]);
    g.style.transform = `translate(${x}px, ${room.floor}px)`;
    g.firstChild.setAttribute('transform', room.flip ? 'scale(1 -1)' : '');
    g.lastChild.setAttribute('y', room.flip ? 112 : -100);
    g.setAttribute('class', `dwarf${active ? ' active' : ''}${s.f.lift || active ? '' : ' far'}`);
  }
  svg.replaceChildren(...parts, people, el('g', { class: 'labels' }, labels));
}
