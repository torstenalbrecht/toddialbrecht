"use strict";
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
{
const seg = globalThis.Intl?.Segmenter && new Intl.Segmenter("en", { granularity: "grapheme" }), len = (s) => (seg ? [...seg.segment(s)].length : [...s].length);
const LIMIT = { M: 500, B: 300 };
/* model.rs: count() */
const count = (net, text) => net === "B" ? len(text) : (text.match(/\S*\s|\S+$/g) ?? []).reduce((n, part) => { const w = part.trimEnd(), rest = len(part.slice(w.length)), at = /^@([^@]+)@(.+)$/.exec(w); return n + rest + (/^https?:\/\//.test(w) ? 23 : at ? 1 + len(at[1]) : len(w)); }, 0);
/* model.rs: merge() compares only the words, because each network shortens links differently */
const words = (t) => t.split(/\s+/).filter((w) => !/[/…]/.test(w)).join("").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const min = 60000, now = Date.now();
let posts = [["M", "Ada Winter", "New bridge over the canal opens on Friday. Finally! example.org/bridge", now - 9 * min], ["B", "Ada Winter", "New bridge over the canal opens on Friday. Finally! example.org/bri…", now - 8 * min], ["B", "Marlo", "Who else is watching the lunar eclipse tonight?", now - 21 * min], ["M", "Repair Café", "We fixed 31 lamps, 12 radios and one very old toaster.", now - 47 * min]].map(([net, who, text, at]) => ({ net, who, text, at }));
let pending = null;
function merge() {
  const out = [];
  for (const p of [...posts].sort((a, b) => b.at - a.at)) {
    const w = words(p.text), twin = out.find((e) => w && words(e[0].text) === w && e[0].who === p.who && e.every((c) => c.net !== p.net) && Math.abs(e[0].at - p.at) <= 30 * min);
    if (twin) twin.push(p); else out.push([p]);
  }
  return out;
}
const ago = (t) => { const m = Math.round((Date.now() - t) / min); return m < 1 ? "just now" : `${m} min ago`; }, NAME = { M: "Mastodon", B: "Bluesky" };
const feed = () => $("feed").replaceChildren(...merge().map((e) => h("div", { className: "post" }, h("b", {}, e[0].who), ` · ${ago(e[0].at)}`, h("p", {}, e[0].text), [...e].sort((a, b) => (a.net < b.net ? 1 : -1)).map((c) => h("span", { className: `net ${c.net}` }, NAME[c.net])))));
function draw() {
  const t = $("text").value, m = $("m").checked, b = $("b").checked, mc = count("M", t), bc = count("B", t), needs = b && m && bc > 300, short = $("short").value, sc = count("B", short);
  $("sw").hidden = !needs;
  for (const [id, n, l] of [["mc", mc, 500], ["bc", bc, 300], ["sc", sc, 300]]) { $(id).textContent = `${n}/${l}`; $(id).className = n > l && !(id === "bc" && needs) ? "over" : ""; }
  $("send").disabled = !t.trim() || (!m && !b) || (m && mc > 500) || (b && (needs ? !short.trim() || sc > 300 : bc > 300));
  $("send").textContent = pending ? "Send to Bluesky again" : "Send";
}
$("send").onclick = () => {
  const t = $("text").value.trim(), m = $("m").checked, b = $("b").checked, text = !$("sw").hidden ? $("short").value.trim() : t, down = b && $("fail").checked, at = Date.now();
  if (m) posts.push({ net: "M", who: "You", text: t, at });
  if (b && !down) posts.push({ net: "B", who: "You", text, at });
  if (down) { pending = true; $("text").value = text; $("short").value = ""; $("m").checked = false; $("say").textContent = m ? "Sent to Mastodon. The draft stays open for Bluesky." : "Bluesky does not answer. The draft stays open."; }
  else { $("say").textContent = m && b ? "Sent to both. " + (words(text) === words(t) ? "In the timeline it appears once." : "Two different texts, so two entries.") : `Sent to ${m ? NAME.M : NAME.B}.`; pending = null; $("text").value = $("short").value = ""; $("m").checked = $("b").checked = true; }
  feed(); $("feed").scrollTop = 0; draw();
};
$("long").onclick = () => { pending = null; $("m").checked = $("b").checked = true; $("text").value = "Yesterday we carried forty boxes of books from the old library into the new one, up three flights of stairs, past a sleeping cat that did not move for anybody. The atlases were the worst, the poetry was the lightest, and somebody found a postcard from 1962 between two cookbooks. It says: the weather is fine, send money. We have framed it."; $("short").value = "Forty boxes of books, three flights of stairs, one sleeping cat. And a postcard from 1962 in a cookbook: the weather is fine, send money. We framed it."; $("say").textContent = "Fits on Mastodon, too long for Bluesky. So there is a short version."; draw(); };
for (const id of ["text", "short", "m", "b", "fail"]) $(id).oninput = draw;
feed(); draw();
}
