{
const $ = (i) => document.getElementById(i), U = 64; // one tile = 64 Quake units
const M = ["##############################", "#........#...........#.......#", "#........#...........#.......#", "#........#....###....#.......#", "#.............###............#", "#.............###............#", "####..#####.........#####..###", "#.........#.........#........#", "#.........#..~~~~~..#........#", "#............~~~~~...........#", "#............~~~~~...........#", "#.........#.........#........#", "#.........#.........#........#", "####..#####...###...#####..###", "#.............###............#", "#........#....###....#.......#", "#........#...........#.......#", "##############################"];
const COLS = 30, ROWS = 18, free = (x, y) => M[y]?.[x] === ".";
const items = [["i14", "Rocket launcher", 25, 3, 90, "rl"], ["i21", "Megahealth", 3, 15, 80, "hp"], ["i27", "Red armour", 26, 15, 70, "ar"], ["i33", "Health box", 4, 3, 35, "hp"], ["i38", "Shells", 15, 15 - 3, 20, "am"]].map(([id, name, x, y, value, k]) => ({ id, name, x, y, value, k, back: 0 }));
const bot = { x: 6.5, y: 9.5, hp: 45, path: [], a: 0 }, foe = { x: 22.5, y: 9.5, path: [], a: 3 };
let t = 0, choice = null, chosenAt = -99, goal = null, goals = [], sig = "";
function astar(from, to) {
  const k = (x, y) => y * COLS + x, s = [from.x | 0, from.y | 0], e = [to.x | 0, to.y | 0], open = [[0, ...s]], cost = { [k(...s)]: 0 }, prev = {};
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [, x, y] = open.shift();
    if (x === e[0] && y === e[1]) { const p = []; let c = k(x, y); while (c !== k(...s)) { p.unshift([(c % COLS) + 0.5, ((c / COLS) | 0) + 0.5]); c = prev[c]; } return p; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!free(nx, ny) || (dx && dy && (!free(x + dx, y) || !free(x, y + dy)))) continue;
      const c = cost[k(x, y)] + Math.hypot(dx, dy), n = k(nx, ny);
      if (c < (cost[n] ?? Infinity)) { cost[n] = c; prev[n] = k(x, y); open.push([c + Math.hypot(e[0] - nx, e[1] - ny), nx, ny]); }
    }
  }
  return [];
}
const dist = (g) => Math.hypot(g.x - bot.x, g.y - bot.y) * U;
function rank() {
  const need = (i) => (i.k === "hp" ? Math.min(1.4, (110 - bot.hp) / 60) : 1);
  goals = items.filter((i) => i.back <= t).map((i) => ({ id: i.id, name: i.name, x: i.x + 0.5, y: i.y + 0.5, v: i.value * need(i) })).filter((g) => g.v > 0);
  goals.push({ id: "e3", name: "Ranger (opponent)", x: foe.x, y: foe.y, v: 60 });
  goals.forEach((g) => (g.d = dist(g)));
  goals.sort((a, b) => b.v / (1 + b.d / 300) - a.v / (1 + a.d / 300));
}
function panel() {
  const s = goals.map((g) => g.id).join() + choice + goal?.id;
  if (s === sig) return goals.forEach((g) => { const e = $("g" + g.id); if (e) e.textContent = Math.round(g.d / 10) * 10; });
  sig = s;
  const had = document.activeElement?.dataset?.id;
  $("goals").replaceChildren(...goals.map((g) => { const b = document.createElement("button"); b.dataset.id = g.id; b.setAttribute("aria-pressed", g.id === goal?.id); b.innerHTML = `<code>${g.id}</code><span>${g.name}</span><span id="g${g.id}">${Math.round(g.d / 10) * 10}</span>`; b.onclick = () => { choice = g.id; chosenAt = t; steer(); panel(); }; return b; }));
  if (had) document.querySelector(`[data-id="${had}"]`)?.focus();
  $("say").textContent = choice ? JSON.stringify({ ziel: choice, aggression: choice === "e3" ? 0.9 : bot.hp < 50 ? 0.3 : 0.6, grund: goals.find((g) => g.id === choice)?.name ?? "", chat: "" }, null, 2) : "(no answer)";
}
function steer() {
  if (choice && (t - chosenAt > 9 || !goals.some((g) => g.id === choice))) choice = null;
  goal = goals.find((g) => g.id === choice) ?? goals[0];
  bot.path = astar(bot, goal);
  $("who").textContent = choice ? `Your decision holds for ${Math.max(0, Math.ceil(9 - (t - chosenAt)))} s.` : "No decision: the built-in ranking plays on.";
}
function walk(o, speed) {
  if (!o.path.length) return;
  const [x, y] = o.path[0], d = Math.hypot(x - o.x, y - o.y);
  if (d < speed) { o.x = x; o.y = y; o.path.shift(); } else { o.a = Math.atan2(y - o.y, x - o.x); o.x += ((x - o.x) / d) * speed; o.y += ((y - o.y) / d) * speed; }
}
function tick() { // 20 Hz
  t += 0.05;
  if (Math.round(t * 20) % 5 === 0) { rank(); steer(); panel(); }
  walk(bot, 0.2);
  if (!foe.path.length) { const f = []; M.forEach((r, y) => [...r].forEach((c, x) => c === "." && f.push([x, y]))); const [x, y] = f[(Math.random() * f.length) | 0]; foe.path = astar(foe, { x, y }); }
  walk(foe, 0.12);
  for (const i of items) if (i.back <= t && Math.hypot(i.x + 0.5 - bot.x, i.y + 0.5 - bot.y) < 0.6) { i.back = t + 25; if (i.k === "hp") bot.hp = Math.min(i.name === "Megahealth" ? 200 : 100, bot.hp + (i.name === "Megahealth" ? 100 : 25)); if (choice === i.id) choice = null; }
  if (Math.hypot(foe.x - bot.x, foe.y - bot.y) < 1.2) { foe.x = 26.5; foe.y = 9.5; foe.path = []; bot.hp = Math.max(20, bot.hp - 25); if (choice === "e3") choice = null; }
}
function draw() {
  const c = $("arena"), dpr = devicePixelRatio || 1, w = c.clientWidth, s = w / COLS;
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(s * ROWS * dpr); }
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#8a7350"; g.fillRect(0, 0, w, s * ROWS);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const m = M[y][x];
    if (m === ".") { g.fillStyle = (x + y) % 2 ? "#927a55" : "#89714d"; g.fillRect(x * s, y * s, s + 0.5, s + 0.5); if (M[y - 1]?.[x] === "#") { g.fillStyle = "rgba(30,20,8,.35)"; g.fillRect(x * s, y * s, s + 0.5, s * 0.45); } }
    if (m === "~") { g.fillStyle = Math.sin(x * 2 + y * 3 + t * 1.5) > 0 ? "#e2571c" : "#f07d25"; g.fillRect(x * s, y * s, s + 0.5, s + 0.5); }
    if (m === "#") { g.fillStyle = "#3c2e1c"; g.fillRect(x * s, y * s, s + 0.5, s + 0.5); g.fillStyle = "#54422a"; g.fillRect(x * s, y * s, s + 0.5, s * 0.72); }
  }
  g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(bot.x * s, bot.y * s); bot.path.forEach(([x, y]) => g.lineTo(x * s, y * s)); g.stroke(); g.setLineDash([]);
  g.font = `600 ${Math.max(11, s * 0.85)}px Figtree,sans-serif`; g.textAlign = "center";
  for (const i of items) if (i.back <= t) { const x = (i.x + 0.5) * s, y = (i.y + 0.5) * s, r = s * 0.55; g.fillStyle = "rgba(20,12,4,.35)"; g.beginPath(); g.ellipse(x + 2, y + r, r, r * 0.4, 0, 0, 7); g.fill(); g.fillStyle = { hp: "#f3efe6", ar: "#b3221c", rl: "#4d5963", am: "#c9a13a" }[i.k]; g.fillRect(x - r, y - r, 2 * r, 2 * r); if (i.k === "hp") { g.fillStyle = "#c22"; g.fillRect(x - r * 0.2, y - r * 0.65, r * 0.4, r * 1.3); g.fillRect(x - r * 0.65, y - r * 0.2, r * 1.3, r * 0.4); } g.fillStyle = "#fff"; g.fillText(i.id, x, y - r - 4); }
  for (const [o, col, name] of [[foe, "#5b2a86", "e3"], [bot, "#ffb43a", `bot ${bot.hp}`]]) { const x = o.x * s, y = o.y * s; g.fillStyle = "rgba(20,12,4,.35)"; g.beginPath(); g.arc(x + 2, y + 3, s * 0.6, 0, 7); g.fill(); g.strokeStyle = "#20160a"; g.lineWidth = s * 0.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(o.a) * s * 1.1, y + Math.sin(o.a) * s * 1.1); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x, y, s * 0.6, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillText(name, x, y - s); }
}
rank(); choice = "i14"; chosenAt = 0; steer(); panel(); draw();
let seen = true, before = performance.now(), debt = 0;
const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting)); io.observe($("arena"));
const loop = (now) => { debt = Math.min(200, debt + now - before); before = now; if (seen) { while (debt >= 50) { tick(); debt -= 50; } draw(); } else debt = 0; requestAnimationFrame(loop); };
requestAnimationFrame(loop);
const score = () => { const [f, d, h, i] = ["f", "d", "h", "i"].map((k) => { const v = +$(k).value; $(k + "o").textContent = String(v).replace("-", "−"); return v; }); $("sc").textContent = (3 * f - 4 * d + 0.02 * h + 0.5 * i).toFixed(1).replace("-", "−"); };
["f", "d", "h", "i"].forEach((k) => ($(k).oninput = score)); score();
}
