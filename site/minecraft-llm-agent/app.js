"use strict";
function luck(seed) { // small seeded random generator
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
{
const $ = (i) => document.getElementById(i);
/* milestones and hints from src/campaign.js, shortened; x and y in blocks of the drawing */
const MS = [
  ["Collect wood", "Fell a tree, six to eight logs, and turn them into planks.", 5, 8], ["Crafting table", "Four planks. Place it and remember where it stands.", 11, 9], ["Wooden pickaxe", "Sticks first, then the pickaxe at the table.", 16, 9], ["Stone tools", "Mine stone and keep eight extra blocks for a furnace.", 21, 13],
  ["Furnace and coal", "Coal often shows on slopes. In an emergency, burn logs to charcoal.", 26, 11], ["Iron", "In caves between height 0 and 60. Smelt at least ten.", 31, 16], ["Iron gear", "Pickaxe, sword, then a chestplate. It protects the most.", 37, 14], ["Water bucket", "Three iron. Water puts out lava and turns its sources into obsidian.", 42, 10],
  ["Diamonds", "Most common around height −58 to −54. Dig stairs, never straight down.", 36, 24], ["Diamond pickaxe", "Three diamonds and two sticks. The default goal of the campaign.", 43, 22], ["Obsidian", "Ten blocks, formed where water meets still lava.", 49, 24],
  ["Enter the Nether", "Build a frame four wide and five high, light it, and note the place.", 56, 9], ["Blaze rods", "Seven of them, from the spawners in a Nether fortress.", 61, 17], ["Ender pearls", "Twelve. Hunt endermen or trade gold with piglins.", 66, 23],
  ["Eyes of ender", "Blaze powder and ender pearls combined.", 70, 12], ["Find the stronghold", "Throw an eye, follow its flight, repeat. Where it sinks, dig.", 73, 21], ["Enter the End", "Fill the portal frame. Bring armour, arrows, blocks and food.", 79, 16], ["Ender Dragon", "Destroy the crystals on the towers first, then strike when it lands.", 85, 7]];
const g = $("land").getContext("2d"), B = 4, rnd = luck(5);
const put = (x, y, c, j = 10) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const n = (rnd() - 0.5) * j; g.fillStyle = `rgb(${c.map((v) => Math.max(0, Math.min(255, v + n)) | 0).join()})`; g.fillRect(x * B + a * 2, y * B + b * 2, 2, 2); } };
const C = { sky: [143, 208, 255], grass: [104, 170, 66], dirt: [134, 96, 67], stone: [128, 128, 128], deep: [74, 74, 80], log: [104, 82, 50], leaf: [58, 125, 40], water: [58, 105, 214], lava: [235, 110, 25], coal: [45, 45, 45], iron: [216, 170, 140], gem: [95, 225, 220], obs: [32, 22, 46], rack: [110, 40, 40], brick: [48, 20, 26], glow: [250, 200, 100], void: [18, 12, 28], end: [222, 224, 164], portal: [140, 60, 215], plank: [170, 136, 84], cry: [240, 130, 220] };
const W = 90, H = 30, top = (x) => 10 + Math.round(Math.sin(x / 5) * 1.3 + Math.sin(x / 11 + 2) * 1.6);
for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
  let c;
  if (x < 53) { const t = top(x); c = y < t ? C.sky : y === t ? C.grass : y < t + 3 ? C.dirt : y > 20 ? C.deep : C.stone; if (x > 40 && x < 47 && y === t) c = C.water;
    const cave = Math.hypot((x - 32) / 7, (y - 17) / 2.2) < 1 || Math.hypot((x - 42) / 8, (y - 25) / 2) < 1; if (cave) c = [38, 38, 44]; if (y > 26 && x > 37 && x < 51) c = C.lava;
    if (c === C.stone || c === C.deep) { const r = rnd(); if (r < 0.035) c = y > 21 ? C.gem : y > 14 ? C.iron : C.coal; } if (y === 29) c = [40, 40, 40]; }
  else if (x < 76) { const roof = 4 + Math.sin(x) * 1.4, floor = 22 + Math.sin(x / 2) * 2; c = y < roof || y > floor ? C.rack : [70, 18, 18]; if (y > 26) c = C.lava; if (y > 14 && y < 19 && x > 57 && x < 70 && (y === 18 || x % 4 === 0)) c = C.brick; if (y < roof + 1 && x % 7 === 3) c = C.glow; if (x > 70) c = y < 14 ? [30, 60, 60] : (x + y) % 5 ? [118, 120, 116] : [92, 98, 90]; if (x > 70 && y > 18 && y < 25 && x < 76) c = [40, 44, 44]; }
  else { c = C.void; const e = 17 + Math.abs(x - 84) / 4; if (y > e && y < 25 - Math.abs(x - 84) / 2) c = C.end; if ((x === 80 && y > 8 && y < 19) || (x === 88 && y > 11 && y < 19)) c = C.obs.map((v) => v + 30); if ((x === 80 && y === 8) || (x === 88 && y === 11)) c = C.cry; }
  put(x, y, c, c === C.sky ? 0 : 16);
}
for (const [x, h] of [[4, 4], [9, 5], [28, 4], [50, 4]]) { const t = top(x); for (let i = 1; i <= h; i++) put(x, t - i, C.log); for (let a = -2; a <= 2; a++) for (let b = 0; b < 3; b++) if (Math.abs(a) + (b === 2 ? 1 : 0) < 3) put(x + a, t - h - b, C.leaf, 30); }
for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) put(54 + a, 7 + b, a % 3 && b % 4 ? C.portal : C.obs, 24);
put(12, top(12) - 1, C.plank); put(24, top(24) - 1, [90, 90, 90]);
/* a dragon of our own: a dark kite with a tail */
g.fillStyle = "#3b2b52"; g.beginPath(); g.moveTo(322, 22); g.lineTo(338, 10); g.lineTo(341, 20); g.lineTo(352, 13); g.lineTo(346, 25); g.lineTo(357, 31); g.lineTo(341, 28); g.lineTo(334, 33); g.fill(); g.fillStyle = "#d98cf0"; g.fillRect(326, 21, 2, 2);
let cur = 0;
$("pins").replaceChildren(...MS.map(([n, , x, y], i) => { const b = document.createElement("button"); b.textContent = i + 1; b.style.left = `${((x + 0.5) / W) * 100}%`; b.style.top = `${((y + 0.5) / 29.5) * 100}%`; b.setAttribute("aria-label", `${i + 1}: ${n}`); b.onclick = () => show(i); return b; }));
const show = (i) => { cur = Math.max(0, Math.min(MS.length - 1, i)); $("num").textContent = cur + 1; $("name").textContent = MS[cur][0]; $("tip").textContent = MS[cur][1]; [...$("pins").children].forEach((b, k) => b.setAttribute("aria-pressed", k === cur)); $("prev").disabled = !cur; $("nxt").disabled = cur === MS.length - 1; };
$("prev").onclick = () => show(cur - 1); $("nxt").onclick = () => show(cur + 1); show(9);
const LIFE = [["Written", "The model needs stairs for the way to the diamonds. It writes a small program, and it works. It stores it as a skill.", 1, 0, 0, "for (let i = 0; i < args.depth; i++) {\n  // dig two blocks ahead, one down, step in\n}"], ["Used", "Later tasks call the skill instead of inventing the code again. One time it runs into lava.", 1, 6, 1, "for (let i = 0; i < args.depth; i++) {\n  // dig two blocks ahead, one down, step in\n}"], ["Improved", "The model reads the error and stores a better version under the same name. The counters continue.", 2, 9, 1, "for (let i = 0; i < args.depth; i++) {\n  if (lavaAhead(bot)) return 'lava, stopped';\n  // dig two blocks ahead, one down, step in\n}"]];
const life = (i) => { const [, t, version, uses, failures, code] = LIFE[i]; $("lifetext").textContent = t; $("card").textContent = `name: "dig_stairs"\ndescription: "Stairs down by args.depth"\nversion: ${version}\nuses: ${uses}\nfailures: ${failures}\n\n${code}`; [...$("life").children].forEach((b, k) => { b.className = k === i ? "go" : ""; b.setAttribute("aria-pressed", k === i); }); };
$("life").replaceChildren(...LIFE.map(([n], i) => { const b = document.createElement("button"); b.textContent = n; b.onclick = () => life(i); return b; })); life(0);
}
