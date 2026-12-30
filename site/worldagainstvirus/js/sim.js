/* Simulation: a compartment model per world region on a plain JSON state. No DOM access. */

// n: name, pop: people in millions (rounded), eco: daily contribution to the fund,
// cap: share of people the hospitals can treat at once. eco and cap are simplified game values.
const REG = [
  { n: 'North America', pop: 385, eco: 3.2, cap: .0034 },
  { n: 'Central America & Caribbean', pop: 230, eco: .8, cap: .002 },
  { n: 'South America', pop: 435, eco: 1.2, cap: .0024 },
  { n: 'Western Europe', pop: 420, eco: 3.2, cap: .0036 },
  { n: 'Eastern Europe & Russia', pop: 320, eco: 1.4, cap: .0034 },
  { n: 'North Africa', pop: 275, eco: .6, cap: .002 },
  { n: 'West Africa', pop: 455, eco: .5, cap: .0014 },
  { n: 'Central Africa', pop: 215, eco: .3, cap: .0013 },
  { n: 'East Africa', pop: 500, eco: .5, cap: .0014 },
  { n: 'Southern Africa', pop: 75, eco: .4, cap: .002 },
  { n: 'Middle East', pop: 400, eco: 1.4, cap: .0024 },
  { n: 'Central Asia', pop: 85, eco: .3, cap: .0026 },
  { n: 'South Asia', pop: 1990, eco: 1.8, cap: .0017 },
  { n: 'East Asia', pop: 1650, eco: 3.6, cap: .0034 },
  { n: 'South-East Asia', pop: 700, eco: 1.4, cap: .0021 },
  { n: 'Oceania', pop: 45, eco: .6, cap: .0034 },
];
const WORLD = REG.reduce((a, r) => a + r.pop, 0);

// Air links: [from, to, traffic]
const LINKS = [
  [0, 1, 3], [0, 3, 4], [0, 13, 3], [0, 2, 2], [1, 2, 2], [1, 3, 1], [2, 3, 2], [2, 9, 1], [3, 4, 4], [3, 5, 3],
  [3, 6, 1], [3, 10, 3], [4, 11, 2], [4, 10, 2], [4, 13, 2], [5, 10, 2], [5, 6, 1], [6, 7, 2], [7, 8, 2], [7, 9, 1],
  [8, 9, 2], [8, 10, 2], [8, 12, 1], [10, 12, 4], [10, 11, 1], [11, 13, 1], [12, 14, 3], [12, 13, 2], [13, 14, 4], [13, 15, 2], [14, 15, 3], [15, 0, 1],
];

const VIR = [
  { n: 'Flicker Fever', t: 'Easy: spreads slowly.', r0: 1.9, ifr: .006 },
  { n: 'Coral Flu', t: 'Medium: spreads fast, strains hospitals.', r0: 2.4, ifr: .008 },
  { n: 'Nightfrost', t: 'Hard: very contagious and dangerous.', r0: 3, ifr: .01 },
];
const MAXDEAD = 30;     // millions
const GOAL = .6;        // protected share needed in every region
const CALM = 1;         // millions of active infections allowed at the win
const DT = .25;         // days per step
const COST = { hosp: 25, info: 12, factory: 60 };

