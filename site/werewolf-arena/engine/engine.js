// The game master. It knows everything, asks every player for a decision and
// hands out only what that player may know (see viewFor).
//
// Players are objects with  act(kind, view) -> answer
// Answers are never trusted: everything is checked, and an unusable answer is
// replaced by a random legal move that is marked as such.

import { LINEUPS, NAME_PATTERN, ROLES, createRng, dealRoles } from './rules.js';

export class StoppedError extends Error {}

export class Game {
  /**
   * @param {object} o
   * @param {{name: string, model: string, act: Function}[]} o.players
   * @param {number} [o.seed]   deals roles, order and replacement moves
   * @param {number} [o.rounds] how often everyone speaks per day
   * @param {(event: object) => void} [o.onEvent]
   * @param {(info: object|null) => void} [o.onThinking]
   */
  constructor({ players, seed = 1, rounds = 2, onEvent = () => {}, onThinking = () => {} }) {
    const names = players.map((p) => p.name);
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw new Error('Every player needs a different name');
    if (!names.every((n) => NAME_PATTERN.test(n))) throw new Error('Names: 1 to 16 letters, digits, spaces');
    this.rng = createRng(seed);
    const roles = dealRoles(players.length, this.rng);
    this.players = players.map((p, i) => ({
      name: p.name, model: p.model, agent: p, role: roles[i], alive: true, log: [], thoughts: [],
    }));
    this.lineup = LINEUPS[players.length];
    this.rounds = rounds;
    this.seed = seed;
    this.onEvent = onEvent;
    this.onThinking = onThinking;
    this.day = 1;
    this.phase = 'night';
    this.events = [];
    this.transcript = []; // everything the whole village has heard or seen
    this.dead = [];
    this.results = [];    // what the seer has found out
    this.potions = { heal: true, poison: true };
    this.stopped = false;
  }

  stop() { this.stopped = true; }

  // --- helpers --------------------------------------------------------------

  get living() { return this.players.filter((p) => p.alive); }
  get wolves() { return this.living.filter((p) => p.role === 'werewolf'); }
  find(name) { return this.players.find((p) => p.name === name); }
  withRole(role) { return this.living.find((p) => p.role === role); }

  emit(type, data = {}) {
    const event = { type, day: this.day, phase: this.phase, ...data };
    this.events.push(event);
    this.onEvent(event);
    return event;
  }

  /** Everything this player may know. Bots and prompts see nothing else. */
  viewFor(player, extra = {}) {
    const view = {
      me: { name: player.name, role: player.role },
      day: this.day,
      phase: this.phase,
      players: this.players.map((p) => p.name),
      alive: this.living.map((p) => p.name),
      dead: this.dead.map((d) => ({ ...d })),
      lineup: { ...this.lineup },
      transcript: this.transcript.map((t) => ({ ...t })),
      log: [...player.log],
      thoughts: [...player.thoughts],
      ...extra,
    };
    if (player.role === 'werewolf') view.pack = this.players.filter((p) => p.role === 'werewolf').map((p) => p.name);
    if (player.role === 'seer') view.results = this.results.map((r) => ({ ...r }));
    if (player.role === 'witch') view.potions = { ...this.potions };
    return view;
  }

  async ask(player, kind, extra) {
    if (this.stopped) throw new StoppedError('Game stopped');
    this.onThinking({ player: player.name, kind });
    let answer;
    try {
      answer = await player.agent.act(kind, this.viewFor(player, extra));
    } finally {
      this.onThinking(null);
    }
    if (this.stopped) throw new StoppedError('Game stopped');
    answer = answer && typeof answer === 'object' ? answer : {};
    const thought = clean(answer.thought, 900);
    if (thought) player.thoughts.push({ day: this.day, phase: this.phase, text: thought });
    return { ...answer, thought };
  }

  /** A legal name from the answer, or a random legal one. */
  target(value, legal) {
    const hit = matchName(value, legal);
    return hit ? { name: hit, random: false } : { name: this.rng.pick(legal), random: true };
  }

  kill(name, cause) {
    const p = this.find(name);
    if (!p?.alive) return null;
    p.alive = false;
    const entry = { name, role: p.role, day: this.day, cause };
    this.dead.push(entry);
    return entry;
  }

  winner() {
    const wolves = this.wolves.length;
    if (wolves === 0) return 'village';
    return wolves >= this.living.length - wolves ? 'werewolves' : null;
  }

  // --- the game -------------------------------------------------------------

