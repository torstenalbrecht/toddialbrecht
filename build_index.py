"""Build torstenalbrecht.com index.html (style: Konsole hell) from a project list."""
import html, os, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "site/index.html"

# (slug, name, repo path, private?, website or None, description)
SECTIONS = [
  ("developer/ai-lab", "my own models and AI experiments", "#B85F00", [
    ("minecraft-llm-agent", "minecraft-llm-agent", "torstenalbrecht/ai-lab/minecraft-llm-agent", False, "https://torstenalbrecht.com/minecraft-llm-agent/",
     "A language model, Claude or a local one via Ollama, plays Minecraft through tool calling. Watch it in the browser or give it tasks in the chat."),
    ("quakebot", "quakebot", "torstenalbrecht/ai-lab/quakebot", False, "https://torstenalbrecht.com/quakebot/",
     "A bot that plays Quake 1 like a regular player, campaign or deathmatch against bots and humans. A language model plans the strategy, a fast reflex layer aims and dodges."),
    ("mini-llm", "mini·llm", "torstenalbrecht/ai-lab/mini-llm", False, "https://torstenalbrecht.com/mini-llm/",
     "A small GPT-style language model of my own: 858,880 parameters, 3.4 MB. With chat, an inspector that shows it computing, and training in the browser."),
    ("mini-llm-doom", "mini·llm doom", "torstenalbrecht/ai-lab/mini-llm-doom", False, "https://torstenalbrecht.com/mini-llm-doom/",
     "A variant of mini·llm that plays Doom and Doom II and learns as it goes. Its tokens are image tiles instead of letters: 638,092 parameters, 2.55 MB."),
    ("mini-llm-kiosk", "mini·llm kiosk", "torstenalbrecht/ai-lab/mini-llm-kiosk", False, "https://torstenalbrecht.com/mini-llm-kiosk/",
     "The public exhibition version of mini·llm: type the start of a sentence, the model continues it, and you see live how it picks every character."),
    ("mini-llm-surgery", "mini·llm surgery", "torstenalbrecht/ai-lab/mini-llm-surgery", False, "https://torstenalbrecht.com/mini-llm-surgery/",
     "Remove or amplify attention heads and neurons of mini·llm, see live what breaks, and retrain the model to watch other parts take over."),
  ]),
  ("developer/apps", "live and in progress", "#90286B", [
    ("ultracycling-app", "ultracycling.app", "torstenalbrecht/apps/ultracycling-app", True, "https://ultracycling.app",
     "Training coach, race planner and indoor trainer in one app: it turns a GPX route into a stage plan, a list of resupply gaps and a simulation with historical weather."),
    ("kudocards", "Kudo cards", "torstenalbrecht/apps/kudocards", False, "https://kudocardsfrom.me",
     "Web app for sending appreciation cards by email, with its own mail server and a captcha against spam."),
    ("rondle", "Rondle", "torstenalbrecht/apps/rondle", True, "https://rondle.app",
     "The daily cycling quiz: five questions a day on road, track and cyclocross, the same for everyone worldwide, in German and English."),
    ("aliasd", "aliasd", "privacy-and-activism/aliasd", False, None,
     "Self-hosted email alias service that replaces SimpleLogin and Stalwart: forward and reply through aliases, PGP per mailbox, passkeys, Bitwarden integration and, if you want, a complete mail server."),
  ]),
  ("developer/games", "games in the browser", "#5A1A43", [
    ("roter-september-game", "Escape from Red September", "torstenalbrecht/games/roter-september-game", True, "https://roter-september.de",
     "Cooperative crisis game: dwarves keep a damaged space station alive for 60 minutes until the rescue ship docks. Solo, with AI dwarves or online."),
  ]),
  ("activism", "monitoring, evidence capture and open data", "#90286B", [
    ("crisis-in-data", "Crisis in Data", "privacy-and-activism/crisis-in-data", False, "https://crisisindata.org",
     "Wars and humanitarian crises in numbers: Gaza, Sudan, DR Congo, Myanmar, Yemen, Ukraine and the climate crisis, charted from open data. In English."),
    ("custody", "Custody", "privacy-and-activism/custody", False, None,
     "Self-hosted evidence capture for public X posts: saves and cross-checks the responses of several independent sources, downloads media and stores everything as a SHA-256-hashed evidence package."),
    ("witch-monitor", "witch-monitor", "privacy-and-activism/witch-monitor", False, None,
     "Collects reports about people in Africa who are accused of witchcraft and attacked, displaced or killed because of it, groups them into incidents and sends a daily overview."),
  ]),
  ("misc", "tools for operations", "#6B6468", [
    ("seccheck", "seccheck", "toddialbrecht/seccheck", True, None,
     "Central security scans for GitLab repositories with Semgrep, Gitleaks and Trivy, per repository in the merge request and as an overall report."),
    ("scripts", "scripts", "toddialbrecht/scripts", False, None,
     "Small everyday helpers in Python and zsh."),
  ]),
]

