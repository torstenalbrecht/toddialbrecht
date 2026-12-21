"""Build torstenalbrecht.com index.html (style: Konsole hell) from a project list."""
import html, os, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "site/index.html"

# (slug, name, repo path, private?, website or None, description)
SECTIONS = [
  ("entwickler/ai-lab", "Eigene Modelle und KI-Experimente", "#B85F00", [
    ("minecraft-llm-agent", "minecraft-llm-agent", "torstenalbrecht/ai-lab/minecraft-llm-agent", False, None,
     "Ein Sprachmodell, Claude oder lokal über Ollama, spielt Minecraft per Tool-Calling. Man schaut im Browser zu oder gibt ihm im Chat Aufträge."),
    ("quakebot", "quakebot", "torstenalbrecht/ai-lab/quakebot", False, None,
     "Ein Bot, der Quake 1 wie ein normaler Spieler spielt, Kampagne oder Deathmatch gegen Bots und Menschen. Ein Sprachmodell plant die Strategie, eine schnelle Reflexschicht zielt und weicht aus."),
    ("mini-llm", "mini·llm", "torstenalbrecht/ai-lab/mini-llm", False, None,
     "Ein eigenes kleines Sprachmodell in GPT-Bauweise: 858.880 Parameter, 3,4 MB. Mit Chat, einem Inspector zum Zusehen beim Rechnen und Training im Browser."),
    ("mini-llm-doom", "mini·llm doom", "torstenalbrecht/ai-lab/mini-llm-doom", False, None,
     "Eine Variante der mini·llm, die Doom und Doom II spielt und dabei lernt. Die Tokens sind Bildausschnitte statt Buchstaben: 638.092 Parameter, 2,55 MB."),
    ("mini-llm-kiosk", "mini·llm kiosk", "torstenalbrecht/ai-lab/mini-llm-kiosk", False, None,
     "Die öffentliche Ausstellungsversion der mini·llm: Satzanfang eingeben, das Modell schreibt weiter, und daneben sieht man live, wie es jedes Zeichen auswählt."),
  ]),
  ("entwickler/apps", "Im Einsatz und in Arbeit", "#90286B", [
    ("ultracycling-app", "ultracycling.app", "torstenalbrecht/apps/ultracycling-app", True, "https://ultracycling.app",
     "Trainings-Coach, Rennplaner und Indoor-Trainer in einer App: aus der GPX-Strecke werden Etappenplan, Versorgungslücken und eine Simulation mit historischem Wetter."),
    ("kudocards", "Kudo-Karten", "torstenalbrecht/apps/kudocards", False, "https://kudocardsfrom.me",
     "Web-App zum Versenden von Anerkennungskarten per E-Mail, mit eigenem Mailserver und Captcha gegen Spam."),
    ("rondle", "Rondle", "torstenalbrecht/apps/rondle", True, "https://rondle.app",
     "Das tägliche Radsport-Rätsel: jeden Tag fünf Fragen aus Straße, Bahn und Cyclocross, weltweit dieselben, auf Deutsch und Englisch."),
    ("aliasd", "aliasd", "privacy-and-activism/aliasd", False, None,
     "Selbst gehosteter E-Mail-Alias-Dienst als Ersatz für SimpleLogin und Stalwart: Weiterleiten und Antworten über Aliase, PGP pro Postfach, Passkeys, Bitwarden-Anbindung und auf Wunsch ein kompletter Mailserver."),
  ]),
  ("entwickler/games", "Spiele im Browser", "#5A1A43", [
    ("roter-september-game", "Flucht von Roter September", "torstenalbrecht/games/roter-september-game", True, "https://roter-september.de",
     "Kooperatives Krisenspiel: Zwerge halten eine havarierte Raumstation 60 Minuten am Leben, bis die Rettung andockt. Solo, mit KI-Zwergen oder online."),
  ]),
  ("aktivismus", "Monitoring, Beweissicherung und offene Daten", "#90286B", [
    ("crisis-in-data", "Crisis in Data", "privacy-and-activism/crisis-in-data", False, "https://crisisindata.org",
     "Kriege und humanitäre Krisen in Zahlen: Gaza, Sudan, DR Kongo, Myanmar, Jemen, Ukraine und die Klimakrise, als Diagramme aus offenen Daten. Deutsch und Englisch."),
    ("custody", "Custody", "privacy-and-activism/custody", False, None,
     "Selbst gehostete Beweissicherung für öffentliche X-Posts: Antworten mehrerer unabhängiger Quellen sichern und abgleichen, Medien laden und alles als SHA-256-gehashtes Beweispaket ablegen."),
    ("witch-monitor", "witch-monitor", "privacy-and-activism/witch-monitor", False, None,
     "Sammelt Berichte über Menschen in Afrika, die der Hexerei beschuldigt und deshalb angegriffen, vertrieben oder getötet werden, fasst sie zu Vorfällen zusammen und verschickt eine tägliche Übersicht."),
  ]),
  ("sonstiges", "Werkzeuge für den Betrieb", "#6B6468", [
    ("seccheck", "seccheck", "toddialbrecht/seccheck", True, None,
     "Zentrale Sicherheits-Scans für GitLab-Repositories mit Semgrep, Gitleaks und Trivy, pro Repository im Merge Request und als Gesamtreport."),
    ("scripts", "scripts", "toddialbrecht/scripts", False, None,
     "Kleine Helfer in Python und zsh für den Alltag."),
  ]),
]