function rnd(G) {
  G.r = (G.r + 0x6D2B79F5) | 0;
  let t = Math.imul(G.r ^ G.r >>> 15, 1 | G.r);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

function newGame(v, seed) {
  const G = {
    v, seed, r: seed, day: 0, money: 120, res: 1, prog: 0, stock: 0, plants: 0, made: 0, mask: 0,
    boost: 1, variants: 0, nextVar: 130, nextEv: 35, evs: [], ev: null, over: null, share: 1, hist: [], log: [], free: 0,
    R: REG.map(r => ({ S: 1, V: 0, E: 0, I: 0, R: 0, D: 0, trust: 62 + rnd({ r: seed + r.pop }) * 14, iso: 0, test: 0, q: 0, ban: 0, vax: 0, cap: r.cap, info: 0, seen: 0 })),
  };
  const o = Math.floor(rnd(G) * REG.length), c = G.R[o];
  c.E = Math.min(.0004, .04 / REG[o].pop); c.S -= c.E; c.seen = 1; G.origin = o;
  say(G, `${REG[o].n}: doctors report an unknown illness.`);
  return G;
}
function say(G, m) { if (G.free) return; G.log.unshift(m); G.log.length = Math.min(G.log.length, 4); }

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sum = (G, f) => G.R.reduce((a, c, i) => a + f(c, i), 0);
const active = G => sum(G, (c, i) => (c.E + c.I) * REG[i].pop);
const dead = G => sum(G, (c, i) => c.D * REG[i].pop);
const prot = c => (c.V + c.R) / (1 - c.D);
const worldProt = G => sum(G, (c, i) => prot(c) * REG[i].pop) / WORLD;
const weakest = G => G.R.reduce((m, c, i) => prot(c) < prot(G.R[m]) ? i : m, 0);
const worldTrust = G => sum(G, (c, i) => c.trust * REG[i].pop) / WORLD;
const detect = (c, i) => c.test ? .85 : .25 + REG[i].cap * 70;
const known = (G, i) => G.R[i].I * REG[i].pop * detect(G.R[i], i);
const need = c => c.I * .045;
const load = c => need(c) / c.cap;
const share = c => .5 + c.trust * .005;            // share of people willing to be vaccinated
const wants = c => Math.max(0, share(c) * (1 - c.D) - c.V - c.R * share(c));
const daily = { iso: i => .15 + REG[i].pop * .0004, test: i => .2 + REG[i].pop * .0006, vax: i => .2 + REG[i].pop * .0004 };
const supply = G => (12 + G.res * 5 + G.plants * 9) * G.share * Math.min(2, 1 + G.made / 150); // million doses a day

function upkeep(G) {
  return G.res * 2.5 + (G.mask ? 2 : 0) + sum(G, (c, i) => (c.iso ? daily.iso(i) : 0) + (c.test ? daily.test(i) : 0) + (c.vax ? daily.vax(i) : 0));
}
function income(G) {
  return sum(G, (c, i) => REG[i].eco * .5 * (c.q ? .45 : 1) * (c.ban ? .8 : 1) * (1 - Math.min(.5, c.I * 5)));
}

function step(G) {
  const V = VIR[G.v], D = DT, was = G.day | 0;
  G.day += D;
  const beta = V.r0 / 7 * G.boost, imp = G.R.map(() => 0);
  for (const [a, b, w] of LINKS) {
    const k = 2e-5 * w * D * (G.R[a].ban || G.R[b].ban ? .05 : 1);
    imp[b] += k * (G.R[a].E + G.R[a].I) * REG[a].pop / REG[b].pop * Math.min(1, REG[b].pop / 300);
    imp[a] += k * (G.R[b].E + G.R[b].I) * REG[b].pop / REG[a].pop * Math.min(1, REG[a].pop / 300);
  }
  G.R.forEach((c, i) => {
    // spread: measures only work as far as people follow them
    const m = (c.iso ? .76 : 1) * (c.iso && c.test ? .76 : 1) * (c.q ? .45 : 1) * (G.mask ? .84 : 1);
    const mult = (1 - (1 - m) * (.45 + .55 * c.trust / 100)) / (1 + c.I * 6);
    const inf = Math.min(c.S, (beta * mult * c.I * D + imp[i]) * c.S);
    const ill = c.E / 4 * D, out = c.I / 7 * D, over = clamp(load(c) - 1, 0, 2);
    const die = out * V.ifr * (1 + over);
    c.S -= inf; c.E += inf - ill; c.I += ill - out; c.R += out - die; c.D += die;
    const wane = D * .0006; c.S += (c.R + c.V) * wane; c.R *= 1 - wane; c.V *= 1 - wane;
    if (c.E + c.I < 2e-9) { c.S += c.E + c.I; c.E = c.I = 0; }
    if (!c.seen && known(G, i) > .002) { c.seen = 1; say(G, `${REG[i].n}: first cases confirmed.`); }
    if (G.free) return;
    if (c.info > 0) c.info -= D;
    c.trust = clamp(c.trust + D * ((70 - c.trust) * .003 - (c.q ? .2 : 0) - (c.ban ? .05 : 0) - (G.mask ? .03 : 0) - (c.iso ? .015 : 0) - over * .12), 0, 100);
    if (c.q && c.trust < 15) { c.q = 0; say(G, `${REG[i].n}: protests have ended the quarantine.`); }
  });
  if (G.free) return;

  G.money += D * (income(G) - upkeep(G));
  if (G.money < 0) {
    G.money = 0;
    if (G.res) { G.res--; say(G, 'The fund is empty: research has been cut back.'); }
    else { const c = G.R.find(c => c.test) || G.R.find(c => c.iso); if (c) { c.test ? c.test = 0 : c.iso = 0; say(G, 'The fund is empty: a regional programme has stopped.'); } }
  }

  if (G.prog < 100) {
    G.prog += D * (.2 + .15 * G.res);
    if (G.prog >= 100) { G.prog = 100; G.stock = 60; say(G, 'The vaccine is approved! Start vaccination drives.'); }
  } else {
    G.made += D; G.stock = Math.min(1500, G.stock + supply(G) * D);
    // each running drive asks for doses; scarce stock is shared in proportion
    const ask = G.R.map((c, i) => c.vax ? Math.min(wants(c), D * (.004 + REG[i].cap * 1.3)) * REG[i].pop : 0);
    const all = ask.reduce((a, b) => a + b, 0), f = all ? Math.min(1, G.stock / all) : 0;
    ask.forEach((a, i) => { const x = Math.min(G.R[i].S, a * f / REG[i].pop); G.R[i].S -= x; G.R[i].V += x; G.stock -= x * REG[i].pop; });
  }

  if (G.day > G.nextVar) {
    G.nextVar = G.day + 40;
    // the more people are infected, the likelier a new variant
    if (G.variants < 3 && rnd(G) < Math.min(.7, active(G) / 250)) {
      const t = active(G) * rnd(G); let a = 0, o = 0;
      G.R.some((c, i) => { a += (c.E + c.I) * REG[i].pop; o = i; return a >= t; });
      G.variants++; G.boost *= 1.1;
      for (const c of G.R) { c.S += (c.V + c.R) * .1; c.V *= .9; c.R *= .9; }
      say(G, `${REG[o].n}: a new variant evades part of the immunity.`);
    }
  }
  if ((G.day | 0) > was) {
    if ((G.day | 0) % 4 == 0) G.hist.push(sum(G, (c, i) => known(G, i)));
    if (G.day >= G.nextEv) {
      const o = EV.map((e, i) => i).filter(i => !G.evs.includes(i) && (i != 3 || G.prog >= 40));
      if (o.length) { const e = o[(rnd(G) * o.length) | 0]; G.evs.push(e); G.ev = e + 1; G.nextEv = G.day + 45; }
    }
  }
  if (dead(G) >= MAXDEAD) G.over = 'dead';
  else if (worldTrust(G) < 20) G.over = 'trust';
  else if (G.day > 60 && active(G) < CALM && G.R.every(c => prot(c) >= GOAL)) G.over = 'win';
}

/* Player actions. They return '' on success or the reason for a refusal. d = region index or -1 for all. */
const pick16 = (G, d) => d < 0 ? G.R : [G.R[d]];
function toggle(G, k, d) {
  if (k == 'vax' && G.prog < 100) return 'The vaccine is not ready yet.';
  const cs = pick16(G, d), on = cs.every(c => c[k]) ? 0 : 1;
  cs.forEach(c => c[k] = on);
  return '';
}
function price(G, k, d) { return COST[k] * (d < 0 ? (k == 'info' ? 6 : 8) : 1); }
function once(G, k, d) {
  if (k == 'info' && pick16(G, d).every(c => c.info > 0)) return 'The last campaign is still running.';
  const p = price(G, k, d); if (G.money < p) return 'Not enough money in the fund.';
  G.money -= p;
  pick16(G, d).forEach(c => { if (k == 'info') { c.trust = Math.min(100, c.trust + 10); c.info = 25; } else c.cap += .0009; });
  return '';
}
function factory(G) { if (G.money < COST.factory) return 'Not enough money in the fund.'; G.money -= COST.factory; G.plants++; say(G, 'A new vaccine factory has opened.'); return ''; }

const pays = (G, n) => { G.money = Math.max(0, G.money - n); };
const trustAll = (G, n) => G.R.forEach(c => c.trust = clamp(c.trust + n, 0, 100));
const EV = [
  { n: 'World championship ahead', t: 'Fans from every region want to travel to the biggest sports event of the year.', a: ['Play without spectators', 'Trust −4 everywhere', G => trustAll(G, -4)], b: ['Let the fans travel', 'Trust +4, more infections carried abroad', G => { trustAll(G, 4); G.R.forEach((c, i) => { const x = Math.min(c.S, active(G) / WORLD * .04); c.S -= x; c.E += x; }); }] },
  { n: 'False reports go viral', t: 'Posts shared millions of times claim the outbreak is invented.', a: ['Publish the evidence', 'Costs 15, trust +3', G => { pays(G, 15); trustAll(G, 3); }], b: ['Do not respond', 'Trust −8', G => trustAll(G, -8)] },
  { n: 'Emergency summit', t: 'Governments meet to discuss who pays for the response.', a: ['Ask for more funding', 'Budget +45, trust −3', G => { G.money += 45; trustAll(G, -3); }], b: ['Focus on unity', 'Trust +5', G => trustAll(G, 5)] },
  { n: 'Who owns the recipe?', t: 'Producers in many regions could make the vaccine if the recipe were shared.', a: ['Buy the licence for everyone', 'Costs 50, production +40%', G => { pays(G, 50); G.share *= 1.4; }], b: ['Leave it with the inventors', 'Research +5 points or 100 million doses', G => { G.prog < 100 ? G.prog = Math.min(99.9, G.prog + 5) : G.stock += 100; }] },
  { n: 'Hospital staff are exhausted', t: 'Nurses and doctors around the world are working beyond their limits.', a: ['Fund extra staff', 'Costs 30', G => pays(G, 30)], b: ['Ask them to hold on', 'Hospital capacity −12%', G => G.R.forEach(c => c.cap *= .88)] },
  { n: 'Labs offer to join forces', t: 'Research teams on five continents want to pool their data.', a: ['Pay for shared labs', 'Costs 25, research +10 points or production +15%', G => { pays(G, 25); if (G.prog < 100) G.prog = Math.min(99.9, G.prog + 10); else G.share *= 1.15; }], b: ['Let them work separately', 'No effect', () => { }] },
];
function baseline(v, seed, days) { const G = newGame(v, seed); G.free = 1; while (G.day < days) step(G); return G; }
const everInfected = G => sum(G, (c, i) => (c.E + c.I + c.R + c.D) * REG[i].pop);
