"use strict";
const $ = (id) => document.getElementById(id);
/* build an element; text always goes in as text, never as markup */
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== "style" ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
{
const WORDS = "amber basil cedar cobalt dune ember fern fjord harbor indigo juniper kestrel lagoon maple mosaic nectar opal pebble quartz raven saffron thistle umber velvet willow zephyr".split(" ");
const rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n, CH = "abcdefghijkmnpqrstuvwxyz23456789";
const YOU = "alex@mailbox.example", REPLY = "example.com";
let alias, ra, mode = "forward";
const fresh = () => { const a = rnd(WORDS.length), b = (a + 1 + rnd(WORDS.length - 1)) % WORDS.length; alias = `${WORDS[a]}.${WORDS[b]}${100 + rnd(900)}@alias.example.com`; ra = `ra+${Array.from({ length: 16 }, () => CH[rnd(CH.length)]).join("")}@${REPLY}`; };
const line = (k, v, how) => h("div", {}, h("span", {}, `${k}: `), how ? h(how, {}, v) : v);
function draw() {
  const site = $("site").value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[^a-z0-9.-]/g, "") || "shop.example", from = `news@${site}`, off = $("off").checked;
  document.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.m === mode));
  $("alias").textContent = `Alias for ${site}: ${alias}`;
  let ok = true, text, a, b;
  if (mode === "forward") {
    a = [h("b", {}, "What the sender writes"), line("From", `${site} <${from}>`), line("To", alias), line("Reply-To", `help@${site}`), line("Subject", "Your order")];
    b = [h("b", {}, "What arrives in your mailbox"), line("From", `"${site} - news at ${site}" <${ra}>`, "mark"), line("To", alias), line("Reply-To", "a second reverse alias", "mark"), line("Subject", "Your order")];
    ok = !off; text = ok ? "Accepted. The sender never sees your real address." : "Rejected at the door. The sender’s server is told that the address does not exist.";
  } else {
    const forged = mode === "forged";
    a = [h("b", {}, forged ? "What the forger sends" : "What you write"), line("From", YOU), line("To", ra), line("Subject", "Re: Your order"), forged ? line("DKIM", "missing or from another domain") : line("Received", "from alex-laptop [203.0.113.7]"), forged ? null : line("Message-ID", "<8f3@mailbox.example>")];
    b = [h("b", {}, `What ${site} receives`), line("From", alias, "mark"), line("To", from, "mark"), line("Subject", "Re: Your order"), line("Received", "from alex-laptop [203.0.113.7]", "del"), line("Message-ID", "<c71@alias.example.com>", "mark")];
    ok = !forged; text = forged ? "Dropped and logged. The answer to the forger looks normal, so it gives nothing away." : "Delivered as the alias. IP address, provider and your real address are gone.";
    if (off && !forged) text = "Delivered all the same. A switched-off alias no longer receives mail, but you can still reply to earlier senders.";
  }
  $("in").replaceChildren(...a.filter(Boolean));
  $("out").replaceChildren(...(ok ? b : [h("b", {}, mode === "forward" ? "What arrives in your mailbox" : `What ${site} receives`), h("div", {}, "Nothing.")]));
  $("gate").classList.toggle("no", !ok); $("verdict").textContent = text;
}
document.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { mode = b.dataset.m; draw(); }));
$("site").oninput = draw; $("off").onchange = draw; $("new").onclick = () => { fresh(); draw(); };
fresh(); draw();
}
