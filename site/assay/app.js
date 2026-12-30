import { evaluate, formatLocal, shadowRatio } from "./sun.js";
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
const PLACES = [["Khartoum", "15.6036, 32.5265", "Africa/Khartoum"], ["Hannover", "52.3759, 9.7320", "Europe/Berlin"], ["Quito", "-0.1807, -78.4678", "America/Guayaquil"], ["Sydney", "-33.8688, 151.2093", "Australia/Sydney"]];
$("place").replaceChildren(...PLACES.map(([n], i) => h("option", { value: i }, n)));
const rad = Math.PI / 180, hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
function scene(c, measured) {
  const g = $("scene").getContext("2d"), W = 640, H = 330, hor = 120, el = c.elevation;
  const day = Math.max(0, Math.min(1, (el + 6) / 26)), mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * day)).join()})`;
  const sky = g.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, mix([18, 24, 48], [92, 168, 224])); sky.addColorStop(1, mix([70, 52, 84], [214, 234, 240])); g.fillStyle = sky; g.fillRect(0, 0, W, hor);
  g.fillStyle = mix([40, 38, 52], [222, 190, 132]); g.fillRect(0, hor, W, H - hor);
  g.fillStyle = mix([34, 32, 46], [190, 156, 104]); g.beginPath(); g.moveTo(0, hor); g.lineTo(0, 100); g.quadraticCurveTo(110, 66, 230, 104); g.quadraticCurveTo(380, 84, 470, 108); g.quadraticCurveTo(560, 80, W, 102); g.lineTo(W, hor); g.fill();
  /* seen from above and south: right is east, up is north */
  const ox = 320, oy = 218, sx = 84, sy = 38, to = (l, dir) => [ox + Math.sin(dir * rad) * l * sx, oy - Math.cos(dir * rad) * l * sy];
  g.strokeStyle = "rgba(29,36,48,.28)"; g.lineWidth = 1;
  for (const r of [1, 2]) { g.beginPath(); g.ellipse(ox, oy, r * sx, r * sy, 0, 0, 7); g.stroke(); }
  g.fillStyle = day > 0.4 ? "#1d2430" : "#e9edf5"; g.font = "600 15px Figtree,sans-serif"; g.textAlign = "center";
  g.fillText("N", ox + 22, oy - 2 * sy - 3); g.fillText("E", ox + 2 * sx + 14, oy + 5); g.fillText("S", ox, oy + 2 * sy + 17); g.fillText("W", ox - 2 * sx - 14, oy + 5);
  if (el > 0) {
    const len = Math.min(c.ratio, 6), [x, y] = to(len, c.shadow), [mx, my] = to(measured, c.shadow);
    g.lineCap = "round"; g.strokeStyle = "rgba(29,36,48,.72)"; g.lineWidth = 13; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke();
    g.strokeStyle = "#c2410c"; g.lineWidth = 3; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(ox, oy); g.lineTo(mx, my); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(mx, my, 6, 0, 7); g.fillStyle = "#c2410c"; g.fill();
    const px = ox + Math.sin(c.azimuth * rad) * 270, py = Math.max(20, hor - 12 - el * 1.15);
    g.fillStyle = "rgba(255,226,130,.45)"; g.beginPath(); g.arc(px, py, 30, 0, 7); g.fill(); g.fillStyle = "#ffd84d"; g.beginPath(); g.arc(px, py, 17, 0, 7); g.fill();
  }
  g.fillStyle = "#6b4a2b"; g.fillRect(ox - 7, oy - 92, 14, 96); g.fillStyle = "#8f6844"; g.fillRect(ox - 7, oy - 92, 5, 96); g.fillStyle = "#4e351e"; g.beginPath(); g.ellipse(ox, oy + 3, 7, 3.5, 0, 0, 7); g.fill();
}
function draw() {
  const [, coords, zone] = PLACES[+$("place").value], t = +$("time").value, len = +$("len").value;
  $("timev").textContent = hhmm(t); $("lenv").textContent = `${len.toFixed(2)} m`;
  if (!$("date").value) return;
  const r = evaluate({ coords, zone, date: $("date").value, time: hhmm(t), height: "1", length: String(len), dir: "", tol: $("tol").value });
  $("ans").textContent = r.answer;
  scene(r.claim, len);
  const up = r.curve.filter((p) => shadowRatio(p.elevation) !== null), min = (s) => +s.slice(0, 2) * 60 + +s.slice(3), bar = (a, b, cls) => h("i", { className: cls, style: `left:${a / 14.4}%;width:${Math.max(0.5, (b - a) / 14.4)}%` });
  $("day").replaceChildren(...(up.length ? [bar(min(formatLocal(up[0].date, zone)), min(formatLocal(up.at(-1).date, zone)), "")] : []), ...r.fits.map((f) => bar(min(f.start), min(f.end), "fit")), h("u", { style: `left:${t / 14.4}%` }));
}
for (const id of ["time", "len", "place", "date", "tol"]) $(id).oninput = draw;
draw();
