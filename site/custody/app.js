"use strict";
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
{
const TEXT = "The bridge at the old mill is closed from Monday. Please use the northern route.";
const START = () => [["syndication", TEXT, 1204], ["fxtwitter", TEXT, 1206], ["vxtwitter", `${TEXT} https://short.example/x1`, 1203]].map(([name, text, likes]) => ({ name, text, likes }));
let src = START(), sealed = null, broken = {};
const file = (s) => JSON.stringify({ source: s.name, author: "example_town", text: s.text, likes: s.likes }, null, 2);
/* app/crosscheck.py: ignore links, leading mentions and white space */
const norm = (t) => t.replace(/https?:\/\/\S+/g, "").trim().replace(/^(?:@\w{1,15}\s+)+/, "").replace(/\s+/g, " ").trim();
const hash = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
function flags() {
  const f = [], t = src.filter((s) => s.text.trim()), n = src.map((s) => s.likes), lo = Math.min(...n), hi = Math.max(...n);
  if (!t.length) return ["post_unavailable_everywhere"];
  if (new Set(t.map((s) => norm(s.text))).size > 1) f.push("text_differs_between_sources");
  if (hi - lo > 5 && hi - lo > 0.02 * hi) f.push("count_differs:likes");
  return f;
}
const showFlags = () => { const f = flags(); $("flags").replaceChildren(...(f.length ? f.map((x) => h("span", {}, x)) : [h("span", { className: "ok" }, "sources agree")])); };
function cards() {
  $("srcs").replaceChildren(...src.map((s) => h("div", { className: "src" }, h("b", {}, s.name),
    h("textarea", { id: `t-${s.name}`, value: s.text, ariaLabel: `Text from ${s.name}`, spellcheck: false, oninput: (e) => { s.text = e.target.value; changed(); } }),
    h("label", { className: "small" }, "Likes ", h("input", { id: `l-${s.name}`, type: "number", min: 0, value: s.likes, oninput: (e) => { s.likes = Math.max(0, +e.target.value || 0); changed(); } })))),
    h("div", { className: "src" }, h("b", {}, "x_page"), h("p", { className: "small", style: "margin:6px 0 0" }, "Without a login, X returns little more than an empty shell. It is stored all the same.")));
}
function changed() { if (sealed) { $("say").textContent = "A file was changed after sealing. Now verify."; } else showFlags(); }
const list = () => $("man").replaceChildren(...Object.entries(sealed.files).map(([p, d]) => h("div", {}, h("span", { className: broken[p] ? "bad" : "" }, p), h("span", { className: broken[p] ? "bad" : "", title: d }, broken[p] ? "modified" : d))), h("div", {}, h("span", { className: "" }, "manifest.sha256"), h("span", { title: sealed.sum }, sealed.sum)));
$("seal").onclick = async () => {
  const files = {};
  for (const s of src) files[`sources/${s.name}.json`] = await hash(file(s));
  files["sources/x_page.html"] = await hash("<!doctype html><title>X</title>");
  sealed = { files, sum: await hash(JSON.stringify(files, null, 2)) }; broken = {};
  $("say").textContent = "Sealed. Keep the last checksum somewhere else."; $("seal").disabled = true; $("verify").disabled = $("again").disabled = false; list();
};
$("verify").onclick = async () => {
  broken = {};
  for (const s of src) if ((await hash(file(s))) !== sealed.files[`sources/${s.name}.json`]) broken[`sources/${s.name}.json`] = true;
  const n = Object.keys(broken).length;
  $("say").textContent = n ? `${n} ${n === 1 ? "file does" : "files do"} not match the manifest.` : "All files match the manifest."; list();
};
$("again").onclick = () => { src = START(); sealed = null; broken = {}; cards(); showFlags(); $("man").replaceChildren(); $("say").textContent = ""; $("seal").disabled = false; $("verify").disabled = $("again").disabled = true; };
cards(); showFlags();
}
