import { Adventure, VERBS, solve } from './engine/adventure.js';
import { mine } from './engine/mine.js';
import { Memory, actionText, buildPrompt } from './engine/prompt.js';
import { drawScene } from './scene.js';
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
// What a player could want, once the thing before it is done.
const GOALS = [
  ['lamp', null, 'Find the wizard Funkelhut'], ['lift', null, 'Find out how to get the lift going'], ['purple', 'lift', 'Get the purple splinter from the bear'],
  ['red', 'lift', 'Get the red splinter from the furnace'], ['blue', 'lift', 'Get past Kurt and look for a third splinter'], ['won', 'blue', 'Bring all splinters and the glasses to the lamp'],
];
let game, memory, verb, item, focus, says, did;
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const start = () => { game = new Adventure(mine); memory = new Memory(); verb = 'look'; item = focus = did = null; says = mine.intro; draw(); };

function act(action) {
  const { who } = game.state, noted = game.milestones();
  const r = game.act(action);
  memory.remember({ n: game.steps, who, action, ...r });
  // Stand-in for what a model would write down: sayings and finished stages.
  const fact = r.text.includes('remembers this saying') ? `Hulda knows a new ${game.state.inv.Hulda.at(-1)}` : mine.milestones.find(([id]) => !noted.includes(id) && game.milestones().includes(id))?.[1];
  if (fact) memory.notes.push(fact);
  says = r.text; did = action; item = null;
  focus = [action.with, action.object].find((n) => n in mine.things) ?? null;
  draw();
}
function pick(kind, name) {
  if (kind === 'exit') return act({ verb: 'go', object: name });
  if (item === name) return act({ verb: 'use', object: name });
  if (item) return act({ verb: 'use', object: item, with: name });
  if (verb === 'use' && game.bag.includes(name)) { item = name; return draw(); }
  act({ verb, object: name });
}
const key = (text, on, onclick) => h('button', { type: 'button', 'aria-pressed': String(on), onclick }, text);
const none = (text) => h('span', { className: 'small', style: 'padding-top:7px' }, text);

function draw() {
  const v = game.view(), done = game.milestones();
  drawScene($('scene'), game.state, { focus, onPick: pick });
  $('txt').replaceChildren(h('b', {}, item ? `Use ${item} with … ${mine.items[item].saying ? '' : '(or click it again)'}` : did ? `${game.steps}. ${cap(actionText(did))}` : 'The story so far'), says);
  $('verbs').replaceChildren(...VERBS.slice(0, 4).map((x) => key(cap(x), verb === x, () => { verb = x; item = null; draw(); })));
  $('here').replaceChildren(...v.things.map((n) => key(n, false, () => pick('thing', n))), ...v.exits.map((n) => key(`To the ${n}`, false, () => pick('exit', n))));
  $('bag').replaceChildren(...(v.bag.length ? v.bag.map((n) => key(n, item === n, () => pick('thing', n))) : [none('Empty')]));
  $('people').replaceChildren(...v.people.map((p) => key(p.name, p.name === v.who, () => { if (p.name !== v.who) act({ verb: 'switch', object: p.name }); })));
  $('lamps').replaceChildren(...mine.milestones.map(([id, t]) => h('i', { className: done.includes(id) ? 'on' : '', title: t })), h('span', {}, game.won ? `Solved in ${game.steps} steps. The walkthrough needs 57.` : `${done.length} of 12 milestones, ${game.steps} steps`));
  $('hint').disabled = game.won;
  drawPrompt();
}

function drawPrompt() {
  const on = [...document.querySelectorAll('.aid input:checked')].map((i) => i.value);
  memory.aids = new Set(on);
  const { f } = game.state;
  memory.goals = GOALS.filter(([id, needs]) => !f[id] && (!needs || f[needs])).map(([, , text]) => text).slice(0, 4);
  const { system, user } = buildPrompt({ kind: 'click', intro: mine.intro, view: game.view(), memory, step: game.steps + 1, maxSteps: 150 });
  const heads = ['YOUR NOTEBOOK', 'YOUR OPEN GOALS', 'TRIED WITHOUT EFFECT'];
  const lines = `${user}\n\n${'-'.repeat(20)}\nBefore that, the same in every step:\n\n${system}`.split('\n');
  $('prompt').replaceChildren(...lines.flatMap((l) => [heads.some((x) => l.startsWith(x)) ? h('mark', {}, l) : l, '\n']));
}

for (const i of document.querySelectorAll('.aid input')) i.onchange = drawPrompt;
$('hint').onclick = () => act(solve(game.state));
$('again').onclick = start;
for (const i of document.querySelectorAll('.race i')) i.style.width = `${i.dataset.w / 12 * 100}%`;
start();
