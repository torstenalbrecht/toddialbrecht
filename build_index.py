"""Build torstenalbrecht.com index.html (style: Konsole hell) from a project list."""
import html, os, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "site/index.html"

# (slug, name, repo path, private?, website or None, description)
SECTIONS = [
  ("activism", "monitoring, evidence and privacy", "#90286B", [
    ("custody", "Custody", "privacy-and-activism/custody", False, "custody/",
     "Self-hosted evidence capture for public posts on X: secures the answers of several independent sources, compares them, saves pictures and videos and seals everything in a SHA-256 evidence package."),
    ("assay", "Assay", "privacy-and-activism/assay", False, "assay/",
     "Check a picture or video step by step and keep a record of every step: metadata, frames, reverse image search, shadows. Shows findings and says what they do not prove. A companion to Crisis in Data and Custody."),
    ("witch-monitor", "witch-monitor", "privacy-and-activism/witch-monitor", False, "witch-monitor/",
     "Collects reports about people in Africa who are accused of witchcraft and therefore attacked, driven out or killed, merges them into incidents and sends a daily digest."),
    ("cryptosync", "CryptoSync", "privacy-and-activism/cryptosync-app", False, "https://cryptosync.org",
     "End-to-end encrypted bookmark sync for Chrome, Edge, Brave, Firefox and Android. The server only ever sees ciphertext. No account, no telemetry. A maintained fork of xBrowserSync."),
    ("aliasd", "aliasd", "privacy-and-activism/aliasd", False, "aliasd/",
     "Self-hosted email alias service that replaces SimpleLogin and Stalwart: forwarding and replies through aliases, PGP per mailbox, passkeys, Bitwarden support and, if you want, a complete mail server."),
  ]),
  ("security", "information security", "#5A1A43", [
    ("isms", "isms", "torstenalbrecht/security/isms", False, "isms/",
     "A worked example of an ISMS to ISO/IEC 27001:2022, with scripts that check part of the rules technically: from risk to control, policy, test case and management decision."),
    ("seccheck-template", "seccheck-template", "torstenalbrecht/security/seccheck-template", False, None,
     "GitLab CI template that scans public projects with Semgrep, Gitleaks and Trivy without publishing the reports. Added with a single include."),
    ("seccheck", "seccheck", "torstenalbrecht/security/seccheck", True, None,
     "Central security scans for all my GitLab repositories, per repository in the merge request and as an overall report."),
  ]),
  ("ai-lab", "my own models and AI experiments", "#B85F00", [
    ("mini-llm", "mini·llm", "torstenalbrecht/ai-lab/mini-llm", False, "mini-llm/",
     "My own small language model built like GPT: 858,880 parameters, 3.4 MB. With a chat, an inspector to watch it compute, and training in the browser."),
    ("mini-llm-surgery", "mini·llm surgery", "torstenalbrecht/ai-lab/mini-llm-surgery", False, "mini-llm-surgery/",
     "Remove or amplify single attention heads and neurons of mini·llm and see at once what breaks. The healthy and the operated model continue side by side, and then the patient can heal."),
    ("mini-llm-doom", "mini·llm doom", "torstenalbrecht/ai-lab/mini-llm-doom", False, "mini-llm-doom/",
     "A variant of mini·llm that plays Doom and Doom II and learns while it plays. Its tokens are image patches instead of letters: 638,092 parameters, 2.55 MB."),
    ("mini-llm-kiosk", "mini·llm kiosk", "torstenalbrecht/ai-lab/mini-llm-kiosk", False, "mini-llm-kiosk/",
     "The public exhibition version of mini·llm: type the start of a sentence, the model continues, and next to it you watch live how it picks every character."),
    ("minecraft-llm-agent", "minecraft-llm-agent", "torstenalbrecht/ai-lab/minecraft-llm-agent", False, "minecraft-llm-agent/",
     "A language model, Claude or a local one through Ollama, plays Minecraft by tool calling. Watch it in the browser or give it tasks in the chat."),
    ("quakebot", "quakebot", "torstenalbrecht/ai-lab/quakebot", False, "quakebot/",
     "A bot that plays Quake 1 like a normal player, campaign or deathmatch against bots and humans. A language model plans the strategy, a fast reflex layer aims and dodges."),
    ("werewolf-arena", "Werewolf Arena", "torstenalbrecht/ai-lab/werewolf-arena", False, "werewolf-arena/",
     "Several language models play the party game Werewolf against each other. Read what they say, what they only think, and who is lying. Every seat can have a different model."),
    ("tentacle-agent", "Tentacle Agent", "torstenalbrecht/ai-lab/tentacle-agent", False, "tentacle-agent/",
     "A language model plays adventure games, from a bewitched dwarf mine to Zork. Watch its thoughts, goals and notebook, or play the mine yourself in the browser."),
    ("30-days-ai", "30 Days of AI", "torstenalbrecht/ai-lab/30-days-ai", False, None,
     "Program an AI from scratch in 30 days, from the first neuron to your own mini GPT. One blog post and one Jupyter notebook per day, no prior knowledge needed. In German."),
  ]),
  ("games", "games", "#5A1A43", [
    ("horde-and-order", "Horde & Order", "torstenalbrecht/games/horde-and-order", True, "https://hordeandorder.torstenalbrecht.com",
     "Real-time strategy in the style of Age of Empires II, with dark humour: as the Ash Prince you lead goblins, orcs, wolves and trolls against humans, dwarves and elves. For Windows and macOS."),
    ("roter-september-game", "Escape from Red September", "torstenalbrecht/games/roter-september-game", True, "https://roter-september.de",
     "Cooperative crisis game: dwarves keep a damaged space station alive for 60 minutes until the rescue ship docks. Solo, with AI dwarves or online."),
    ("worldagainstvirus", "The World Against the Virus", "torstenalbrecht/games/worldagainstvirus", True, "worldagainstvirus/",
     "Browser strategy game: lead the global response to a pandemic. Isolate the sick, test, quarantine regions, close borders, fund vaccine research and share doses fairly between 16 world regions."),
    ("achtwerder", "Achtwerder Against the Virus", "torstenalbrecht/games/achtwerder", False, "achtwerder/",
     "Browser strategy game: run the crisis team of a town on eight islands and contain a virus with isolation, testing, quarantine and vaccination campaigns."),
  ]),
  ("misc", "apps and tools", "#6B6468", [
    ("ultracycling-app", "ultracycling.app", "torstenalbrecht/apps/ultracycling-app", True, "https://ultracycling.app",
     "Training coach, race planner and indoor trainer in one app: a GPX route becomes a stage plan, supply gaps and a simulation with historical weather."),
    ("rondle", "Rondle", "torstenalbrecht/apps/rondle", True, "https://rondle.app",
     "The daily cycling quiz: five questions every day on road, track and cyclocross, the same worldwide, in English and German."),
    ("twofold", "Twofold", "torstenalbrecht/apps/twofold", False, "twofold/",
     "Mastodon and Bluesky in one desktop window: write once, post to either network or both, with pictures and alt text. Built in Rust, for macOS."),
    ("groove", "Groove", "torstenalbrecht/apps/groove", False, "groove/",
     "A lean Spotify player for the desktop, written in Rust: music from Spotify and your own files, playlists and local listening statistics. No podcasts, no recommendations."),
    ("kudocards", "Kudo Cards", "torstenalbrecht/apps/kudocards", False, "https://kudocardsfrom.me",
     "Web app for sending appreciation cards by email, with its own mail server and a captcha against spam."),
    ("scripts", "scripts", "toddialbrecht/scripts", False, None,
     "Small everyday helpers in Python and zsh."),
  ]),
]

