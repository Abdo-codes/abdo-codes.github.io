"""Generate a portable report with no remote assets or analytics."""
from collections import Counter
from html import escape
from pathlib import Path
from string import Template

from .providers import owned

LABELS = {"openai": "OpenAI", "perplexity": "Perplexity"}
ORDER = ["lost", "gained", "unavailable", "baseline", "same"]


def utc(iso):
    return iso[:16].replace("T", " ") + " UTC"


def sources(sample):
    links = []
    for url in sample["urls"]:
        label = "Site" if owned(url) else "Other"
        links.append(f'<li>{label} · <a href="{escape(url)}" rel="noreferrer">{escape(url)}</a></li>')
    return "<ul>" + "".join(links) + "</ul>" if links else "No cited URLs"


def entry(row):
    change = row["change"]
    engine = LABELS[row["engine"]]
    name = f'{engine} · #{escape(row["prompt"])}'
    question = escape(row["question"])
    details = f'Configuration · {escape(row["config"])}'
    if row["error"]:
        presence, hosts = "Unknown", escape(row["error"])
    else:
        presence = "Cited" if row["site"] else "Uncited"
        if row["mentions"]:
            presence += "<small>Text match · " + escape(", ".join(row["mentions"])) + "</small>"
        hosts = "".join(f'<span>{"+ " if host in row.get("new_hosts", []) else ""}{escape(host)}</span>'
                        for host in row["other_hosts"]) or "—"
        details += f' · Returned model · {escape(str(row["model"]))}'
        details += f'<h3>Current · {utc(row["observed"])}</h3>{sources(row)}'
        if previous := row.get("previous"):
            details += f'<h3>Previous · Run {previous["run"]} · {utc(previous["observed"])}</h3>{sources(previous)}'
    return f"""<details data-engine="{engine}" data-change="{change}">
      <summary class="grid">
        <div><small>{name}</small><div dir="auto">{question}</div></div>
        <div><b class="{change}">{change.capitalize()}</b></div>
        <div>{presence}</div><div class="hosts{' error' if row['error'] else ''}">{hosts}</div>
      </summary><section>{details}</section>
    </details>"""


def render(data):
    rows = data["rows"]
    valid = [row for row in rows if not row["error"]]
    counts = Counter(row["change"] for row in rows)
    stats = []
    for engine, label in LABELS.items():
        subset = [row for row in valid if row["engine"] == engine]
        if not any(row["engine"] == engine for row in rows):
            continue
        hits = sum(bool(row["site"]) for row in subset)
        score = f"{hits} / {len(subset)}" if subset else "—"
        stats.append(f"<article>{label} cited us<strong>{score}</strong></article>")
    for change in ("gained", "lost", "unavailable"):
        stats.append(f'<article>{change.capitalize()}<strong class="{change}">{counts[change]}</strong></article>')
    hosts = Counter(host for row in valid for host in row["other_hosts"])
    leaders = " &nbsp; · &nbsp; ".join(f"{escape(host)} ({n})" for host, n in hosts.most_common(5))
    template = Template(Path(__file__).with_name("report.html").read_text(encoding="utf-8"))
    return template.substitute(
        run="Synthetic demo · No live data" if data.get("demo") else f"Run {data['id']}",
        date=utc(data["started"]),
        stats="".join(stats), leaders=leaders or "None observed",
        rows="".join(entry(row) for row in sorted(rows, key=lambda row: ORDER.index(row["change"]))),
    )
