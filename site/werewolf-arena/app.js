import { Bot } from './engine/bot.js';
import { Game } from './engine/engine.js';
import { NAMES } from './engine/rules.js';
import { buildPrompt } from './engine/prompt.js';
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
const SECRET = new Set(['hunt', 'attack', 'inspect', 'brew']);
let game, views, pos, open, picks, chosen, players;
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

async function start() {
  // Take a game that is long enough to follow, with a werewolf still to find.
  for (;;) {
    const seed = Math.floor(Math.random() * 2 ** 32);
    const log = [];
    const bots = NAMES.slice(0, 7).map((name, i) => {
      const bot = new Bot({ name, seed: seed + i + 1 }), act = bot.act.bind(bot);
      bot.act = (kind, view) => { log.push({ at: game.events.length, kind, view, name }); return act(kind, view); };
      return bot;
    });
    game = new Game({ seed, players: bots, rounds: 1 });
    await game.play();
    views = log;
    if (game.day >= 2 && game.day <= 4) break;
  }
  players = game.events[0].players;
  picks = new Set(); open = false; pos = 1;
  // Begin after the first speech of an ordinary villager. That prompt gives nothing away.
  const first = game.events.findIndex((e) => e.type === 'speech' && players.find((p) => p.name === e.player).role === 'villager');
  if (first < 0) return start();
  pos = first + 1; chosen = game.events[first].player;
  draw();
}
const shown = (e) => e.type !== 'start' && (open || !SECRET.has(e.type));
const ended = () => pos >= game.events.length;
function next() { do pos++; while (!ended() && !shown(game.events[pos - 1])); draw(); }

function line(e) {
  const role = players.find((p) => p.name === e.player)?.role;
  const lie = (k) => open && e.lies?.includes(k) && h('span', { className: 'bad' }, ' Lie');
  const row = (text, ...tags) => h('li', {}, h('b', {}, e.player, open ? h('span', { className: role === 'werewolf' ? 'bad' : '', style: 'font-weight:500' }, `, ${role}`) : null), h('div', {}, text, tags), open ? h('em', {}, e.thought) : null);
  const event = (text) => h('li', { className: 'ev' }, text);
  switch (e.type) {
    case 'phase': return event(e.phase === 'vote' ? 'The village votes.' : `${e.phase === 'night' ? 'Night' : 'Day'} ${e.day}`);
    case 'hunt': return row(`Wants to attack ${e.target}. To the pack: ${e.text}`);
    case 'attack': return event(`The werewolves attack ${e.target}.`);
    case 'inspect': return row(`Looks at ${e.target}: ${e.isWolf ? 'a werewolf' : 'not a werewolf'}.`);
    case 'brew': return row(e.healed || e.poisoned ? `${e.healed ? `Heals ${e.healed}. ` : ''}${e.poisoned ? `Poisons ${e.poisoned}.` : ''}` : 'Uses no potion.');
    case 'dawn': return event(e.deaths.length ? `Found dead: ${list(e.deaths.map((d) => `${d.name} (${d.role})`))}.` : 'Nobody died in the night.');
    case 'speech': return row(e.text, e.claimRole ? h('small', {}, `Claims to be the ${e.claimRole}.`, lie('role') || null) : null, e.claimResult ? h('small', {}, `Says ${e.claimResult.player} is ${e.claimResult.isWolf ? 'a werewolf' : 'not a werewolf'}.`, lie('result') || null) : null);
    case 'vote': return row(`Votes for ${e.target}.`);
    case 'verdict': return event(e.target ? `${e.target} is out. Role: ${e.role}.` : 'A tie. Nobody has to go.');
    case 'shot': return row(`Shoots ${e.target}, who was: ${e.role}.`);
    case 'end': return event(e.winner === 'village' ? 'The village wins.' : 'The werewolves win.');
    default: return null;
  }
}
const house = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('aria-hidden', 'true'); for (const [c, d] of [['roof', 'M20 4 37 19H32V36H8V19H3Z'], ['win', 'M15 20h10v10H15z']]) { const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('class', c); p.setAttribute('d', d); s.append(p); } return s; };

function draw() {
  const seen = game.events.slice(0, pos), dead = {};
  for (const e of seen) {
    if (e.type === 'dawn') for (const d of e.deaths) dead[d.name] = d.role;
    if ((e.type === 'verdict' || e.type === 'shot') && e.target) dead[e.target] = e.role;
  }
  const over = ended(), wolves = players.filter((p) => p.role === 'werewolf').map((p) => p.name);
  $('who').replaceChildren(...players.map((p) => {
    const known = open || over || p.name in dead;
    return h('button', { type: 'button', className: [p.name in dead && 'out', known && p.role === 'werewolf' && 'wolf'].filter(Boolean).join(' '), disabled: known, 'aria-pressed': String(picks.has(p.name)), onclick: () => { picks.has(p.name) ? picks.delete(p.name) : picks.add(p.name); draw(); } }, house(), h('span', {}, p.name), h('small', {}, known ? p.role : picks.has(p.name) ? 'suspect' : ''));
  }));
  $('talk').className = open ? '' : 'open';
  $('talk').replaceChildren(...seen.filter(shown).map(line));
  $('talk').scrollTop = $('talk').scrollHeight;
  const found = wolves.filter((w) => picks.has(w)).length;
  $('say').textContent = over ? `The werewolves were ${list(wolves)}.${picks.size ? ` You suspected ${list([...picks])} and found ${found} of 2.` : ''}` : open ? 'You see everything now, also what happens at night.' : picks.size ? `You suspect ${list([...picks])}.` : 'Click a house to mark a suspect.';
  $('next').disabled = $('all').disabled = over;
  $('show').textContent = open ? 'Hide thoughts' : 'Show thoughts';
  $('show').setAttribute('aria-pressed', String(open));
  drawPrompt();
}

const ABOUT = {
  werewolf: 'This player knows the other werewolf and what the pack talked about at night. Everyone else has to guess.',
  seer: 'This player knows the truth about everyone they have looked at. Nobody else sees these results, unless the seer talks.',
  witch: 'This player learns who was attacked, as long as the healing potion is left.',
  villager: 'This player knows nothing but their own role and the public record. That is the hardest role.',
};
function drawPrompt() {
  $('names').replaceChildren(...players.map((p) => h('button', { type: 'button', 'aria-pressed': String(p.name === chosen), onclick: () => { chosen = p.name; drawPrompt(); } }, p.name)));
  // The last decision this player has made so far.
  const v = views.filter((x) => x.name === chosen && x.at < pos).at(-1);
  const role = players.find((p) => p.name === chosen).role;
  $('pt').textContent = v ? `${chosen}, the ${role}` : chosen;
  $('pd').textContent = v ? ABOUT[role] : 'This player has not been asked for a decision so far.';
  if (!v) return $('prompt').replaceChildren('No prompt yet.');
  const { system, user } = buildPrompt(v.kind, v.view, 'English');
  const marks = ['ONLY YOU KNOW', 'YOUR ROLE', 'YOUR TASK', 'PUBLIC RECORD', 'YOUR EARLIER'];
  $('prompt').replaceChildren(...`${user}\n\n${'-'.repeat(20)}\nBefore that, the same every time:\n\n${system}`.split('\n').flatMap((l) => [marks.some((m) => l.startsWith(m)) ? h('mark', {}, l) : l, '\n']));
}

$('next').onclick = next;
$('all').onclick = () => { pos = game.events.length; draw(); };
$('show').onclick = () => { open = !open; draw(); };
$('new').onclick = start;
start();