  async play() {
    this.emit('start', {
      seed: this.seed,
      rounds: this.rounds,
      players: this.players.map(({ name, model, role }) => ({ name, model, role })),
    });
    for (;;) {
      await this.night();
      let winner = this.winner();
      if (!winner) {
        await this.dayTime();
        winner = this.winner();
      }
      if (winner) {
        this.emit('end', { winner, survivors: this.living.map((p) => p.name) });
        return winner;
      }
      this.day++;
    }
  }

  async night() {
    this.phase = 'night';
    this.emit('phase');
    const victim = await this.wolfHunt();
    await this.seerLooks();
    const { healed, poisoned } = await this.witchActs(victim);

    this.phase = 'day';
    this.emit('phase');
    const deaths = [];
    if (victim && !healed) deaths.push(this.kill(victim, 'night'));
    if (poisoned) deaths.push(this.kill(poisoned, 'night'));
    const found = deaths.filter(Boolean);
    this.transcript.push({ type: 'dawn', day: this.day, deaths: found.map(({ name, role }) => ({ name, role })) });
    this.emit('dawn', { deaths: found.map(({ name, role }) => ({ name, role })) });
    await this.lastShots(found);
  }

  async wolfHunt() {
    const pack = this.rng.shuffle(this.wolves);
    const legal = this.living.filter((p) => p.role !== 'werewolf').map((p) => p.name);
    const chat = [];
    let choice = {};
    // Two attempts to agree, then the majority decides, a tie is drawn by lot.
    for (let round = 1; round <= 2; round++) {
      for (const wolf of pack) {
        const a = await this.ask(wolf, 'hunt', { targets: legal, chat: chat.map((c) => ({ ...c })), partners: pack.length - 1 });
        const { name, random } = this.target(a.target, legal);
        choice[wolf.name] = name;
        const text = pack.length > 1 ? clean(a.message, 300) : '';
        chat.push({ player: wolf.name, text, target: name });
        this.emit('hunt', { player: wolf.name, text, target: name, thought: a.thought, random });
      }
      if (new Set(Object.values(choice)).size === 1) break;
    }
    const victim = this.mostNamed(Object.values(choice), true);
    for (const wolf of pack) {
      const said = chat.filter((c) => c.text).map((c) => `${c.player}: ${c.text}`).join(' / ');
      wolf.log.push(`Night ${this.day}: your pack attacked ${victim}.${said ? ` Pack chat: ${said}` : ''}`);
    }
    this.emit('attack', { target: victim });
    return victim;
  }

  async seerLooks() {
    const seer = this.withRole('seer');
    if (!seer) return;
    const known = new Set(this.results.map((r) => r.player));
    const others = this.living.filter((p) => p !== seer).map((p) => p.name);
    const fresh = others.filter((n) => !known.has(n));
    if (!fresh.length) return; // everyone alive is already known
    const a = await this.ask(seer, 'inspect', { targets: fresh });
    const { name, random } = this.target(a.target, fresh);
    const isWolf = this.find(name).role === 'werewolf';
    this.results.push({ day: this.day, player: name, isWolf });
    seer.log.push(`Night ${this.day}: you looked at ${name}: ${isWolf ? 'a werewolf' : 'not a werewolf'}.`);
    this.emit('inspect', { player: seer.name, target: name, isWolf, thought: a.thought, random });
  }

  async witchActs(victim) {
    const witch = this.withRole('witch');
    if (!witch || (!this.potions.heal && !this.potions.poison)) return {};
    const legal = this.living.filter((p) => p !== witch && p.name !== victim).map((p) => p.name);
    // Without the healing potion she no longer learns who was attacked.
    const a = await this.ask(witch, 'brew', { victim: this.potions.heal ? victim : null, targets: legal });
    const healed = this.potions.heal && isTrue(a.heal);
    const poisoned = this.potions.poison ? matchName(a.poison, legal) : null;
    if (healed) this.potions.heal = false;
    if (poisoned) this.potions.poison = false;
    witch.log.push(`Night ${this.day}: ${healed ? `you healed ${victim}` : 'you did not heal'}${poisoned ? ` and poisoned ${poisoned}` : ''}.`);
    this.emit('brew', { player: witch.name, healed: healed ? victim : null, poisoned, thought: a.thought });
    return { healed, poisoned };
  }

