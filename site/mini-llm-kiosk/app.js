const origin = (m) => document.querySelectorAll(".origin").forEach((e) => (e.textContent = m.info.note === "comparison run"
  ? "Preview: these weights come from a separate training run with the same architecture and text."
  : `Weights: base.pt from the repository${m.info.steps ? `, ${m.info.steps.toLocaleString("en")} training steps` : ""}, rounded to 8 bits.`));
{
const $ = (i) => document.getElementById(i), START = ["ROMEO:\nBut soft, ", "KING HENRY:\nMy lord, ", "To be, or not ", "First Citizen:\nWe are "];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let model, run = 0, next = 0, idle;
const wait = (ms) => new Promise((f) => setTimeout(f, ms));
async function write(start, delay, length, instant) {
  const me = ++run, s = model.session(), u = luck((Math.random() * 1e9) | 0), e = document.createElement("em");
  $("t").replaceChildren(start, e);
  let r;
  for (const b of toBytes(start)) r = s.step(b);
  for (let i = 0; i < length && me === run; i++) {
    const p = softmax(r.logits), id = sample(r.logits, u());
    $("cand").innerHTML = p.map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([v, k]) => `<div class="bar ${k === id ? "on" : ""}"><b>${byteLabel(k).replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</b><i style="width:${v * 100}%"></i><span>${(v * 100).toFixed(0)} %</span></div>`).join("");
    e.textContent += byteText(id);
    r = s.step(id);
    if (!instant) await wait(delay);
  }
  return me === run;
}
async function demo() {
  $("mode").textContent = calm ? "Try it: choose a beginning." : "Demo loop, slowed down. Choose a beginning to take over.";
  while (await write(START[next++ % START.length], 160, calm ? 90 : 60, calm) && !calm) await wait(2500);
}
MiniGPT.load().then((m) => {
  model = m; origin(m);
  $("tries").replaceChildren(...START.map((s) => { const b = document.createElement("button"); b.textContent = s.replaceAll("\n", " ").trim() + " …"; b.className = "small"; b.onclick = async () => { clearTimeout(idle); $("mode").textContent = "Your turn. The demo returns after 20 seconds."; await write(s, 24, 110, calm); idle = setTimeout(demo, 20000); }; return b; }));
  demo();
}).catch((e) => ($("mode").textContent = e.message));
}
