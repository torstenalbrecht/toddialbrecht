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
  const names = Object.keys(cut), d = model.info.damage;
  $("heal").disabled = !names.length;
  document.querySelectorAll("#heads button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.p in cut));
  $("dmg").textContent = !names.length ? `Healthy model, loss ${model.info.loss.toFixed(2)} on unseen text.`
    : names.length === 1 ? `Without ${names[0]} the loss rises from ${model.info.loss.toFixed(2)} to ${(model.info.loss + d[names[0]]).toFixed(2)}.`
    : `${names.length} heads removed: ${names.join(", ")}.`;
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
rows("loss", [["Right after", 2.379], ["10 steps", 1.803], ["20 steps", 1.691], ["50 steps", 1.623], ["100 steps", 1.59], ["200 steps", 1.558]].map(([n, v]) => [n, v, v.toFixed(2)]), 2.4, () => true);
rows("gain", [["L0.H0", 0.385], ["L0.H1", 0.192], ["L0.H2", 0.101], ["L2.H0", 0.006], ["L1.H2", 0.003], ["others", 0.002]].map(([n, v]) => [n, v, n === "others" ? "≤ 0" : "+" + v.toFixed(2)]).map((r) => (r[0] === "others" ? ["11 more heads", 0, "≤ 0.01"] : r)), 0.4, (n) => n.startsWith("L0"));
MiniGPT.load().then((m) => {
  model = m;
  const max = Math.max(...Object.entries(m.info.damage).filter(([k]) => k.includes("H")).map(([, v]) => v));
  $("heads").innerHTML = Array.from({ length: m.cfg.n_layer }, (_, l) => `<div class="lay"><span><b style="font-weight:400">Layer </b>${l}</span>${Array.from({ length: m.cfg.n_head }, (_, h) => { const p = `L${l}.H${h}`; return `<button data-p="${p}" style="--h:${Math.round(Math.sqrt(Math.max(0, m.info.damage[p]) / max) * 100)}%">Head ${h}</button>`; }).join("")}</div>`).join("");
  $("heads").onclick = (e) => { const p = e.target.dataset.p; if (!p) return; if (p in cut) delete cut[p]; else cut[p] = 0; refresh(); };
  $("seed").disabled = false;
  $("seed").onclick = () => { seed = (Math.random() * 1e9) | 0; healthy = text({}); refresh(); };
  $("heal").onclick = () => { for (const k in cut) delete cut[k]; refresh(); };
  const worst = Object.entries(m.info.damage).filter(([k]) => k.includes("H")).sort((a, b) => b[1] - a[1])[0][0];
  cut[worst] = 0; healthy = text({}); origin(m); refresh();
}).catch((e) => ($("dmg").textContent = e.message));
}
