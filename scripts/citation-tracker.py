#!/usr/bin/env python3
"""Measure citations in web-grounded API answers. No network by default."""
import argparse
from contextlib import closing
from datetime import datetime, timezone, timedelta
import json
import os
from pathlib import Path
import re
import sys

sys.dont_write_bytecode = True
from citations import history, providers
from citations.dashboard import render

ROOT = Path(__file__).resolve().parents[1]
STATE = Path.home() / ".local/state/yoloabdo/citations"
MODEL = "gpt-5-mini"


def prompts(path=ROOT / "seo/ai-prompts.md"):
    questions = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if match := re.fullmatch(r"(\d+[a-z]?)\.\s+(.+)", line.strip()):
            key, text = match.groups()
            if key in questions:
                raise ValueError(f"Duplicate prompt {key}")
            questions[key] = text
    if not questions:
        raise ValueError("No prompts found")
    return questions


def jobs_for(args):
    questions = prompts()
    ids = list(questions) if args.ids is None else [x.strip() for x in args.ids.split(",")]
    if len(set(ids)) != len(ids) or set(ids) - questions.keys():
        raise ValueError("Provide unique, known prompt IDs")
    engines = list(providers.ENGINES) if args.engine == "both" else [args.engine]
    return [(engine, key, questions[key], args.model if engine == "openai" else "fast")
            for key in ids for engine in engines]


def collect(db, jobs, keys):
    run = history.start(db, jobs)
    blocked = set()
    for engine, key, question, config in jobs:
        if engine in blocked:
            continue
        print(f"Run {run} · {engine} · #{key}", file=sys.stderr, flush=True)
        try:
            payload = providers.fetch(engine, providers.request_body(engine, question, config), keys[engine])
        except providers.Unavailable as exc:
            history.save(db, run, engine, key, error=str(exc))
            print(f"{exc}. Stopping {engine} for this run.", file=sys.stderr)
            blocked.add(engine)
            continue
        try:
            result = providers.parse(engine, payload)
            history.save(db, run, engine, key, result)
        except providers.Unavailable as exc:
            history.save(db, run, engine, key, error=str(exc))
            print(f"Unusable answer · {exc}", file=sys.stderr)
    return history.report(db, run)


def demo(db):
    """Two deliberately fictional runs in an isolated, in-memory database."""
    questions = prompts()
    examples = [
        ("openai", "1", "sajda", None, ["Sajdah"]),
        ("perplexity", "27", None, "wifi-qr", []),
        ("openai", "11", "swingcoach", "swingcoach", ["SwingCoach"]),
        ("perplexity", "30", None, None, ["Baba Abdo"]),
        ("openai", "35", None, "disksage", []),
        ("perplexity", "6", "wifi-qr", None, []),
    ]
    for attempt in (0, 1):
        instant = datetime.now(timezone.utc) - timedelta(days=7 if attempt == 0 else 0)
        stamp = instant.isoformat(timespec="seconds")
        run = history.start(db, [(e, key, questions[key], "demo") for e, key, *_ in examples], stamp)
        for engine, key, before, after, mentions in examples:
            if key == "6" and attempt:
                history.save(db, run, engine, key, error="HTTP 429", timestamp=stamp)
                continue
            site = after if attempt else before
            urls = [f"https://{'guide' if attempt else 'older'}.example/{key}"]
            if site:
                urls.insert(0, f"https://yoloabdo.com/{site}/")
            history.save(db, run, engine, key, {"urls": urls, "mentions": mentions, "model": "demo"}, timestamp=stamp)
    return dict(history.report(db), demo=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", type=Path, default=STATE, help="private directory outside the site")
    actions = parser.add_subparsers(dest="action")
    for action in ("plan", "run"):
        cmd = actions.add_parser(action, help="preview only" if action == "plan" else "make paid API requests")
        cmd.add_argument("--engine", choices=[*providers.ENGINES, "both"], default="both")
        cmd.add_argument("--ids", help="comma-separated prompt IDs, default all")
        cmd.add_argument("--model", default=MODEL, help="OpenAI model")
        if action == "run":
            cmd.add_argument("--max-requests", type=int, required=True)
    view = actions.add_parser("report", help="rebuild a report without calling the APIs")
    view.add_argument("--run-id", type=int, help="default latest")
    view.add_argument("--json", action="store_true", help="write JSON to stdout")
    actions.add_parser("demo", help="generate a synthetic report without writing history")
    args = parser.parse_args()
    if not args.action:
        parser.print_help()
        return 0
    state = args.state.expanduser().resolve()
    if state.is_relative_to(ROOT):
        parser.error("Choose a private state directory outside the checkout")
    if args.action in ("plan", "run"):
        jobs = jobs_for(args)
        engines = dict.fromkeys(job[0] for job in jobs)
        keys = {e: os.getenv(providers.ENGINES[e][2], "").strip() for e in engines}
        missing = [providers.ENGINES[e][2] for e in engines if not keys[e]]
        if args.action == "plan":
            print(f"{len(jobs)} potential requests · no calls made")
            for engine in engines:
                print(engine, "configured" if keys[engine] else "missing " + providers.ENGINES[engine][2])
            for _, key, question, _ in jobs[::len(engines)]:
                print(f"{key}. {question}")
            return 0
        if len(jobs) > args.max_requests:
            parser.error(f"{len(jobs)} requests exceed the cap. Narrow --ids or --engine.")
        if missing:
            parser.error("Missing " + ", ".join(missing))
    os.umask(0o077)
    path = state / "history.sqlite3"
    if args.action == "report" and not path.exists():
        parser.error("No live history recorded")
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    if args.action == "demo":
        with closing(history.database(":memory:")) as db:
            data = demo(db)
        destination = state / "demo.html"
    else:
        with closing(history.database(path)) as db:
            if args.action == "run":
                data = collect(db, jobs, keys)
            else:
                data = history.report(db, args.run_id)
                if args.json:
                    print(json.dumps(data, ensure_ascii=False, indent=2))
                    return 0
        destination = state / f"run-{data['id']}.html"
    destination.write_text(render(data), encoding="utf-8")
    print(destination)
    return int(args.action == "run" and any(row["error"] for row in data["rows"]))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError) as exc:
        sys.exit(str(exc))