def e(s): return html.escape(s, quote=True)

# Icons, die als PNG statt SVG vorliegen
ICON_EXT = {"horde-and-order": "png"}

# Hauptprojekte: (slug, name, untertitel, kategorie, farbe, repo, privat?, web, beschreibung)
PRIMARY = [
  ("afd-monitor", "AfD-Monitor", "afd-monitor.de", "activism", "#F58301", "privacy-and-activism/afd-monitor", False, "https://afd-monitor.de",
   "Documents the public communication of the far-right AfD, its branches and office holders on social media, in parliaments and in local councils, with narrative detection and cross-checks against independent fact checks."),
  ("crisis-in-data", "Crisis in Data", "crisisindata.org", "activism", "#90286B", "privacy-and-activism/crisis-in-data", False, "https://crisisindata.org",
   "Wars and humanitarian crises in numbers: Gaza, Sudan, DR Congo, Myanmar, Yemen, Ukraine and the climate crisis, as charts from open data, with a source for every figure. In English and German."),
  ("kopfwetter", "Kopfwetter", "mood diary", "apps", "#5A1A43", "kopfwetter/kopfwetter", False, "https://kopfwetter.app",
   "Record mood, anxiety and energy in seconds and see how they change over weeks. Everything is encrypted in the browser before it reaches the server, with two-factor login and multiple accounts. For web, iOS and Android, open source under AGPL-3.0."),
]

