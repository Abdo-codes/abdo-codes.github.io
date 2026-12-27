"""Append one observation per API and prompt. Keep interrupted runs inspectable."""
import json
import sqlite3
from datetime import datetime, timezone

from .providers import hostname, owned


def database(path):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE IF NOT EXISTS runs (
            id INTEGER PRIMARY KEY, started TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS samples (
            run INTEGER, engine TEXT, prompt TEXT, question TEXT, config TEXT,
            observed TEXT, result TEXT, error TEXT,
            PRIMARY KEY (run, engine, prompt)
        );
        CREATE INDEX IF NOT EXISTS history ON samples(engine, prompt, run);
    """)
    return db


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def start(db, jobs, timestamp=None):
    with db:
        run = db.execute("INSERT INTO runs (started) VALUES (?)", (timestamp or now(),)).lastrowid
        db.executemany("""
            INSERT INTO samples (run, engine, prompt, question, config, error)
            VALUES (?, ?, ?, ?, ?, 'not attempted')
        """, [(run, *job) for job in jobs])
    return run


def save(db, run, engine, prompt, result=None, error=None, timestamp=None):
    with db:
        db.execute("""
            UPDATE samples SET observed=?, result=?, error=?
            WHERE run=? AND engine=? AND prompt=?
        """, (timestamp or now(), json.dumps(result, ensure_ascii=False) if result else None,
              error, run, engine, prompt))


def describe(raw):
    result = json.loads(raw)
    result["site"] = [url for url in result["urls"] if owned(url)]
    result["other_hosts"] = sorted({hostname(url) for url in result["urls"] if not owned(url)})
    return result


def report(db, run=None):
    latest = db.execute("SELECT id, started FROM runs WHERE id=coalesce(?, (SELECT max(id) FROM runs))",
                        (run,)).fetchone()
    if not latest:
        raise ValueError("No matching run")
    rows = []
    for sample in db.execute("SELECT * FROM samples WHERE run=? ORDER BY rowid", (latest["id"],)):
        row = dict(sample)
        raw = row.pop("result")
        row["change"] = "unavailable"
        rows.append(row)
        if not raw:
            continue
        row.update(describe(raw))
        row["change"] = "baseline"
        previous = db.execute("""
            SELECT run, observed, result FROM samples
            WHERE engine=:engine AND prompt=:prompt AND question=:question AND config=:config
              AND run<:run AND result IS NOT NULL AND observed<=:observed
            ORDER BY observed DESC, run DESC LIMIT 1
        """, row).fetchone()
        if previous:
            before = describe(previous["result"])
            row["previous"] = dict(before, run=previous["run"], observed=previous["observed"])
            row["new_hosts"] = sorted(set(row["other_hosts"]) - set(before["other_hosts"]))
            if bool(before["site"]) == bool(row["site"]):
                row["change"] = "same"
            else:
                row["change"] = "gained" if row["site"] else "lost"
    return {**dict(latest), "rows": rows}