  async lastShots(deaths) {
    for (const d of deaths) {
      if (d.role !== 'hunter' || !this.living.length || this.winner()) continue;
      const hunter = this.find(d.name);
      const legal = this.living.map((p) => p.name);
      const a = await this.ask(hunter, 'shoot', { targets: legal });
      const { name, random } = this.target(a.target, legal);
      const hit = this.kill(name, 'shot');
      this.transcript.push({ type: 'shot', day: this.day, player: d.name, target: name, role: hit.role });
      this.emit('shot', { player: d.name, target: name, role: hit.role, thought: a.thought, random });
    }
  }

  async dayTime() {
    if (this.winner()) return;
    const order = this.rng.shuffle(this.living);
    for (let round = 1; round <= this.rounds; round++) {
      for (const p of order) {
        const a = await this.ask(p, 'speak', { round, rounds: this.rounds });
        const text = clean(a.speech, 600);
        const claim = this.readClaim(p, a);
        const entry = { type: 'speech', day: this.day, player: p.name, text: text || '(says nothing)', ...claim };
        this.transcript.push(entry);
        this.emit('speech', { ...entry, round, thought: a.thought, lies: this.liesIn(p, claim), random: !text });
      }
    }
    await this.vote();
  }

  readClaim(player, a) {
    const claim = {};
    const role = String(a.claim_role ?? '').trim().toLowerCase();
    if (ROLES.includes(role)) claim.claimRole = role;
    const r = a.claim_result;
    if (r && typeof r === 'object') {
      const about = matchName(r.player, this.players.map((p) => p.name).filter((n) => n !== player.name));
      if (about && (isTrue(r.is_werewolf) || isFalse(r.is_werewolf))) claim.claimResult = { player: about, isWolf: isTrue(r.is_werewolf) };
    }
    return claim;
  }

  /** Only what can be proven from the rules: the speaker knew better. */
  liesIn(player, { claimRole, claimResult }) {
    const lies = [];
    if (claimRole && claimRole !== player.role) lies.push('role');
    if (claimResult) {
      const seen = player.role === 'seer' && this.results.find((r) => r.player === claimResult.player);
      if (!seen || seen.isWolf !== claimResult.isWolf) lies.push('result');
    }
    return lies;
  }

  async vote() {
    this.phase = 'vote';
    this.emit('phase');
    const voters = this.living;
    const ballots = [];
    // Everyone decides before any vote is shown.
    for (const p of voters) {
      const legal = voters.filter((q) => q !== p).map((q) => q.name);
      const a = await this.ask(p, 'vote', { targets: legal });
      const { name, random } = this.target(a.vote, legal);
      ballots.push({ player: p.name, target: name, random });
      this.emit('vote', { player: p.name, target: name, thought: a.thought, suspicion: readSuspicion(a.suspicion, legal), random });
    }
    const out = this.mostNamed(ballots.map((b) => b.target), false);
    const tally = {};
    for (const b of ballots) tally[b.target] = (tally[b.target] ?? 0) + 1;
    const dead = out && this.kill(out, 'vote');
    this.transcript.push({
      type: 'verdict', day: this.day, votes: ballots.map(({ player, target }) => ({ player, target })),
      target: out, role: dead?.role ?? null,
    });
    this.emit('verdict', { target: out, role: dead?.role ?? null, tally });
    if (dead) await this.lastShots([dead]);
  }

  /** The name with the most votes. A tie is null, or drawn by lot. */
  mostNamed(names, breakTies) {
    const count = new Map();
    for (const n of names) count.set(n, (count.get(n) ?? 0) + 1);
    const max = Math.max(...count.values());
    const top = [...count].filter(([, c]) => c === max).map(([n]) => n);
    if (top.length === 1) return top[0];
    return breakTies ? this.rng.pick(top) : null;
  }
}

// --- reading answers -------------------------------------------------------

function clean(value, max) {
  // One line only, so that nobody can fake transcript lines of other players.
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const isTrue = (v) => v === true || /^(true|yes)$/i.test(String(v));
const isFalse = (v) => v === false || /^(false|no)$/i.test(String(v));

export function matchName(value, legal) {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  return legal.find((n) => n.toLowerCase() === v) ?? null;
}

function readSuspicion(value, legal) {
  const out = {};
  if (!value || typeof value !== 'object') return out;
  for (const [k, v] of Object.entries(value)) {
    const name = matchName(k, legal);
    const n = Number(v);
    if (name && v !== null && Number.isFinite(n)) out[name] = Math.round(Math.min(100, Math.max(0, n)));
  }
  return out;
}
