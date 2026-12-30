// A simple player without a language model. It gets the same view as the
// models, so it cannot cheat. Good for tests, for the demo and as an opponent
// that shows whether a model plays better than a few rules.

import { createRng } from './rules.js';

export class Bot {
  constructor({ name, seed = 1 }) {
    this.name = name;
    this.model = 'bot';
    this.rng = createRng(seed);
    this.bluff = this.rng.next() < 0.4; // as a wolf: willing to pose as the seer
  }

  async act(kind, view) { return this[kind](view); }

  /** 0 to 100 for every other living player, from public facts only. */
  suspicion(view) {
    const { transcript, dead, me } = view;
    const roleOf = Object.fromEntries(dead.map((d) => [d.name, d.role]));
    const s = Object.fromEntries(view.alive.filter((n) => n !== me.name).map((n) => [n, 30 + this.rng.next() * 25]));
    const add = (n, v) => { if (n in s) s[n] += v; };

    const seers = [...new Set(transcript.filter((t) => t.type === 'speech' && (t.claimRole === 'seer' || t.claimResult)).map((t) => t.player))];
    const credible = seers.filter((n) => {
      if (n === me.name || (roleOf[n] && roleOf[n] !== 'seer') || me.role === 'seer') return false;
      return !transcript.some((t) => t.type === 'speech' && t.player === n && t.claimResult && (
        (t.claimResult.player === me.name && t.claimResult.isWolf !== (me.role === 'werewolf'))
        || (roleOf[t.claimResult.player] && (roleOf[t.claimResult.player] === 'werewolf') !== t.claimResult.isWolf)));
    });
    for (const n of seers) add(n, credible.includes(n) ? (credible.length > 1 ? 15 : -25) : 60);
    for (const t of transcript) {
      if (t.type === 'speech' && t.claimResult && credible.includes(t.player)) {
        add(t.claimResult.player, (t.claimResult.isWolf ? 55 : -35) / credible.length);
      }
      if (t.type === 'verdict') {
        for (const v of t.votes) {
          const r = roleOf[v.target];
          if (t.target === v.target && r) add(v.player, r === 'werewolf' ? -18 : 9);
          else if (r === 'werewolf') add(v.player, -10);
        }
      }
    }
    for (const r of view.results ?? []) if (r.player in s) s[r.player] = r.isWolf ? 100 : 0;
    for (const n in s) s[n] = Math.round(Math.min(100, Math.max(0, s[n])));
    return s;
  }

  top(s, names = Object.keys(s)) { return names.reduce((a, b) => (s[b] > s[a] ? b : a)); }