def e(s): return html.escape(s, quote=True)

# Icons, die als PNG statt SVG vorliegen
ICON_EXT = {"horde-and-order": "png"}

# Hauptprojekte: (slug, name, untertitel, kategorie, farbe, repo, privat?, web, beschreibung)
PRIMARY = [
  ("kopfwetter", "Kopfwetter", "Stimmungstagebuch", "entwickler/apps", "#90286B", "kopfwetter/kopfwetter", False, "https://kopfwetter.app",
   "Stimmung, Angst und Antrieb in Sekunden festhalten und den Verlauf über Wochen sehen. Alles wird im Browser verschlüsselt, bevor es den Server erreicht, dazu Zwei-Faktor-Login und mehrere Konten. Für Web, iOS und Android, Open Source unter AGPL-3.0."),
  ("horde-and-order", "Horde & Order", "Horde und Ordnung", "entwickler/games", "#5A1A43", "torstenalbrecht/games/horde-and-order", True, "https://hordeandorder.torstenalbrecht.com",
   "Echtzeitstrategie im Stil von Age of Empires II, mit schwarzem Humor: Als Aschefürst führt man Goblins, Orks, Wölfe und Trolle gegen Menschen, Zwerge und Elben. Gefecht oder Endlosmodus, vier Zeitalter, für Windows und macOS."),
  ("afd-monitor", "AfD-Monitor", "afd-monitor.de", "aktivismus", "#90286B", "privacy-and-activism/afd-monitor", False, "https://afd-monitor.de",
   "Dokumentiert die öffentliche Kommunikation der AfD, ihrer Gliederungen und Mandatsträger in sozialen Medien, Parlamenten und Kommunen, mit Narrativ-Erkennung und Abgleich mit unabhängigen Faktenchecks."),
  ("cryptosync", "CryptoSync", "Lesezeichen-Sync", "aktivismus", "#B85F00", "privacy-and-activism/cryptosync-app", False, "https://cryptosync.org",
   "Ende-zu-Ende-verschlüsselter Lesezeichen-Sync für Chrome, Edge, Brave, Firefox und Android. Die Daten werden auf dem Gerät verschlüsselt, der Server sieht nur Chiffretext. Ohne Konto, ohne Telemetrie, mit eigenem Server. Gepflegter Fork von xBrowserSync."),
]

def links_html(repo, private, web):
    out = []
    if web:
        out.append(f'<a class="lk" href="{e(web)}" target="_blank" rel="noopener"><span class="k">web</span><span class="v">{e(web.split("//",1)[1])}</span></a>')
    if private:
        out.append('<span class="lk priv"><span class="k">repo</span>privat</span>')
    else:
        out.append(f'<a class="lk" href="https://gitlab.com/{e(repo)}" target="_blank" rel="noopener"><span class="k">repo</span><span class="v">{e(repo)}</span></a>')
    return "".join(out)

