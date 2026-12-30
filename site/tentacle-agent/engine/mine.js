// "Good Luck, Funkelhut!" - a small point-and-click adventure in a dwarf mine.
// A wizard has read out a spell without his glasses. It broke into three
// splinters, and every level of the mine is now bewitched in its own way.
//
// This file is only the world: rooms, things and what happens to them.
// The rules for actions are in adventure.js. The whole state is plain JSON.

const has = (s, who, item) => s.inv[who].includes(item);
const drop = (s, item) => {
  for (const list of [...Object.values(s.inv), s.lift]) if (list.includes(item)) list.splice(list.indexOf(item), 1);
};
const give = (s, item) => { drop(s, item); s.inv[s.who].push(item); };
const learn = (s, saying, text, known) => {
  if (has(s, 'Hulda', saying)) return known ?? text;
  s.inv.Hulda.push(saying);
  return `${text} (Hulda remembers this saying.)`;
};

export const mine = {
  id: 'mine',
  title: 'Good Luck, Funkelhut!',
  intro: 'The wizard Funkelhut wanted to bless the dwarf mine. He read the spell without his glasses, and it broke into three splinters. On the top level sayings come true. On the middle level everything is upside down. On the bottom level the stones have woken up and talk. Funkelhut himself has vanished. Find the splinters and get the spell read out again, properly this time.',

  start: () => ({
    who: 'Hulda',
    at: { Hulda: 'tavern', Tibbo: 'station', Grimmbart: 'tunnel' },
    inv: { Hulda: [], Tibbo: [], Grimmbart: [] },
    lift: [],
    f: {},
  }),

  people: {
    Hulda: 'the innkeeper on the top level. She has a saying for everything, and up here sayings come true',
    Tibbo: 'a blacksmith\'s apprentice on the middle level, afraid of heights',
    Grimmbart: 'an old stonecutter on the bottom level. He has hardly said a word in forty years',
  },

  rooms: {
    tavern: { name: 'tavern', level: 0, exits: { hall: true }, text: () => 'Hulda\'s tavern. It smells of soup and trouble.' },
    hall: {
      name: 'hall', level: 0, exits: { tavern: true },
      text: (s) => `The great hall, with the shaft of the lift. ${s.f.asleep ? 'The bear is snoring.' : s.f.quiet ? 'It is quiet, now that the pipes have stopped.' : 'Music blares from the pipes in the wall.'}`,
    },
    station: { name: 'station', level: 1, exits: { forge: true }, text: () => 'The cart station. The rails run along the ceiling, and so does everybody else.' },
    forge: {
      name: 'forge', level: 1, exits: { station: true },
      text: (s) => `The forge, upside down. The lift stops here. ${s.f.cooled ? 'The furnace is cold and wet.' : 'The furnace glows.'}${s.f.quiet ? '' : ' A strong draught whistles into a pipe that leads upwards.'}`,
    },
    tunnel: {
      name: 'tunnel', level: 2, exits: { chamber: (s) => s.f.moved || 'Kurt the boulder fills the passage. "Go around," he says. There is no around.' },
      text: (s) => `A tunnel deep down. The lift ends here. The stones are whispering.${s.f.moved ? ' The way to the chamber is open.' : ''}`,
    },
    chamber: { name: 'chamber', level: 2, exits: { tunnel: true }, text: () => 'The gem chamber. Hundreds of gems are talking about their looks.' },
  },

  // verb handlers get the state and return a text. `with` holds the items that
  // do something here, `fail` is the answer to every other item.
  things: {
    // --- top level ---
    counter: {
      room: 'tavern',
      look: (s) => (s.f.lamp ? 'A solid oak counter. Nothing under it but dust.' : 'Something is glowing under the counter: an old miner\'s lamp.'),
      use: () => 'Hulda wipes the counter. It does not get cleaner. It never does.',
    },
    lamp: {
      room: 'tavern', visible: (s) => !s.f.lamp,
      look: () => 'A miner\'s lamp with a beard made of soot. It clears its throat.',
      take: (s) => { s.f.lamp = true; give(s, 'lamp'); return '"Careful!" says the lamp. "I am Funkelhut. I seem to be a lamp. Collect the three splinters of my spell and bring them to me. And my glasses! Without them I cannot read a thing."'; },
      talk: () => '"Pick me up, please," says the lamp. "It is dusty down here."',
    },
    sign: {
      room: 'tavern',
      look: (s) => learn(s, 'saying "it runs like clockwork"', 'An embroidered sign: "In this house, it runs like clockwork."'),
    },
    merchant: {
      room: 'tavern',
      look: () => 'Raspel, a merchant with a voice like syrup. He sells compliments by the pound.',
      talk: (s) => learn(s, 'saying "butter someone up"', '"Hulda, my pearl, your soup is a poem!" - "Are you trying to butter me up?" she asks. "Always," says the merchant.'),
      with: { 'saying "butter someone up"': () => 'A pat of butter lands on the merchant\'s hat. "Charming," he says, and keeps it.' },
    },
    hen: {
      room: 'tavern',
      look: (s) => (s.f.courage ? 'The hen looks as if she could take on a fox.' : 'A hen, trembling on the shelf. Even she has heard about the bear.'),
      talk: (s) => learn(s, 'saying "pluck up courage"', '"Come on, old girl, pluck up courage," Hulda says. The hen blinks.'),
      take: () => 'The hen pecks. Hulda lets go.',
      with: {
        'saying "pluck up courage"': (s) => {
          if (s.f.courage) return 'The hen has no more courage to spare. She needs the rest herself.';
          s.f.courage = true; give(s, 'feather of courage');
          return 'Hulda plucks, and there it is in her hand: courage. It looks like a golden feather and hums a march.';
        },
      },
    },
    crank: {
      room: 'hall', visible: (s) => !s.f.lift,
      look: () => 'The crank of the lift. It is stuck. Beside it hang three speaking tubes, one for each level. They only work when the lift does.',
      use: () => 'It does not move an inch.',
      with: { 'saying "it runs like clockwork"': (s) => { s.f.lift = true; return 'Tick, tock. The crank grows cogs, whirs and turns by itself. The basket of the lift goes up and down, and voices come out of the speaking tubes: Tibbo on the middle level, Grimmbart at the bottom!'; } },
    },
    scales: {
      room: 'hall',
      look: (s) => learn(s, 'saying "worth its weight in gold"', 'The old ore scales. The brass plate says: "An honest dwarf is worth his weight in gold."'),
      use: () => 'The scales show that Hulda is worth a lot. She nods.',
    },
    bear: {
      room: 'hall',
      look: (s) => (s.f.asleep ? 'Balduin the bear is fast asleep, buttery and happy.' : `Balduin the bear. ${s.f.quiet ? 'He stands there and is bored.' : 'He dances to the music and cannot stop.'}${s.f.buttered ? ' He is covered in butter and licks his paws.' : ''} A purple splinter glitters on his collar.`),
      talk: (s) => (s.f.asleep ? 'He snores.' : s.f.quiet ? '"I would love a snack and a nap," says the bear.' : '"Can\'t talk! Must dance! It is the music!" pants the bear.'),
      with: {
        'saying "butter someone up"': (s) => {
          if (s.f.asleep) return 'He is buttery enough.';
          if (!s.f.quiet) return 'Butter rains on the bear. He slides across the hall, keeps dancing, and has shaken it all off after two turns. As long as the music plays, this is no use.';
          s.f.asleep = true;
          return 'Butter rains on the bear. He licks his paws, his belly and his nose, sits down, yawns and falls asleep. Now somebody could reach his collar.';
        },
      },
    },
    'purple splinter': {
      room: 'hall', visible: (s) => !s.f.purple,
      look: () => 'A splinter of the spell, on the collar of the bear.',
      take: (s) => {
        if (!s.f.asleep) return s.f.quiet ? 'The bear holds his collar tight. "Mine," he says.' : 'The bear whirls past. There is no way to get hold of the collar.';
        s.f.purple = true; give(s, 'purple splinter');
        return 'Very, very carefully Hulda takes the purple splinter off the collar.';
      },
    },
    pipes: {
      room: 'hall', visible: (s) => !s.f.quiet,
      look: () => 'Old organ pipes. Air streams up from the middle level and plays a polka.',
      use: () => 'Hulda stuffs her apron into one pipe. The others get louder.',
    },

    // --- middle level ---
    Frida: {
      room: 'station',
      look: () => 'Frida, the station master. Her cap hangs upwards.',
      talk: (s) => (s.f.quiet ? '"Finally peace and quiet," says Frida.' : '"This draught!" shouts Frida. "Somebody left the flap in the forge open. It blows right up the pipes!"'),
    },
    cart: { room: 'station', look: () => 'A cart on the ceiling. Or on the floor. Tibbo decides not to think about it.', use: () => 'It rolls two feet and falls up.' },
    flap: {
      room: 'forge',
      look: (s) => (s.f.quiet ? 'The flap is shut.' : 'A ventilation flap, wide open. The wind roars into a pipe that leads to the top level.'),
      use: (s) => { if (s.f.quiet) return 'It is shut, and it had better stay that way.'; s.f.quiet = true; return 'Tibbo leans against the flap. Clang! The draught stops. High above, the music breaks off.'; },
    },
    furnace: {
      room: 'forge',
      look: (s) => (s.f.cooled ? `The furnace is cold.${s.f.red ? '' : ' The red splinter lies on its rim, high up.'}` : 'The furnace, white-hot. A red splinter lies on its rim, high up. Something really cold would be needed here.'),
      use: () => 'Tibbo has worked here for two years. He knows better than to touch it.',
      with: {
        'crystal Kalinka': (s) => {
          if (!s.f.brave) return 'The opening of the furnace is high up on the ladder. Tibbo looks at it and goes pale. He is afraid of heights.';
          s.f.cooled = true; drop(s, 'crystal Kalinka');
          return '"Finally some warmth!" cheers Kalinka and jumps in. Hissss! When the steam clears, the furnace is cold, and Kalinka is sitting in it as if in a bathtub.';
        },
        'feather of courage': () => 'The furnace is brave enough. Tibbo is not.',
      },
    },
    ladder: {
      room: 'forge',
      look: (s) => (s.f.brave ? 'A ladder. Just a ladder.' : 'A ladder up to the rim of the furnace. Four rungs. To Tibbo it looks like four hundred.'),
      use: (s) => (s.f.brave ? 'Up, down, up. Tibbo is enjoying himself.' : 'Tibbo puts a foot on the first rung and gets dizzy. He is afraid of heights. Somebody would have to give him courage.'),
      with: { 'feather of courage': () => 'The ladder is not the problem.' },
    },
    'red splinter': {
      room: 'forge', visible: (s) => !s.f.red,
      look: () => 'A splinter of the spell, on the rim of the furnace.',
      take: (s) => {
        if (!s.f.brave) return 'It is far up the ladder. Tibbo is afraid of heights.';
        if (!s.f.cooled) return 'Tibbo climbs up bravely. Ouch! The splinter is red-hot, and so is the furnace. It has to cool down first.';
        s.f.red = true; give(s, 'red splinter');
        return 'Tibbo climbs up, whistling, and picks the red splinter off the cold rim.';
      },
    },

    // --- bottom level ---
    chisel: {
      room: 'tunnel', visible: (s) => !s.f.chisel,
      look: () => 'Grimmbart\'s chisel. It says "Good morning". Grimmbart nods.',
      take: (s) => { s.f.chisel = true; give(s, 'chisel'); return 'Grimmbart takes the chisel.'; },
    },
    Kalinka: {
      room: 'tunnel', visible: (s) => !s.f.kalinka,
      look: () => 'A rock crystal, covered in frost. Even the air around her is freezing.',
      talk: (s) => { s.f.wish = true; return '"I am Kalinka, and I am always cold," says the crystal. "For a thousand years I have wanted to see the world. Somewhere warm! Will you take me along?" - "Hm," says Grimmbart.'; },
      take: (s) => { if (!s.f.wish) return '"Hey! One does not simply grab a lady," says the crystal. "Talk to me first."'; s.f.kalinka = true; give(s, 'crystal Kalinka'); return 'Kalinka hops into Grimmbart\'s hand. His beard freezes.'; },
    },
    Kurt: {
      room: 'tunnel',
      look: (s) => (s.f.moved ? 'Kurt stands beside the passage and admires his golden bit.' : 'Kurt, a boulder. He fills the passage to the chamber and looks hurt.'),
      talk: (s) => (s.f.moved ? '"Did you see my gold?" asks Kurt.' : s.f.chip ? '"Chip or no chip, I am only a grey boulder," says Kurt. "If just a bit of me were gold!"' : '"Everyone goes to the gems," says Kurt. "Nobody looks at me. I am worth nothing. You may even chip a piece off me, nobody would miss it."'),
      use: (s) => (s.f.moved ? 'Kurt is fine where he is.' : 'Grimmbart pushes. Kurt sighs. Nothing moves.'),
      with: {
        chisel: (s) => { if (s.f.chip) return '"One piece is enough," says Kurt.'; s.f.chip = true; give(s, 'chip of Kurt'); return 'Tock. "That tickled," says Kurt. Grimmbart now has a chip of him.'; },
        'golden chip': (s) => { s.f.moved = true; drop(s, 'golden chip'); return '"That is... me? In gold?" Kurt glows with pride. He rolls aside so that everyone can see him better. The way to the chamber is open.'; },
        'chip of Kurt': () => '"Yes, that is me," says Kurt sadly. "Grey."',
      },
    },
    gems: { room: 'chamber', look: () => 'Every gem is sure to be the most beautiful one.', talk: () => '"Which of us is the prettiest?" - "Hm," says Grimmbart. The argument starts all over again.', take: () => '"Not with those hands!"' },
    glasses: {
      room: 'chamber', visible: (s) => !s.f.glasses,
      look: () => 'Glasses with moons on them. The wizard must have lost them down the shaft.',
      take: (s) => { s.f.glasses = true; give(s, 'glasses'); return 'Grimmbart takes the glasses. The gems find they do not suit him.'; },
    },
    'blue splinter': {
      room: 'chamber', visible: (s) => !s.f.blue,
      look: () => 'A splinter of the spell, among the gems.',
      take: (s) => { s.f.blue = true; give(s, 'blue splinter'); return 'Grimmbart picks up the blue splinter. "Finally it is gone," says a ruby. "It outshone us."'; },
    },
  },

  // Things that can be carried. `with` works for two carried things as well.
  items: {
    lamp: {
      look: (s) => `Funkelhut, as a lamp. In him: ${['purple', 'red', 'blue'].filter((c) => s.f[`in-${c}`]).join(', ') || 'no'} splinter${s.f.reads ? ', and he is wearing his glasses' : ''}.`,
      fixed: '"Oh no, not into the basket," says the lamp. "I get lift-sick. Bring everything to me up here."',
      with: {
        ...Object.fromEntries(['purple', 'red', 'blue'].map((c) => [`${c} splinter`, (s) => { s.f[`in-${c}`] = true; drop(s, `${c} splinter`); return `The ${c} splinter slips into the lamp and lights up. ${3 - ['purple', 'red', 'blue'].filter((x) => s.f[`in-${x}`]).length || 'None'} missing.${finish(s)}`; }])),
        glasses: (s) => { s.f.reads = true; drop(s, 'glasses'); return `"Ah! Letters!" cries the lamp and puts on the glasses.${finish(s)}`; },
      },
    },
    'feather of courage': {
      look: () => 'It hums a march. Whoever holds it to their heart is not afraid any more.',
      use: (s) => {
        if (s.who !== 'Tibbo') return `${s.who} is brave enough already.`;
        s.f.brave = true; drop(s, 'feather of courage');
        return 'Tibbo presses the feather to his heart. His knees stop trembling. "Heights?" he says. "What heights?"';
      },
    },
    chisel: { look: () => 'A good old chisel. A bit talkative.' },
    'chip of Kurt': {
      look: () => 'A grey piece of rock. It looks sad.',
      with: { 'saying "worth its weight in gold"': (s) => { drop(s, 'chip of Kurt'); s.f.gold = true; give(s, 'golden chip'); return '"This chip is worth its weight in gold," says Hulda. Pling! It is gold now, through and through.'; } },
    },
    'golden chip': { look: () => 'A piece of Kurt, in solid gold.' },
    'crystal Kalinka': { look: () => 'She is freezing, and everything around her as well. "Is it warm there, where we are going?"', talk: () => '"Somewhere warm, please!" says Kalinka.' },
    glasses: { look: () => 'Glasses with moons on them. Very strong ones.' },
    'purple splinter': { look: () => 'It hums in F sharp.' },
    'red splinter': { look: () => 'Still a little warm.' },
    'blue splinter': { look: () => 'Cold and clear.' },
    'saying "it runs like clockwork"': { saying: true },
    'saying "butter someone up"': { saying: true },
    'saying "pluck up courage"': { saying: true },
    'saying "worth its weight in gold"': { saying: true },
  },

  milestones: [
    ['lamp', 'Found the wizard', (s) => s.f.lamp],
    ['lift', 'Got the lift going', (s) => s.f.lift],
    ['quiet', 'Stopped the music', (s) => s.f.quiet],
    ['asleep', 'Put the bear to sleep', (s) => s.f.asleep],
    ['purple', 'Purple splinter', (s) => s.f.purple],
    ['brave', 'Gave Tibbo courage', (s) => s.f.brave],
    ['cooled', 'Cooled the furnace', (s) => s.f.cooled],
    ['red', 'Red splinter', (s) => s.f.red],
    ['gold', 'Turned stone into gold', (s) => s.f.gold],
    ['moved', 'Got Kurt to move', (s) => s.f.moved],
    ['blue', 'Blue splinter', (s) => s.f.blue],
    ['won', 'Repaired the spell', (s) => s.f.won],
  ],
};

function finish(s) {
  if (!(s.f.reads && s.f['in-purple'] && s.f['in-red'] && s.f['in-blue'])) return '';
  s.f.won = true;
  return ' The lamp takes a deep breath and reads out the spell, correctly this time. Up is up again, the stones fall silent, and Balduin wakes up with a craving for toast. Funkelhut has legs again. "You see," he says, "it worked after all."';
}
