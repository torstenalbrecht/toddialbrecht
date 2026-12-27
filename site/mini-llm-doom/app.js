{
const $ = (i) => document.getElementById(i);
const MAP = ["##############", "#....#.......#", "#....#..##...#", "#..###..##...#", "#............#", "####.###..#..#", "#......#..#..#", "#.##...#..####", "#.##.......#.#", "#....###.....#", "#....#...##..#", "##############"];
const ACT = [["forward", 1, 0, 0], ["turn left", 0, 0, -1], ["turn right", 0, 0, 1], ["fwd + left", 1, 0, -1], ["fwd + right", 1, 0, 1], ["shoot", 0, 0, 0], ["fwd + shoot", 1, 0, 0], ["use (door)", 0, 0, 0], ["strafe left", 0, -1, 0], ["strafe right", 0, 1, 0], ["backward", -1, 0, 0]];
const wall = (x, y) => MAP[y | 0]?.[x | 0] !== "." && MAP[y | 0]?.[x | 0] !== undefined;
let p, last, seen, total, steps, flash = 0, auto = null;
/* one render at 320x240, everything else is derived from it as in doomenv.py */
const W = 320, H = 240, big = $("big").getContext("2d"), img = big.createImageData(W, H);
function render() {
  const d = img.data, bob = Math.sin(steps * 0.9) * 3;
  for (let x = 0; x < W; x++) {
    const a = p.a + Math.atan((x / W - 0.5) * 1.5), dx = Math.cos(a), dy = Math.sin(a);
    let mx = p.x | 0, my = p.y | 0, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ex = Math.abs(1 / dx), ey = Math.abs(1 / dy), side;
    let tx = (dx > 0 ? mx + 1 - p.x : p.x - mx) * ex, ty = (dy > 0 ? my + 1 - p.y : p.y - my) * ey, t = 0;
    while (!wall(mx + 0.5, my + 0.5)) if (tx < ty) { t = tx; tx += ex; mx += sx; side = 0; } else { t = ty; ty += ey; my += sy; side = 1; }
    const z = Math.max(0.05, t * Math.cos(a - p.a)), h = H / z, top = H / 2 - h / 2, u = (side ? p.x + t * dx : p.y + t * dy) % 1;
    for (let y = 0; y < H; y++) {
      const o = (y * W + x) * 4, v = (y - top) / h;
      let r, g, b;
      if (v >= 0 && v < 1) {
        const row = (v * 8) | 0, bu = (u * 4 + (row % 2) / 2) % 1, joint = bu < 0.07 || (v * 8) % 1 < 0.12, light = Math.min(1, 1.7 / (z + 0.6)) * (side ? 0.78 : 1) * (0.9 + 0.1 * (((row * 7 + ((u * 4 + (row % 2) / 2) | 0) * 13) % 5) / 4));
        [r, g, b] = joint ? [46, 30, 24] : [172, 88, 58]; r *= light; g *= light; b *= light;
        if ((mx * 3 + my * 5) % 7 === 0 && v > 0.35 && v < 0.5 && u > 0.35 && u < 0.65) { r = 255; g = 190; b = 90; }
      } else {
        const q = Math.abs(y - H / 2) / (H / 2);
        [r, g, b] = y < H / 2 ? [58 * q + 10, 48 * q + 10, 46 * q + 12] : [110 * q + 14, 84 * q + 12, 60 * q + 10];
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  big.putImageData(img, 0, 0);
  big.fillStyle = "#1b1a1d"; big.beginPath(); big.moveTo(132, 240); big.lineTo(148, 188 + bob); big.lineTo(172, 188 + bob); big.lineTo(188, 240); big.fill();
  big.fillStyle = "#4b4a52"; big.fillRect(152, 176 + bob, 16, 64); big.fillStyle = "#77757f"; big.fillRect(155, 176 + bob, 4, 64);
  if (flash) { big.fillStyle = "#ffd76a"; big.beginPath(); big.arc(160, 170 + bob, 22, 0, 7); big.fill(); big.fillStyle = "#fff6d8"; big.beginPath(); big.arc(160, 170 + bob, 11, 0, 7); big.fill(); flash = 0; }
  const v = $("view").getContext("2d", { willReadFrequently: true }), m = $("motion").getContext("2d");
  v.imageSmoothingEnabled = true; v.drawImage($("big"), 0, 0, 64, 48);
  const s = v.getImageData(0, 0, 64, 48), out = m.createImageData(64, 48), gray = new Float32Array(3072);
  for (let i = 0; i < 3072; i++) {
    gray[i] = (s.data[i * 4] + s.data[i * 4 + 1] + s.data[i * 4 + 2]) / 3;
    const c = last ? Math.min(255, Math.abs(gray[i] - last[i]) * 4) : 0;
    out.data.set([c, c, c, 255], i * 4);
  }
  last = gray; m.putImageData(out, 0, 0);
  big.strokeStyle = "rgba(255,255,255,.22)"; big.beginPath();
  for (let i = 1; i < 8; i++) { big.moveTo(i * 40, 0); big.lineTo(i * 40, H); }
  for (let i = 1; i < 6; i++) { big.moveTo(0, i * 40); big.lineTo(W, i * 40); }
  big.stroke();
  $("score").textContent = `Step ${steps}. Reward so far ${total.toFixed(3)}: ${seen.size} map ${seen.size === 1 ? "cell" : "cells"} visited, each new one +0.04, −0.001 per step.`;
}
function act(i) {
  const [, f, s, t] = ACT[i], c = Math.cos(p.a), n = Math.sin(p.a);
  p.a += t * 0.2;
  const nx = p.x + (f * c - s * n) * 0.24, ny = p.y + (f * n + s * c) * 0.24, r = 0.2;
  if (![-r, r].some((q) => [-r, r].some((k) => wall(nx + q, p.y + k)))) p.x = nx;
  if (![-r, r].some((q) => [-r, r].some((k) => wall(p.x + q, ny + k)))) p.y = ny;
  steps++; total -= 0.001; flash = i === 5 || i === 6;
  const cell = `${Math.floor(p.x)},${Math.floor(p.y)}`;
  if (!seen.has(cell)) { seen.add(cell); total += 0.04; }
  render();
}
function reset() { p = { x: 1.5, y: 4.5, a: 0.12 }; seen = new Set(["1,4"]); last = null; total = steps = 0; render(); act(0); act(3); }
const stop = () => { clearInterval(auto); auto = null; $("auto").textContent = "Let an untrained model play"; };
$("keys").replaceChildren(...ACT.map(([n], i) => { const b = document.createElement("button"); b.textContent = n; b.onclick = () => { stop(); act(i); }; return b; }));
$("auto").onclick = () => { if (auto) return stop(); $("auto").textContent = "Stop"; auto = setInterval(() => act((Math.random() * 11) | 0), 4000 / 35); };
$("reset").onclick = () => { stop(); reset(); };
reset();
$("rew").innerHTML = [["Level completed", "+5.0"], ["Enemy killed", "+1.0"], ["Secret found", "+0.5"], ["Item picked up", "+0.1"], ["New map cell explored", "+0.04"], ["Damage dealt, per point", "+0.01"], ["Damage taken, per point", "−0.01"], ["Every step", "−0.001"], ["Death", "−1.0"]].map(([a, b]) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`).join("");
function clip() {
  const svg = $("clip"), w = svg.clientWidth || 400, r = +$("ratio").value, A = +document.querySelector("[name=adv]:checked").value;
  const x = (v) => 14 + ((v - 0.4) / 1.2) * (w - 28), y = (v) => (A > 0 ? 190 - (v - 0.4) * 140 : 20 + (-v - 0.4) * 140);
  const f = (v) => Math.min(v * A, Math.min(1.2, Math.max(0.8, v)) * A), pts = Array.from({ length: 61 }, (_, i) => 0.4 + i * 0.02);
  svg.setAttribute("viewBox", `0 0 ${w} 220`);
  svg.innerHTML = `<rect x="${x(0.8)}" y="0" width="${x(1.2) - x(0.8)}" height="196" fill="var(--soft)"/>` + [0.8, 1, 1.2].map((v) => `<text x="${x(v)}" y="214" text-anchor="middle">${v === 1 ? "unchanged" : v === 0.8 ? "−20 %" : "+20 %"}</text>`).join("") +
    `<polyline fill="none" stroke="var(--mark)" stroke-width="3" points="${pts.map((v) => `${x(v)},${y(f(v))}`).join(" ")}"/><circle cx="${x(r)}" cy="${y(f(r))}" r="8" fill="var(--accent)" stroke="var(--ink)" stroke-width="2"/>`;
  const flat = A > 0 ? r > 1.2 : r < 0.8, pct = Math.round((r - 1) * 100), now = pct === 0 ? "As likely as before" : `${Math.abs(pct)} % ${pct > 0 ? "more" : "less"} likely than before`;
  $("cliptext").textContent = `${now}. ${flat ? "The curve is flat: no further push in this direction." : A > 0 ? "Learning still pushes to make the action more likely." : "Learning still pushes to make the action less likely."}`;
}
$("ratio").oninput = clip; document.querySelectorAll("[name=adv]").forEach((e) => (e.onchange = clip));
const ro = new ResizeObserver(clip); ro.observe($("clip"));
}