def e(s): return html.escape(s, quote=True)

# Icons that exist as PNG instead of SVG
ICON_EXT = {"horde-and-order": "png"}

# Main projects: (slug, name, subtitle, category, colour, repo, private?, web, description)
PRIMARY = [
  ("kopfwetter", "Kopfwetter", "Mood diary", "developer/apps", "#90286B", "kopfwetter/kopfwetter", False, "https://kopfwetter.app",
   "Log mood, anxiety and drive in seconds and see how they develop over weeks. Everything is encrypted in the browser before it reaches the server, with two-factor login and multiple accounts. For web, iOS and Android, open source under AGPL-3.0."),
  ("horde-and-order", "Horde & Order", "Real-time strategy", "developer/games", "#5A1A43", "torstenalbrecht/games/horde-and-order", True, "https://hordeandorder.torstenalbrecht.com",
   "Real-time strategy in the style of Age of Empires II, with dark humour: as the Ash Lord you lead goblins, orcs, wolves and trolls against humans, dwarves and elves. Skirmish or endless mode, four ages, for Windows and macOS."),
  ("afd-monitor", "AfD Monitor", "afd-monitor.de", "activism", "#90286B", "privacy-and-activism/afd-monitor", False, "https://afd-monitor.de",
   "Documents the public communication of the German far-right party AfD, its branches and elected officials on social media, in parliaments and in local councils, with narrative detection and matching against independent fact checks."),
  ("cryptosync", "CryptoSync", "Bookmark sync", "activism", "#B85F00", "privacy-and-activism/cryptosync-app", False, "https://cryptosync.org",
   "End-to-end encrypted bookmark sync for Chrome, Edge, Brave, Firefox and Android. Data is encrypted on the device, the server only sees ciphertext. No account, no telemetry, runs on your own server. Maintained fork of xBrowserSync."),
]

def links_html(repo, private, web):
    out = []
    if web:
        out.append(f'<a class="lk" href="{e(web)}" target="_blank" rel="noopener"><span class="k">web</span><span class="v">{e(web.split("//",1)[1])}</span></a>')
    if private:
        out.append('<span class="lk priv"><span class="k">repo</span>private</span>')
    else:
        out.append(f'<a class="lk" href="https://gitlab.com/{e(repo)}" target="_blank" rel="noopener"><span class="k">repo</span><span class="v">{e(repo)}</span></a>')
    return "".join(out)

# Extra links for main projects: slug -> [(label, repo)]
EXTRA = {"kopfwetter": [("crypto", "kopfwetter/crypto")], "cryptosync": [("api", "privacy-and-activism/cryptosync-api")]}

def feature(slug, name, sub, cat, color, repo, private, web, desc):
    extra = "".join(f'<a class="lk" href="https://gitlab.com/{e(r)}" target="_blank" rel="noopener"><span class="k">{e(k)}</span><span class="v">{e(r)}</span></a>' for k, r in EXTRA.get(slug, []))
    return f'''      <article class="feat">
        <div class="cat" style="color: {color}">./{e(cat)}</div>
        <div class="head">
          <img class="ico big" src="icons/{slug}.{ICON_EXT.get(slug, 'svg')}" alt="" width="64" height="64">
          <div><h3>{e(name)}</h3><div class="sub">{e(sub)}</div></div>
        </div>
        <p>{e(desc)}</p>
        <div class="links">{links_html(repo, private, web)}{extra}</div>
      </article>'''

def card(slug, name, repo, private, web, desc, color):
    links = []
    if web:
        host = web.split("//", 1)[1]
        links.append(f'<a class="lk" href="{e(web)}" target="_blank" rel="noopener"><span class="k">web</span><span class="v">{e(host)}</span></a>')
    if private:
        links.append('<span class="lk priv"><span class="k">repo</span>private</span>')
    else:
        links.append(f'<a class="lk" href="https://gitlab.com/{e(repo)}" target="_blank" rel="noopener"><span class="k">repo</span><span class="v">{e(repo)}</span></a>')
    return f'''      <article class="card">
        <div class="head">
          <img class="ico" src="icons/{slug}.svg" alt="" width="44" height="44" loading="lazy">
          <div><h3>{e(name)}</h3><div class="path" style="color: {color}">{e(repo.split("/")[-1])}/</div></div>
        </div>
        <p>{e(desc)}</p>
        <div class="links">{"".join(links)}</div>
      </article>'''

sections_html = []
for path, comment, color, items in SECTIONS:
    anchor = path.replace("/", "-")
    cards = "\n".join(card(*it, color) for it in items)
    sections_html.append(f'''    <div class="block" id="{anchor}">
      <p class="cmd">$ ls ./{path} <span class="c"># {e(comment)}</span></p>
      <div class="grid">
{cards}
      </div>
    </div>''')

