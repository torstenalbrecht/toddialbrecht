const origin = (m) => document.querySelectorAll(".origin").forEach((e) => (e.textContent = m.info.note === "comparison run"
  ? "Preview: these weights come from a separate training run with the same architecture and text."
  : `Weights: base.pt from the repository${m.info.steps ? `, ${m.info.steps.toLocaleString("en")} training steps` : ""}, rounded to 8 bits.`));
{
const $ = (i) => document.getElementById(i), REC = [{"step": 0, "loss": 5.574, "text": "��\u001a7\u0001\n���U6�w���4P\t�N��쉿��I��L��9K�梤��1H��ET�2��\u0005\u0000�����%�\u0004Ӎ̯%}��\u0010;A;�ǱV\u0019���\u0019p�ϲ'\u0007�����I\u0003��#<��u6�\u0002Jmd�~\u001ao�΁L���5���[y�h�e�~b�w�q�]��\u0006����t��?�\u0012�OK\u0017⋄eL\u001e�\u001dH��Z\u0002���he��zA�o\u0012=Rj�h�(a��\u0012��x��\u0000�\r��D}\u0006uǻ�qG橨�\\|�"}, {"step": 25, "loss": 3.726, "text": "in L\u0005\n��m�\\.�dkut, \u0010eClh�ito�9��G{�;+��mo�� a�tH?� �u\n\u0000ot�h� y\nxevs mll \\K �usI r�r imws \u000bnsuy�5\nt� \\ŬaEk\bSe`rg inwidotiRnmucgtetc�ease�ZyMho\nmurednoEo maa �ggd! p au�P\u0006�u�behng7�sd `Aenbr fr� ntenw\u0002w\u0019lwJe\neutneA�not\\e�"}, {"step": 50, "loss": 2.724, "text": "OO:\n\n\n�urulatheot.\n\nNFanthiss wolowamlplitof wimeveou \nRYoroas\nUNfhOLNO\nAGCuse arth, nor 8elout.\nT� doun p f?\nThELOUNHene s, hendUIundchonr, s rird s,\nS nam;Mand ap,\nTs  �hle ore win e ir s hey os pr\nT, t,  mis;\nAthepe y"}, {"step": 100, "loss": 2.52, "text": "I al ayort dorerila nd nthist wndet hithert hot huder  sourm t this med f esis arth lisig sgouth ts fron o he s anere she s therathord mrde.\nI potheng, ar h the g o hith yer, ore win f llen hiwarlell t oule lllle ureomet"}, {"step": 200, "loss": 2.461, "text": "Sh, CEyout bund.\n\nCARDVIUS:\nWestert dithert doul y th 'souro, I'ssighecal bushe owie, th arenoul ts esthar\nFonge irnd sir orme, is wine: hind arllkeee s me athe f o foun\nthond or win d is!\n\nFowarleer\nTarman kiseamsengant"}, {"step": 400, "loss": 2.255, "text": "O, ca your cond, be meint, runoully groooth fot hullia ses,\nAs this mee eaith h our lis baroust Spuldst.\n\n\n\nKING NG PEORICIINE:\nI itand whind I the ring mbe the garames Inoun ooodre af irehargwarrd: 's or l kise,\nWhis kn"}, {"step": 700, "loss": 1.89, "text": "Me f Ise: have the and our sucking?\n\nQUEEN MARGARW:\nTa thy think the on heave hast and that tom!\nLords, and me pake of the not think.\n\nKING RICHARD III:\nMan up me seept Gunt:\nNot with heard love then\nWat, make sing the w"}, {"step": 1000, "loss": 1.729, "text": "No factory from the likelow's to to his now\nIs fexers 'two the ship of a gave.\n\nMON:\nMy fatherefery for ever:\nThat the sing the him; but my longer, or the fault genness Lurthen,\nBy land sir, sweet rease the know hoped my"}, {"step": 1500, "loss": 1.601, "text": "O, backs! Richard hath not such his from to his full.\n\nMERCUTIO:\nThe might you art be than this any eyes oath,\nI is not sennot the will untime streasons noner.\n\nDUKE VINCENTIO:\nNow, and the her one talk the king his repu"}, {"step": 2000, "loss": 1.55, "text": "No e'er, your love and not stay.\n\nTRANIO:\nWe works to Are on the speak!\n\nDUKE VINCENTIO:\nAnd us I was you, both a more soldiers.\n\nHORTENSIO:\nSay, like the father body! Say, good from good party\nTo quard; and the from mes"}];
let model, log = [], run = 0, sel = 0;
const draw = () => {
  $("out").replaceChildren(...log.map((t, i) => {
    const s = document.createElement("span");
    s.textContent = byteText(t.id);
    if (!t.probs) s.className = "p";
    else { s.style.opacity = 0.45 + 0.55 * Math.sqrt(t.probs[t.id]); s.onclick = () => { sel = i; draw(); why(); }; if (i === sel) s.className = "sel"; }
    return s;
  }));
};
const why = () => {
  const t = log[sel];
  if (!t?.probs) return;
  $("why").hidden = false;
  $("whyh").textContent = `Candidates for “${byteLabel(t.id)}”`;
  const top = t.probs.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]).slice(0, 7);
  $("bars").innerHTML = top.map(([p, i]) => `<div class="bar ${i === t.id ? "on" : ""}"><b>${byteLabel(i).replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</b><i style="width:${p * 100}%"></i><span>${(p * 100).toFixed(0)} %</span></div>`).join("");
  const [l, h] = $("head").value.split(".").map(Number), a = t.attn[l][h], from = Math.max(0, sel - 40), max = Math.max(...a.slice(from));
  $("look").replaceChildren(...log.slice(from, sel).map((x, i) => { const s = document.createElement("span"); s.textContent = byteLabel(x.id); s.style.background = `color-mix(in srgb, var(--accent) ${Math.round((a[from + i] / max) * 100)}%, transparent)`; if (a[from + i] / max > 0.5) s.style.color = "var(--onaccent)"; return s; }));
};
async function write() {
  const me = ++run, s = model.session(), u = luck(Date.now() | 0), temperature = +$("temp").value;
  const ids = toBytes($("prompt").value || "\n").slice(0, 100);
  log = ids.map((id) => ({ id }));
  let r;
  for (const id of ids) r = s.step(id);
  for (let i = 0; i < 150 && me === run; i++) {
    const id = sample(r.logits, u(), { temperature });
    log.push({ id, probs: softmax(r.logits), attn: r.attn });
    sel = log.length - 1;
    r = s.step(id);
    if (i % 2) { draw(); why(); await new Promise((f) => setTimeout(f, 24)); }
  }
  if (me === run) { draw(); why(); }
}
$("temp").oninput = () => ($("tempv").textContent = (+$("temp").value).toFixed(1));
$("write").onclick = write; $("head").onchange = why;
MiniGPT.load().then((m) => {
  model = m;
  $("head").innerHTML = Array.from({ length: m.cfg.n_layer }, (_, l) => Array.from({ length: m.cfg.n_head }, (_, h) => `<option value="${l}.${h}">Layer ${l}, head ${h}</option>`).join("")).join("");
  $("write").disabled = false; $("write").textContent = "Continue";
  origin(m); write();
}).catch((e) => { $("write").textContent = "Not available"; $("out").textContent = e.message; });
const show = (i) => {
  $("recstep").textContent = `After ${REC[i].step.toLocaleString("en")} steps: loss ${REC[i].loss.toFixed(2)}`;
  $("rectext").textContent = [...REC[i].text].map((c) => (c === "\n" || (c >= " " && c <= "~") ? c : "·")).join("");
  [...$("loss").children].forEach((b, k) => { b.className = k === i ? "on" : ""; b.setAttribute("aria-pressed", k === i); });
};
REC.forEach((r, i) => {
  const b = document.createElement("button"), t = document.createElement("span");
  b.style.height = `${(r.loss / 5.6) * 100}%`; b.setAttribute("aria-label", `Step ${r.step}, loss ${r.loss}`); b.onclick = () => show(i);
  t.textContent = r.step; $("loss").append(b); $("ticks").append(t);
});
show(REC.length - 1);
}
