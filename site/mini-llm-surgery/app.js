const origin = (m) => document.querySelectorAll(".origin").forEach((e) => (e.textContent = m.info.note === "comparison run"
  ? "Preview: these weights come from a separate training run with the same architecture and text."
  : `Weights: base.pt from the repository${m.info.steps ? `, ${m.info.steps.toLocaleString("en")} training steps` : ""}, rounded to 8 bits.`));
{
const $ = (i) => document.getElementById(i), cut = {}, PROMPT = "ROMEO:\n";
let model, seed = 11, healthy = "", timer;
const text = (strengths) => {
  const s = model.session(strengths), u = luck(seed);
  let r, o = "";
  for (const b of toBytes(PROMPT)) r = s.step(b);
  for (let i = 0; i < 130; i++) { const b = sample(r.logits, u(), { topK: 256, topP: 1 }); o += byteText(b); r = s.step(b); }
  return o;
};
const refresh = () => {
  const names = Object.keys(cut);
  $("heal").disabled = !names.length;
  document.querySelectorAll("#heads [data-p]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.p in cut));
  const layers = [...new Set(names.map((n) => n.slice(0, 2)))], L = model.info.loss;
  const mask = names.reduce((m, n) => m | (1 << n[4]), 0);
  $("dmg").textContent = !names.length ? `Healthy model, loss ${L.toFixed(2)} on unseen text.`
    : layers.length === 1 ? `Without ${names.length === 4 ? `all heads of layer ${layers[0][1]}` : names.sort().join(", ")} the loss rises from ${L.toFixed(2)} to ${(L + model.info.combos[layers[0]][mask]).toFixed(2)}.`
    : `${names.length} heads removed in ${layers.length} layers.`;
  clearTimeout(timer);
  timer = setTimeout(() => {
    const t = names.length ? text(cut) : healthy;
    let i = 0;
    while (i < t.length && t[i] === healthy[i]) i++;
    const e = document.createElement("em");
    e.textContent = t.slice(i);
    $("a").textContent = healthy; $("b").replaceChildren(t.slice(0, i), e);
  }, 20);
};
const rows = (id, data, max, mark) => ($(id).innerHTML = data.map(([n, v, s]) => `<span>${n}</span><i class="${mark(n) ? "b" : ""}" style="width:${(v / max) * 100}%"></i><span>${s}</span>`).join(""));
rows("loss", [["Right after", 2.690], ["10 steps", 2.278], ["20 steps", 2.141], ["50 steps", 1.944], ["100 steps", 1.852], ["200 steps", 1.797]].map(([n, v]) => [n, v, v.toFixed(2)]), 2.7, () => true);
rows("gain", [["L1.H3", 0.145], ["MLP layer 2", 0.125], ["MLP layer 1", 0.060], ["L2.H1", 0.039], ["L1.H1", 0.033], ["L2.H3", 0.030]].map(([n, v]) => [n, v, "+" + v.toFixed(2)]), 0.15, () => true);
MiniGPT.load().then((m) => {
  model = m;
  const max = Math.max(...Object.entries(m.info.damage).filter(([k]) => k.includes("H")).map(([, v]) => v));
  $("heads").innerHTML = Array.from({ length: m.cfg.n_layer }, (_, l) => `<div class="lay"><button class="all" data-l="${l}">Layer ${l}</button>${Array.from({ length: m.cfg.n_head }, (_, h) => { const p = `L${l}.H${h}`; return `<button data-p="${p}" style="--h:${Math.round(Math.sqrt(Math.max(0, m.info.damage[p]) / max) * 100)}%">Head ${h}</button>`; }).join("")}</div>`).join("");
  $("heads").onclick = (e) => { const p = e.target.dataset.p, l = e.target.dataset.l; if (l) { const all = Array.from({ length: m.cfg.n_head }, (_, h) => `L${l}.H${h}`), off = all.every((n) => n in cut); for (const n of all) if (off) delete cut[n]; else cut[n] = 0; return refresh(); } if (!p) return; if (p in cut) delete cut[p]; else cut[p] = 0; refresh(); };
  $("seed").disabled = false;
  $("seed").onclick = () => { seed = (Math.random() * 1e9) | 0; healthy = text({}); refresh(); };
  $("heal").onclick = () => { for (const k in cut) delete cut[k]; refresh(); };
  for (let h = 0; h < m.cfg.n_head; h++) cut[`L0.H${h}`] = 0;
  healthy = text({}); origin(m); refresh();
}).catch((e) => ($("dmg").textContent = e.message));
}
