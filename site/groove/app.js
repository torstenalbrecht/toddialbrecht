"use strict";
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
{
const S = [["Paper Boats", "Lina Vale", 201], ["Night Bus", "The Hollow Pines", 254], ["Paper Boats - 2019 Remaster", "Lina Vale", 202], ["Copper Sky", "Marlo", 187], ["Night Bus (Live)", "The Hollow Pines", 255], ["Almost June", "Ada Winter", 223], ["Copper Sky (feat. Ines)", "Marlo", 188], ["Zero Gravity", "Kite Club", 312], ["Harbour Lights", "Ada Winter", 240]].map(([t, a, l], id) => ({ id, t, a, l }));
let list = [...S], timer;
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const lis = new Map(S.map((s) => [s.id, h("li", {}, h("span"), h("span", { title: s.t }, s.t), h("span", { title: s.a }, s.a), h("span", {}, mmss(s.l)))]));
function draw(mark = {}) {
  const old = new Map([...lis].map(([k, e]) => [k, e.isConnected ? e.offsetTop : null]));
  $("list").replaceChildren(...list.map((s, i) => { const e = lis.get(s.id); e.firstChild.textContent = i + 1; e.className = mark[s.id] ?? ""; return e; }));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const [k, e] of lis) { const from = old.get(k); if (from == null || !e.isConnected || from === e.offsetTop) continue; e.style.transition = "none"; e.style.transform = `translateY(${from - e.offsetTop}px)`; e.getBoundingClientRect(); e.style.transition = ""; e.style.transform = ""; }
}
/* plan.rs: normal_title, duplicates, longest_increasing, reorder */
const NOISE = ["remaster", "mono", "stereo", "album version", "deluxe", "bonus track", "feat.", "ft.", "with "], noisy = (s) => NOISE.some((n) => s.includes(n));
const normal = (t) => { let s = t.toLowerCase(); const p = s.lastIndexOf(" - "); if (p > 0 && noisy(s.slice(p))) s = s.slice(0, p); return s.replace(/\([^)]*\)|\[[^\]]*\]/g, (m) => (noisy(m) ? "" : m)).split(/\s+/).filter(Boolean).join(" "); };
function duplicates() { const seen = {}, out = []; for (const s of list) { const k = `${normal(s.t)}|${s.a.toLowerCase()}`, l = (seen[k] ??= []); if (l.some((x) => Math.abs(x - s.l) <= 3)) out.push(s); l.push(s.l); } return out; }
function stay(v) { const best = v.map((x, i) => [i]); for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) if (v[j] < v[i] && best[j].length + 1 > best[i].length) best[i] = [...best[j], i]; return new Set((best.sort((a, b) => b.length - a.length)[0] ?? []).map((i) => v[i])); }
function moves(target) {
  const keep = stay(target), cur = target.map((_, i) => i), out = [];
  for (let i = 0; i < target.length;) {
    if (keep.has(target[i])) { i++; continue; }
    const start = cur.indexOf(target[i]); let len = 1;
    while (i + len < target.length && !keep.has(target[i + len]) && cur[start + len] === target[i + len]) len++;
    const before = i ? cur.indexOf(target[i - 1]) + 1 : 0;
    if (before !== start) { const block = cur.splice(start, len); cur.splice(before > start ? before - len : before, 0, ...block); out.push(block); }
    i += len;
  }
  return out;
}
function sort(key, name) {
  clearTimeout(timer);
  const goal = [...list].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)), target = goal.map((s) => list.indexOf(s)), m = moves(target), moved = Object.fromEntries(m.flat().map((i) => [list[i].id, "mv"]));
  list = goal; draw(moved);
  $("say").textContent = m.length ? `Sorted by ${name} with ${m.length} ${m.length === 1 ? "move" : "moves"}. ${list.length - m.flat().length} of ${list.length} songs stayed where they were.` : `Already sorted by ${name}. Nothing to do.`;
  timer = setTimeout(() => draw(), 2200);
}
$("title").onclick = () => sort((s) => s.t.toLowerCase(), "title");
$("artist").onclick = () => sort((s) => `${s.a} ${s.t}`.toLowerCase(), "artist");
$("len").onclick = () => sort((s) => s.l, "length");
$("dup").onclick = () => { clearTimeout(timer); const d = duplicates(); draw(Object.fromEntries(d.map((s) => [s.id, "dup"]))); $("say").textContent = d.length ? `${d.length} duplicates: ${d.map((s) => s.t).join(" and ")}. The live version is a different recording and stays.` : "No duplicates."; };
$("mix").onclick = () => { clearTimeout(timer); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } draw(); $("say").textContent = "Shuffled."; };
$("hrs").replaceChildren(...[4, 2, 1, 0, 0, 3, 12, 34, 41, 22, 18, 20, 26, 24, 19, 23, 30, 44, 52, 58, 61, 49, 27, 11].map((v) => h("i", { style: `height:${v / 0.62}%` })));
draw(); $("say").textContent = "Nine songs. Two of them are there twice.";
}