feat_html = "\n".join(feature(*f) for f in PRIMARY)
dev = "\n".join(sections_html[:3])
akt = sections_html[3]
sonst = sections_html[4]

PAGE = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Torsten Albrecht</title>
<meta name="description" content="Torsten Albrecht: developer, activist, agile coach and author. AI experiments, apps, games, open data and short stories.">
<link rel="icon" href="icons/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="fonts/fonts.css">
<style>
  :root{{--ink:#201A1E;--soft:#6B6468;--mid:#4A4447;--line:#E2DEE0;--dash:#D6D0D3;--mag:#90286B;--org:#F58301;--orgtxt:#B85F00;--paper:#FFFFFF;--tint:#F7F0F4;
    --mono:'IBM Plex Mono',ui-monospace,Menlo,monospace;--sans:'IBM Plex Sans',-apple-system,'Segoe UI',sans-serif;}}
  *{{box-sizing:border-box}}
  html{{scroll-behavior:smooth}}
  body{{margin:0;background:var(--paper);color:var(--ink);font-family:var(--mono);-webkit-font-smoothing:antialiased}}
  a{{color:var(--ink);text-decoration:none}}
  a:hover{{color:var(--mag)}}
  a:focus-visible{{outline:2px solid var(--mag);outline-offset:3px;border-radius:2px}}
  header{{display:flex;flex-wrap:wrap;gap:10px 24px;align-items:center;justify-content:space-between;padding:20px clamp(16px,5vw,56px);border-bottom:1px solid var(--line);font-size:14px}}
  header nav{{display:flex;flex-wrap:wrap;gap:6px 20px;color:var(--soft)}}
  header nav a{{color:var(--soft)}}
  main{{max-width:1120px;margin:0 auto;padding:0 clamp(16px,5vw,56px) 56px}}
  .hero{{padding:clamp(56px,10vw,96px) 0 clamp(48px,8vw,72px)}}
  .prompt{{margin:0 0 22px;font-size:15px;color:var(--soft)}}
  h1{{margin:0 0 24px;font-weight:500;font-size:clamp(34px,5.4vw,64px);line-height:1.1}}
  .cursor{{color:var(--org)}}
  .lede{{margin:0;max-width:680px;font-family:var(--sans);font-size:clamp(17px,1.6vw,19px);line-height:1.6;color:var(--mid)}}
  section{{padding:36px 0;border-top:1px solid var(--line)}}
  .cmd{{margin:0 0 16px;font-size:14px;color:var(--soft)}}
  .cmd .c{{color:#8A8287}}
  .block+.block{{margin-top:34px}}
  .grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:14px}}
  .card{{border:1px solid var(--line);border-radius:8px;padding:20px;display:flex;flex-direction:column;gap:12px}}
  .head{{display:flex;gap:14px;align-items:center}}
  .ico{{width:44px;height:44px;border-radius:10px;flex:none;object-fit:contain}}
  h3{{margin:0;font-size:18px;font-weight:500}}
  .path{{font-size:12px;margin-top:2px}}
  .card p{{margin:0;font-family:var(--sans);font-size:15px;line-height:1.55;color:var(--mid)}}
  .links{{margin-top:auto;display:flex;flex-wrap:wrap;gap:8px}}
  .lk{{display:inline-flex;gap:8px;align-items:baseline;font-size:12.5px;border:1px solid var(--line);border-radius:4px;padding:6px 10px;color:var(--ink);max-width:100%}}
  .lk .v{{min-width:0;overflow-wrap:anywhere}}
  a.lk:hover{{border-color:var(--mag);color:var(--mag)}}
  .lk .k{{color:var(--soft);flex:none}}
  .lk.priv{{color:var(--soft);border-style:dashed}}
  .primary{{border-top:2px solid var(--ink)}}
  .feats{{display:grid;grid-template-columns:1fr;gap:16px}}
  @media (min-width:760px){{.feats{{grid-template-columns:repeat(2,1fr)}}}}
  .feat{{border:1px solid var(--line);border-top:4px solid var(--org);border-radius:8px;padding:22px;display:flex;flex-direction:column;gap:14px;background:#FFFCF8}}
  .feat:nth-child(2){{border-top-color:var(--mag)}}
  .feat:nth-child(3){{border-top-color:#5A1A43}}
  .feat:nth-child(4){{border-top-color:#B85F00}}
  .feat .cat{{font-size:12.5px}}
  .feat h3{{font-size:22px}}
  .feat .sub{{font-size:12.5px;color:var(--soft);margin-top:2px}}
  .feat p{{margin:0;font-family:var(--sans);font-size:15.5px;line-height:1.6;color:var(--mid)}}
  .ico.big{{width:64px;height:64px;border-radius:14px}}
  .two{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:36px}}
  .note{{margin:0;font-family:var(--sans);font-size:16px;line-height:1.6;color:var(--mid)}}
  .todo{{color:var(--orgtxt)}}
  .file{{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px dashed var(--dash)}}
  .file span:last-child{{color:var(--soft)}}
  .go{{display:inline-block;margin-top:14px;font-weight:500;color:var(--mag)}}
  footer{{border-top:1px solid var(--line);padding:24px clamp(16px,5vw,56px);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px;font-size:13px;color:var(--soft)}}
  footer a{{color:var(--soft)}}
  footer a.stance{{color:var(--ink);font-weight:500;font-size:15px;text-decoration:underline;text-decoration-color:var(--org);text-decoration-thickness:2px;text-underline-offset:4px}}
  @media (prefers-reduced-motion:no-preference){{.cursor{{animation:blink 1.1s steps(1) infinite}}@keyframes blink{{50%{{opacity:0}}}}}}
.file.tool img{{vertical-align:-3px;margin-right:8px;border-radius:4px}}
.note.small{{font-size:14px;margin-top:8px}}
</style>
</head>
<body>

<header>
  <a href="./"><span style="color: var(--orgtxt)">~</span>/torstenalbrecht.com</a>
  <nav aria-label="Sections">
    <a href="#main-projects">./main-projects</a><a href="#developer">./developer</a><a href="#activism">./activism</a><a href="#agile-coach">./agile-coach</a><a href="#author">./author</a><a href="https://blog.torstenalbrecht.com" target="_blank" rel="noopener">./blog</a>
  </nav>
</header>

<main>
  <div class="hero">
    <p class="prompt"><span style="color: var(--mag)">torsten@hannover</span>:<span style="color: var(--orgtxt)">~</span>$ whoami</p>
    <h1>Torsten Albrecht<span class="cursor" aria-hidden="true">_</span></h1>
    <p class="lede">Developer, activist, agile coach and author. I build AI experiments, apps and games, make crises visible in data and write short stories.</p>
  </div>

  <section id="main-projects" class="primary">
    <p class="cmd">$ ls -l ./main-projects <span class="c"># what I am mostly working on right now</span></p>
    <div class="feats">
{feat_html}
    </div>
  </section>

  <section id="developer">
{dev}
  </section>

  <section>
{akt}
  </section>

  <section>
{sonst}
  </section>

  <section class="two">
    <div id="agile-coach">
      <p class="cmd">$ cat ./agile-coach/README</p>
      <p class="note">Guiding teams and leaders on the way to self-organised work: Scrum, Kanban, Management 3.0.</p>
      <a class="file tool" href="https://gitlab.com/torstenalbrecht/agile/workshop-generator" target="_blank" rel="noopener"><span><img src="icons/workshop-generator.svg" alt="" width="18" height="18">workshop-generator/</span><span>tool</span></a>
      <p class="note small">Agendas for retros, kickoffs, story mapping, PI planning and more: pick a format, duration and group, and you get a schedule with methods, sketches and a list of materials. Runs entirely in the browser.</p>
      <p class="note"><span class="todo" style="font-family: var(--mono)">// more topics to follow</span></p>
    </div>
    <div id="author">
      <p class="cmd">$ ls ./author <span class="c"># short stories, in German</span></p>
      <a class="file" href="geschichten/drei-wochen.html" target="_blank" rel="noopener"><span>drei-wochen.txt</span><span>Spy fiction · 19 min</span></a>
      <a class="file" href="geschichten/der-strahlkoenig.html" target="_blank" rel="noopener"><span>der-strahlkoenig.txt</span><span>Horror · 8 min</span></a>
    </div>
  </section>

  <section id="blog">
    <p class="cmd">$ cd ./blog <span class="c"># blog.torstenalbrecht.com</span></p>
    <p class="note">Writing on politics, humanitarian crises and everything else that does not fit into a repository. Posts are in German.</p>
    <a class="go" href="https://blog.torstenalbrecht.com" target="_blank" rel="noopener">cd blog.torstenalbrecht.com →</a>
  </section>
</main>

<footer>
  <a href="mailto:kontakt@torstenalbrecht.com">kontakt@torstenalbrecht.com</a>
  <a class="stance" href="https://youtu.be/dDB-LVYLoXU?t=1285" target="_blank" rel="noopener">Firmly against Nazis.</a>
  <span><a href="impressum.html" target="_blank" rel="noopener">legal notice</a> · <a href="datenschutz.html" target="_blank" rel="noopener">privacy</a></span>
</footer>

</body>
</html>
'''
os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)
open(OUT, "w", encoding="utf-8").write(PAGE)
print("written", OUT, len(PAGE))

