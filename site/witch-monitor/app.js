"use strict";
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
{
/* invented reports: outlet, news or social, text, what the model extracts (place, day, kind), or null */
const REPORTS = [
  ["Post on X", "social", "Neighbours have forced an elderly woman out of her home in Tarvenne district.", ["Tarvenne district", 3, "Banishment"]],
  ["Film Weekly", "news", "New witch thriller breaks box office records.", null, "a film review"],
  ["The Morning Ledger", "news", "Widow driven from her house in Tarvenne after accusation.", ["Tarvenne", 3, "Banishment"]],
  ["Lakeside Radio", "news", "Tarvenne village: chief condemns the expulsion of a widow.", ["Tarvenne village", 4, "Banishment"]],
  ["Sunday Sermon Blog", "news", "Why I preach against witchcraft.", null, "an opinion without a specific case"],
  ["The Morning Ledger", "news", "Market trader accused in Olesimo, police step in.", ["Olesimo", 5, "Accusation"]],
  ["Hill Country News", "news", "Family flees Tarvenne province after threats.", ["Tarvenne province", 11, "Banishment"]]];
let n = 0, incs = [];
const norm = (t) => t.normalize("NFKD").toLowerCase().replace(/\b(state|county|district|region|province|village|town)\b/g, " ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const STATUS = (i) => { const d = new Set(i.reports.filter((r) => r[1] === "news").map((r) => r[0])).size; return d >= 2 ? ["Several media", "s2"] : d ? ["One medium", "s1"] : ["Social media only, unconfirmed", ""]; };
function draw() {
  $("reps").replaceChildren(...REPORTS.slice(0, n).reverse().map((r) => h("div", { className: `rep ${r[3] ? "" : "out"}` }, h("p", {}, r[2]), h("small", {}, `${r[0]}${r[3] ? `, 2026-03-${String(r[3][1]).padStart(2, "0")}` : ", discarded"}`))));
  $("incs").replaceChildren(...incs.map((i) => { const [s, c] = STATUS(i); return h("div", { className: "inc" }, h("b", {}, i.place), h("div", {}, `${i.kind}, ${i.reports.length} ${i.reports.length === 1 ? "report" : "reports"}`), h("span", { className: `st ${c}` }, s)); }));
  $("next").disabled = n === REPORTS.length;
}
function step() {
  const r = REPORTS[n++], c = r[3];
  if (!c) $("why").textContent = `Discarded: ${r[4]}. The report is kept for a while, with the reason.`;
  else {
    const near = incs.find((i) => norm(i.place) === norm(c[0])), hit = near && Math.abs(near.day - c[1]) <= 3 ? near : null;
    if (hit) { const before = STATUS(hit)[0]; hit.reports.push(r); const after = STATUS(hit)[0]; $("why").textContent = `Same place, ${["the same day", "1 day apart"][Math.abs(hit.day - c[1])] ?? `${Math.abs(hit.day - c[1])} days apart`}: joined with the incident in ${hit.place}.${before !== after ? ` Support rises to “${after.toLowerCase()}”.` : ""}`; }
    else { incs.unshift({ place: c[0], day: c[1], kind: c[2], reports: [r] }); $("why").textContent = near ? `Same place, but ${Math.abs(near.day - c[1])} days apart. More than three days means a new incident.` : "No matching incident yet, so a new one is opened."; }
  }
  draw();
}
$("next").onclick = step;
const reset = () => { n = 0; incs = []; step(); step(); step(); };
$("reset").onclick = reset; reset();
}
