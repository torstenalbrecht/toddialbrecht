/* Interface: map drawing, controls, dialogs and saving. Uses MAP (map.js) and the simulation (sim.js). */
{
const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const DAY = .8;                       // seconds per day at normal speed
const SHORT = ['North America', 'Central America', 'South America', 'Western Europe', 'E. Europe & Russia', 'North Africa', 'West Africa', 'Central Africa', 'East Africa', 'Southern Africa', 'Middle East', 'Central Asia', 'South Asia', 'East Asia', 'SE Asia', 'Oceania'];
const LAND = ['#f6cf8a', '#f3b198', '#fbdc7a', '#d9cdea', '#cfe0c0', '#f7d6a0', '#f3bfa8', '#e9dba0', '#fbdc7a', '#d9cdea', '#f3b198', '#e9dba0', '#fbd08a', '#f7c1a8', '#e6dc98', '#f6cf8a'];
let G = newGame(1, Date.now() | 0), sp = 0, sel = G.origin, layer = 'inf', playing = false, pick = 1, acc = 0, last = 0, msg = '';

const fmt = m => m >= 1000 ? (m / 1000).toFixed(2) + 'B' : m >= 10 ? m.toFixed(0) + 'M' : m >= 1 ? m.toFixed(1) + 'M' : m >= .001 ? Math.round(m * 1000) + 'K' : m > 0 ? '<1K' : '0';
const pct = x => Math.round(x * 100) + '%';
const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const mix = (a, b, f) => { const h = (s, i) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16); return 'rgb(' + [0, 1, 2].map(i => Math.round(h(a, i) + (h(b, i) - h(a, i)) * f)).join() + ')'; };

/* ---- map ---- */
const spike = (r, n = 11) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI, q = i % 2 ? r * .74 : r; return (Math.cos(a) * q).toFixed(1) + ',' + (Math.sin(a) * q).toFixed(1); }).join('L') + 'Z';
const arcs = LINKS.map(([a, b, w]) => {
  const [x, y] = MAP.hub[a], [u, v] = MAP.hub[b], far = Math.abs(x - u) > 560;
  // routes across the Pacific leave the map on one side and return on the other
  if (far) { const l = x < u ? [x, y, u, v] : [u, v, x, y]; return { a, b, w, flip: x >= u, parts: [[l[0], l[1], l[0] / 2, l[1] - 15, -14, (l[1] + l[3]) / 2], [1014, (l[1] + l[3]) / 2, (1000 + l[2]) / 2, l[3] - 15, l[2], l[3]]] }; }
  return { a, b, w, parts: [[x, y, (x + u) / 2, (y + v) / 2 - Math.hypot(x - u, y - v) * .22, u, v]] };
});
const d = q => `M${q[0]},${q[1]}Q${q[2]},${q[3]} ${q[4]},${q[5]}`;
const waves = Array.from({ length: 60 }, (_, i) => `<rect x="${i * 137.5 % 1000}" y="${i * 89.3 % 484}" width="${9 + i % 4 * 6}" height="1.8" rx=".9" fill="var(--wave)"/>`).join('');
$('map').innerHTML = waves
  + MAP.paths.map(p => `<path class="shade" d="${p}" transform="translate(2.5,5)"/>`).join('')
  + MAP.paths.map((p, i) => `<path class="reg" id="g${i}" d="${p}" tabindex="0" role="button" aria-label="${REG[i].n}"/>`).join('')
  + MAP.paths.map((p, i) => `<path class="quar" id="k${i}" d="${p}" visibility="hidden"/>`).join('')
  + '<path class="sel" id="sel"/>'
  + arcs.map((l, i) => l.parts.map(q => `<path class="air air${i}" d="${d(q)}"/>`).join('')).join('')
  + '<g id="planes"></g>'
  + MAP.label.map(([x, y], i) => `<g class="badge" id="c${i}" transform="translate(${x},${y})"></g>`).join('')
  + MAP.label.map(([x, y], i) => `<text class="lab" id="l${i}" x="${x}" y="${y}">${SHORT[i]}</text>`).join('');
MAP.paths.forEach((_, i) => {
  $('g' + i).onclick = () => choose(i);
  $('g' + i).onkeydown = e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); e.stopPropagation(); choose(i); } };
});