def links_html(repo, private, web):
    out = []
    if web:
        shown = web.split("//",1)[1] if "//" in web else "torstenalbrecht.com/" + web.rstrip("/")
        out.append(f'<a class="lk" href="{e(web)}" target="_blank" rel="noopener"><span class="k">web</span><span class="v">{e(shown)}</span></a>')
    if private:
        out.append('<span class="lk priv"><span class="k">repo</span>private</span>')
    else:
        out.append(f'<a class="lk" href="https://gitlab.com/{e(repo)}" target="_blank" rel="noopener"><span class="k">repo</span><span class="v">{e(repo)}</span></a>')
    return "".join(out)

# Zusätzliche Links bei Hauptprojekten: slug -> [(label, repo)]
EXTRA = {"kopfwetter": [("crypto", "kopfwetter/crypto")], "cryptosync": [("api", "privacy-and-activism/cryptosync-api")]}

def feature(slug, name, sub, cat, color, repo, private, web, desc):
    extra = "".join(f'<a class="lk" href="https://gitlab.com/{e(r)}" target="_blank" rel="noopener"><span class="k">{e(k)}</span><span class="v">{e(r)}</span></a>' for k, r in EXTRA.get(slug, []))
    return f'''      <article class="feat">
        <div class="cat" style="color: {color}">./{e(cat)}</div>
        <div class="head">
          <div><h3>{e(name)}</h3><div class="sub">{e(sub)}</div></div>
        </div>
        <p>{e(desc)}</p>
        <div class="links">{links_html(repo, private, web)}{extra}</div>
      </article>'''

