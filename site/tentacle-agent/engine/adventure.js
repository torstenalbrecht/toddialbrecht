// The rules of the point-and-click adventure. Runs on the server and in the
// browser. A game has  view()  for what the player may know and  act(action)
// with action = { verb, object, with }.

export const VERBS = ['look', 'take', 'use', 'talk', 'go', 'switch'];
const PUT = 'lift basket';

export class Adventure {
  constructor(world, state) {
    this.world = world;
    this.state = state ? structuredClone(state) : world.start();
    this.steps = 0;
    this.hints = 0;
  }

  get room() { return this.world.rooms[this.state.at[this.state.who]]; }
  get won() { return Boolean(this.state.f.won); }
  get bag() { return this.state.inv[this.state.who]; }
  milestones() { return this.world.milestones.filter(([, , done]) => done(this.state)).map(([id]) => id); }

  /** Things one can see here, without what is carried. */
  visible() {
    const s = this.state;
    const here = Object.entries(this.world.things).filter(([, t]) => t.room === s.at[s.who] && (!t.visible || t.visible(s))).map(([n]) => n);
    if (this.hasLift()) here.push(PUT, ...s.lift);
    return here;
  }

  hasLift() { return this.state.f.lift && ['hall', 'forge', 'tunnel'].includes(this.state.at[this.state.who]); }

  view() {
    const s = this.state;
    return {
      title: this.world.title,
      who: s.who,
      people: Object.entries(this.world.people).map(([name, text]) => ({ name, text, place: this.world.rooms[s.at[name]].name, reachable: name !== s.who && Boolean(s.f.lift) })),
      room: this.room.name,
      text: this.room.text(s),
      things: this.visible(),
      exits: Object.keys(this.room.exits),
      bag: [...this.bag],
      done: this.world.milestones.filter(([, , d]) => d(s)).map(([, text]) => text),
      won: this.won,
    };
  }

  /** @returns {{ text: string, changed: boolean, valid: boolean }} */
  act(action) {
    this.steps++;
    const before = JSON.stringify(this.state);
    const { text, valid = true } = this.resolve(action ?? {});
    return { text, valid, changed: JSON.stringify(this.state) !== before };
  }

  resolve(action) {
    const no = (text) => ({ text, valid: false });
    const s = this.state;
    const { world } = this;
    const verb = String(action.verb ?? '').toLowerCase().trim();
    if (!VERBS.includes(verb)) return no(`There is no verb "${verb.slice(0, 20)}". Possible: ${VERBS.join(', ')}.`);
    if (this.won) return no('The story is over. All is well.');

    if (verb === 'go') {
      const to = match(action.object, Object.keys(this.room.exits));
      if (!to) return no(`There is no way there from here. Ways: ${Object.keys(this.room.exits).join(', ')}.`);
      const open = typeof this.room.exits[to] === 'function' ? this.room.exits[to](s) : true;
      if (open !== true) return { text: open };
      s.at[s.who] = to;
      return { text: `${s.who} goes to the ${world.rooms[to].name}. ${this.room.text(s)}` };
    }
    if (verb === 'switch') {
      const to = match(action.object, Object.keys(world.people));
      if (!to) return no(`Nobody by that name. Possible: ${Object.keys(world.people).join(', ')}.`);
      if (to === s.who) return no(`You are playing ${to} already.`);
      if (!s.f.lift) return { text: 'There is no contact with the other levels. The speaking tubes only work when the lift does.' };
      s.who = to;
      return { text: `Now you are ${to}, ${world.people[to]}. Place: ${this.room.name}. ${this.room.text(s)}` };
    }

    const here = this.visible();
    const all = [...this.bag, ...here];
    let a = match(action.object, all);
    if (!a) return no(`There is no "${String(action.object ?? '').slice(0, 40)}" here.`);
    let b = action.with ? match(action.with, all) : null;
    if (action.with && !b) return no(`There is no "${String(action.with).slice(0, 40)}" here.`);
    const def = (n) => (this.bag.includes(n) || s.lift.includes(n) ? world.items[n] : world.things[n]) ?? {};

    if (verb === 'use' && b) {
      if (a === b) return no('With itself? No.');
      // "use bear with saying" means the same as "use saying with bear".
      if (!this.bag.includes(a)) [a, b] = [b, a];
      if (!this.bag.includes(a)) return no(`${s.who} would have to carry one of the two things.`);
      if (b === PUT) return this.send(a);
      if (s.lift.includes(b)) return { text: `Take the ${b} out of the basket first.` };
      const fn = def(b).with?.[a] ?? (this.bag.includes(b) ? def(a).with?.[b] : null);
      if (fn) return { text: fn(s) };
      if (world.items[a].saying && world.items[b]?.saying) return { text: 'Two sayings at once? Nobody would understand a word.' };
      return { text: world.items[a].saying ? `Hulda says it aloud. ${pick(b, ['There is a flash, a smell of violets, and then nothing.', 'The air crackles briefly. The saying does not fit here.', 'Something giggles. Otherwise nothing happens.'])}` : pick(a + b, ['That does not work.', 'These two have nothing to say to each other.', 'A nice idea, but no.']) };
    }
    if (a === PUT) {
      if (verb === 'look') return { text: s.lift.length ? `In the basket: ${s.lift.join(', ')}. All three levels can reach it.` : 'The basket of the lift is empty. Whatever is put in here can be taken out on every level.' };
      if (verb === 'use') return { text: 'Use a thing you are carrying with the basket to put it in.' };
      return { text: 'The basket stays where it is, which is everywhere.' };
    }
    if (s.lift.includes(a) && verb === 'take') { s.lift.splice(s.lift.indexOf(a), 1); this.bag.push(a); return { text: `${s.who} takes the ${a} out of the basket.` }; }
    if (this.bag.includes(a) && verb === 'take') return no(`${s.who} has that already.`);
    if (a === 'lamp' && this.bag.includes(a) && verb === 'talk') { this.hints++; return { text: `"Let me think," says the lamp. "${hint(s)}"` }; }

    const fn = def(a)[verb];
    if (typeof fn === 'function') return { text: fn(s) };
    if (def(a).saying) return { text: 'A saying. Use it with something or someone, and it comes true.' };
    return { text: { look: `Just the ${a}.`, take: `The ${a} stays here.`, use: this.bag.includes(a) ? `Use the ${a} with what?` : `Nothing happens with the ${a}.`, talk: `The ${a} does not answer.` }[verb] };
  }

