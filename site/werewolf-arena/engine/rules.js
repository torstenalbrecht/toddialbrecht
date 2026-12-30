// Roles, line-ups and small helpers. No Node or browser APIs here: the same
// files run on the server and, for the bots-only demo, in the browser.

export const ROLES = ['werewolf', 'seer', 'witch', 'hunter', 'villager'];

export const LINEUPS = {
  5: { werewolf: 1, seer: 1, witch: 0, hunter: 0, villager: 3 },
  6: { werewolf: 1, seer: 1, witch: 1, hunter: 0, villager: 3 },
  7: { werewolf: 2, seer: 1, witch: 1, hunter: 0, villager: 3 },
  8: { werewolf: 2, seer: 1, witch: 1, hunter: 1, villager: 3 },
  9: { werewolf: 2, seer: 1, witch: 1, hunter: 1, villager: 4 },
  10: { werewolf: 3, seer: 1, witch: 1, hunter: 1, villager: 4 },
};

export const NAMES = ['Ada', 'Ben', 'Clara', 'David', 'Edda', 'Felix', 'Greta', 'Henri', 'Ines', 'Jonas'];

export const NAME_PATTERN = /^\p{L}[\p{L}\p{N} '-]{0,15}$/u;

// Small seeded generator (mulberry32): the same seed deals the same roles.
export function createRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffle(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

export function dealRoles(count, rng) {
  const lineup = LINEUPS[count];
  if (!lineup) throw new Error('A game needs 5 to 10 players');
  return rng.shuffle(ROLES.flatMap((role) => Array(lineup[role]).fill(role)));
}