def card(slug, name, repo, private, web, desc, color):
    links = []
    if web:
        host = web.split("//", 1)[1] if "//" in web else "torstenalbrecht.com/" + web.rstrip("/")
        links.append(f'<a class="lk" href="{e(web)}" target="_blank" rel="noopener"><span class="k">web</span><span class="v">{e(host)}</span></a>')
    if private:
        links.append('<span class="lk priv"><span class="k">repo</span>private</span>')
    else:
        links.append(f'<a class="lk" href="https://gitlab.com/{e(repo)}" target="_blank" rel="noopener"><span class="k">repo</span><span class="v">{e(repo)}</span></a>')
    return f'''      <article class="card">
        <div class="head">
          <div><h3>{e(name)}</h3><div class="path" style="color: {color}">{e(repo.split("/")[-1])}/</div></div>
        </div>
        <p>{e(desc)}</p>
        <div class="links">{"".join(links)}{"".join(f'<a class="lk" href="https://gitlab.com/{e(r)}" target="_blank" rel="noopener"><span class="k">{e(k)}</span><span class="v">{e(r)}</span></a>' for k, r in EXTRA.get(slug, []))}</div>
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
blocks = "\n  </section>\n\n  <section>\n".join(sections_html)

PAGE = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Torsten Albrecht</title>
<meta name="description" content="Torsten Albrecht: developer, activist and writer. Monitoring, privacy and security tools, AI experiments, games and short stories.">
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

  /* Variante C */
  .card,.feat{{border:0;border-radius:0;background:none;padding:0 0 0 22px;border-left:3px solid var(--line);gap:10px}}
  .feat{{border-left:4px solid var(--org);padding:4px 0 4px 26px}}
  .feat:nth-child(2){{border-left-color:var(--mag)}}
  .feat:nth-child(3){{border-left-color:#5A1A43}}
  .card:hover{{border-left-color:var(--mag)}}
  main{{counter-reset:proj}}
  .card,.feat{{counter-increment:proj}}
  .card h3::before,.feat h3::before{{content:counter(proj,decimal-leading-zero);display:block;font-size:12px;font-weight:400;color:var(--orgtxt);margin-bottom:6px}}
  .feat h3{{font-size:28px}}
  .grid{{row-gap:34px;column-gap:40px}}
  .feats{{row-gap:38px;column-gap:40px}}
  @media (min-width:900px){{.feats{{grid-template-columns:repeat(3,1fr)}}}}
  .feat .cat{{order:9;font-size:12px}}
  .lk{{border:0;padding:0 14px 0 0;border-radius:0}}
  .lk .v{{text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}}
  .lk.priv{{color:var(--soft)}}
</style>
</head>
<body>

<header>
  <a href="./"><span style="color: var(--orgtxt)">~</span>/torstenalbrecht.com</a>
  <nav aria-label="Sections">
    <a href="#featured">./featured</a><a href="#activism">./activism</a><a href="#security">./security</a><a href="#ai-lab">./ai-lab</a><a href="#games">./games</a><a href="#misc">./misc</a><a href="#writing">./writing</a><a href="https://blog.torstenalbrecht.com" target="_blank" rel="noopener">./blog</a>
  </nav>
</header>

<main>
  <div class="hero">
    <p class="prompt"><span style="color: var(--mag)">torsten@hannover</span>:<span style="color: var(--orgtxt)">~</span>$ whoami</p>
    <h1>Torsten Albrecht<span class="cursor" aria-hidden="true">_</span></h1>
    <p class="lede">Developer, activist and writer. I make crises and hate visible in data, build tools for privacy and security, AI experiments and games, and write short stories.</p>
  </div>

  <section id="featured" class="primary">
    <p class="cmd">$ ls -l ./featured <span class="c"># what I am mainly working on</span></p>
    <div class="feats">
{feat_html}
    </div>
  </section>

  <section>
{blocks}
  </section>

  <section class="two">
    <div id="writing">
      <p class="cmd">$ ls ./writing <span class="c"># short stories, in German</span></p>
      <a class="file" href="geschichten/drei-wochen.html" target="_blank" rel="noopener"><span>drei-wochen.txt</span><span>spy story · 19 min</span></a>
      <a class="file" href="geschichten/der-strahlkoenig.html" target="_blank" rel="noopener"><span>der-strahlkoenig.txt</span><span>horror · 8 min</span></a>
    </div>
  </section>

  <section id="blog">
    <p class="cmd">$ cd ./blog <span class="c"># blog.torstenalbrecht.com</span></p>
    <p class="note">Writing on politics, humanitarian crises and everything else that does not fit in a repository. Mostly in German.</p>
    <a class="go" href="https://blog.torstenalbrecht.com" target="_blank" rel="noopener">cd blog.torstenalbrecht.com →</a>
  </section>
</main>

<footer>
  <a href="mailto:kontakt@torstenalbrecht.com">kontakt@torstenalbrecht.com</a>
  <a class="stance" href="https://youtu.be/dDB-LVYLoXU?t=1285" target="_blank" rel="noopener">Ganz klar gegen Nazis.</a>
  <span><a href="impressum.html" target="_blank" rel="noopener">legal notice</a> · <a href="datenschutz.html" target="_blank" rel="noopener">privacy</a></span>
</footer>

</body>
</html>
'''
os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)
open(OUT, "w", encoding="utf-8").write(PAGE)
print("written", OUT, len(PAGE))