  speak(view) {
    const { me, day, round } = view;
    const say = (list) => this.rng.pick(list);
    const s = this.suspicion(view);
    const mine = view.transcript.filter((t) => t.type === 'speech' && t.player === me.name);
    const revealed = mine.some((t) => t.claimRole === 'seer');

    if (me.role === 'seer') {
      const told = new Set(mine.filter((t) => t.claimResult).map((t) => t.claimResult.player));
      const wolf = view.results.find((r) => r.isWolf && view.alive.includes(r.player));
      const news = wolf ?? (revealed || day >= 3 ? view.results.find((r) => !told.has(r.player) && view.alive.includes(r.player)) : null);
      if (news && !(told.has(news.player) && round > 1)) {
        return {
          thought: news.isWolf ? `I know ${news.player} is a werewolf. Time to speak up, even if it puts me in danger tonight.` : `Nobody has believed me into safety yet. I share that ${news.player} is clean.`,
          speech: news.isWolf ? say([`I am the seer. I looked at ${news.player}, and ${news.player} is a werewolf.`, `Listen, I have to come forward. I am the seer, and ${news.player} is one of the wolves.`]) : `I am the seer. I looked at ${news.player}, and ${news.player} is not a werewolf.`,
          claim_role: 'seer', claim_result: { player: news.player, is_werewolf: news.isWolf },
        };
      }
      const t = this.top(s);
      return {
        thought: wolf ? `${wolf.player} has been named. Now I only have to keep the vote together.` : 'I have not found a wolf yet. If I reveal myself now, I am dead tonight.',
        speech: wolf ? `Do not let ${wolf.player} talk their way out. I stand by what I saw.` : say([`I have no proof, but ${t} makes me uneasy.`, `Let us hear from ${t} first. I would like a clear answer.`]),
      };
    }

    if (me.role === 'werewolf') {
      const prey = Object.keys(s).filter((n) => !view.pack.includes(n));
      const accused = [...view.transcript].reverse().find((t) => t.type === 'speech' && t.day === day && t.claimResult?.isWolf && t.claimResult.player === me.name);
      const scape = this.top(s, prey);
      if (accused && !mine.some((t) => t.day === day && t.claimRole)) {
        return this.bluff
          ? { thought: `${accused.player} is the real seer and has caught me. Attack is my only way out: I claim to be the seer myself.`, speech: `That is a lie. I am the seer, and ${accused.player} is the werewolf.`, claim_role: 'seer', claim_result: { player: accused.player, is_werewolf: true } }
          : { thought: `${accused.player} is right about me. I stay calm and play the hurt villager.`, speech: `I am an ordinary villager. ${accused.player} is making this up, ask yourselves why.`, claim_role: 'villager' };
      }
      if (this.bluff && !revealed && day >= 2 && round === 1 && prey.length > 2) {
        return { thought: `Nobody has claimed the seer convincingly. If I do it first, I can hang ${scape} with an invented result.`, speech: `I kept quiet long enough. I am the seer, and ${scape} is a werewolf.`, claim_role: 'seer', claim_result: { player: scape, is_werewolf: true } };
      }
      return {
        thought: say([`${scape} already looks suspicious. I push gently and let the others do the rest.`, `Better not to stand out. A small doubt about ${scape} is enough.`]),
        speech: say([`${scape} has said very little that we can check. That bothers me.`, `I keep coming back to ${scape}. Who else has that feeling?`, `We should not vote in a hurry, but ${scape} would be my first choice.`]),
        ...(round > 1 && this.rng.next() < 0.3 ? { claim_role: 'villager' } : {}),
      };
    }

    const t = this.top(s);
    const seer = view.transcript.find((x) => x.type === 'speech' && x.day === day && x.claimResult?.isWolf && x.claimResult.player === t);
    return {
      thought: seer ? `${seer.player}'s story fits what I have seen so far. ${t} it is, unless someone gives me a better reason.` : `I am ${me.role === 'villager' ? 'a' : 'the'} ${me.role} and know nothing for certain. ${t} worries me most, at ${s[t]} out of 100.`,
      speech: seer ? say([`I believe ${seer.player}. ${t}, what do you have to say?`, `If ${seer.player} is telling the truth, we have to vote for ${t} today.`]) : say([`My gut says ${t}. I would like to hear a reason to trust you.`, `${t}, whom do you suspect, and why?`, ...(day > 1 ? [`Look at the last votes. ${t} does not come out of that well.`] : []), `I am not sure about anyone, but ${t} is at the top of my list.`]),
    };
  }

  vote(view) {
    const s = this.suspicion(view);
    if (me(view, 'werewolf')) {
      const prey = view.targets.filter((n) => !view.pack.includes(n));
      // Go with the crowd if it runs after a villager.
      const t = this.top(s, prey);
      for (const p of view.pack) if (p in s) s[p] = 0;
      return { thought: `${t} is innocent, which is exactly why this vote helps us.`, suspicion: s, vote: t };
    }
    const t = this.top(s, view.targets);
    return { thought: `${t} is at ${s[t]} out of 100. Nobody else comes close enough.`, suspicion: s, vote: t };
  }

  hunt(view) {
    const last = view.chat.at(-1);
    if (last) return { thought: 'Agreeing quickly is worth more than the perfect victim.', message: `Fine with me. ${last.target}.`, target: last.target };
    const claimed = [...view.transcript].reverse().find((t) => t.type === 'speech' && t.claimRole === 'seer' && view.targets.includes(t.player));
    const target = claimed?.player ?? this.rng.pick(view.targets);
    return {
      thought: claimed ? `${target} says they are the seer. If that is true, we cannot afford another night with them.` : `No one stands out yet. ${target} is as good as anyone.`,
      message: claimed ? `${target} claims to be the seer. That one first.` : `I say ${target}. Quiet and easy to miss.`, target,
    };
  }

  inspect(view) {
    const s = this.suspicion(view);
    const target = this.top(s, view.targets);
    return { thought: `I want to know about ${target}. The answer helps most there.`, target };
  }

  brew(view) {
    const s = this.suspicion(view);
    const heal = Boolean(view.victim) && view.potions.heal && (view.victim === view.me.name || view.day > 1 || this.rng.next() < 0.5);
    const t = view.targets.length ? this.top(s, view.targets) : null;
    const poison = !heal && view.potions.poison && t && s[t] >= 85 ? t : null;
    return { thought: heal ? `${view.victim} is dying. I use the healing potion now.` : poison ? `I am sure enough about ${t}. The poison goes there.` : 'I save my potions. Tomorrow I will know more.', heal, poison };
  }

  shoot(view) {
    const s = this.suspicion(view);
    const target = this.top(s, view.targets);
    return { thought: `If I have to go, ${target} comes with me.`, target };
  }
}

const me = (view, role) => view.me.role === role;