# Zusätzliche Links bei Hauptprojekten: slug -> [(label, repo)]
EXTRA = {"kopfwetter": [("krypto", "kopfwetter/crypto")], "cryptosync": [("api", "privacy-and-activism/cryptosync-api")]}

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
        links.append('<span class="lk priv"><span class="k">repo</span>privat</span>')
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
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Torsten Albrecht</title>
<meta name="description" content="Torsten Albrecht: Entwickler, Aktivist, Agile Coach und Autor. KI-Experimente, Apps, Spiele, offene Daten und Kurzgeschichten.">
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
  <nav aria-label="Bereiche">
    <a href="#hauptprojekte">./hauptprojekte</a><a href="#entwickler">./entwickler</a><a href="#aktivismus">./aktivismus</a><a href="#agile-coach">./agile-coach</a><a href="#autor">./autor</a><a href="https://blog.torstenalbrecht.com" target="_blank" rel="noopener">./blog</a>
  </nav>
</header>

<main>
  <div class="hero">
    <p class="prompt"><span style="color: var(--mag)">torsten@hannover</span>:<span style="color: var(--orgtxt)">~</span>$ whoami</p>
    <h1>Torsten Albrecht<span class="cursor" aria-hidden="true">_</span></h1>
    <p class="lede">Entwickler, Aktivist, Agile Coach und Autor. Ich baue KI-Experimente, Apps und Spiele, mache Krisen in Daten sichtbar und schreibe Kurzgeschichten.</p>
  </div>

  <section id="hauptprojekte" class="primary">
    <p class="cmd">$ ls -l ./hauptprojekte <span class="c"># woran ich gerade vor allem arbeite</span></p>
    <div class="feats">
{feat_html}
    </div>
  </section>

  <section id="entwickler">
{dev}
  </section>

  <section id="aktivismus">
{akt}
  </section>

  <section>
{sonst}
  </section>

  <section class="two">
    <div id="agile-coach">
      <p class="cmd">$ cat ./agile-coach/README</p>
      <p class="note">Teams und Führungskräfte auf dem Weg zu selbstorganisiertem Arbeiten begleiten: Scrum, Kanban, Management 3.0.</p>
      <a class="file tool" href="https://gitlab.com/torstenalbrecht/agile/workshop-generator" target="_blank" rel="noopener"><span><img src="icons/workshop-generator.svg" alt="" width="18" height="18">workshop-generator/</span><span>Werkzeug</span></a>
      <p class="note small">Agenda für Retro, Kickoff, Story Mapping, PI Planning und mehr: Format, Dauer und Gruppe wählen, fertig ist der Ablauf mit Methoden, Skizzen und Materialliste. Läuft komplett im Browser.</p>
      <p class="note"><span class="todo" style="font-family: var(--mono)">// weitere Themen folgen</span></p>
    </div>
    <div id="autor">
      <p class="cmd">$ ls ./autor <span class="c"># Kurzgeschichten</span></p>
      <a class="file" href="geschichten/drei-wochen.html" target="_blank" rel="noopener"><span>drei-wochen.txt</span><span>Spionage · 19 min</span></a>
      <a class="file" href="geschichten/der-strahlkoenig.html" target="_blank" rel="noopener"><span>der-strahlkoenig.txt</span><span>Horror · 8 min</span></a>
    </div>
  </section>

  <section id="blog">
    <p class="cmd">$ cd ./blog <span class="c"># blog.torstenalbrecht.com</span></p>
    <p class="note">Texte zu Politik, humanitären Krisen und allem, was sonst nicht in ein Repository passt.</p>
    <a class="go" href="https://blog.torstenalbrecht.com" target="_blank" rel="noopener">cd blog.torstenalbrecht.com →</a>
  </section>
</main>

<footer>
  <a href="mailto:kontakt@torstenalbrecht.com">kontakt@torstenalbrecht.com</a>
  <a class="stance" href="https://youtu.be/dDB-LVYLoXU?t=1285" target="_blank" rel="noopener">Ganz klar gegen Nazis.</a>
  <span><a href="impressum.html" target="_blank" rel="noopener">impressum</a> · <a href="datenschutz.html" target="_blank" rel="noopener">datenschutz</a></span>
</footer>

</body>
</html>
'''
os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)
open(OUT, "w", encoding="utf-8").write(PAGE)
print("written", OUT, len(PAGE))