const planes = [];
arcs.forEach((l, i) => { for (let k = 0; k < Math.ceil(l.w / 2); k++) planes.push({ i, t: (i * .37 + k * .5) % 1, back: (i + k) % 2, sick: 0 }); });
$('planes').innerHTML = planes.map((_, i) => `<g class="plane" id="p${i}"><path d="M7,0L4,-1.3L1.5,-1.3L-2,-6L-3.6,-6L-1.8,-1.3L-4.8,-1.1L-6.2,-3L-7.2,-3L-6.4,0L-7.2,3L-6.2,3L-4.8,1.1L-1.8,1.3L-3.6,6L-2,6L1.5,1.3L4,1.3Z" stroke="#0c323b" stroke-width=".5"/></g>`).join('');
const planeEl = planes.map((_, i) => $('p' + i));
function fly(dt) {
  planes.forEach((p, i) => {
    const l = arcs[p.i], shut = G.R[l.a].ban || G.R[l.b].ban, el = planeEl[i];
    if (!calm) p.t += dt * sp * .09;
    if (p.t >= 1 || p.sick === 0) {
      p.t %= 1; const o = G.R[p.back != !!l.flip ? l.b : l.a];
      p.sick = Math.random() < Math.min(.9, (o.E + o.I) * 60) ? 1 : -1; el.setAttribute('fill', p.sick > 0 ? '#e0145a' : '#fff');
    }
    el.setAttribute('visibility', shut ? 'hidden' : 'visible'); if (shut) return;
    const n = l.parts.length, f = (p.back ? 1 - p.t : p.t) * n, k = Math.min(n - 1, f | 0), t = f - k, q = l.parts[k], s = 1 - t;
    const x = s * s * q[0] + 2 * s * t * q[2] + t * t * q[4], y = s * s * q[1] + 2 * s * t * q[3] + t * t * q[5];
    const dx = s * (q[2] - q[0]) + t * (q[4] - q[2]), dy = s * (q[3] - q[1]) + t * (q[5] - q[3]);
    el.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(Math.atan2(dy, dx) * 57.3 + (p.back ? 180 : 0)).toFixed(0)}) scale(${unit * .95})`);
  });
}
let unit = 1;                          // map units per CSS pixel, keeps text readable at every size
function resize() { unit = 1000 / Math.max(300, $('map').clientWidth); document.querySelectorAll('.lab').forEach(l => l.setAttribute('font-size', 13 * unit)); paint(); }
function paint() {
  G.R.forEach((c, i) => {
    const k = known(G, i), p = k / REG[i].pop;
    let f;
    if (layer == 'inf') f = mix(LAND[i], '#d00f52', Math.min(.92, Math.sqrt(p / .03)));
    else if (layer == 'pro') f = mix('#f4e6c4', '#0f8f7f', Math.min(1, prot(c) / .75));
    else f = mix('#d00f52', '#f7ecc9', Math.min(1, Math.max(0, (c.trust - 15) / 60)));
    $('g' + i).setAttribute('fill', f);
    $('g' + i).setAttribute('aria-label', `${REG[i].n}: ${fmt(k)} known infections, ${pct(prot(c))} protected, trust ${Math.round(c.trust)}`);
    $('k' + i).setAttribute('visibility', c.q ? 'visible' : 'hidden');
    const t = layer == 'inf' ? (k > .0005 ? fmt(k) : '') : layer == 'pro' ? pct(prot(c)) : String(Math.round(c.trust)), el = $('c' + i), key = t + '|' + unit + layer + (c.vax && G.prog >= 100);
    if (el.dataset.k !== key) {
      el.dataset.k = key; const w = (t.length * 7.4 + 14) * unit, r = 13 * unit;
      el.innerHTML = t ? (layer == 'inf' ? `<path d="${spike(Math.max(r * 1.05, w * .52))}" transform="translate(0,${16 * unit}) scale(1,.7)" fill="#e0145a"/>` : `<rect x="${-w / 2}" y="${6 * unit}" width="${w}" height="${19 * unit}" rx="${9 * unit}" fill="${layer == 'pro' ? '#0b6f63' : '#0b4a57'}"/>`)
        + `<text class="num" y="${20.5 * unit}" font-size="${13 * unit}">${t}</text>` : '';
    }
  });
  arcs.forEach((l, i) => { const v = G.R[l.a].ban || G.R[l.b].ban ? 'hidden' : 'visible'; document.querySelectorAll('.air' + i).forEach(e => e.setAttribute('visibility', v)); });
  $('sel').setAttribute('d', sel < 0 ? '' : MAP.paths[sel]);
}

/* ---- controls ---- */
const live = () => playing && !G.over && !G.ev;
function choose(i) {
  sel = i; msg = '';
  if (i >= 0) { const p = $('pan'); if (p.scrollWidth > p.clientWidth) p.scrollTo({ left: MAP.hub[i][0] / 1000 * p.scrollWidth - p.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); }
  ui();
}
$('prev').onclick = () => choose((Math.max(0, sel) + 15) % 16); $('next').onclick = () => choose((sel + 1) % 16); $('all').onclick = () => choose(-1);
$('hud').innerHTML = [['m', 'Fund'], ['i', 'Known infections'], ['d', 'Deaths, limit\u00a0' + MAXDEAD + 'M'], ['v', 'Trust'], ['p', 'Regions at 60%']].map(([k, n]) => `<div id="h-${k}">${n}<b></b><i><s></s></i></div>`).join('');
const LAY = { inf: 'Infections', pro: 'Protection', tru: 'Trust' };
$('lay').innerHTML = Object.entries(LAY).map(([k, n]) => `<button id="y-${k}">${n}</button>`).join('');
for (const k in LAY) $('y-' + k).onclick = () => { layer = k; ui(); };
const ACT = {
  iso: ['Isolate the sick', 'Fewer infections', 1], test: ['Mass testing', 'Finds hidden cases, needs isolation', 1],
  q: ['Quarantine', 'Halves contacts, costs trust and income'], ban: ['Close borders', 'Stops flights, costs income'],
  vax: ['Vaccination drive', 'Gets a share of the doses', 1], hosp: ['Field hospital', 'More patients survive'], info: ['Information', 'Trust +10'],
};
$('btns').innerHTML = Object.entries(ACT).map(([k, a]) => `<button id="a-${k}">${a[0]}<small></small></button>`).join('');
for (const k in ACT) $('a-' + k).onclick = () => { if (!live()) return; msg = COST[k] ? once(G, k, sel) : toggle(G, k, sel); ui(); };
$('res').innerHTML = ['Low', 'Normal', 'High', 'Full'].map((n, i) => `<button id="r${i}" aria-label="Research ${n}, costs ${i * 2.5} per day">${n}<small>${i * 2.5}/day</small></button>`).join('');
for (let i = 0; i < 4; i++) $('r' + i).onclick = () => { G.res = i; ui(); };
$('fac').onclick = () => { if (live()) { msg = factory(G); ui(); } };
$('mask').onclick = () => { G.mask ^= 1; ui(); };
$('rows').innerHTML = REG.map((r, i) => `<button id="w${i}"><span>${r.n}</span><em></em><i><s></s></i></button>`).join('');
REG.forEach((_, i) => $('w' + i).onclick = () => choose(i));
for (const k of [0, 1, 2, 4]) $('s' + k).onclick = () => { if (live()) sp = k; ui(); };
addEventListener('keydown', e => {
  if (!live() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key == ' ' && e.target.tagName != 'BUTTON') { e.preventDefault(); sp = sp ? 0 : 1; ui(); }
  const k = Object.keys(ACT)['1234567'.indexOf(e.key)]; if (k) $('a-' + k).click();
});

function hud(k, t, f, bad) { const e = $('h-' + k); set(e.children[0], t); e.querySelector('s').style.width = clamp(f * 100, 0, 100) + '%'; e.className = bad ? 'bad' : ''; }
function ui() {
  set($('day'), 'Day ' + ((G.day | 0) + 1));
  for (const k of [0, 1, 2, 4]) $('s' + k).setAttribute('aria-pressed', sp == k);
  const K = sum(G, (c, i) => known(G, i)), dd = dead(G), tr = worldTrust(G), ok = G.R.filter(c => prot(c) >= GOAL).length, net = income(G) - upkeep(G);
  hud('m', `${G.money | 0} (${net < 0 ? '−' : '+'}${Math.abs(net).toFixed(1)})`, G.money / 200, G.money < 15 && net < 0);
  hud('i', fmt(K), K / 200, K > 100); hud('d', fmt(dd), dd / MAXDEAD, dd > MAXDEAD / 2); hud('v', Math.round(tr) + '', tr / 100, tr < 35); hud('p', `${ok} of 16`, ok / 16, false);
  for (const k in LAY) $('y-' + k).setAttribute('aria-pressed', layer == k);

  const cs = pick16(G, sel), ids = sel < 0 ? REG.map((_, i) => i) : [sel], pop = ids.reduce((a, i) => a + REG[i].pop, 0), wsum = f => ids.reduce((a, i) => a + f(G.R[i], i) * REG[i].pop, 0) / pop;
  set($('rname'), sel < 0 ? 'All regions' : REG[sel].n); $('all').setAttribute('aria-pressed', sel < 0);
  const ld = Math.max(...cs.map(load));
  const F = [['People', 'about ' + fmt(pop)], ['Known infections', fmt(ids.reduce((a, i) => a + known(G, i), 0))], ['Deaths', fmt(wsum(c => c.D) * pop)], ['Protected', pct(wsum(prot))], ['Trust', Math.round(wsum(c => c.trust)) + ''], [sel < 0 ? 'Fullest hospitals' : 'Hospitals', ld > 1 ? 'Overloaded' : pct(ld) + ' full'], ['Will take the vaccine', pct(wsum(share))], ['Flights', cs.every(c => c.ban) ? 'Stopped' : cs.some(c => c.ban) ? 'Partly stopped' : 'Running']];
  const fk = JSON.stringify(F); if ($('facts').dataset.k !== fk) { $('facts').dataset.k = fk; $('facts').innerHTML = F.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); }
  for (const k in ACT) {
    const b = $('a-' + k), cost = ACT[k][2] ? ids.reduce((a, i) => a + daily[k](i), 0).toFixed(1) + ' per day' : COST[k] ? 'Cost ' + price(G, k, sel) : '';
    set(b.children[0], ACT[k][1] + (cost ? '. ' + cost : ''));
    if (!COST[k]) { const n = cs.filter(c => c[k]).length; b.setAttribute('aria-pressed', n == cs.length); }
    b.disabled = k == 'vax' ? G.prog < 100 : COST[k] ? G.money < price(G, k, sel) || (k == 'info' && cs.every(c => c.info > 0)) : false;
  }
  set($('msg'), msg);
  $('rbar').style.width = G.prog + '%';
  set($('rtext'), G.prog < 100 ? `Research at ${G.prog | 0}%. More money brings the vaccine sooner.` : `${fmt(G.stock)} doses in stock, ${fmt(supply(G))} new doses a day.${G.R.some(c => c.vax) ? '' : ' Start vaccination drives to use them.'}`);
  for (let i = 0; i < 4; i++) $('r' + i).setAttribute('aria-pressed', G.res == i);
  $('fac').disabled = G.money < COST.factory; $('mask').setAttribute('aria-pressed', !!G.mask);
  set($('budget'), `Income ${income(G).toFixed(1)} per day, spending ${upkeep(G).toFixed(1)}. Quarantines and closed borders shrink the income.`);
  const h = G.hist.slice(-100), mx = Math.max(.01, ...h); $('curve').innerHTML = h.map(n => `<i style="height:${n / mx * 100}%"></i>`).join('');
  set($('ctext'), h.length ? `Now ${fmt(K)}, peak ${fmt(Math.max(K, ...G.hist))}. Testing makes hidden cases visible.` : 'The curve starts after the first days.');
  G.R.forEach((c, i) => { const b = $('w' + i), k = known(G, i); b.setAttribute('aria-pressed', sel == i); set(b.children[1], k > .0005 ? fmt(k) : ''); b.querySelector('s').style.width = Math.min(100, prot(c) * 100) + '%'; });
  const lg = G.log.join('\n'); if ($('log').dataset.k !== lg) { $('log').dataset.k = lg; $('log').replaceChildren(...G.log.map(m => { const l = document.createElement('li'); l.textContent = m; return l; })); }
  paint();
}

/* ---- dialogs ---- */
function show(h) { $('box').innerHTML = h; $('ov').hidden = false; if (playing) $('box').scrollIntoView({ block: 'nearest' }); }
function menu() {
  playing = false; sp = 0;
  show(`<h2>You lead the global response</h2><p>A new virus is travelling by plane. Isolate the sick, slow it down and vaccinate every region.</p><p><b>You win</b> when at least 60% are protected in <b>all 16 regions</b> and fewer than 1 million people are infected. <b>You lose</b> at ${MAXDEAD} million deaths or if world trust drops below 20.</p><div class="row">${VIR.map((v, i) => `<button id="v${i}" aria-pressed="${i == pick}">${v.n}<small>${v.t}</small></button>`).join('')}</div><button class="go" id="start">Start game</button>`);
  VIR.forEach((_, i) => $('v' + i).onclick = () => { pick = i; menu(); });
  $('start').onclick = () => { G = newGame(pick, Date.now() | 0); $('ov').hidden = true; playing = true; sp = 1; resize(); choose(G.origin); };
}
function event() {
  const e = EV[G.ev - 1]; sp = 0; ui();
  show(`<h2>${e.n}</h2><p>${e.t}</p><div class="row"><button id="ea" class="go">${e.a[0]}<small>${e.a[1]}</small></button><button id="eb">${e.b[0]}<small>${e.b[1]}</small></button></div>`);
  for (const k of ['a', 'b']) $('e' + k).onclick = () => { e[k][2](G); say(G, `${e.n}: ${e[k][0]}.`); G.ev = null; $('ov').hidden = true; sp = 1; resize(); ui(); };
}
function finish() {
  sp = 0; ui(); const z = baseline(G.v, G.seed, Math.max(500, G.day)), win = G.over == 'win', w = weakest(G);
  const pts = Math.max(0, Math.round((win ? 1000 : 200) + worldTrust(G) * 3 - dead(G) * 30 - G.day * .5)); let best = 0;
  try { best = +localStorage.getItem('world-best-' + G.v) || 0; if (pts > best) localStorage.setItem('world-best-' + G.v, pts); } catch (e) { }
  show(`<h2>${win ? 'Every region is protected' : G.over == 'dead' ? 'Too many people have died' : 'The world no longer trusts you'}</h2><p>${win ? `You beat ${VIR[G.v].n} in ${G.day | 0} days.` : G.over == 'dead' ? `Act before hospitals overflow. ${REG[w].n} had the least protection, at ${pct(prot(G.R[w]))}.` : 'Long quarantines cost trust. Information campaigns make up for it.'}</p><dl><dt></dt><dd>You</dd><dd>No measures</dd><dt>People infected</dt><dd>${fmt(sum(G, (c, i) => (1 - c.S - c.V - c.D) * REG[i].pop) + dead(G))}</dd><dd>${fmt(everInfected(z))}</dd><dt>Deaths</dt><dd>${fmt(dead(G))}</dd><dd>${fmt(dead(z))}</dd></dl><p><b>${pts} points</b>${best && pts <= best ? `, your best against this virus: ${best}` : pts ? ', a new best against this virus' : ''}</p><button class="go" id="again">New game</button>`);
  $('again').onclick = () => { G = newGame(pick, Date.now() | 0); sel = G.origin; menu(); ui(); };
}

/* ---- loop, saving, start ---- */
let lastUi = 0;
function loop(ms) {
  const t = ms / 1e3, dt = Math.min(.1, t - last); last = t;
  if (live() && sp) { acc += dt * sp / DAY; while (acc >= DT && !G.over && !G.ev) { acc -= DT; step(G); } if (G.over) finish(); else if (G.ev) event(); }
  fly(dt); if (sp && t - lastUi > .3) { lastUi = t; ui(); }
  requestAnimationFrame(loop);
}
const SAVE = 'world-save-1';
function save() { try { if (playing && !G.over) localStorage.setItem(SAVE, JSON.stringify({ G, pick, sel, layer })); else localStorage.removeItem(SAVE); } catch (e) { } }
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
let s = null; try { s = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { }
if (s && s.G && s.G.R && s.G.R.length == 16) { G = s.G; pick = s.pick; sel = s.sel; layer = s.layer; playing = true; $('ov').hidden = true; if (G.ev) event(); } else menu();
const ro = new ResizeObserver(resize); ro.observe($('map'));
resize(); choose(sel); requestAnimationFrame(loop);
}