  send(item) {
    const def = this.world.items[item];
    if (def.saying) return { text: 'Words cannot be put into a basket.' };
    if (def.fixed) return { text: def.fixed };
    this.bag.splice(this.bag.indexOf(item), 1);
    this.state.lift.push(item);
    return { text: `The ${item} is in the basket. It can be taken out on every level.` };
  }
}

export function match(value, names) {
  if (typeof value !== 'string') return null;
  const tidy = (v) => v.toLowerCase().replace(/^(the|a|an) /, '').replace(/["'“”‘’.]/g, '').trim();
  const v = tidy(value);
  return names.find((n) => tidy(n) === v) ?? null;
}

const pick = (seed, list) => list[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % list.length];

// --- the way to the end ---------------------------------------------------------
// The solver knows the solution. It provides the hints of the lamp, the number
// of steps to compare with, and the proof that one can never get stuck.

const need = (s, who, room) => {
  if (s.who !== who) return { verb: 'switch', object: who };
  const at = s.at[who];
  return at === room ? null : { verb: 'go', object: room };
};
const holder = (s, item) => Object.keys(s.inv).find((n) => s.inv[n].includes(item)) ?? (s.lift.includes(item) ? 'lift' : null);
const LIFT = { Hulda: 'hall', Tibbo: 'forge', Grimmbart: 'tunnel' };
function bring(s, item, who) {
  const h = holder(s, item);
  if (h === who) return null;
  if (h === 'lift') return need(s, who, LIFT[who]) ?? { verb: 'take', object: item };
  return need(s, h, LIFT[h]) ?? { verb: 'use', object: item, with: PUT };
}
const say = (s, saying, verb, source, room) => (s.inv.Hulda.includes(saying) ? null : need(s, 'Hulda', room) ?? { verb, object: source });
const SAY = { run: 'saying "it runs like clockwork"', butter: 'saying "butter someone up"', pluck: 'saying "pluck up courage"', gold: 'saying "worth its weight in gold"' };

const GOALS = [
  [(s) => s.f.lamp, (s) => need(s, 'Hulda', 'tavern') ?? { verb: 'take', object: 'lamp' }, 'You are holding me already.'],
  [(s) => s.f.lift, (s) => say(s, SAY.run, 'look', 'sign', 'tavern') ?? need(s, 'Hulda', 'hall') ?? { verb: 'use', object: SAY.run, with: 'crank' }, 'Up here, sayings come true. Read what hangs on the tavern wall, and think of the crank.'],
  [(s) => s.f.chisel, (s) => need(s, 'Grimmbart', 'tunnel') ?? { verb: 'take', object: 'chisel' }, 'An old stonecutter should not be without his tool.'],
  [(s) => s.f.chip, (s) => bring(s, 'chisel', 'Grimmbart') ?? need(s, 'Grimmbart', 'tunnel') ?? { verb: 'use', object: 'chisel', with: 'Kurt' }, 'Kurt feels worthless. He would even part with a piece of himself.'],
  [(s) => s.f.kalinka, (s) => need(s, 'Grimmbart', 'tunnel') ?? (s.f.wish ? { verb: 'take', object: 'Kalinka' } : { verb: 'talk', object: 'Kalinka' }), 'Somebody down there is always cold and wants to travel.'],
  [(s) => s.f.gold, (s) => say(s, SAY.gold, 'look', 'scales', 'hall') ?? bring(s, 'chip of Kurt', 'Hulda') ?? { verb: 'use', object: SAY.gold, with: 'chip of Kurt' }, 'What would a grey stone need to feel valuable? Look at the scales in the hall, and remember the lift.'],
  [(s) => s.f.courage, (s) => say(s, SAY.pluck, 'talk', 'hen', 'tavern') ?? need(s, 'Hulda', 'tavern') ?? { verb: 'use', object: SAY.pluck, with: 'hen' }, 'Have a chat with the hen. Courage has to come from somewhere.'],
  [(s) => s.f.brave, (s) => bring(s, 'feather of courage', 'Tibbo') ?? (s.who !== 'Tibbo' ? { verb: 'switch', object: 'Tibbo' } : { verb: 'use', object: 'feather of courage' }), 'Tibbo is afraid of heights. You have something for that.'],
  [(s) => s.f.quiet, (s) => need(s, 'Tibbo', 'forge') ?? { verb: 'use', object: 'flap' }, 'Bears cannot rest while there is music. Where does the draught in the pipes come from?'],
  [(s) => s.f.cooled, (s) => bring(s, 'crystal Kalinka', 'Tibbo') ?? need(s, 'Tibbo', 'forge') ?? { verb: 'use', object: 'crystal Kalinka', with: 'furnace' }, 'The furnace is too hot. Who is always cold and wants to go somewhere warm?'],
  [(s) => s.f.red, (s) => need(s, 'Tibbo', 'forge') ?? { verb: 'take', object: 'red splinter' }, 'The furnace is cold now. Tibbo only has to reach out.'],
  [(s) => s.f['in-red'] || holder(s, 'red splinter') === 'lift' || holder(s, 'red splinter') === 'Hulda', (s) => bring(s, 'red splinter', 'Hulda'), 'The splinters belong in me, and I am up here.'],
  [(s) => s.f.moved, (s) => bring(s, 'golden chip', 'Grimmbart') ?? need(s, 'Grimmbart', 'tunnel') ?? { verb: 'use', object: 'golden chip', with: 'Kurt' }, 'Kurt should see what became of his chip.'],
  [(s) => s.f.blue, (s) => need(s, 'Grimmbart', 'chamber') ?? { verb: 'take', object: 'blue splinter' }, 'The way to the gems is open.'],
  [(s) => s.f.glasses, (s) => need(s, 'Grimmbart', 'chamber') ?? { verb: 'take', object: 'glasses' }, 'My glasses must have fallen all the way down.'],
  [(s) => s.f['in-blue'] || ['lift', 'Hulda'].includes(holder(s, 'blue splinter')), (s) => bring(s, 'blue splinter', 'Hulda'), 'The splinters belong in me, and I am up here.'],
  [(s) => s.f.reads || ['lift', 'Hulda'].includes(holder(s, 'glasses')), (s) => bring(s, 'glasses', 'Hulda'), 'Without my glasses I cannot read. Send them up.'],
  [(s) => s.f.asleep, (s) => say(s, SAY.butter, 'talk', 'merchant', 'tavern') ?? need(s, 'Hulda', 'hall') ?? { verb: 'use', object: SAY.butter, with: 'bear' }, 'The bear would like a snack. The merchant in the tavern knows how to win someone over.'],
  [(s) => s.f.purple, (s) => need(s, 'Hulda', 'hall') ?? { verb: 'take', object: 'purple splinter' }, 'The bear is asleep. Quick, his collar!'],
  ...['purple splinter', 'red splinter', 'blue splinter', 'glasses'].map((item) => [
    (s) => (item === 'glasses' ? s.f.reads : s.f[`in-${item.split(' ')[0]}`]),
    (s) => bring(s, item, 'Hulda') ?? (s.who !== 'Hulda' ? { verb: 'switch', object: 'Hulda' } : { verb: 'use', object: item, with: 'lamp' }),
    'Put everything you have found into me.',
  ]),
];

const nextGoal = (s) => GOALS.find(([done]) => !done(s));
export const solve = (s) => nextGoal(s)?.[1](s) ?? null;
export const hint = (s) => nextGoal(s)?.[2] ?? 'All done.';
